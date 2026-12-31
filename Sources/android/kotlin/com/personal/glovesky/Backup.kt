package com.personal.glovesky

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.provider.DocumentsContract
import org.json.JSONObject
import java.io.File
import java.util.Calendar

// Automatic local backups chosen by the user. Nothing leaves the phone: copies are
// written through Android's document provider into the folder they picked, and old
// Glovesky automatic copies are rotated there. The alarm is inexact and re-armed
// after a reboot and after each copy.
object BackupManager {
    private const val PREFS = "glovesky_backup"
    private const val ACTION = "com.personal.glovesky.action.AUTO_BACKUP"
    private const val REQUEST = 4901

    private fun prefs(ctx: Context) = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

    fun setConfig(ctx: Context, enabled: Boolean, freqDays: Int, keep: Int) {
        val p = prefs(ctx)
        p.edit().putBoolean("enabled", enabled)
            .putInt("freq", if (freqDays in 1..365) freqDays else 1)
            .putInt("keep", if (keep < 0) 7 else keep).apply()
        schedule(ctx)
    }

    fun setFolder(ctx: Context, uri: Uri, label: String, freqDays: Int, keep: Int) {
        try {
            ctx.contentResolver.takePersistableUriPermission(
                uri, Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION
            )
        } catch (_: Exception) { /* the provider may not offer persistable grants */ }
        prefs(ctx).edit().putString("uri", uri.toString()).putString("label", label)
            .putInt("freq", if (freqDays in 1..365) freqDays else 1)
            .putInt("keep", if (keep < 0) 7 else keep).apply()
        schedule(ctx)
    }

    private fun alarmIntent(ctx: Context): PendingIntent {
        val intent = Intent(ctx, BackupReceiver::class.java).apply { action = ACTION }
        return PendingIntent.getBroadcast(ctx, REQUEST, intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    }

    fun schedule(ctx: Context) {
        val p = prefs(ctx)
        val am = ctx.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
        val uri = p.getString("uri", "") ?: ""
        if (!p.getBoolean("enabled", false) || uri.isEmpty()) {
            am.cancel(alarmIntent(ctx))
            return
        }
        val freq = (p.getInt("freq", 1).coerceIn(1, 365)) * 86400000L
        val last = p.getLong("lastAt", 0L)
        val next = maxOf(System.currentTimeMillis() + 60000L, if (last > 0) last + freq else 0L)
        am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next, alarmIntent(ctx))
    }

    fun reschedule(ctx: Context) = schedule(ctx)

    fun status(ctx: Context): JSONObject {
        val p = prefs(ctx)
        return JSONObject().put("ok", true)
            .put("enabled", p.getBoolean("enabled", false))
            .put("uri", p.getString("uri", ""))
            .put("label", p.getString("label", ""))
            .put("lastAt", p.getLong("lastAt", 0L))
            .put("lastError", p.getString("lastError", ""))
    }

    private fun stamp(now: Calendar): String {
        fun two(n: Int) = n.toString().padStart(2, '0')
        return "${now.get(Calendar.YEAR)}-${two(now.get(Calendar.MONTH) + 1)}-${two(now.get(Calendar.DAY_OF_MONTH))}-${two(now.get(Calendar.HOUR_OF_DAY))}${two(now.get(Calendar.MINUTE))}"
    }

    // Writes one complete data.json copy and returns the callback payload.
    fun runBackup(ctx: Context, manual: Boolean): JSONObject {
        val p = prefs(ctx)
        val result = JSONObject().put("kind", "backup").put("manual", manual)
        val uriText = p.getString("uri", "") ?: ""
        if (uriText.isEmpty()) {
            return result.put("ok", false).put("error", "no_folder")
        }
        val state = File(ctx.filesDir, "data.json")
        if (!state.exists() || state.length() == 0L) {
            return result.put("ok", false).put("error", "no_state")
        }
        return try {
            val tree = Uri.parse(uriText)
            val resolver = ctx.contentResolver
            val parent = DocumentsContract.buildDocumentUriUsingTree(
                tree, DocumentsContract.getTreeDocumentId(tree)
            )
            val now = Calendar.getInstance()
            val records = JSONObject(state.readText()).getJSONArray("records")
            require(records.length() > 0)
            val payload = JSONObject().put("app", "Glovesky").put("schema", 1)
                .put("exportedAt", java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ssXXX", java.util.Locale.US).format(now.time))
                .put("records", records).toString().toByteArray()
            val prefix = if (manual) "glovesky-manual" else "glovesky-auto"
            val name = "$prefix-${stamp(now)}-${now.timeInMillis}.json"
            val outUri = DocumentsContract.createDocument(resolver, parent, "application/json", name)
                ?: throw IllegalStateException("create_failed")
            resolver.openOutputStream(outUri, "w")?.use { out ->
                out.write(payload)
                out.flush()
            } ?: throw IllegalStateException("no_stream")
            check(resolver.openInputStream(outUri)?.use { payload.contentEquals(it.readBytes()) } == true)
            p.edit().putLong("lastAt", System.currentTimeMillis()).putString("lastError", "").apply()
            rotate(ctx, tree, p.getInt("keep", 7))
            schedule(ctx)
            result.put("ok", true).put("at", System.currentTimeMillis()).put("name", name)
        } catch (e: Exception) {
            val err = if (e.message == "create_failed") "write_failed" else "write_failed"
            p.edit().putString("lastError", err).apply()
            schedule(ctx)
            result.put("ok", false).put("error", err)
        }
    }

    private fun rotate(ctx: Context, tree: Uri, keep: Int) {
        if (keep <= 0) return
        try {
            val resolver = ctx.contentResolver
            val parent = DocumentsContract.buildDocumentUriUsingTree(
                tree, DocumentsContract.getTreeDocumentId(tree)
            )
            val children = DocumentsContract.buildChildDocumentsUriUsingTree(
                tree, DocumentsContract.getTreeDocumentId(tree)
            )
            val names = ArrayList<Pair<String, String>>()
            resolver.query(children, arrayOf(DocumentsContract.Document.COLUMN_DOCUMENT_ID, DocumentsContract.Document.COLUMN_DISPLAY_NAME), null, null, null)?.use { c ->
                while (c.moveToNext()) {
                    val id = c.getString(0) ?: continue
                    val name = c.getString(1) ?: continue
                    if (name.startsWith("glovesky-auto-") && name.endsWith(".json")) names.add(name to id)
                }
            }
            names.sortByDescending { it.first }
            for (i in keep until names.size) {
                DocumentsContract.deleteDocument(resolver, DocumentsContract.buildDocumentUriUsingTree(tree, names[i].second))
            }
        } catch (_: Exception) { /* rotation is best effort; the new copy is already written */ }
    }
}

class BackupReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val pending = goAsync()
        Thread {
            try {
                if (BackupManager.status(context).optBoolean("enabled", false)) {
                    BackupManager.runBackup(context, false)
                }
            } finally {
                pending.finish()
            }
        }.start()
    }
}
