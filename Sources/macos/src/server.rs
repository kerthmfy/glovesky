// Minimal HTTP hub: serves the web UI on loopback and the JSON sync API on LAN.
//
// Endpoints (same protocol as before, so the Android app and any future
// Objective-C iOS 6 client keep working):
//   GET  /api/v1/ping        — identity + protocol check
//   POST /api/v1/sync        — phone sync (pairing code required)
//   GET  /api/v1/ui-state    — loopback only: records + meta for the Mac UI
//   POST /api/v1/ui-sync     — loopback only: merge records from the Mac UI
//   POST /api/v1/ui-prefs    — loopback only: save display prefs
//   GET  /*                  — loopback only: static files from web/

use crate::net;
use crate::store::Store;
use serde_json::{json, Map, Value};
use std::collections::HashMap;
use std::path::PathBuf;
use std::sync::atomic::{AtomicU16, Ordering};
use std::sync::Arc;
use tiny_http::{Header, Request, Response, Server};

pub type ChangedHook = Arc<dyn Fn() + Send + Sync>;

struct Router {
    store: Arc<Store>,
    web_dir: PathBuf,
    port: AtomicU16,
    on_changed: Option<ChangedHook>,
}

/// Try up to 20 ports starting at `preferred`, then serve forever on a thread.
pub fn start(
    preferred: u16,
    store: Arc<Store>,
    web_dir: PathBuf,
    on_changed: Option<ChangedHook>,
) -> Option<u16> {
    for offset in 0..20u32 {
        let port = ((preferred as u32 + offset) % 65000) as u16;
        let server = match Server::http(("0.0.0.0", port)) {
            Ok(server) => server,
            Err(_) => continue,
        };
        let router = Arc::new(Router {
            store: store.clone(),
            web_dir: web_dir.clone(),
            port: AtomicU16::new(port),
            on_changed: on_changed.clone(),
        });
        std::thread::spawn(move || {
            for request in server.incoming_requests() {
                router.handle(request);
            }
        });
        return Some(port);
    }
    None
}

impl Router {
    fn handle(&self, mut request: Request) {
        let method = request.method().as_str().to_ascii_uppercase();
        let full_url = request.url().to_string();
        let (path, query) = split_url(&full_url);

        let mut headers: HashMap<String, String> = HashMap::new();
        for h in request.headers() {
            let key = h.field.as_str().as_str().to_ascii_lowercase();
            let value = h.value.as_str().to_string();
            headers.insert(key, value);
        }

        let is_loopback = request
            .remote_addr()
            .map(|addr| addr.ip().is_loopback())
            .unwrap_or(false);

        let mut body = Vec::new();
        if method == "POST" {
            if request.as_reader().read_to_end(&mut body).is_err() {
                return error(request, 400, "bad_request");
            }
            if body.len() > 16 * 1024 * 1024 {
                return error(request, 413, "payload_too_large");
            }
        }

        if path.starts_with("/api/") {
            return self.handle_api(request, &method, &path, &query, &headers, &body, is_loopback);
        }
        if method != "GET" && method != "HEAD" {
            return error(request, 405, "method_not_allowed");
        }
        if !is_loopback {
            return error(request, 403, "loopback_only");
        }
        self.serve_static(request, &path);
    }

    #[allow(clippy::too_many_arguments)]
    fn handle_api(
        &self,
        request: Request,
        method: &str,
        path: &str,
        query: &HashMap<String, String>,
        headers: &HashMap<String, String>,
        body: &[u8],
        is_loopback: bool,
    ) {
        match path {
            "/api/v1/ping" => {
                if method != "GET" {
                    return error(request, 405, "method_not_allowed");
                }
                respond_json(
                    request,
                    200,
                    json!({
                        "ok": true,
                        "app": "Glovesky",
                        "protocol": 1,
                        "needsCode": true,
                        "deviceName": net::device_name()
                    }),
                );
            }

            "/api/v1/sync" => {
                if method != "POST" {
                    return error(request, 405, "method_not_allowed");
                }
                let Some(payload) = json_object(body) else {
                    return error(request, 400, "bad_json");
                };
                let code = payload
                    .get("code")
                    .and_then(Value::as_str)
                    .map(str::to_string)
                    .or_else(|| headers.get("x-pair-code").cloned())
                    .or_else(|| query.get("code").cloned())
                    .unwrap_or_default();
                if code != self.store.pair_code() {
                    return error(request, 401, "wrong_pair_code");
                }
                let incoming = parse_records(payload.get("records"));
                let merged = self.store.merge(incoming);
                if let Some(hook) = &self.on_changed {
                    hook();
                }
                respond_json(
                    request,
                    200,
                    json!({
                        "ok": true,
                        "protocol": 1,
                        "serverTime": now_ms(),
                        "deviceId": self.store.device_id(),
                        "records": merged
                    }),
                );
            }

            "/api/v1/ui-state" => {
                if !is_loopback {
                    return error(request, 403, "loopback_only");
                }
                if method != "GET" {
                    return error(request, 405, "method_not_allowed");
                }
                respond_json(
                    request,
                    200,
                    json!({
                        "ok": true,
                        "records": self.store.records(),
                        "prefs": self.store.prefs(),
                        "meta": {
                            "pairCode": self.store.pair_code(),
                            "deviceId": self.store.device_id(),
                            "port": self.port.load(Ordering::Relaxed),
                            "addresses": net::lan_ipv4_addresses(),
                            "deviceName": net::device_name(),
                            "version": "1.0",
                            "dataPath": self.store.data_path()
                        }
                    }),
                );
            }

            "/api/v1/ui-sync" => {
                if !is_loopback {
                    return error(request, 403, "loopback_only");
                }
                if method != "POST" {
                    return error(request, 405, "method_not_allowed");
                }
                let Some(payload) = json_object(body) else {
                    return error(request, 400, "bad_json");
                };
                let incoming = parse_records(payload.get("records"));
                let merged = self.store.merge(incoming);
                if let Some(hook) = &self.on_changed {
                    hook();
                }
                respond_json(request, 200, json!({ "ok": true, "records": merged }));
            }

            "/api/v1/ui-prefs" => {
                if !is_loopback {
                    return error(request, 403, "loopback_only");
                }
                if method != "POST" {
                    return error(request, 405, "method_not_allowed");
                }
                let Some(payload) = json_object(body) else {
                    return error(request, 400, "bad_json");
                };
                if let Some(prefs) = payload.get("prefs").and_then(Value::as_object) {
                    self.store.set_prefs(prefs);
                }
                respond_json(request, 200, json!({ "ok": true, "prefs": self.store.prefs() }));
            }

            _ => error(request, 404, "not_found"),
        }
    }

