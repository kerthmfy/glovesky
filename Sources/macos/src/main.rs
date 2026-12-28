// Glovesky — Mac hub entry point.
//
//   glovesky                       app window + embedded sync hub
//   glovesky --server-only         headless hub (tests / leave it running)
//   --port N   --data-dir PATH   --web-dir PATH
//
// Env fallbacks: GLOVESKY_PORT, GLOVESKY_DATA_DIR, GLOVESKY_WEB_DIR.

mod app;
mod crypto;
mod glass;
mod net;
mod notifications;
mod server;
mod store;

use std::path::PathBuf;
use std::sync::Arc;
use store::Store;

fn arg_value(args: &[String], name: &str) -> Option<String> {
    let i = args.iter().position(|a| a == name)?;
    args.get(i + 1).cloned()
}

fn expand_tilde(path: &str) -> PathBuf {
    if let Some(rest) = path.strip_prefix("~/") {
        if let Ok(home) = std::env::var("HOME") {
            return PathBuf::from(home).join(rest);
        }
    }
    PathBuf::from(path)
}

fn default_data_dir() -> PathBuf {
    let base = std::env::var("HOME")
        .map(|home| PathBuf::from(home).join("Library/Application Support"))
        .unwrap_or_else(|_| PathBuf::from("."));
    let fresh = base.join("Glovesky");
    let legacy = base.join("DrivvoPersonal");
    // Keep using the pre-rename folder if it already holds records.
    if legacy.join("data.json").exists() && !fresh.exists() {
        legacy
    } else {
        fresh
    }
}

fn find_web_dir(args: &[String], env_web: Option<String>) -> Option<PathBuf> {
    if let Some(w) = arg_value(args, "--web-dir").or(env_web) {
        if !w.is_empty() {
            return Some(expand_tilde(&w));
        }
    }
    // App bundle: Contents/MacOS/Glovesky -> Contents/Resources/web
    if let Ok(exe) = std::env::current_exe() {
        if let Some(contents) = exe.parent().and_then(|p| p.parent()) {
            let candidate = contents.join("Resources/web");
            if candidate.join("index.html").exists() {
                return Some(candidate);
            }
        }
    }
    let cwd_web = PathBuf::from("web");
    if cwd_web.join("index.html").exists() {
        return Some(cwd_web);
    }
    None
}

fn main() {
    let args: Vec<String> = std::env::args().collect();
    let server_only = args.iter().any(|a| a == "--server-only");

    let preferred_port: u16 = arg_value(&args, "--port")
        .or_else(|| std::env::var("GLOVESKY_PORT").ok())
        .and_then(|s| s.parse().ok())
        .unwrap_or(47800);

    let data_dir = arg_value(&args, "--data-dir")
        .or_else(|| std::env::var("GLOVESKY_DATA_DIR").ok())
        .filter(|s| !s.is_empty())
        .map(|s| expand_tilde(&s))
        .unwrap_or_else(default_data_dir);

    let Some(web_dir) = find_web_dir(&args, std::env::var("GLOVESKY_WEB_DIR").ok()) else {
        eprintln!("glovesky: web assets not found (pass --web-dir)");
        std::process::exit(2);
    };

    let store = Arc::new(Store::open(&data_dir));

    if server_only {
        let Some(port) = server::start(preferred_port, store.clone(), web_dir, None) else {
            eprintln!("glovesky: could not open a port near {preferred_port}");
            std::process::exit(1);
        };
        println!(
            "Glovesky server on http://127.0.0.1:{port} (data: {})",
            store.data_path()
        );
        // Keep the headless hub alive until the process is stopped.
        loop {
            std::thread::park();
        }
    }

    if let Err(err) = app::run(store, web_dir, preferred_port) {
        eprintln!("glovesky: {err}");
        std::process::exit(1);
    }
}
