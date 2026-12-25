import Foundation
import Darwin

// LAN IPv4 addresses of this Mac, for showing the Android pairing address.
enum NetInfo {
    static func lanIPv4Addresses() -> [String] {
        var found: [(name: String, ip: String)] = []
        var ifaddr: UnsafeMutablePointer<ifaddrs>?
        guard getifaddrs(&ifaddr) == 0, let first = ifaddr else { return [] }
        var ptr: UnsafeMutablePointer<ifaddrs>? = first
        while let cur = ptr {
            defer { ptr = cur.pointee.ifa_next }
            let flags = Int32(cur.pointee.ifa_flags)
            guard (flags & IFF_UP) != 0, (flags & IFF_LOOPBACK) == 0 else { continue }
            guard let addr = cur.pointee.ifa_addr, addr.pointee.sa_family == UInt8(AF_INET) else { continue }
            var host = [CChar](repeating: 0, count: Int(NI_MAXHOST))
            if getnameinfo(addr, socklen_t(addr.pointee.sa_len), &host, socklen_t(host.count), nil, 0, NI_NUMERICHOST) == 0 {
                let ip = String(cString: host)
                let name = String(cString: cur.pointee.ifa_name)
                if ip.hasPrefix("169.254.") { continue }
                found.append((name: name, ip: ip))
            }
        }
        freeifaddrs(ifaddr)
        found.sort { a, b in
            let ap = a.name.hasPrefix("en") ? 0 : 1
            let bp = b.name.hasPrefix("en") ? 0 : 1
            return ap == bp ? a.name < b.name : ap < bp
        }
        var seen = Set<String>()
        return found.compactMap { seen.insert($0.ip).inserted ? $0.ip : nil }
    }
}