    fn serve_static(&self, request: Request, raw_path: &str) {
        let mut rel = raw_path.trim_start_matches('/').to_string();
        if rel.is_empty() {
            rel = "index.html".to_string();
        }
        if rel.contains("..") || rel.contains('\\') || rel.contains('\0') {
            return error(request, 404, "not_found");
        }
        let target = self.web_dir.join(&rel);
        let Ok(data) = std::fs::read(&target) else {
            return error(request, 404, "not_found");
        };
        let ext = target
            .extension()
            .and_then(|e| e.to_str())
            .unwrap_or("")
            .to_ascii_lowercase();
        respond_bytes(request, 200, mime(&ext), data);
    }
}

fn mime(ext: &str) -> &'static str {
    match ext {
        "html" => "text/html; charset=utf-8",
        "js" => "application/javascript; charset=utf-8",
        "css" => "text/css; charset=utf-8",
        "woff2" => "font/woff2",
        "json" => "application/json; charset=utf-8",
        "svg" => "image/svg+xml",
        "png" => "image/png",
        "jpg" | "jpeg" => "image/jpeg",
        "ico" => "image/x-icon",
        "webmanifest" => "application/manifest+json",
        _ => "application/octet-stream",
    }
}

fn json_object(body: &[u8]) -> Option<Map<String, Value>> {
    serde_json::from_slice::<Value>(body)
        .ok()
        .and_then(|value| match value {
            Value::Object(map) => Some(map),
            _ => None,
        })
}

fn parse_records(raw: Option<&Value>) -> Vec<Value> {
    raw.and_then(Value::as_array)
        .map(|arr| arr.iter().filter(|v| v.is_object()).cloned().collect())
        .unwrap_or_default()
}

fn now_ms() -> u64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0)
}

fn header(name: &str, value: &str) -> Header {
    Header::from_bytes(name.as_bytes(), value.as_bytes()).unwrap()
}

fn respond_bytes(request: Request, status: u16, content_type: &str, data: Vec<u8>) {
    let response = Response::from_data(data)
        .with_status_code(status)
        .with_header(header("Content-Type", content_type))
        .with_header(header("Cache-Control", "no-store"))
        .with_header(header("Connection", "close"));
    let _ = request.respond(response);
}

fn respond_json(request: Request, status: u16, body: Value) {
    let data = serde_json::to_vec(&body).unwrap_or_else(|_| b"{}".to_vec());
    respond_bytes(request, status, "application/json; charset=utf-8", data);
}

fn error(request: Request, status: u16, message: &str) {
    respond_json(request, status, json!({ "ok": false, "error": message }));
}

fn split_url(url: &str) -> (String, HashMap<String, String>) {
    let mut path = url;
    let mut query = HashMap::new();
    if let Some(i) = url.find('?') {
        path = &url[..i];
        for pair in url[i + 1..].split('&') {
            if pair.is_empty() {
                continue;
            }
            let mut kv = pair.splitn(2, '=');
            let key = percent_decode(kv.next().unwrap_or(""));
            let value = kv.next().map(percent_decode).unwrap_or_default();
            query.insert(key, value);
        }
    }
    (percent_decode(path), query)
}

fn percent_decode(input: &str) -> String {
    let bytes = input.as_bytes();
    let mut out: Vec<u8> = Vec::with_capacity(bytes.len());
    let mut i = 0;
    while i < bytes.len() {
        if bytes[i] == b'%' && i + 2 < bytes.len() {
            if let (Some(hi), Some(lo)) = (hex_value(bytes[i + 1]), hex_value(bytes[i + 2])) {
                out.push(hi * 16 + lo);
                i += 3;
                continue;
            }
        }
        out.push(bytes[i]);
        i += 1;
    }
    String::from_utf8_lossy(&out).into_owned()
}

fn hex_value(b: u8) -> Option<u8> {
    match b {
        b'0'..=b'9' => Some(b - b'0'),
        b'a'..=b'f' => Some(b - b'a' + 10),
        b'A'..=b'F' => Some(b - b'A' + 10),
        _ => None,
    }
}
