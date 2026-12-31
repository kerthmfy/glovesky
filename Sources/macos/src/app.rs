// macOS window: tao event loop + wry WKWebView + muda menu bar.
//
// The web UI is served from the local Rust HTTP hub. Native bits the page
// needs are wired through wry's IPC channel (`window.ipc.postMessage`):
//   {action:"export", filename, json}  -> save panel, write the JSON backup
//   {action:"import", mode}            -> open panel, read the file, hand the
//                                         text back with __gloveskyImport(text, mode)

use crate::glass;
use crate::notifications;
use crate::server;
use crate::store::Store;
use muda::accelerator::{Accelerator, Code, Modifiers};
use muda::{Menu, MenuEvent, MenuItem, PredefinedMenuItem, Submenu};
use serde_json::{json, Value};
use std::path::PathBuf;
use std::process::{Command, Stdio};
use std::sync::Arc;
use std::time::{SystemTime, UNIX_EPOCH};
use tao::dpi::{LogicalSize, PhysicalPosition};
use tao::event::{Event, WindowEvent};
use tao::event_loop::{ControlFlow, EventLoopBuilder};
use tao::window::WindowBuilder;
use wry::WebViewBuilder;

enum UserEvent {
    Ipc(String),
    Reschedule,
    RemoteChanged,
    Reload,
    NativeNav(usize),
}

pub fn run(store: Arc<Store>, web_dir: PathBuf, preferred_port: u16) -> Result<(), String> {
    let event_loop = EventLoopBuilder::<UserEvent>::with_user_event().build();
    let proxy = event_loop.create_proxy();

    let reschedule_proxy = proxy.clone();
    let remote_proxy = proxy.clone();
    let on_changed: server::ChangedHook = Arc::new(move |from_phone: bool| {
        let _ = reschedule_proxy.send_event(UserEvent::Reschedule);
        if from_phone {
            let _ = remote_proxy.send_event(UserEvent::RemoteChanged);
        }
    });
    let port = server::start(preferred_port, store.clone(), web_dir, Some(on_changed))
        .ok_or_else(|| format!("could not open a port near {preferred_port}"))?;

    let menu = build_menu();
    let _ = menu.init_for_nsapp();
    let menu_proxy = proxy.clone();
    MenuEvent::set_event_handler(Some(Arc::new(move |event: MenuEvent| {
        if event.id().0 == "reload" {
            let _ = menu_proxy.send_event(UserEvent::Reload);
        }
    })));

    let window = WindowBuilder::new()
        .with_title("Glovesky")
        .with_inner_size(LogicalSize::new(1180.0, 760.0))
        .with_min_inner_size(LogicalSize::new(940.0, 620.0))
        .build(&event_loop)
        .map_err(|err| format!("window: {err}"))?;

    if let Some(monitor) = event_loop.primary_monitor() {
        let scale = monitor.scale_factor();
        let size = monitor.size();
        let x = ((size.width as f64 - 1180.0 * scale) / 2.0).max(0.0);
        let y = ((size.height as f64 - 760.0 * scale) / 2.0).max(0.0);
        window.set_outer_position(PhysicalPosition::new(x, y));
    }
    window.set_focus();

    let nav_proxy = proxy.clone();
    glass::set_nav_handler(move |idx| {
        let _ = nav_proxy.send_event(UserEvent::NativeNav(idx));
    });
    let ipc_proxy = proxy.clone();
    let base_url = format!("http://127.0.0.1:{port}/");
    let glass_ready = glass::available();
    let mut builder = WebViewBuilder::new()
        .with_url(if glass_ready { format!("{base_url}?glass=1") } else { base_url.clone() })
        .with_ipc_handler(move |request: wry::http::Request<String>| {
            let _ = ipc_proxy.send_event(UserEvent::Ipc(request.body().clone()));
        });
    if glass_ready {
        builder = builder.with_transparent(true);
    }
    let webview = builder
        .build(&window)
        .map_err(|err| format!("webview: {err}"))?;
    if glass_ready && !glass::install(&window) {
        // Keep the opaque CSS ground if the native glass view could not be installed.
        let _ = webview.load_url(&base_url);
    }

    notifications::reschedule(store.records());

    event_loop.run(move |event, _, control_flow| {
        *control_flow = ControlFlow::Wait;
        match event {
            Event::WindowEvent {
                event: WindowEvent::CloseRequested,
                ..
            } => {
                *control_flow = ControlFlow::Exit;
            }
            Event::UserEvent(UserEvent::Reschedule) => {
                notifications::reschedule(store.records());
            }
            Event::UserEvent(UserEvent::RemoteChanged) => {
                let _ = webview.evaluate_script(
                    "window.__gloveskyRemoteChange && window.__gloveskyRemoteChange();",
                );
            }
            Event::UserEvent(UserEvent::Reload) => {
                let _ = webview.reload();
            }
            Event::UserEvent(UserEvent::Ipc(message)) => handle_ipc(&webview, &message),
            Event::UserEvent(UserEvent::NativeNav(idx)) => {
                if let Some(view) = glass::RAIL_IDS.get(idx) {
                    let script = format!(
                        "window.__gloveskyNative && window.__gloveskyNative.nav('{view}');"
                    );
                    let _ = webview.evaluate_script(&script);
                }
            }
            _ => {}
        }
    });
}

