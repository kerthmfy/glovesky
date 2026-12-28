// Minimal HTTP hub: serves the web UI on loopback and the JSON sync API on LAN.
//
// Endpoints (protocol 2, so the paired Android app signs every sync with its
// own device key):
//   GET  /api/v1/ping        — identity + protocol check
//   POST /api/v1/sync        — phone sync (HMAC-signed with a device token)
//   POST /api/v1/pair/request — phone asks to be paired (shows a prompt on the Mac)
//   GET  /api/v1/pair/status — phone polls its pairing request
//   POST /api/v1/pair/redeem — phone trades the pairing code (QR/manual) for a device token
//   GET  /api/v1/ui-state    — loopback only: records + meta for the Mac UI
//   POST /api/v1/ui-sync     — loopback only: merge records from the Mac UI
//   POST /api/v1/ui-prefs    — loopback only: save display prefs
//   GET  /api/v1/ui-pair/requests — loopback only: pending pair requests
//   POST /api/v1/ui-pair/decision — loopback only: allow or deny a pair request
//   POST /api/v1/ui-pair/rotate   — loopback only: new pairing code
//   POST /api/v1/ui-devices/forget — loopback only: revoke a paired phone
//   GET  /*                  — loopback only: static files from web/
//
// Loopback requests must carry a loopback Host (and a matching Origin when a
// browser sends one) so a web page on this Mac cannot reach the UI API through
// DNS rebinding or a cross-site form. POSTs must be application/json (not a
// CORS-safelisted type) so cross-origin writes need a preflight we never grant.
//
// Each paired phone gets its own random token (kept on the Mac and the phone).
// Sync requests carry X-Glovesky-Device/-Ts/-Nonce/-Sig, where the signature is
// HMAC-SHA256(token, "v1\nPOST\n/api/v1/sync\n<ts>\n<nonce>\n<sha256(body)>");
// timestamps older than five minutes and replayed nonces are rejected, and the
// reply body is signed the same way ("res\n<sha256(body)>").

use crate::crypto::{hmac_sha256_hex, sha256_hex};
use crate::net;
use crate::store::Store;
use serde_json::{json, Map, Value};
use std::collections::{HashMap, VecDeque};
use std::io::Read;
use std::net::{IpAddr, Ipv4Addr};
use std::path::PathBuf;
use std::sync::atomic::{AtomicU16, AtomicUsize, Ordering};
use std::sync::{Arc, Mutex};
use tiny_http::{Header, Request, Response, Server};

pub type ChangedHook = Arc<dyn Fn(bool) + Send + Sync>;

const PROTOCOL: u32 = 2;
const PAIR_TTL_MS: u64 = 90_000;
const PAIR_MAX_PENDING: usize = 3;
const MAX_BODY: usize = 16 * 1024 * 1024;
const MAX_INFLIGHT: usize = 24;
const CODE_FAIL_LIMIT: usize = 10;
const CODE_FAIL_WINDOW_MS: u64 = 60_000;
const PAIR_REQ_LIMIT: usize = 20;
const PAIR_REQ_WINDOW_MS: u64 = 60_000;
const SIGN_WINDOW_MS: u64 = 300_000;
const REPLAY_WINDOW_MS: u64 = 600_000;

struct PendingPair {
    id: String,
    device_id: String,
    device_name: String,
    status: &'static str,
    created_ms: u64,
    mac_id: String,
    token: String,
}

struct RateMap {
    hits: Mutex<HashMap<IpAddr, VecDeque<u64>>>,
}

impl RateMap {
    fn new() -> RateMap {
        RateMap { hits: Mutex::new(HashMap::new()) }
    }

    fn prune(queue: &mut VecDeque<u64>, now: u64, window_ms: u64) {
        while let Some(&at) = queue.front() {
            if now.saturating_sub(at) >= window_ms {
                queue.pop_front();
            } else {
                break;
            }
        }
    }

    fn count(&self, ip: IpAddr, window_ms: u64) -> usize {
        let now = now_ms();
        let mut map = self.hits.lock().unwrap();
        match map.get_mut(&ip) {
            Some(queue) => {
                Self::prune(queue, now, window_ms);
                queue.len()
            }
            None => 0,
        }
    }

    fn record(&self, ip: IpAddr, window_ms: u64) {
        let now = now_ms();
        let mut map = self.hits.lock().unwrap();
        let queue = map.entry(ip).or_default();
        Self::prune(queue, now, window_ms);
        queue.push_back(now);
        if map.len() > 512 {
            map.retain(|_, q| {
                Self::prune(q, now, window_ms);
                !q.is_empty()
            });
        }
    }

