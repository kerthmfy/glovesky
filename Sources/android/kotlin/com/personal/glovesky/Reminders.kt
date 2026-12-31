package com.personal.glovesky

import android.Manifest
import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.SharedPreferences
import android.content.pm.PackageManager
import android.graphics.drawable.Icon
import android.os.Build
import android.widget.Toast
import org.json.JSONArray
import java.util.Calendar

// On-device date reminders: one notification at 09:00 on the due date. The web
// layer hands over the active date reminders whenever the logbook changes; the
// alarms live in AlarmManager and are re-armed after a reboot. Nothing leaves
// the phone.
object ReminderScheduler {
    private const val PREFS = "glovesky_reminders"
    private const val KEY_LIST = "list"
    private const val KEY_IDS = "scheduled"
    const val CHANNEL_ID = "reminders"
    const val ACTION_REMINDER = "com.personal.glovesky.action.REMINDER"
    const val ACTION_SNOOZE = "com.personal.glovesky.action.SNOOZE"
    const val EXTRA_ID = "id"
    const val EXTRA_TITLE = "title"
    const val EXTRA_BODY = "body"
    // Extras read by MainActivity to hand a notification tap/action to the page.
    const val EXTRA_WEB_ACTION = "glovesky_action"
    const val WEB_OPEN = "open_reminders"
    const val WEB_DONE = "reminder_done"

    private data class Item(val id: String, val title: String, val body: String, val dueDate: String)

    // Returns true when at least one future alarm is armed.
    fun schedule(context: Context, json: String?): Boolean {
        val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val list = parse(json)
        prefs.edit().putString(KEY_LIST, json ?: "[]").commit()
        return apply(context, prefs, list)
    }

    fun rescheduleFromPrefs(context: Context) {
        val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        apply(context, prefs, parse(prefs.getString(KEY_LIST, "[]")))
    }

    private fun parse(json: String?): List<Item> {
        val out = ArrayList<Item>()
        try {
            val arr = JSONArray(json ?: "[]")
            for (i in 0 until arr.length()) {
                val o = arr.optJSONObject(i) ?: continue
                val id = o.optString("id", "").trim()
                val due = o.optString("dueDate", "").trim()
                if (id.isEmpty() || !Regex("^\\d{4}-\\d{2}-\\d{2}$").matches(due)) continue
                val title = o.optString("title", "").trim().ifEmpty { "Reminder" }
                val kind = o.optString("kind", "").trim()
                val vehicle = o.optString("vehicle", "").trim()
                val lead = listOf(kind, vehicle).filter { it.isNotEmpty() }.joinToString(" \u00b7 ")
                val body = if (lead.isEmpty()) "Due today" else "$lead \u00b7 due today"
                out.add(Item(id, title, body, due))
            }
        } catch (e: Exception) {
            // Malformed list: arm nothing and wait for the next save.
        }
        return out
    }

