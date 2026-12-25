import Foundation

final class Router {
    private let store: Store
    private let webDir: URL
    private let onRecordsChanged: (() -> Void)?
    var port: UInt16

    init(store: Store, webDir: URL, port: UInt16, onRecordsChanged: (() -> Void)?) {
        self.store = store
        self.webDir = webDir
        self.port = port
        self.onRecordsChanged = onRecordsChanged
    }

    func handle(_ req: HTTPRequest) -> HTTPResponse {
        let path = req.path
        if path.hasPrefix("/api/") { return handleAPI(req) }
        guard req.method == "GET" || req.method == "HEAD" else { return .error(405, "method_not_allowed") }
        guard req.isLoopback else { return .error(403, "loopback_only") }
        return serveStatic(path)
    }

    private func handleAPI(_ req: HTTPRequest) -> HTTPResponse {
        switch req.path {
        case "/api/v1/ping":
            guard req.method == "GET" else { return .error(405, "method_not_allowed") }
            return .json(200, [
                "ok": true,
                "app": "Glovesky",
                "protocol": 1,
                "needsCode": true,
                "deviceName": Host.current().localizedName ?? "Mac"
            ])

        case "/api/v1/sync":
            guard req.method == "POST" else { return .error(405, "method_not_allowed") }
            guard let body = req.jsonBody() else { return .error(400, "bad_json") }
            let code = (body["code"] as? String) ?? req.headers["x-pair-code"] ?? req.query["code"] ?? ""
            guard code == store.pairCode else { return .error(401, "wrong_pair_code") }
            let incoming = parseRecords(body["records"])
            let merged = store.merge(incoming)
            onRecordsChanged?()
            return .json(200, [
                "ok": true,
                "protocol": 1,
                "serverTime": Int(Date().timeIntervalSince1970 * 1000),
                "deviceId": store.deviceId,
                "records": merged
            ])

        case "/api/v1/ui-state":
            guard req.isLoopback else { return .error(403, "loopback_only") }
            guard req.method == "GET" else { return .error(405, "method_not_allowed") }
            return .json(200, [
                "ok": true,
                "records": store.records(),
                "prefs": store.prefs(),
                "meta": [
                    "pairCode": store.pairCode,
                    "deviceId": store.deviceId,
                    "port": Int(port),
                    "addresses": NetInfo.lanIPv4Addresses(),
                    "deviceName": Host.current().localizedName ?? "Mac",
                    "version": "1.0",
                    "dataPath": store.fileURL.path
                ]
            ])

        case "/api/v1/ui-sync":
            guard req.isLoopback else { return .error(403, "loopback_only") }
            guard req.method == "POST" else { return .error(405, "method_not_allowed") }
            guard let body = req.jsonBody() else { return .error(400, "bad_json") }
            let incoming = parseRecords(body["records"])
            let merged = store.merge(incoming)
            onRecordsChanged?()
            return .json(200, ["ok": true, "records": merged])

        case "/api/v1/ui-prefs":
            guard req.isLoopback else { return .error(403, "loopback_only") }
            guard req.method == "POST" else { return .error(405, "method_not_allowed") }
            guard let body = req.jsonBody() else { return .error(400, "bad_json") }
            if let prefs = body["prefs"] as? [String: Any] { store.setPrefs(prefs) }
            return .json(200, ["ok": true, "prefs": store.prefs()])

        default:
            return .error(404, "not_found")
        }
    }

    private func parseRecords(_ raw: Any?) -> [[String: Any]] {
        guard let arr = raw as? [Any] else { return [] }
        return arr.compactMap { $0 as? [String: Any] }
    }

    private func serveStatic(_ rawPath: String) -> HTTPResponse {
        var rel = rawPath.hasPrefix("/") ? String(rawPath.dropFirst()) : rawPath
        if rel.isEmpty { rel = "index.html" }
        if rel.contains("..") || rel.contains("\\") || rel.contains("\0") { return .error(404, "not_found") }
        let base = webDir.standardizedFileURL.path
        let target = webDir.appendingPathComponent(rel).standardizedFileURL
        guard target.path == base || target.path.hasPrefix(base + "/") else { return .error(404, "not_found") }
        guard let data = try? Data(contentsOf: target) else { return .error(404, "not_found") }
        return .data(200, data, contentType: Router.mime(for: target.pathExtension.lowercased()))
    }

    static func mime(for ext: String) -> String {
        switch ext {
        case "html": return "text/html; charset=utf-8"
        case "js": return "application/javascript; charset=utf-8"
        case "css": return "text/css; charset=utf-8"
        case "json": return "application/json; charset=utf-8"
        case "svg": return "image/svg+xml"
        case "png": return "image/png"
        case "jpg", "jpeg": return "image/jpeg"
        case "ico": return "image/x-icon"
        case "webmanifest": return "application/manifest+json"
        default: return "application/octet-stream"
        }
    }
}
