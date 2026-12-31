package com.personal.glovesky

import android.content.Context
import android.widget.RemoteViews

// Fuel widget: last fill-up and full-to-full tank economy at a glance.
class GloveskyFuelWidgetProvider : GloveskyWidgetBase() {
    override fun buildViews(ctx: Context): RemoteViews {
        val views = RemoteViews(ctx.packageName, R.layout.widget_glovesky_fuel)
        var ride = "Glovesky"
        var amount = "No fill-ups yet"
        var detail = "Tap to log one"
        var economy = "—"
        var economyDetail = "Fill the tank twice to see km/L"
        val v = WidgetSupport.load(ctx)
        if (v != null) {
            ride = v.name
            val fs = WidgetSupport.fuelSummary(v)
            if (fs.lastFill != null) {
                amount = WidgetSupport.money(fs.lastAmount, v.symbol)
                val parts = ArrayList<String>()
                if (fs.lastDate.isNotEmpty()) parts.add(WidgetSupport.shortDate(fs.lastDate))
                if (fs.lastVolume > 0.0) parts.add(WidgetSupport.number1(fs.lastVolume) + " L")
                if (fs.lastPrice > 0.0) parts.add(WidgetSupport.money(fs.lastPrice, v.symbol) + "/L")
                detail = parts.joinToString(" · ")
            } else {
                detail = "Tap to log a fill-up"
            }
            if (fs.latestKmPerL != null) {
                economy = WidgetSupport.number1(fs.latestKmPerL) + " " + v.unit + "/L"
                val bits = ArrayList<String>()
                if (fs.bestKmPerL != null) bits.add("Best " + WidgetSupport.number1(fs.bestKmPerL))
                if (fs.avgKmPerL != null) bits.add("Avg " + WidgetSupport.number1(fs.avgKmPerL))
                economyDetail = if (bits.isEmpty()) "" else bits.joinToString(" · ") + " " + v.unit + "/L"
            }
        }
        views.setTextViewText(R.id.widgetRide, ride)
        views.setTextViewText(R.id.widgetFuelAmount, amount)
        views.setTextViewText(R.id.widgetFuelDetail, detail)
        views.setTextViewText(R.id.widgetFuelEconomy, economy)
        views.setTextViewText(R.id.widgetFuelEconomyDetail, economyDetail)
        views.setContentDescription(R.id.widgetRoot, "$ride, Last fill $amount, $detail, Last tank $economy, $economyDetail")
        views.setOnClickPendingIntent(R.id.widgetRoot, openApp(ctx, 0, ""))
        views.setOnClickPendingIntent(R.id.widgetFuelBtn, openApp(ctx, 1, "fuel"))
        return views
    }
}
