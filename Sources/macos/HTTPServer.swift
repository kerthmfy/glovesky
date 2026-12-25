import Foundation
import Network

struct HTTPRequest {
    let method: String
    let path: String
    let query: [String: String]
    let headers: [String: String]
    let body: Data
    var isLoopback: Bool = false

    func jsonBody() -> [String: Any]? {
        guard !body.isEmpty,
              let obj = try? JSONSerialization.jsonObject(with: body) else { return nil }
        return obj as? [String: Any]
    }
}

struct HTTPResponse {
    var status: Int
    var headers: [String: String]
    var body: Data

    static func json(_ status: Int, _ object: Any) -> HTTPResponse {
        let data = (try? JSONSerialization.data(withJSONObject: object, options: [])) ?? Data("{}".utf8)
        return HTTPResponse(status: status, headers: ["Content-Type": "application/json; charset=utf-8"], body: data)
    }

    static func error(_ status: Int, _ message: String) -> HTTPResponse {
        .json(status, ["ok": false, "error": message])
    }

    static func data(_ status: Int, _ data: Data, contentType: String) -> HTTPResponse {
        HTTPResponse(status: status, headers: ["Content-Type": contentType], body: data)
    }
}

// Minimal HTTP/1.1 server on Network.framework: reads one request per connection,
// replies with `Connection: close`. Enough for the web UI assets and the JSON sync API.
final class HTTPServer {
    typealias Handler = (HTTPRequest) -> HTTPResponse

    private let listener: NWListener
    private let queue = DispatchQueue(label: "glovesky.http")
    private let handler: Handler
    let port: UInt16

    private init(port: UInt16, handler: @escaping Handler) throws {
        guard let nwPort = NWEndpoint.Port(rawValue: port) else {
            throw NSError(domain: "glovesky", code: 1, userInfo: [NSLocalizedDescriptionKey: "bad port"])
        }
        let params = NWParameters.tcp
        params.allowLocalEndpointReuse = true
        self.listener = try NWListener(using: params, on: nwPort)
        self.port = port
        self.handler = handler
    }

    static func start(preferredPort: UInt16, handler: @escaping Handler) -> HTTPServer? {
        for offset in 0..<20 {
            let port = UInt16((Int(preferredPort) + offset) % 65000)
            guard let srv = try? HTTPServer(port: port, handler: handler) else { continue }
            if srv.startAndWaitReady() { return srv }
            srv.stop()
        }
        return nil
    }

    private func startAndWaitReady(timeout: TimeInterval = 1.0) -> Bool {
        let sem = DispatchSemaphore(value: 0)
        let box = ReadyBox()
        listener.stateUpdateHandler = { state in
            switch state {
            case .ready:
                box.set(true)
                sem.signal()
            case .failed, .cancelled:
                box.set(false)
                sem.signal()
            default:
                break
            }
        }
        listener.newConnectionHandler = { [weak self] conn in
            self?.accept(conn)
        }
        listener.start(queue: queue)
        _ = sem.wait(timeout: .now() + timeout)
        return box.value
    }

    func stop() {
        listener.cancel()
    }

    private func accept(_ conn: NWConnection) {
        conn.start(queue: queue)
        receive(conn, Data())
    }

    private func receive(_ conn: NWConnection, _ buffer: Data) {
        conn.receive(minimumIncompleteLength: 1, maximumLength: 128 * 1024) { [weak self] data, _, isComplete, error in
            guard let self = self else { conn.cancel(); return }
            var buf = buffer
            if let data = data, !data.isEmpty { buf.append(data) }
            switch HTTPServer.parse(buf) {
            case .ok(var req):
                req.isLoopback = HTTPServer.isLoopback(conn.endpoint)
                let resp = self.handler(req)
                self.send(conn, resp)
            case .bad(let status, let message):
                self.send(conn, .error(status, message))
            case .incomplete:
                if buf.count > 16 * 1024 * 1024 {
                    self.send(conn, .error(413, "payload_too_large"))
                } else if isComplete || error != nil {
                    conn.cancel()
                } else {
                    self.receive(conn, buf)
                }
            }
        }
    }

