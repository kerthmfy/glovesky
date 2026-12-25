// Disk-backed record store for the Mac hub.
//
// Records are opaque JSON objects keyed by `id`. Merging is last-write-wins on
// `updatedAt`, with ties broken by `origin` — the same rule as mergeRecords()
// in web/core.js, so the phone and the Mac always agree on the winner.

use serde_json::{Map, Value};
use std::collections::HashMap;
use std::fs;
use std::io::Read;
use std::path::{Path, PathBuf};
use std::sync::Mutex;

pub struct Store {
    file: PathBuf,
    doc: Mutex<Map<String, Value>>,
}

impl Store {
    pub fn open(data_dir: &Path) -> Store {
        let _ = fs::create_dir_all(data_dir);
        let file = data_dir.join("data.json");
        let mut doc = fs::read(&file)
            .ok()
            .and_then(|bytes| serde_json::from_slice::<Value>(&bytes).ok())
            .and_then(|value| match value {
                Value::Object(map) => Some(map),
                _ => None,
            })
            .unwrap_or_default();
        normalize(&mut doc);
        let store = Store { file, doc: Mutex::new(doc) };
        store.save();
        store
    }

    pub fn data_path(&self) -> String {
        self.file.to_string_lossy().into_owned()
    }

    pub fn pair_code(&self) -> String {
        let doc = self.doc.lock().unwrap();
        doc.get("pairCode").and_then(Value::as_str).unwrap_or("").to_string()
    }

    pub fn device_id(&self) -> String {
        let doc = self.doc.lock().unwrap();
        doc.get("deviceId").and_then(Value::as_str).unwrap_or("").to_string()
    }

    pub fn records(&self) -> Vec<Value> {
        let doc = self.doc.lock().unwrap();
        doc.get("records").and_then(Value::as_array).cloned().unwrap_or_default()
    }

    pub fn prefs(&self) -> Map<String, Value> {
        let doc = self.doc.lock().unwrap();
        doc.get("prefs").and_then(Value::as_object).cloned().unwrap_or_default()
    }

    pub fn set_prefs(&self, incoming: &Map<String, Value>) {
        let mut doc = self.doc.lock().unwrap();
        let prefs = doc
            .entry("prefs".to_string())
            .or_insert_with(|| Value::Object(Map::new()));
        if let Some(obj) = prefs.as_object_mut() {
            for (key, value) in incoming {
                if !value.is_null() {
                    obj.insert(key.clone(), value.clone());
                }
            }
        }
        save_locked(&self.file, &doc);
    }

    /// Merge incoming records and return the full merged set.
    pub fn merge(&self, incoming: Vec<Value>) -> Vec<Value> {
        let mut doc = self.doc.lock().unwrap();
        let mut recs: Vec<Value> = doc
            .get("records")
            .and_then(Value::as_array)
            .cloned()
            .unwrap_or_default();

        let mut index: HashMap<String, usize> = HashMap::new();
        for (i, rec) in recs.iter().enumerate() {
            if let Some(id) = rec.get("id").and_then(Value::as_str) {
                index.insert(id.to_string(), i);
            }
        }

        let mut changed = false;
        for raw in incoming {
            let id = match raw.get("id").and_then(Value::as_str) {
                Some(id) if !id.is_empty() => id.to_string(),
                _ => continue,
            };
            match index.get(&id).copied() {
                Some(i) => {
                    if version_wins(&raw, &recs[i]) {
                        recs[i] = raw;
                        changed = true;
                    }
                }
                None => {
                    index.insert(id, recs.len());
                    recs.push(raw);
                    changed = true;
                }
            }
        }

        if changed {
            doc.insert("records".to_string(), Value::Array(recs.clone()));
            save_locked(&self.file, &doc);
        }
        recs
    }

    fn save(&self) {
        let doc = self.doc.lock().unwrap();
        save_locked(&self.file, &doc);
    }
}

fn save_locked(file: &Path, doc: &Map<String, Value>) {
    let Ok(bytes) = serde_json::to_vec(&Value::Object(doc.clone())) else { return; };
    let tmp = file.with_extension("json.tmp");
    if fs::write(&tmp, &bytes).is_ok() {
        let _ = fs::rename(&tmp, file);
    }
}

fn normalize(doc: &mut Map<String, Value>) {
    doc.insert("schema".to_string(), Value::from(1));

    let recs: Vec<Value> = doc
        .get("records")
        .and_then(Value::as_array)
        .cloned()
        .unwrap_or_default()
        .into_iter()
        .filter(Value::is_object)
        .collect();
    doc.insert("records".to_string(), Value::Array(recs));

    let valid_code = doc
        .get("pairCode")
        .and_then(Value::as_str)
        .map(|c| c.len() == 6 && c.chars().all(|ch| ch.is_ascii_digit()))
        .unwrap_or(false);
    if !valid_code {
        doc.insert("pairCode".to_string(), Value::String(random_pair_code()));
    }

    let valid_device = doc
        .get("deviceId")
        .and_then(Value::as_str)
        .map(|s| !s.is_empty())
        .unwrap_or(false);
    if !valid_device {
        doc.insert("deviceId".to_string(), Value::String(format!("mac-{}", uuid_v4())));
    }

    if !doc.get("prefs").map(Value::is_object).unwrap_or(false) {
        doc.insert("prefs".to_string(), Value::Object(Map::new()));
    }
}

fn number(value: Option<&Value>) -> f64 {
    match value {
        Some(Value::Number(n)) => n.as_f64().unwrap_or(0.0),
        Some(Value::String(s)) => s.parse().unwrap_or(0.0),
        _ => 0.0,
    }
}

fn version_wins(a: &Value, b: &Value) -> bool {
    let au = number(a.get("updatedAt"));
    let bu = number(b.get("updatedAt"));
    if au != bu {
        return au > bu;
    }
    let ao = a.get("origin").and_then(Value::as_str).unwrap_or("");
    let bo = b.get("origin").and_then(Value::as_str).unwrap_or("");
    ao > bo
}

fn random_bytes() -> [u8; 16] {
    let mut buf = [0u8; 16];
    if let Ok(mut f) = fs::File::open("/dev/urandom") {
        if f.read_exact(&mut buf).is_ok() {
            return buf;
        }
    }
    // Fallback: hash the clock so a record id / pairing code still exists.
    let nanos = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_nanos())
        .unwrap_or(0);
    let mut x = (nanos as u64) ^ 0x9E37_79B9_7F4A_7C15;
    for byte in buf.iter_mut() {
        x ^= x << 13;
        x ^= x >> 7;
        x ^= x << 17;
        *byte = x as u8;
    }
    buf
}

fn random_pair_code() -> String {
    let b = random_bytes();
    let n = u32::from_le_bytes([b[0], b[1], b[2], b[3]]) % 1_000_000;
    format!("{:06}", n)
}

fn uuid_v4() -> String {
    let mut b = random_bytes();
    b[6] = (b[6] & 0x0f) | 0x40;
    b[8] = (b[8] & 0x3f) | 0x80;
    format!(
        "{:02x}{:02x}{:02x}{:02x}-{:02x}{:02x}-{:02x}{:02x}-{:02x}{:02x}-{:02x}{:02x}{:02x}{:02x}{:02x}{:02x}",
        b[0], b[1], b[2], b[3], b[4], b[5], b[6], b[7], b[8], b[9], b[10], b[11], b[12], b[13], b[14], b[15]
    )
}