// Keep the newest `keep` automatic backup files; keep == 0 keeps everything.
fn rotate_auto_backups(dir: &PathBuf, keep: usize) {
    if keep == 0 { return; }
    let Ok(entries) = std::fs::read_dir(dir) else { return; };
    let mut names: Vec<String> = entries
        .filter_map(|e| e.ok())
        .filter_map(|e| e.file_name().into_string().ok())
        .filter(|n| n.starts_with("glovesky-auto-") && n.ends_with(".json"))
        .collect();
    names.sort_by(|a, b| b.cmp(a));
    for name in names.into_iter().skip(keep) {
        let _ = std::fs::remove_file(dir.join(name));
    }
}

fn handle_ipc(webview: &wry::WebView, message: &str) {
    let Ok(value) = serde_json::from_str::<Value>(message) else { return; };
    match value.get("action").and_then(Value::as_str) {
        Some("export") => {
            let filename = value
                .get("filename")
                .and_then(Value::as_str)
                .unwrap_or("glovesky-backup.json");
            let json = value
                .get("json")
                .or_else(|| value.get("content"))
                .and_then(Value::as_str)
                .unwrap_or("{}");
            let lower = filename.to_lowercase();
            let dialog = if lower.ends_with(".csv") {
                rfd::FileDialog::new().add_filter("CSV", &["csv"])
            } else if lower.ends_with(".pdf") {
                rfd::FileDialog::new().add_filter("PDF", &["pdf"])
            } else {
                rfd::FileDialog::new().add_filter("JSON", &["json"])
            };
            if let Some(path) = dialog.set_file_name(filename).save_file() {
                let _ = std::fs::write(path, json.as_bytes());
            }
        }
        Some("view") => {
            if let Some(view) = value.get("view").and_then(Value::as_str) {
                glass::set_active_view(view);
            }
        }
        Some("appearance") => {
            if let Some(mode) = value.get("appearance").and_then(Value::as_str) {
                glass::set_appearance(mode);
            }
        }
        Some("chooseBackupFolder") => {
            if let Some(path) = rfd::FileDialog::new().pick_folder() {
                let payload = json!({"ok": true, "path": path.to_string_lossy()}).to_string();
                let script = format!("window.__gloveskyBackupFolder && window.__gloveskyBackupFolder({payload});");
                let _ = webview.evaluate_script(&script);
            } else {
                let _ = webview.evaluate_script(
                    "window.__gloveskyBackupFolder && window.__gloveskyBackupFolder({ok:false,error:'cancelled'});",
                );
            }
        }
        Some("autoBackup") => {
            let manual = value.get("manual").and_then(Value::as_bool).unwrap_or(false);
            let folder = value.get("folder").and_then(Value::as_str).unwrap_or("").trim();
            let raw_name = value.get("filename").and_then(Value::as_str).unwrap_or("glovesky-auto.json");
            let name = std::path::Path::new(raw_name).file_name().and_then(|n| n.to_str()).unwrap_or("glovesky-auto.json");
            let json_text = value.get("json").and_then(Value::as_str).unwrap_or("{}");
            let keep = value.get("keep").and_then(Value::as_u64).unwrap_or(7) as usize;
            let result = if folder.is_empty() {
                json!({"ok": false, "kind": "backup", "error": "no_folder", "manual": manual})
            } else {
                let dir = PathBuf::from(folder);
                let write = std::fs::create_dir_all(&dir)
                    .and_then(|_| {
                        let tmp = dir.join(format!(".{name}.tmp"));
                        std::fs::write(&tmp, json_text.as_bytes())?;
                        std::fs::rename(&tmp, dir.join(name))
                    });
                match write {
                    Ok(()) => {
                        rotate_auto_backups(&dir, keep);
                        let at = SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_millis() as u64).unwrap_or(0);
                        json!({"ok": true, "kind": "backup", "at": at, "name": name, "manual": manual})
                    }
                    Err(_) => json!({"ok": false, "kind": "backup", "error": "write_failed", "manual": manual}),
                }
            };
            let payload = result.to_string();
            let script = format!("window.__gloveskyBackupResult && window.__gloveskyBackupResult({payload});");
            let _ = webview.evaluate_script(&script);
        }
        Some("copy") => {
            let text = value.get("text").and_then(Value::as_str).unwrap_or("");
            if let Ok(mut child) = Command::new("/usr/bin/pbcopy").stdin(Stdio::piped()).spawn() {
                use std::io::Write;
                if let Some(mut stdin) = child.stdin.take() {
                    let _ = stdin.write_all(text.as_bytes());
                }
                let _ = child.wait();
            }
        }
        Some("import") => {
            let mode = value.get("mode").and_then(Value::as_str).unwrap_or("backup");
            if let Some(path) = rfd::FileDialog::new()
                .add_filter("Backup or CSV (Drivvo, Fuelio)", &["json", "csv", "txt"])
                .pick_file()
            {
                if let Ok(text) = std::fs::read_to_string(&path) {
                    let mode_arg = serde_json::to_string(mode).unwrap_or_else(|_| "\"backup\"".to_string());
                    let text_arg = serde_json::to_string(&text).unwrap_or_else(|_| "\"\"".to_string());
                    let script = format!(
                        "window.__gloveskyImport && window.__gloveskyImport({text_arg}, {mode_arg});"
                    );
                    let _ = webview.evaluate_script(&script);
                }
            }
        }
        _ => {}
    }
}

