// LAN IPv4 addresses of this Mac, for showing the Android pairing address.

use std::ffi::CStr;

pub fn lan_ipv4_addresses() -> Vec<String> {
    let mut found: Vec<(String, String)> = Vec::new();

    unsafe {
        let mut ifaddr: *mut libc::ifaddrs = std::ptr::null_mut();
        if libc::getifaddrs(&mut ifaddr) != 0 || ifaddr.is_null() {
            return Vec::new();
        }
        let mut cursor = ifaddr;
        while !cursor.is_null() {
            let ifa = &*cursor;
            let flags = ifa.ifa_flags as i32;
            let up = (flags & libc::IFF_UP) != 0;
            let loopback = (flags & libc::IFF_LOOPBACK) != 0;
            if up && !loopback && !ifa.ifa_addr.is_null() {
                let family = (*ifa.ifa_addr).sa_family as i32;
                if family == libc::AF_INET {
                    let mut host = [0i8; 1025];
                    let rc = libc::getnameinfo(
                        ifa.ifa_addr,
                        (*ifa.ifa_addr).sa_len as u32,
                        host.as_mut_ptr(),
                        host.len() as u32,
                        std::ptr::null_mut(),
                        0,
                        libc::NI_NUMERICHOST,
                    );
                    if rc == 0 {
                        let ip = CStr::from_ptr(host.as_ptr()).to_string_lossy().into_owned();
                        let name = CStr::from_ptr(ifa.ifa_name).to_string_lossy().into_owned();
                        if !ip.starts_with("169.254.") {
                            found.push((name, ip));
                        }
                    }
                }
            }
            cursor = ifa.ifa_next;
        }
        libc::freeifaddrs(ifaddr);
    }

    // Prefer Wi-Fi / Ethernet (en*) interfaces, then sort by name.
    found.sort_by(|a, b| {
        let ap = if a.0.starts_with("en") { 0 } else { 1 };
        let bp = if b.0.starts_with("en") { 0 } else { 1 };
        ap.cmp(&bp).then_with(|| a.0.cmp(&b.0))
    });

    let mut seen = std::collections::HashSet::new();
    found
        .into_iter()
        .filter_map(|(_, ip)| if seen.insert(ip.clone()) { Some(ip) } else { None })
        .collect()
}

/// This Mac's display name for the phone's "pair with" hint.
#[allow(deprecated)] // NSHost.localizedName is the same API the Swift app used
pub fn device_name() -> String {
    // Prefer the friendly name ("Kerth’s MacBook Pro"), falling back to the hostname.
    if let Some(name) = objc2_foundation::NSHost::currentHost().localizedName() {
        let friendly = name.to_string();
        if !friendly.is_empty() {
            return friendly;
        }
    }
    let host = objc2_foundation::NSProcessInfo::processInfo().hostName().to_string();
    let trimmed = host.trim_end_matches(".local").to_string();
    if trimmed.is_empty() { "Mac".to_string() } else { trimmed }
}
