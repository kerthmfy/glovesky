package com.personal.glovesky

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.widget.RemoteViews

// Common lifecycle for the Glovesky widget family. Each provider only builds
// its RemoteViews; updates and clock changes are wired here once.
abstract class GloveskyWidgetBase : AppWidgetProvider() {
    protected abstract fun buildViews(ctx: Context): RemoteViews

    fun updateAll(ctx: Context) {
        try {
            val manager = AppWidgetManager.getInstance(ctx) ?: return
            val ids = manager.getAppWidgetIds(ComponentName(ctx, javaClass))
            for (id in ids) manager.updateAppWidget(id, buildViews(ctx))
        } catch (_: Exception) { /* no widget on this launcher */ }
    }

    protected fun openApp(ctx: Context, req: Int, shortcut: String): PendingIntent {
        val intent = Intent(ctx, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            if (shortcut.isNotEmpty()) putExtra("glovesky_shortcut", shortcut)
        }
        return PendingIntent.getActivity(ctx, req, intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    }

    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        when (intent.action) {
            Intent.ACTION_DATE_CHANGED, Intent.ACTION_TIME_CHANGED, Intent.ACTION_TIMEZONE_CHANGED -> updateAll(context)
        }
    }

    override fun onUpdate(context: Context, appWidgetManager: AppWidgetManager, appWidgetIds: IntArray) {
        for (id in appWidgetIds) appWidgetManager.updateAppWidget(id, buildViews(context))
    }

    override fun onEnabled(context: Context) {
        updateAll(context)
    }
}
