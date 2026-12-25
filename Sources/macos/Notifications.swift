import Foundation
import AppKit
import UserNotifications

// Best-effort local notifications for date-based reminders: a heads-up 7 days before
// and one on the due date at 09:00. Odometer reminders surface in-app only.
enum Notifications {
    private static var authorized = false
    private static var asked = false
    private static let queue = DispatchQueue(label: "glovesky.notify")

    static func reschedule(records: [[String: Any]]) {
        if Bundle.main.bundleIdentifier == nil { return }
        let center = UNUserNotificationCenter.current()
        if asked {
            if authorized { queue.async { apply(center, records) } }
            return
        }
        asked = true
        center.requestAuthorization(options: [.alert, .sound]) { granted, _ in
            authorized = granted
            if granted { queue.async { apply(center, records) } }
        }
    }

    private static func apply(_ center: UNUserNotificationCenter, _ records: [[String: Any]]) {
        center.removeAllPendingNotificationRequests()
        let df = DateFormatter()
        df.locale = Locale(identifier: "en_US_POSIX")
        df.dateFormat = "yyyy-MM-dd"
        let cal = Calendar.current
        let now = Date()
        for r in records {
            guard (r["type"] as? String) == "reminder" else { continue }
            if (r["deleted"] as? Bool) == true { continue }
            if (r["active"] as? Bool) == false { continue }
            guard let id = r["id"] as? String,
                  let dueStr = r["dueDate"] as? String,
                  dueStr.count >= 10,
                  let due = df.date(from: String(dueStr.prefix(10))) else { continue }
            let title = (r["title"] as? String) ?? "Reminder"
            let kind = (r["kind"] as? String) ?? ""

            var dueComps = cal.dateComponents([.year, .month, .day], from: due)
            dueComps.hour = 9
            dueComps.minute = 0
            let dueFire = cal.date(from: dueComps)
            if let fire = dueFire, fire > now {
                add(center, id: "due-\(id)", comps: dueComps, title: "\(title) is due today", body: kind.isEmpty ? "Open Glovesky to mark it done." : "\(kind) · mark it done in Glovesky.")
            }
            if let earlyDay = cal.date(byAdding: .day, value: -7, to: due) {
                var earlyComps = cal.dateComponents([.year, .month, .day], from: earlyDay)
                earlyComps.hour = 9
                earlyComps.minute = 0
                if let fire = cal.date(from: earlyComps), fire > now, fire < (dueFire ?? due) {
                    add(center, id: "early-\(id)", comps: earlyComps, title: "\(title) is due in 7 days", body: dueStr.prefix(10).description)
                }
            }
        }
    }

    private static func add(_ center: UNUserNotificationCenter, id: String, comps: DateComponents, title: String, body: String) {
        let content = UNMutableNotificationContent()
        content.title = title
        content.body = body
        content.sound = .default
        let trigger = UNCalendarNotificationTrigger(dateMatching: comps, repeats: false)
        center.add(UNNotificationRequest(identifier: id, content: content, trigger: trigger), withCompletionHandler: nil)
    }
}
