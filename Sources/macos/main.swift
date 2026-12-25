import Foundation
import AppKit

func argValue(_ name: String, _ args: [String]) -> String? {
    if let i = args.firstIndex(of: name), i + 1 < args.count { return args[i + 1] }
    return nil
}

let args = CommandLine.arguments
let env = ProcessInfo.processInfo.environment
let serverOnly = args.contains("--server-only")

let requestedPort = UInt16(argValue("--port", args) ?? env["GLOVESKY_PORT"] ?? "") ?? 47800

let dataDir: URL
if let d = argValue("--data-dir", args) ?? env["GLOVESKY_DATA_DIR"], !d.isEmpty {
    dataDir = URL(fileURLWithPath: (d as NSString).expandingTildeInPath, isDirectory: true)
} else {
    let base = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask).first
        ?? URL(fileURLWithPath: NSHomeDirectory()).appendingPathComponent("Library/Application Support")
    let fresh = base.appendingPathComponent("Glovesky", isDirectory: true)
    let legacy = base.appendingPathComponent("DrivvoPersonal", isDirectory: true)
    let legacyData = legacy.appendingPathComponent("data.json")
    // Keep using a pre-rename data folder when it already holds records.
    dataDir = (FileManager.default.fileExists(atPath: legacyData.path) && !FileManager.default.fileExists(atPath: fresh.path)) ? legacy : fresh
}

var resolvedWeb: URL?
if let w = argValue("--web-dir", args) ?? env["GLOVESKY_WEB_DIR"], !w.isEmpty {
    resolvedWeb = URL(fileURLWithPath: (w as NSString).expandingTildeInPath, isDirectory: true)
} else if let res = Bundle.main.resourceURL {
    let cand = res.appendingPathComponent("web", isDirectory: true)
    if FileManager.default.fileExists(atPath: cand.appendingPathComponent("index.html").path) { resolvedWeb = cand }
}
if resolvedWeb == nil {
    let cand = URL(fileURLWithPath: FileManager.default.currentDirectoryPath).appendingPathComponent("web", isDirectory: true)
    if FileManager.default.fileExists(atPath: cand.appendingPathComponent("index.html").path) { resolvedWeb = cand }
}
guard let webDir = resolvedWeb else {
    FileHandle.standardError.write(Data("glovesky: web assets not found (pass --web-dir)\n".utf8))
    exit(2)
}

let store = Store(dataDir: dataDir)
let onChanged: (() -> Void)? = serverOnly ? nil : {
    Notifications.reschedule(records: store.records())
}
let router = Router(store: store, webDir: webDir, port: requestedPort, onRecordsChanged: onChanged)

guard let server = HTTPServer.start(preferredPort: requestedPort, handler: router.handle) else {
    FileHandle.standardError.write(Data("glovesky: could not open a port near \(requestedPort)\n".utf8))
    exit(1)
}
router.port = server.port

if serverOnly {
    print("Glovesky server on http://127.0.0.1:\(server.port) (data: \(store.fileURL.path))")
    fflush(stdout)
    RunLoop.main.run()
} else {
    let app = NSApplication.shared
    app.setActivationPolicy(.regular)
    let delegate = AppDelegate(url: URL(string: "http://127.0.0.1:\(server.port)/")!, store: store)
    app.delegate = delegate
    app.run()
}