    private func send(_ conn: NWConnection, _ resp: HTTPResponse) {
        var headers = resp.headers
        headers["Content-Length"] = String(resp.body.count)
        headers["Connection"] = "close"
        headers["Cache-Control"] = "no-store"
        var head = "HTTP/1.1 \(resp.status) \(HTTPServer.reason(resp.status))\r\n"
        for (k, v) in headers { head += "\(k): \(v)\r\n" }
        head += "\r\n"
        var out = Data(head.utf8)
        out.append(resp.body)
        conn.send(content: out, completion: .contentProcessed { _ in conn.cancel() })
    }

    static func isLoopback(_ endpoint: NWEndpoint) -> Bool {
        if case let .hostPort(host, _) = endpoint {
            let s = "\(host)"
            return s == "127.0.0.1" || s == "::1" || s == "localhost" || s.hasPrefix("::ffff:127.")
        }
        return false
    }

    enum ParseResult {
        case ok(HTTPRequest)
        case bad(Int, String)
        case incomplete
    }

    static func parse(_ data: Data) -> ParseResult {
        let sep = Data([13, 10, 13, 10])
        guard let headRange = data.range(of: sep) else { return .incomplete }
        let headData = data.subdata(in: 0..<headRange.lowerBound)
        guard let head = String(data: headData, encoding: .utf8) else { return .bad(400, "bad_request") }
        let lines = head.components(separatedBy: "\r\n")
        guard let requestLine = lines.first else { return .bad(400, "bad_request") }
        let parts = requestLine.split(separator: " ", omittingEmptySubsequences: true).map(String.init)
        guard parts.count >= 2 else { return .bad(400, "bad_request") }
        let method = parts[0].uppercased()
        let target = parts[1]

        var headers: [String: String] = [:]
        for line in lines.dropFirst() {
            if let idx = line.firstIndex(of: ":") {
                let k = line[..<idx].trimmingCharacters(in: .whitespaces).lowercased()
                let v = line[line.index(after: idx)...].trimmingCharacters(in: .whitespaces)
                headers[k] = v
            }
        }

        var path = target
        var query: [String: String] = [:]
        if let qIdx = target.firstIndex(of: "?") {
            path = String(target[..<qIdx])
            let q = String(target[target.index(after: qIdx)...])
            for pair in q.split(separator: "&") {
                let kv = pair.split(separator: "=", maxSplits: 1).map(String.init)
                if kv.count == 2 {
                    query[kv[0].removingPercentEncoding ?? kv[0]] = kv[1].removingPercentEncoding ?? kv[1]
                } else if kv.count == 1 {
                    query[kv[0].removingPercentEncoding ?? kv[0]] = ""
                }
            }
        }
        if let decoded = path.removingPercentEncoding { path = decoded }

        let contentLength = max(0, Int(headers["content-length"] ?? "0") ?? 0)
        if contentLength > 16 * 1024 * 1024 { return .bad(413, "payload_too_large") }
        let bodyStart = headRange.upperBound
        if data.count - bodyStart < contentLength { return .incomplete }
        let body = data.subdata(in: bodyStart..<(bodyStart + contentLength))
        return .ok(HTTPRequest(method: method, path: path, query: query, headers: headers, body: body))
    }

    static func reason(_ status: Int) -> String {
        switch status {
        case 200: return "OK"
        case 204: return "No Content"
        case 400: return "Bad Request"
        case 401: return "Unauthorized"
        case 403: return "Forbidden"
        case 404: return "Not Found"
        case 405: return "Method Not Allowed"
        case 413: return "Payload Too Large"
        case 500: return "Internal Server Error"
        default: return "Status"
        }
    }
}

private final class ReadyBox {
    private let lock = NSLock()
    private var ready = false
    func set(_ v: Bool) { lock.lock(); ready = v; lock.unlock() }
    var value: Bool { lock.lock(); defer { lock.unlock() }; return ready }
}
