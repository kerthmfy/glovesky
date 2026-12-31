package com.personal.glovesky

import android.content.Context
import android.widget.RemoteViews

// Dashboard widget: current odometer, last fill-up and the next reminder, plus
// quick actions for the three most common logs.
class GloveskyWidgetProvider : GloveskyWidgetBase() {
    override fun buildViews(ctx: Context): RemoteViews {
        val views = RemoteViews(ctx.packageName, R.layout.widget_glovesky)
        var ride = "Glovesky"
        var odo = "—"
        var fill = "Tap to add your ride"
        var due = "No reminders"
        var dueColor = R.color.widget_muted
        val v = WidgetSupport.load(ctx)
        if (v != null) {
            ride = v.name
            odo = WidgetSupport.number0(v.odo) + " " + v.unit
            fill = "Tap to log a fill-up"
            val fs = WidgetSupport.fuelSummary(v)
            if (fs.lastFill != null) {
                val whenText = if (fs.lastDate.isNotEmpty()) " · " + WidgetSupport.shortDate(fs.lastDate) else ""
                fill = "Last fill" + whenText + " · " + WidgetSupport.money(fs.lastAmount, v.symbol)
            }
            val rem = WidgetSupport.reminders(v)
            if (rem.isNotEmpty()) {
                val r = rem[0]
                due = r.line()
                dueColor = when {
                    r.overdue -> R.color.widget_overdue
                    r.soon -> R.color.widget_soon
                    else -> R.color.widget_text
                }
            }
        }
        views.setTextViewText(R.id.widgetRide, ride)
        views.setTextViewText(R.id.widgetOdo, odo)
        views.setTextViewText(R.id.widgetFill, fill)
        views.setTextViewText(R.id.widgetDue, due)
        views.setTextColor(R.id.widgetDue, ctx.getColor(dueColor))
        val spoken = listOf(ride, odo, fill, due).filter { it.isNotEmpty() }.joinToString(", ")
        views.setContentDescription(R.id.widgetRoot, spoken)
        views.setOnClickPendingIntent(R.id.widgetRoot, openApp(ctx, 0, ""))
        views.setOnClickPendingIntent(R.id.widgetFuel, openApp(ctx, 1, "fuel"))
        views.setOnClickPendingIntent(R.id.widgetService, openApp(ctx, 2, "service"))
        views.setOnClickPendingIntent(R.id.widgetExpense, openApp(ctx, 3, "expense"))
        return views
    }
}