    fn clear(&self, ip: IpAddr) {
        self.hits.lock().unwrap().remove(&ip);
    }

    /// Records a hit unless the window is already full; false means throttled.
    fn try_hit(&self, ip: IpAddr, window_ms: u64, max: usize) -> bool {
        let now = now_ms();
        let mut map = self.hits.lock().unwrap();
        let queue = map.entry(ip).or_default();
        Self::prune(queue, now, window_ms);
        if queue.len() >= max {
            return false;
        }
        queue.push_back(now);
        true
    }
}

struct Router {
    store: Arc<Store>,
    web_dir: PathBuf,
    port: AtomicU16,
    on_changed: Option<ChangedHook>,
    pairing: Mutex<Vec<PendingPair>>,
    pair_rate: RateMap,
    code_fail: RateMap,
    nonces: Mutex<HashMap<String, VecDeque<(String, u64)>>>,
}

struct InflightGuard(Arc<AtomicUsize>);

impl Drop for InflightGuard {
    fn drop(&mut self) {
        self.0.fetch_sub(1, Ordering::Relaxed);
    }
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
            pairing: Mutex::new(Vec::new()),
            pair_rate: RateMap::new(),
            code_fail: RateMap::new(),
            nonces: Mutex::new(HashMap::new()),
        });
        let inflight = Arc::new(AtomicUsize::new(0));
        std::thread::spawn(move || {
            for request in server.incoming_requests() {
                if inflight.fetch_add(1, Ordering::Relaxed) >= MAX_INFLIGHT {
                    inflight.fetch_sub(1, Ordering::Relaxed);
                    router.handle(request);
                    continue;
                }
                let guard = InflightGuard(inflight.clone());
                let worker = router.clone();
                let _ = std::thread::Builder::new()
                    .name("glovesky-http".to_string())
                    .spawn(move || {
                        let _guard = guard;
                        worker.handle(request);
                    });
            }
        });
        return Some(port);
    }
    None
}

impl Router {
    /// Records a nonce for a device unless it was already used inside the
    /// replay window; false means the request is a replay.
    fn nonce_fresh(&self, device: &str, nonce: &str, window_ms: u64) -> bool {
        let now = now_ms();
        let mut map = self.nonces.lock().unwrap();
        let queue = map.entry(device.to_string()).or_default();
        while let Some((_, at)) = queue.front() {
            if now.saturating_sub(*at) >= window_ms {
                queue.pop_front();
            } else {
                break;
            }
        }
        if queue.iter().any(|(seen, _)| seen == nonce) {
            return false;
        }
        queue.push_back((nonce.to_string(), now));
        if map.len() > 512 {
            map.retain(|_, q| q.iter().any(|(_, at)| now.saturating_sub(*at) < window_ms));
        }
        true
    }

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

        let peer = request
            .remote_addr()
            .map(|addr| addr.ip())
            .unwrap_or(IpAddr::V4(Ipv4Addr::UNSPECIFIED));
        let is_loopback = peer.is_loopback();
        let port = self.port.load(Ordering::Relaxed);

        if is_loopback && (!host_header_ok(&headers, port) || !origin_header_ok(&headers, port)) {
            return error(request, 403, "bad_origin");
        }

        let mut body = Vec::new();
        if method == "POST" {
            let is_json = headers
                .get("content-type")
                .map(|v| v.trim().to_ascii_lowercase().starts_with("application/json"))
                .unwrap_or(false);
            if !is_json {
                return error(request, 415, "unsupported_media_type");
            }
            if let Some(len) = headers.get("content-length").and_then(|v| v.trim().parse::<u64>().ok()) {
                if len > MAX_BODY as u64 {
                    return error(request, 413, "payload_too_large");
                }
            }
            let mut limited = request.as_reader().take(MAX_BODY as u64 + 1);
            if limited.read_to_end(&mut body).is_err() {
                return error(request, 400, "bad_request");
            }
            if body.len() > MAX_BODY {
                return error(request, 413, "payload_too_large");
            }
        }

