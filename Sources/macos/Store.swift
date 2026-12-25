import Foundation

// Disk-backed record store for the Mac hub. Records are opaque JSON objects
// keyed by `id`; merging is last-write-wins on `updatedAt`, ties broken by `origin`
// (same rule as web/core.js mergeRecords).
final class Store {
    static let schema = 1

    let fileURL: URL
    private let lock = NSLock()
    private var doc: [String: Any] = [:]

    init(dataDir: URL) {
        try? FileManager.default.createDirectory(at: dataDir, withIntermediateDirectories: true)
        self.fileURL = dataDir.appendingPathComponent("data.json")
        load()
    }

    private func load() {
        if let data = try? Data(contentsOf: fileURL),
           let obj = try? JSONSerialization.jsonObject(with: data),
           let dict = obj as? [String: Any] {
            doc = dict
        }
        normalizeLocked()
    }

    private func normalizeLocked() {
        doc["schema"] = Store.schema
        let recs = (doc["records"] as? [Any])?.compactMap { $0 as? [String: Any] } ?? []
        doc["records"] = recs
        if let code = doc["pairCode"] as? String, code.count == 6, code.allSatisfy({ $0.isNumber }) {
            // keep
        } else {
            doc["pairCode"] = Store.randomPairCode()
        }
        if let dev = doc["deviceId"] as? String, !dev.isEmpty {
            // keep
        } else {
            doc["deviceId"] = "mac-" + UUID().uuidString.lowercased()
        }
        if !(doc["prefs"] is [String: Any]) { doc["prefs"] = [String: Any]() }
        saveLocked()
    }

    private func saveLocked() {
        guard let data = try? JSONSerialization.data(withJSONObject: doc, options: []) else { return }
        try? data.write(to: fileURL, options: .atomic)
    }

    static func randomPairCode() -> String {
        String(format: "%06d", Int.random(in: 0...999999))
    }

    static func number(_ v: Any?) -> Double {
        if let n = v as? NSNumber { return n.doubleValue }
        if let s = v as? String, let d = Double(s) { return d }
        return 0
    }

    static func versionWins(_ a: [String: Any], _ b: [String: Any]) -> Bool {
        let au = number(a["updatedAt"]), bu = number(b["updatedAt"])
        if au != bu { return au > bu }
        let ao = (a["origin"] as? String) ?? ""
        let bo = (b["origin"] as? String) ?? ""
        return ao > bo
    }

    var pairCode: String {
        lock.lock(); defer { lock.unlock() }
        return (doc["pairCode"] as? String) ?? ""
    }

    var deviceId: String {
        lock.lock(); defer { lock.unlock() }
        return (doc["deviceId"] as? String) ?? ""
    }

    func records() -> [[String: Any]] {
        lock.lock(); defer { lock.unlock() }
        return (doc["records"] as? [Any])?.compactMap { $0 as? [String: Any] } ?? []
    }

    func prefs() -> [String: Any] {
        lock.lock(); defer { lock.unlock() }
        return (doc["prefs"] as? [String: Any]) ?? [:]
    }

    func setPrefs(_ incoming: [String: Any]) {
        lock.lock(); defer { lock.unlock() }
        var p = (doc["prefs"] as? [String: Any]) ?? [:]
        for (k, v) in incoming where !(v is NSNull) { p[k] = v }
        doc["prefs"] = p
        saveLocked()
    }

    // Merge incoming records; returns the full merged record set.
    func merge(_ incoming: [[String: Any]]) -> [[String: Any]] {
        lock.lock(); defer { lock.unlock() }
        var recs = (doc["records"] as? [Any])?.compactMap { $0 as? [String: Any] } ?? []
        var index = [String: Int]()
        for (i, r) in recs.enumerated() {
            if let id = r["id"] as? String { index[id] = i }
        }
        var changed = false
        for raw in incoming {
            guard let id = raw["id"] as? String, !id.isEmpty else { continue }
            if let i = index[id] {
                if Store.versionWins(raw, recs[i]) {
                    recs[i] = raw
                    changed = true
                }
            } else {
                index[id] = recs.count
                recs.append(raw)
                changed = true
            }
        }
        if changed {
            doc["records"] = recs
            saveLocked()
        }
        return recs
    }
}
