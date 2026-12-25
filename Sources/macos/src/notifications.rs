// Best-effort local notifications for date-based reminders: a heads-up 7 days
// before and one on the due date at 09:00. Odometer reminders surface in-app only.

use chrono::{Datelike, Days, Local, NaiveDate};
use objc2::runtime::Bool;
use objc2_foundation::{NSBundle, NSDateComponents, NSError, NSString};
use objc2_user_notifications::{
    UNAuthorizationOptions, UNCalendarNotificationTrigger, UNMutableNotificationContent,
    UNNotificationRequest, UNNotificationSound, UNUserNotificationCenter,
};
use serde_json::Value;
use std::sync::atomic::{AtomicBool, Ordering};

static ASKED: AtomicBool = AtomicBool::new(false);
static AUTHORIZED: AtomicBool = AtomicBool::new(false);

pub fn reschedule(records: Vec<Value>) {
    // Running outside an .app bundle (e.g. `cargo run`) has no bundle id; the
    // notification centre needs one, so skip quietly like the Swift version did.
    if NSBundle::mainBundle().bundleIdentifier().is_none() {
        return;
    }
    let center = UNUserNotificationCenter::currentNotificationCenter();
    if ASKED.load(Ordering::SeqCst) {
        if AUTHORIZED.load(Ordering::SeqCst) {
            apply(&center, &records);
        }
        return;
    }
    ASKED.store(true, Ordering::SeqCst);
    let completion = block2::RcBlock::new(move |granted: Bool, _error: *mut NSError| {
        if granted.as_bool() {
            AUTHORIZED.store(true, Ordering::SeqCst);
            let center = UNUserNotificationCenter::currentNotificationCenter();
            apply(&center, &records);
        }
    });
    center.requestAuthorizationWithOptions_completionHandler(
        UNAuthorizationOptions::Alert | UNAuthorizationOptions::Sound,
        &completion,
    );
}

fn apply(center: &UNUserNotificationCenter, records: &[Value]) {
    center.removeAllPendingNotificationRequests();
    let now = Local::now().naive_local();

    for record in records {
        if record.get("type").and_then(Value::as_str) != Some("reminder") {
            continue;
        }
        if record.get("deleted").and_then(Value::as_bool) == Some(true) {
            continue;
        }
        if record.get("active").and_then(Value::as_bool) == Some(false) {
            continue;
        }
        let id = match record.get("id").and_then(Value::as_str) {
            Some(id) if !id.is_empty() => id,
            _ => continue,
        };
        let due_str = match record.get("dueDate").and_then(Value::as_str) {
            Some(s) if s.len() >= 10 => s,
            _ => continue,
        };
        let due_date = match NaiveDate::parse_from_str(&due_str[..10], "%Y-%m-%d") {
            Ok(date) => date,
            Err(_) => continue,
        };
        let title = record.get("title").and_then(Value::as_str).unwrap_or("Reminder");
        let kind = record.get("kind").and_then(Value::as_str).unwrap_or("");

        let Some(due_fire) = due_date.and_hms_opt(9, 0, 0) else { continue; };
        if due_fire > now {
            let body = if kind.is_empty() {
                "Open Glovesky to mark it done.".to_string()
            } else {
                format!("{kind} · mark it done in Glovesky.")
            };
            add(
                center,
                &format!("due-{id}"),
                due_date,
                &format!("{title} is due today"),
                &body,
            );
        }

        if let Some(early_date) = due_date.checked_sub_days(Days::new(7)) {
            if let Some(early_fire) = early_date.and_hms_opt(9, 0, 0) {
                if early_fire > now && early_fire < due_fire {
                    add(
                        center,
                        &format!("early-{id}"),
                        early_date,
                        &format!("{title} is due in 7 days"),
                        &due_str[..10],
                    );
                }
            }
        }
    }
}

fn add(center: &UNUserNotificationCenter, id: &str, date: NaiveDate, title: &str, body: &str) {
    let content = UNMutableNotificationContent::new();
    content.setTitle(&NSString::from_str(title));
    content.setBody(&NSString::from_str(body));
    content.setSound(Some(&UNNotificationSound::defaultSound()));

    let components = NSDateComponents::new();
    components.setYear(date.year() as isize);
    components.setMonth(date.month() as isize);
    components.setDay(date.day() as isize);
    components.setHour(9);
    components.setMinute(0);

    let trigger =
        UNCalendarNotificationTrigger::triggerWithDateMatchingComponents_repeats(&components, false);
    let request = UNNotificationRequest::requestWithIdentifier_content_trigger(
        &NSString::from_str(id),
        &content,
        Some(&trigger),
    );
    center.addNotificationRequest_withCompletionHandler(&request, None);
}