fn build_menu() -> Menu {
    let menu = Menu::new();

    let app_menu = Submenu::with_items(
        "Glovesky",
        true,
        &[
            &PredefinedMenuItem::about(Some("About Glovesky"), None),
            &PredefinedMenuItem::separator(),
            &PredefinedMenuItem::hide(Some("Hide Glovesky")),
            &PredefinedMenuItem::hide_others(Some("Hide Others")),
            &PredefinedMenuItem::show_all(Some("Show All")),
            &PredefinedMenuItem::separator(),
            &PredefinedMenuItem::quit(Some("Quit Glovesky")),
        ],
    );
    if let Ok(app_menu) = app_menu {
        let _ = menu.append(&app_menu);
    }

    let edit_menu = Submenu::with_items(
        "Edit",
        true,
        &[
            &PredefinedMenuItem::undo(Some("Undo")),
            &PredefinedMenuItem::redo(Some("Redo")),
            &PredefinedMenuItem::separator(),
            &PredefinedMenuItem::cut(Some("Cut")),
            &PredefinedMenuItem::copy(Some("Copy")),
            &PredefinedMenuItem::paste(Some("Paste")),
            &PredefinedMenuItem::select_all(Some("Select All")),
        ],
    );
    if let Ok(edit_menu) = edit_menu {
        let _ = menu.append(&edit_menu);
    }

    let reload = MenuItem::with_id(
        "reload",
        "Reload",
        true,
        Some(Accelerator::new(Modifiers::META, Code::KeyR)),
    );
    let view_menu = Submenu::with_items("View", true, &[&reload]);
    if let Ok(view_menu) = view_menu {
        let _ = menu.append(&view_menu);
    }

    let window_menu = Submenu::with_items(
        "Window",
        true,
        &[
            &PredefinedMenuItem::minimize(Some("Minimize")),
            &PredefinedMenuItem::fullscreen(Some("Zoom")),
            &PredefinedMenuItem::close_window(Some("Close")),
        ],
    );
    if let Ok(window_menu) = window_menu {
        let _ = menu.append(&window_menu);
    }

    menu
}
