package com.personal.glovesky

import android.content.Context
import android.view.View
import android.widget.RemoteViews

// Reminders widget: the upcoming or overdue reminders in priority order.
class GloveskyRemindersWidgetProvider : GloveskyWidgetBase() {
    override fun buildViews(ctx: Context): RemoteViews {
        val views = RemoteViews(ctx.packageName, R.layout.widget_glovesky_reminders)
        val rows = intArrayOf(R.id.widgetRem1, R.id.widgetRem2, R.id.widgetRem3)
        var ride = "Glovesky"
        val v = WidgetSupport.load(ctx)
        val reminders = if (v != null) {
            ride = v.name
            WidgetSupport.reminders(v)
        } else emptyList()
        views.setTextViewText(R.id.widgetRide, ride)
        val spoken = ArrayList<String>()
        spoken.add(ride)
        for (i in rows.indices) {
            val tv = rows[i]
            if (i < reminders.size) {
                val r = reminders[i]
                val line = r.line()
                views.setViewVisibility(tv, View.VISIBLE)
                views.setTextViewText(tv, line)
                views.setTextColor(
                    tv,
                    ctx.getColor(
                        when {
                            r.overdue -> R.color.widget_overdue
                            r.soon -> R.color.widget_soon
                            else -> R.color.widget_text
                        }
                    )
                )
                spoken.add(line)
            } else {
                views.setViewVisibility(tv, View.GONE)
            }
        }
        if (reminders.isEmpty()) {
            views.setViewVisibility(R.id.widgetRem1, View.VISIBLE)
            views.setTextViewText(R.id.widgetRem1, if (v == null) "Tap to add your ride" else "No reminders")
            views.setTextColor(R.id.widgetRem1, ctx.getColor(R.color.widget_muted))
        }
        views.setContentDescription(R.id.widgetRoot, spoken.joinToString(", "))
        views.setOnClickPendingIntent(R.id.widgetRoot, openApp(ctx, 0, ""))
        views.setOnClickPendingIntent(R.id.widgetReminderBtn, openApp(ctx, 1, "reminder"))
        return views
    }
}