        if path.starts_with("/api/") {
            return self.handle_api(request, &method, &path, &query, &headers, &body, is_loopback, peer);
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
        peer: IpAddr,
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
                        "protocol": PROTOCOL,
                        "needsCode": true,
                        "deviceName": net::device_name()
                    }),
                );
            }

            "/api/v1/sync" => {
                if method != "POST" {
                    return error(request, 405, "method_not_allowed");
                }
                let device = headers.get("x-glovesky-device").map(|v| v.trim().to_string()).unwrap_or_default();
                let ts = headers.get("x-glovesky-ts").map(|v| v.trim().to_string()).unwrap_or_default();
                let nonce = headers.get("x-glovesky-nonce").map(|v| v.trim().to_string()).unwrap_or_default();
                let sig = headers.get("x-glovesky-sig").map(|v| v.trim().to_ascii_lowercase()).unwrap_or_default();
                if device.is_empty() || ts.is_empty() || nonce.is_empty() || sig.is_empty() {
                    return error(request, 401, "signed_request_required");
                }
                let Some(token) = self.store.device_token(&device) else {
                    return error(request, 401, "unknown_device");
                };
                let Ok(ts_ms) = ts.parse::<u64>() else {
                    return error(request, 401, "stale_request");
                };
                let now = now_ms();
                let skew = now.saturating_sub(ts_ms).max(ts_ms.saturating_sub(now));
                if skew > SIGN_WINDOW_MS {
                    return error(request, 401, "stale_request");
                }
                if nonce.len() > 64 || !nonce.chars().all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_') {
                    return error(request, 400, "bad_request");
                }
                let canonical = format!("v1\nPOST\n/api/v1/sync\n{}\n{}\n{}", ts, nonce, sha256_hex(body));
                let expected = hmac_sha256_hex(token.as_bytes(), canonical.as_bytes());
                if !constant_time_eq(&sig, &expected) {
                    return error(request, 401, "bad_signature");
                }
                if !self.nonce_fresh(&device, &nonce, REPLAY_WINDOW_MS) {
                    return error(request, 401, "replayed");
                }
                let Some(payload) = json_object(body) else {
                    return error(request, 400, "bad_json");
                };
                let incoming = parse_records(payload.get("records"));
                let merged = self.store.merge(incoming);
                self.store.touch_device(&device);
                if let Some(hook) = &self.on_changed {
                    hook(true);
                }
                respond_json_signed(
                    request,
                    200,
                    json!({
                        "ok": true,
                        "protocol": PROTOCOL,
                        "serverTime": now_ms(),
                        "deviceId": self.store.device_id(),
                        "records": merged
                    }),
                    token.as_bytes(),
                );
            }

            "/api/v1/pair/request" => {
                if method != "POST" {
                    return error(request, 405, "method_not_allowed");
                }
                if !self.pair_rate.try_hit(peer, PAIR_REQ_WINDOW_MS, PAIR_REQ_LIMIT) {
                    return error(request, 429, "busy");
                }
                let Some(payload) = json_object(body) else {
                    return error(request, 400, "bad_json");
                };
                let device_id = clean_text(payload.get("deviceId").and_then(Value::as_str), 128);
                if device_id.is_empty() {
                    return error(request, 400, "bad_request");
                }
                let name = clean_text(payload.get("deviceName").and_then(Value::as_str), 48);
                let device_name = if name.is_empty() { "Android phone".to_string() } else { name };
                let id = {
                    let mut pairs = self.pairing.lock().unwrap();
                    prune_pairs(&mut pairs);
                    pairs.retain(|p| p.device_id != device_id || p.status != "pending");
                    if pairs.iter().filter(|p| p.status == "pending").count() >= PAIR_MAX_PENDING {
                        return error(request, 429, "busy");
                    }
                    let id = random_id();
                    pairs.push(PendingPair {
                        id: id.clone(),
                        device_id,
                        device_name,
                        status: "pending",
                        created_ms: now_ms(),
                        mac_id: String::new(),
                        token: String::new(),
                    });
                    id
                };
                if let Some(hook) = &self.on_changed {
                    hook(true);
                }
                respond_json(
                    request,
                    200,
                    json!({ "ok": true, "id": id, "expiresIn": PAIR_TTL_MS / 1000 }),
                );
            }

            "/api/v1/pair/status" => {
                if method != "GET" {
                    return error(request, 405, "method_not_allowed");
                }
                let id = query.get("id").cloned().unwrap_or_default();
                let body = {
                    let mut pairs = self.pairing.lock().unwrap();
                    prune_pairs(&mut pairs);
                    match pairs.iter().find(|p| !id.is_empty() && p.id == id) {
                        None => json!({ "ok": false, "error": "expired" }),
                        Some(p) => {
                            let mut body = json!({ "ok": true, "status": p.status, "protocol": PROTOCOL });
                            if p.status == "approved" {
                                body["deviceId"] = Value::String(p.mac_id.clone());
                                body["token"] = Value::String(p.token.clone());
                            }
                            body
                        }
                    }
                };
                respond_json(request, 200, body);
            }

            "/api/v1/pair/redeem" => {
                if method != "POST" {
                    return error(request, 405, "method_not_allowed");
                }
                if self.code_fail.count(peer, CODE_FAIL_WINDOW_MS) >= CODE_FAIL_LIMIT {
                    return error(request, 429, "rate_limited");
                }
                let Some(payload) = json_object(body) else {
                    return error(request, 400, "bad_json");
                };
                let code = clean_text(payload.get("code").and_then(Value::as_str), 16);
                if !constant_time_eq(&code, &self.store.pair_code()) {
                    self.code_fail.record(peer, CODE_FAIL_WINDOW_MS);
                    return error(request, 401, "wrong_pair_code");
                }
                self.code_fail.clear(peer);
                let name = clean_text(payload.get("deviceName").and_then(Value::as_str), 48);
                let device_name = if name.is_empty() { "Android phone".to_string() } else { name };
                let (mac_id, token) = self.store.add_device(&device_name);
                if let Some(hook) = &self.on_changed {
                    hook(true);
                }
                respond_json(
                    request,
                    200,
                    json!({ "ok": true, "protocol": PROTOCOL, "deviceId": mac_id, "token": token }),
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
                            "devices": self.store.devices(),
                            "protocol": PROTOCOL,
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
                    hook(false);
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

            "/api/v1/ui-pair/requests" => {
                if !is_loopback {
                    return error(request, 403, "loopback_only");
                }
                if method != "GET" {
                    return error(request, 405, "method_not_allowed");
                }
                let mut pairs = self.pairing.lock().unwrap();
                prune_pairs(&mut pairs);
                let list: Vec<Value> = pairs
                    .iter()
                    .filter(|p| p.status == "pending")
                    .map(|p| {
                        json!({
                            "id": p.id,
                            "deviceId": p.device_id,
                            "deviceName": p.device_name,
                            "createdAt": p.created_ms
                        })
                    })
                    .collect();
                respond_json(request, 200, json!({ "ok": true, "requests": list }));
            }

            "/api/v1/ui-pair/decision" => {
                if !is_loopback {
                    return error(request, 403, "loopback_only");
                }
                if method != "POST" {
                    return error(request, 405, "method_not_allowed");
                }
                let Some(payload) = json_object(body) else {
                    return error(request, 400, "bad_json");
                };
                let id = payload.get("id").and_then(Value::as_str).unwrap_or("").to_string();
                let allow = payload.get("allow").and_then(Value::as_bool).unwrap_or(false);
                let mut created = false;
                {
                    let mut pairs = self.pairing.lock().unwrap();
                    prune_pairs(&mut pairs);
                    let Some(pending) = pairs.iter_mut().find(|p| p.id == id && p.status == "pending") else {
                        drop(pairs);
                        return error(request, 404, "not_found");
                    };
                    if allow {
                        let (mac_id, token) = self.store.add_device(&pending.device_name);
                        pending.mac_id = mac_id;
                        pending.token = token;
                        pending.status = "approved";
                        created = true;
                    } else {
                        pending.status = "denied";
                    }
                }
                if created {
                    if let Some(hook) = &self.on_changed {
                        hook(true);
                    }
                }
                respond_json(request, 200, json!({ "ok": true }));
            }

            "/api/v1/ui-pair/rotate" => {
                if !is_loopback {
                    return error(request, 403, "loopback_only");
                }
                if method != "POST" {
                    return error(request, 405, "method_not_allowed");
                }
                let code = self.store.rotate_pair_code();
                respond_json(request, 200, json!({ "ok": true, "pairCode": code }));
            }

            "/api/v1/ui-devices/forget" => {
                if !is_loopback {
                    return error(request, 403, "loopback_only");
                }
                if method != "POST" {
                    return error(request, 405, "method_not_allowed");
                }
                let Some(payload) = json_object(body) else {
                    return error(request, 400, "bad_json");
                };
                let id = payload.get("id").and_then(Value::as_str).unwrap_or("");
                let removed = self.store.forget_device(id);
                respond_json(
                    request,
                    200,
                    json!({ "ok": true, "removed": removed, "devices": self.store.devices() }),
                );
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

fn prune_pairs(pairs: &mut Vec<PendingPair>) {
    let now = now_ms();
    pairs.retain(|p| now.saturating_sub(p.created_ms) < PAIR_TTL_MS);
}

fn clean_text(value: Option<&str>, max_chars: usize) -> String {
    value
        .unwrap_or("")
        .chars()
        .filter(|c| !c.is_control())
        .take(max_chars)
        .collect::<String>()
        .trim()
        .to_string()
}

fn random_id() -> String {
    let mut buf = [0u8; 8];
    if let Ok(mut f) = std::fs::File::open("/dev/urandom") {
        if f.read_exact(&mut buf).is_ok() {
            let mut out = String::with_capacity(16);
            for byte in buf {
                out.push_str(&format!("{:02x}", byte));
            }
            return out;
        }
    }
    format!("{:016x}", now_ms())
}

/// The UI API is only meant for pages served by this hub on loopback, so the
/// Host (and Origin, when sent) must name this exact loopback port.
fn is_allowed_loopback_authority(value: &str, port: u16) -> bool {
    let v = value.trim().to_ascii_lowercase();
    v == format!("127.0.0.1:{}", port)
        || v == format!("localhost:{}", port)
        || v == format!("[::1]:{}", port)
}

fn host_header_ok(headers: &HashMap<String, String>, port: u16) -> bool {
    headers
        .get("host")
        .map(|h| is_allowed_loopback_authority(h, port))
        .unwrap_or(false)
}

fn origin_header_ok(headers: &HashMap<String, String>, port: u16) -> bool {
    if let Some(site) = headers.get("sec-fetch-site") {
        let site = site.trim().to_ascii_lowercase();
        if site == "cross-site" || site == "same-site" {
            return false;
        }
    }
    match headers.get("origin") {
        None => true,
        Some(origin) => {
            let origin = origin.trim();
            let rest = origin
                .strip_prefix("http://")
                .or_else(|| origin.strip_prefix("https://"))
                .unwrap_or("");
            let authority = rest.split('/').next().unwrap_or("");
            !authority.is_empty() && is_allowed_loopback_authority(authority, port)
        }
    }
}

fn constant_time_eq(a: &str, b: &str) -> bool {
    let (a, b) = (a.as_bytes(), b.as_bytes());
    let mut diff = (a.len() ^ b.len()) as u8;
    for i in 0..a.len().max(b.len()) {
        let x = a.get(i).copied().unwrap_or(0);
        let y = b.get(i).copied().unwrap_or(0);
        diff |= x ^ y;
    }
    diff == 0
}

const CSP: &str = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; \
img-src 'self' data:; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; \
base-uri 'none'; form-action 'self'; object-src 'none'";

fn header(name: &str, value: &str) -> Header {
    Header::from_bytes(name.as_bytes(), value.as_bytes()).unwrap()
}

fn respond_bytes(request: Request, status: u16, content_type: &str, data: Vec<u8>) {
    respond_bytes_with(request, status, content_type, data, &[]);
}

fn respond_bytes_with(
    request: Request,
    status: u16,
    content_type: &str,
    data: Vec<u8>,
    extra: &[(&str, &str)],
) {
    let mut response = Response::from_data(data)
        .with_status_code(status)
        .with_header(header("Content-Type", content_type))
        .with_header(header("Cache-Control", "no-store"))
        .with_header(header("Connection", "close"))
        .with_header(header("X-Content-Type-Options", "nosniff"))
        .with_header(header("X-Frame-Options", "DENY"))
        .with_header(header("Referrer-Policy", "no-referrer"))
        .with_header(header("Content-Security-Policy", CSP));
    for (name, value) in extra {
        response = response.with_header(header(name, value));
    }
    let _ = request.respond(response);
}

fn respond_json(request: Request, status: u16, body: Value) {
    let data = serde_json::to_vec(&body).unwrap_or_else(|_| b"{}".to_vec());
    respond_bytes(request, status, "application/json; charset=utf-8", data);
}

fn respond_json_signed(request: Request, status: u16, body: Value, key: &[u8]) {
    let data = serde_json::to_vec(&body).unwrap_or_else(|_| b"{}".to_vec());
    let sig = hmac_sha256_hex(key, format!("res\n{}", sha256_hex(&data)).as_bytes());
    respond_bytes_with(
        request,
        status,
        "application/json; charset=utf-8",
        data,
        &[("X-Glovesky-Sig", &sig)],
    );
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
