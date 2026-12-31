package com.personal.glovesky

import android.content.Context
import android.widget.RemoteViews

// Compact 2x2 widget: odometer, last fill-up, next reminder and quick actions.
class GloveskyMiniWidgetProvider : GloveskyWidgetBase() {
    override fun buildViews(ctx: Context): RemoteViews {
        val views = RemoteViews(ctx.packageName, R.layout.widget_glovesky_mini)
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
            if (fs.lastFill != null) fill = "Last fill · " + WidgetSupport.money(fs.lastAmount, v.symbol)
            val rem = WidgetSupport.reminders(v)
            if (rem.isNotEmpty()) {
                val r = rem[0]
                due = (if (r.overdue) "Overdue · " else "") + r.title
                dueColor = when {
                    r.overdue -> R.color.widget_overdue
                    r.soon -> R.color.widget_soon
                    else -> R.color.widget_text
                }
            }
        }
        views.setTextViewText(R.id.widgetRide, ride)
        views.setTextViewText(R.id.widgetMiniOdo, odo)
        views.setTextViewText(R.id.widgetMiniFill, fill)
        views.setTextViewText(R.id.widgetMiniDue, due)
        views.setTextColor(R.id.widgetMiniDue, ctx.getColor(dueColor))
        views.setContentDescription(R.id.widgetRoot, "$ride, $odo, $fill, $due")
        views.setOnClickPendingIntent(R.id.widgetRoot, openApp(ctx, 0, ""))
        views.setOnClickPendingIntent(R.id.widgetMiniFuel, openApp(ctx, 1, "fuel"))
        views.setOnClickPendingIntent(R.id.widgetMiniService, openApp(ctx, 2, "service"))
        views.setOnClickPendingIntent(R.id.widgetMiniExpense, openApp(ctx, 3, "expense"))
        return views
    }
}