    private fun apply(context: Context, prefs: SharedPreferences, list: List<Item>): Boolean {
        val am = context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return false
        val prev = prefs.getStringSet(KEY_IDS, emptySet()) ?: emptySet()
        val now = System.currentTimeMillis()
        val next = HashSet<String>()
        for (id in prev) {
            if (list.none { it.id == id }) am.cancel(alarmIntent(context, id))
        }
        for (item in list) {
            val at = triggerAt(item.dueDate) ?: continue
            if (at <= now) continue
            next.add(item.id)
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, alarmIntent(context, item.id, item.title, item.body))
        }
        prefs.edit().putStringSet(KEY_IDS, next).apply()
        return next.isNotEmpty()
    }

    private fun alarmIntent(context: Context, id: String, title: String? = null, body: String? = null): PendingIntent {
        val intent = Intent(context, ReminderReceiver::class.java).apply {
            action = ACTION_REMINDER
            putExtra(EXTRA_ID, id)
            if (title != null) putExtra(EXTRA_TITLE, title)
            if (body != null) putExtra(EXTRA_BODY, body)
        }
        return PendingIntent.getBroadcast(
            context,
            id.hashCode(),
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
    }

    // 09:00 local time on the due date.
    private fun triggerAt(dueDate: String): Long? {
        return try {
            val p = dueDate.split("-")
            val cal = Calendar.getInstance()
            cal.set(Calendar.YEAR, p[0].toInt())
            cal.set(Calendar.MONTH, p[1].toInt() - 1)
            cal.set(Calendar.DAY_OF_MONTH, p[2].toInt())
            cal.set(Calendar.HOUR_OF_DAY, 9)
            cal.set(Calendar.MINUTE, 0)
            cal.set(Calendar.SECOND, 0)
            cal.set(Calendar.MILLISECOND, 0)
            cal.timeInMillis
        } catch (e: Exception) {
            null
        }
    }

    fun ensureChannel(context: Context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
        val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager ?: return
        if (nm.getNotificationChannel(CHANNEL_ID) != null) return
        val channel = NotificationChannel(CHANNEL_ID, "Reminders", NotificationManager.IMPORTANCE_DEFAULT)
        channel.description = "Due-date reminders from your logbook"
        nm.createNotificationChannel(channel)
    }

    fun notify(context: Context, id: String, title: String, body: String) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            context.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
        ) return
        ensureChannel(context)
        val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager ?: return
        val piFlags = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        val open = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            putExtra(EXTRA_WEB_ACTION, WEB_OPEN)
            putExtra(EXTRA_ID, id)
        }
        val pi = PendingIntent.getActivity(context, id.hashCode(), open, piFlags)
        val done = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            putExtra(EXTRA_WEB_ACTION, WEB_DONE)
            putExtra(EXTRA_ID, id)
        }
        val donePi = PendingIntent.getActivity(context, id.hashCode() + 1, done, piFlags)
        val snooze = Intent(context, ReminderReceiver::class.java).apply {
            action = ACTION_SNOOZE
            putExtra(EXTRA_ID, id)
            putExtra(EXTRA_TITLE, title)
            putExtra(EXTRA_BODY, body)
        }
        val snoozePi = PendingIntent.getBroadcast(context, id.hashCode() + 2, snooze, piFlags)
        val actionIcon = Icon.createWithResource(context, R.drawable.ic_stat_reminder)
        @Suppress("DEPRECATION")
        val builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            Notification.Builder(context, CHANNEL_ID)
        } else {
            Notification.Builder(context)
        }
        val notification = builder
            .setSmallIcon(R.drawable.ic_stat_reminder)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(Notification.BigTextStyle().bigText(body))
            .setContentIntent(pi)
            .setAutoCancel(true)
            .addAction(Notification.Action.Builder(actionIcon, "Done", donePi).build())
            .addAction(Notification.Action.Builder(actionIcon, "Snooze", snoozePi).build())
            .build()
        nm.notify(id.hashCode(), notification)
    }

    fun cancelNotification(context: Context, id: String) {
        val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager ?: return
        nm.cancel(id.hashCode())
    }

    // Snooze re-arms the same reminder for 09:00 the next day.
    fun snooze(context: Context, id: String, title: String, body: String) {
        val am = context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
        val cal = Calendar.getInstance()
        cal.add(Calendar.DAY_OF_YEAR, 1)
        cal.set(Calendar.HOUR_OF_DAY, 9)
        cal.set(Calendar.MINUTE, 0)
        cal.set(Calendar.SECOND, 0)
        cal.set(Calendar.MILLISECOND, 0)
        val intent = Intent(context, ReminderReceiver::class.java).apply {
            action = ACTION_REMINDER
            putExtra(EXTRA_ID, id)
            putExtra(EXTRA_TITLE, title)
            putExtra(EXTRA_BODY, body)
        }
        val pi = PendingIntent.getBroadcast(
            context,
            id.hashCode() + 3,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, cal.timeInMillis, pi)
    }

    fun requestPermissionIfNeeded(activity: MainActivity, armed: Boolean, prefs: SharedPreferences) {
        if (!armed || Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) return
        if (activity.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED) return
        if (prefs.getBoolean("notifAsked", false)) return
        prefs.edit().putBoolean("notifAsked", true).apply()
        activity.requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), MainActivity.REQUEST_NOTIF_PERM)
    }
}

class ReminderReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val id = intent.getStringExtra(ReminderScheduler.EXTRA_ID) ?: return
        val title = intent.getStringExtra(ReminderScheduler.EXTRA_TITLE) ?: "Reminder"
        val body = intent.getStringExtra(ReminderScheduler.EXTRA_BODY) ?: "Due today"
        when (intent.action) {
            ReminderScheduler.ACTION_REMINDER -> ReminderScheduler.notify(context, id, title, body)
            ReminderScheduler.ACTION_SNOOZE -> {
                ReminderScheduler.cancelNotification(context, id)
                ReminderScheduler.snooze(context, id, title, body)
                Toast.makeText(context, "Snoozed until tomorrow 09:00", Toast.LENGTH_SHORT).show()
            }
        }
    }
}

class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action == Intent.ACTION_BOOT_COMPLETED) {
            ReminderScheduler.rescheduleFromPrefs(context)
            BackupManager.reschedule(context)
        }
    }
}
