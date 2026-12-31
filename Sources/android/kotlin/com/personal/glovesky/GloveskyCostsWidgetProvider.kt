package com.personal.glovesky

import android.content.Context
import android.widget.RemoteViews

// Money widget: this month's spending, earnings and balance, with expense and
// income shortcuts.
class GloveskyCostsWidgetProvider : GloveskyWidgetBase() {
    override fun buildViews(ctx: Context): RemoteViews {
        val views = RemoteViews(ctx.packageName, R.layout.widget_glovesky_costs)
        var ride = "Glovesky"
        var spent = "—"
        var earned = "Earned —"
        var balance = "Balance —"
        var balanceColor = R.color.widget_muted
        val v = WidgetSupport.load(ctx)
        if (v != null) {
            ride = v.name
            val m = WidgetSupport.monthSummary(v)
            spent = if (m.entries == 0) WidgetSupport.money(0.0, v.symbol) else WidgetSupport.money(m.spent, v.symbol)
            earned = "Earned " + WidgetSupport.money(m.earned, v.symbol)
            balance = "Balance " + WidgetSupport.money(m.balance, v.symbol)
            balanceColor = if (m.balance < 0) R.color.widget_overdue else R.color.widget_muted
        }
        views.setTextViewText(R.id.widgetRide, ride)
        views.setTextViewText(R.id.widgetCostSpent, spent)
        views.setTextViewText(R.id.widgetCostEarned, earned)
        views.setTextViewText(R.id.widgetCostBalance, balance)
        views.setTextColor(R.id.widgetCostBalance, ctx.getColor(balanceColor))
        views.setContentDescription(R.id.widgetRoot, "$ride, This month spent $spent, $earned, $balance")
        views.setOnClickPendingIntent(R.id.widgetRoot, openApp(ctx, 0, ""))
        views.setOnClickPendingIntent(R.id.widgetCostExpense, openApp(ctx, 1, "expense"))
        views.setOnClickPendingIntent(R.id.widgetCostIncome, openApp(ctx, 2, "income"))
        return views
    }
}
