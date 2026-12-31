package com.personal.glovesky

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.content.Intent
import android.content.SharedPreferences
import android.content.pm.PackageManager
import android.content.res.Configuration
import android.graphics.Color
import android.graphics.drawable.ColorDrawable
import android.net.Uri
import android.provider.DocumentsContract
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.view.HapticFeedbackConstants
import android.view.View
import android.view.WindowInsets
import android.view.WindowInsetsController
import android.webkit.JavascriptInterface
import android.webkit.RenderProcessGoneDetail
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.Toast
import android.window.BackEvent
import android.window.OnBackAnimationCallback
import android.window.OnBackInvokedCallback
import android.window.OnBackInvokedDispatcher
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.io.FileOutputStream
import java.io.InputStream
import java.net.ConnectException
import java.net.HttpURLConnection
import java.net.Inet4Address
import java.net.NetworkInterface
import java.net.SocketTimeoutException
import java.net.URL
import java.nio.charset.StandardCharsets
import java.security.MessageDigest
import java.security.SecureRandom
import java.util.Collections
import java.util.UUID
import java.util.concurrent.CountDownLatch
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicInteger
import javax.crypto.Mac
import javax.crypto.spec.SecretKeySpec

// WebView shell around the shared web/ UI. All data lives on the phone (files dir);
// the Mac hub is reached only on the local network (sync, discovery, pairing).
@Suppress("DEPRECATION")
class MainActivity : Activity() {
    companion object {
        private const val REQUEST_FILE = 4321
        private const val REQUEST_CAMERA_PERM = 4323
        private const val REQUEST_SAVE_BACKUP = 4324
        const val REQUEST_NOTIF_PERM = 4325
        private const val REQUEST_BACKUP_FOLDER = 4326
    }

    private lateinit var web: WebView
    private lateinit var rootView: FrameLayout
    private lateinit var stateFile: File
    private lateinit var prefs: SharedPreferences
    @Volatile private var insetTopCss = 0
    @Volatile private var insetBottomCss = 0
    @Volatile private var insetImeCss = 0
    private var filePathCallback: ValueCallback<Array<Uri>>? = null
    private var pendingBackupJson: String? = null
    private var pendingExportKind = "backup"
    private var pageReady = false
    private var pendingWebAction: String? = null
    private var pendingShortcut: String? = null
    private var scanner: QrScannerOverlay? = null
    @Volatile private var contentDrawn = false
    private var splashDismiss: (() -> Unit)? = null

    private fun markContentDrawn() {
        if (contentDrawn) return
        contentDrawn = true
        val dismiss = splashDismiss
        splashDismiss = null
        if (dismiss != null) dismiss()
    }
    private var backCallback: OnBackInvokedCallback? = null
    private var backAnimated = false
    @Volatile private var backHandledByWeb = false
    @Volatile private var liquidBar: LiquidGlassBar? = null
    private val pairToken = AtomicInteger(0)

    @SuppressLint("SetJavaScriptEnabled")
    public override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        // Hold the Android 12+ launch splash over the WebView until the page has
        // actually painted; otherwise a slow cold start flashes an empty window.
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            splashScreen.setOnExitAnimationListener { provider ->
                if (contentDrawn) {
                    provider.remove()
                } else {
                    val view = provider
                    splashDismiss = {
                        view.animate().alpha(0f).setDuration(180L)
                            .withEndAction { provider.remove() }
                            .start()
                    }
                }
            }
            Handler(Looper.getMainLooper()).postDelayed({ markContentDrawn() }, 5000)
        }
        stateFile = File(filesDir, "data.json")
        prefs = getSharedPreferences("glovesky", MODE_PRIVATE)

        web = WebView(this)
        web.setBackgroundColor(getColor(R.color.paper))
        web.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            allowFileAccess = false
            allowContentAccess = false
            allowFileAccessFromFileURLs = false
            allowUniversalAccessFromFileURLs = false
            javaScriptCanOpenWindowsAutomatically = false
            setSupportMultipleWindows(false)
            mediaPlaybackRequiresUserGesture = true
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) safeBrowsingEnabled = true
            // Follow the system text size and keep pinch zoom: the page has no other way to scale.
            textZoom = (resources.configuration.fontScale * 100).toInt().coerceIn(50, 200)
            setSupportZoom(true)
            builtInZoomControls = true
            displayZoomControls = false
        }
        // Only the bundled page may load in place; any other link opens in the browser.
        web.webViewClient = object : WebViewClient() {
            override fun onPageStarted(view: WebView?, url: String?, favicon: android.graphics.Bitmap?) {
                pageReady = false
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                pageReady = true
                flushPendingWebAction()
                flushPendingShortcut()
                try {
                    web.postVisualStateCallback(1L, object : WebView.VisualStateCallback() {
                        override fun onComplete(requestId: Long) {
                            markContentDrawn()
                        }
                    })
                } catch (_: Throwable) {
                    markContentDrawn()
                }
            }

            override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest?): Boolean {
                val url = request?.url ?: return false
                if (url.scheme == "file" && url.path?.startsWith("/android_asset/web/") == true) return false
                if (!request.hasGesture()) return false
                return try {
                    startActivity(Intent(Intent.ACTION_VIEW, url))
                    true
                } catch (e: Exception) {
                    true
                }
            }

            override fun onRenderProcessGone(view: WebView?, detail: RenderProcessGoneDetail?): Boolean {
                // A dead WebView renderer would take the activity down with it; rebuild it instead.
                recreate()
                return true
            }
        }
        web.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(
                view: WebView?,
                callback: ValueCallback<Array<Uri>>?,
                params: FileChooserParams?
            ): Boolean {
                if (callback == null) return false
                filePathCallback?.onReceiveValue(null)
                filePathCallback = callback
                // Ask for any file type: WebView's own createIntent() filters by the
                // input's accept types, which hides CSV files on Android.
                val intent = Intent(Intent.ACTION_GET_CONTENT).apply {
                    addCategory(Intent.CATEGORY_OPENABLE)
                    type = "*/*"
                }
                return try {
                    startActivityForResult(intent, REQUEST_FILE)
                    true
                } catch (e: Exception) {
                    filePathCallback = null
                    Toast.makeText(this@MainActivity, "No file picker available", Toast.LENGTH_SHORT).show()
                    false
                }
            }
        }
        web.addJavascriptInterface(Bridge(), "AndroidBridge")

        rootView = FrameLayout(this)
        // The native glass bar captures this bounded wrapper, while the WebView
        // itself sits on a hardware layer (see LiquidGlassBar.recordBackdrop):
        // Chromium's functor then renders once and both the window and the glass
        // share the cached texture, so scrolling stays sharp, real-time and flicker-free.
        val webHost = FrameLayout(this)
        webHost.addView(web, FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT))
        rootView.addView(webHost, FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT))
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            try {
                val bar = LiquidGlassBar(this, webHost, object : LiquidGlassBar.Listener {
                    override fun onTab(id: String) {
                        if (::web.isInitialized) web.evaluateJavascript(
                            "window.__gloveskyNativeNav && window.__gloveskyNativeNav(" + JSONObject.quote(id) + ")", null
                        )
                    }

                    override fun onFallback() {
                        liquidBar?.visibility = View.GONE
                        setBackdropHardwareLayer(false)
                        if (::web.isInitialized) web.evaluateJavascript(
                            "window.__gloveskyNativeBarFallback && window.__gloveskyNativeBarFallback()", null
                        )
                    }
                })
                val lp = FrameLayout.LayoutParams(
                    FrameLayout.LayoutParams.MATCH_PARENT,
                    FrameLayout.LayoutParams.WRAP_CONTENT,
                    android.view.Gravity.BOTTOM
                )
                rootView.addView(bar, lp)
                liquidBar = bar
                setBackdropHardwareLayer(true)
            } catch (_: Throwable) {
                liquidBar = null
            }
        }
        setContentView(rootView)
        applyEdgeToEdge()
        applyAppearanceNative(prefs.getString("appearance", "system"))
        ReminderScheduler.ensureChannel(this)
        updateBackCallback()
        web.loadUrl("file:///android_asset/web/index.html")
        handleReminderIntent(intent)
        handleShortcutIntent(intent)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        handleReminderIntent(intent)
        handleShortcutIntent(intent)
    }

    private fun handleShortcutIntent(intent: Intent?) {
        val type = intent?.getStringExtra("glovesky_shortcut") ?: return
        intent.removeExtra("glovesky_shortcut")
        if (type !in listOf("fuel", "service", "expense", "income", "reminder")) return
        pendingShortcut = type
        flushPendingShortcut()
    }

    private fun flushPendingShortcut() {
        if (!pageReady || !::web.isInitialized) return
        val type = pendingShortcut ?: return
        pendingShortcut = null
        web.evaluateJavascript(
            "window.__gloveskyShortcut && window.__gloveskyShortcut(" + JSONObject.quote(type) + ")",
            null
        )
    }

    // A reminder notification's tap or Done action opens this activity with a
    // small payload; hand it to the page once it is ready (or right away if it
    // is already loaded).
    private fun handleReminderIntent(intent: Intent?) {
        if (intent == null) return
        val action = intent.getStringExtra(ReminderScheduler.EXTRA_WEB_ACTION) ?: return
        val id = intent.getStringExtra(ReminderScheduler.EXTRA_ID) ?: ""
        intent.removeExtra(ReminderScheduler.EXTRA_WEB_ACTION)
        intent.removeExtra(ReminderScheduler.EXTRA_ID)
        if (id.isNotEmpty()) ReminderScheduler.cancelNotification(this, id)
        pendingWebAction = JSONObject().put("action", action).put("id", id).toString()
        flushPendingWebAction()
    }

    private fun flushPendingWebAction() {
        if (!pageReady || !::web.isInitialized) return
        val payload = pendingWebAction ?: return
        pendingWebAction = null
        web.evaluateJavascript(
            "window.__gloveskyNotificationAction && window.__gloveskyNotificationAction(" + JSONObject.quote(payload) + ")",
            null
        )
    }

    // Android 15 enforces edge-to-edge for targetSdk 35. The page stays full-screen
    // behind the bars and receives the insets in CSS pixels: the web UI pads its
    // top app bar, navigation bar and sheets, and lifts the FAB above the keyboard.
    private fun applyEdgeToEdge() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) return
        window.setDecorFitsSystemWindows(false)
        web.setOnApplyWindowInsetsListener { _, insets ->
            updateInsets(insets)
            insets
        }
        web.requestApplyInsets()
    }

    private fun updateInsets(insets: WindowInsets) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) return
        val density = resources.displayMetrics.density
        val bars = insets.getInsets(WindowInsets.Type.systemBars())
        val ime = insets.getInsets(WindowInsets.Type.ime())
        insetTopCss = (bars.top / density).toInt()
        insetBottomCss = (bars.bottom / density).toInt()
        insetImeCss = (ime.bottom / density).toInt()
        liquidBar?.setWindowInsets(bars.bottom, ime.bottom)
        if (::web.isInitialized) {
            val script = "window.__gloveskyInsets && window.__gloveskyInsets($insetTopCss,$insetBottomCss,$insetImeCss)"
            web.post { web.evaluateJavascript(script, null) }
        }
    }

    // Window, WebView and system bars in step with the theme: the bar area takes
    // the surface colour, icons flip light/dark, and on Android 11+ the bars are
    // transparent over the padded WebView background.
    private fun applyBars(bg: Int, dark: Boolean) {
        window.setBackgroundDrawable(ColorDrawable(bg))
        web.setBackgroundColor(bg)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            window.statusBarColor = Color.TRANSPARENT
            window.navigationBarColor = Color.TRANSPARENT
            val appearance = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS or
                WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS
            window.insetsController?.setSystemBarsAppearance(if (dark) 0 else appearance, appearance)
            return
        }
        window.statusBarColor = bg
        window.navigationBarColor = bg
        var flags = window.decorView.systemUiVisibility
        val lightStatus = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR
        flags = if (dark) flags and lightStatus.inv() else flags or lightStatus
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val lightNav = View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR
            flags = if (dark) flags and lightNav.inv() else flags or lightNav
        }
        window.decorView.systemUiVisibility = flags
    }

    // Garage → Display appearance ("system", "light", "dark"): keeps the
    // window, WebView and system bars in step with the page's theme.
    private fun applyAppearanceNative(mode: String?) {
        val dark = when (mode) {
            "dark" -> true
            "light" -> false
            else -> (resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES
        }
        applyBars(if (dark) 0xFF0D0D0F.toInt() else 0xFFF4F4F2.toInt(), dark)
    }

    override fun onResume() {
        super.onResume()
        liquidBar?.setActivityActive(true)
        if (::web.isInitialized) {
            web.evaluateJavascript("window.__gloveskyOnResume && window.__gloveskyOnResume()", null)
        }
    }

    override fun onPause() {
        liquidBar?.setActivityActive(false)
        if (scanner != null) scanner?.cancel()
        // Flush the open sheet draft and scroll position before the process can be killed.
        if (::web.isInitialized) web.evaluateJavascript("window.__gloveskyOnPause && window.__gloveskyOnPause()", null)
        super.onPause()
    }

    private fun setBackdropHardwareLayer(on: Boolean) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU || !::web.isInitialized) return
        try {
            if (on) {
                if (web.layerType == View.LAYER_TYPE_NONE) web.setLayerType(View.LAYER_TYPE_HARDWARE, null)
            } else if (web.layerType == View.LAYER_TYPE_HARDWARE) {
                web.setLayerType(View.LAYER_TYPE_NONE, null)
            }
        } catch (_: Throwable) { }
    }

    override fun onDestroy() {
        setBackdropHardwareLayer(false)
        super.onDestroy()
    }

    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        if (::web.isInitialized) {
            web.settings.textZoom = (newConfig.fontScale * 100).toInt().coerceIn(50, 200)
            web.requestApplyInsets()
        }
        applyAppearanceNative(prefs.getString("appearance", "system"))
        scanner?.refreshOrientation()
    }

    // Shared by the back callbacks (API 33+) and onBackPressed (older).
    private fun handleBack() {
        if (scanner != null) {
            scanner?.cancel()
            return
        }
        if (!::web.isInitialized) { finish(); return }
        web.evaluateJavascript("(window.__gloveskyBack && window.__gloveskyBack()) === true") { handled ->
            if (handled != "true") finish()
        }
    }

    private fun backHandled(): Boolean = scanner != null || backHandledByWeb

    // When the page would consume Back (a sheet is open, or a section other
    // than Home is showing) the system gets a plain callback so the page can
    // close its own thing instantly. When Back would leave the app, Android 14+
    // gets an animation callback so the content can shrink with the gesture.
    private fun updateBackCallback() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) return
        val animated = Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE && !backHandled()
        if (backCallback != null && animated == backAnimated) return
        if (backAnimated) resetBackTransform()
        backCallback?.let { onBackInvokedDispatcher.unregisterOnBackInvokedCallback(it) }
        backCallback = null
        if (animated) {
            val cb = object : OnBackAnimationCallback {
                override fun onBackStarted(backEvent: BackEvent) { backProgress(0f, backEvent.swipeEdge) }
                override fun onBackProgressed(backEvent: BackEvent) { backProgress(backEvent.progress, backEvent.swipeEdge) }
                override fun onBackCancelled() { resetBackTransform() }
                override fun onBackInvoked() {
                    resetBackTransform()
                    handleBack()
                }
            }
            onBackInvokedDispatcher.registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, cb)
            backCallback = cb
            backAnimated = true
        } else {
            val cb = OnBackInvokedCallback { handleBack() }
            onBackInvokedDispatcher.registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, cb)
            backCallback = cb
            backAnimated = false
        }
    }

    // Follow the gesture: shrink a little and drift toward the swipe edge,
    // staying away from the edge the finger came from.
    private fun backProgress(progress: Float, edge: Int) {
        if (!::web.isInitialized) return
        val p = progress.coerceIn(0f, 1f)
        val scale = 1f - 0.10f * p
        web.scaleX = scale
        web.scaleY = scale
        val dir = if (edge == BackEvent.EDGE_RIGHT) -1f else 1f
        web.translationX = dir * web.width * 0.06f * p
        val lb = liquidBar
        if (lb != null) {
            lb.scaleX = scale
            lb.scaleY = scale
            lb.translationX = dir * lb.width * 0.06f * p
        }
    }

    private fun resetBackTransform() {
        if (!::web.isInitialized) return
        web.scaleX = 1f
        web.scaleY = 1f
        web.translationX = 0f
        liquidBar?.scaleX = 1f
        liquidBar?.scaleY = 1f
        liquidBar?.translationX = 0f
    }

    override fun onBackPressed() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) handleBack()
        else super.onBackPressed()
    }

    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        if (requestCode == REQUEST_FILE && filePathCallback != null) {
            filePathCallback?.onReceiveValue(
                WebChromeClient.FileChooserParams.parseResult(resultCode, data)
            )
            filePathCallback = null
            return
        }
        if (requestCode == REQUEST_SAVE_BACKUP) {
            val payload = pendingBackupJson
            val kind = pendingExportKind
            pendingBackupJson = null
            pendingExportKind = "backup"
            val uri = if (resultCode == RESULT_OK) data?.data else null
            if (uri == null || payload == null) {
                deliverJs("__gloveskyBackupResult", JSONObject().put("ok", false).put("error", "cancelled").put("kind", kind).toString())
                return
            }
            Thread {
                val out = try {
                    contentResolver.openOutputStream(uri)?.use { it.write(payload.toByteArray(StandardCharsets.UTF_8)) }
                        ?: throw IllegalStateException("no_stream")
                    JSONObject().put("ok", true).put("name", uri.lastPathSegment ?: "backup").put("kind", kind)
                } catch (e: Exception) {
                    JSONObject().put("ok", false).put("error", "write_failed").put("kind", kind)
                }
                deliverJs("__gloveskyBackupResult", out.toString())
            }.start()
            return
        }
        if (requestCode == REQUEST_BACKUP_FOLDER) {
            val uri = if (resultCode == RESULT_OK) data?.data else null
            if (uri == null) {
                deliverJs("__gloveskyBackupFolder", JSONObject().put("ok", false).put("error", "cancelled").toString())
            } else {
                val label = backupFolderLabel(uri)
                deliverJs("__gloveskyBackupFolder", JSONObject().put("ok", true).put("label", label).put("uri", uri.toString()).toString())
            }
            return
        }
        super.onActivityResult(requestCode, resultCode, data)
    }

    private fun backupFolderLabel(uri: Uri): String {
        return try {
            val docId = DocumentsContract.getTreeDocumentId(uri)
            val part = docId.substringAfter(':', docId).trim('/')
            val last = part.substringAfterLast('/')
            if (last.isNotEmpty()) last else docId.ifEmpty { "Backup folder" }
        } catch (_: Exception) {
            uri.lastPathSegment ?: "Backup folder"
        }
    }

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (requestCode == REQUEST_CAMERA_PERM) {
            if (grantResults.isNotEmpty() && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
                startQrScanner()
            } else {
                deliverJs("__gloveskyQrResult", JSONObject().put("ok", false).put("error", "no_permission").toString())
            }
        }
    }

    private fun deliverJs(name: String, json: String) {
        runOnUiThread {
            if (::web.isInitialized) {
                web.evaluateJavascript(
                    "window.$name && window.$name(" + JSONObject.quote(json) + ")",
                    null
                )
            }
        }
    }

    private fun readText(input: InputStream?): String {
        if (input == null) return ""
        return input.bufferedReader(StandardCharsets.UTF_8).use { it.readText() }
    }

    // ---------- pairing QR (live camera preview → ZXing) ----------

    private fun startQrScanner() {
        if (scanner != null) return
        val s = QrScannerOverlay(this, rootView, insetTopCss, insetBottomCss, object : QrScannerOverlay.Listener {
            override fun onQrScanned(text: String) {
                scanner = null
                updateBackCallback()
                deliverJs("__gloveskyQrResult", JSONObject().put("ok", true).put("text", text).toString())
            }

            override fun onQrFailed(reason: String) {
                scanner = null
                updateBackCallback()
                deliverJs("__gloveskyQrResult", JSONObject().put("ok", false).put("error", reason).toString())
            }

            override fun onQrCancelled() {
                scanner = null
                updateBackCallback()
                deliverJs("__gloveskyQrResult", JSONObject().put("ok", false).put("error", "cancelled").toString())
            }
        })
        scanner = s
        updateBackCallback()
        s.start()
    }

    // ---------- LAN discovery + pairing requests ----------

    private fun pingHub(ip: String, port: Int): String? {
        var conn: HttpURLConnection? = null
        return try {
            val c = URL("http://$ip:$port/api/v1/ping").openConnection() as HttpURLConnection
            conn = c
            c.connectTimeout = 300
            c.readTimeout = 500
            c.useCaches = false
            c.setRequestProperty("Accept", "application/json")
            if (c.responseCode != 200) return null
            val obj = JSONObject(readText(c.inputStream))
            if (obj.optString("app") != "Glovesky") null else obj.optString("deviceName", "Mac")
        } catch (e: Exception) {
            null
        } finally {
            conn?.disconnect()
        }
    }

    private fun pairRequest(host: String, port: Int, payload: String): JSONObject {
        var conn: HttpURLConnection? = null
        return try {
            val c = URL("http://$host:$port/api/v1/pair/request").openConnection() as HttpURLConnection
            conn = c
            c.connectTimeout = 4000
            c.readTimeout = 6000
            c.requestMethod = "POST"
            c.doOutput = true
            c.useCaches = false
            c.setRequestProperty("Content-Type", "application/json; charset=utf-8")
            c.setRequestProperty("Accept", "application/json")
            val bytes = payload.toByteArray(StandardCharsets.UTF_8)
            c.setFixedLengthStreamingMode(bytes.size)
            c.outputStream.use { it.write(bytes) }
            val code = c.responseCode
            if (code == 429) {
                JSONObject().put("ok", false).put("error", "busy")
            } else if (code != 200) {
                JSONObject().put("ok", false).put("error", "unreachable")
            } else {
                val obj = JSONObject(readText(c.inputStream))
                val id = obj.optString("id", "")
                if (obj.optBoolean("ok", false) && id.isNotEmpty()) {
                    JSONObject().put("ok", true).put("id", id)
                } else {
                    JSONObject().put("ok", false).put("error", "unreachable")
                }
            }
        } catch (e: Exception) {
            JSONObject().put("ok", false).put("error", "unreachable")
        } finally {
            conn?.disconnect()
        }
    }

    private fun pairStatus(host: String, port: Int, id: String): JSONObject? {
        var conn: HttpURLConnection? = null
        return try {
            val c = URL("http://$host:$port/api/v1/pair/status?id=$id").openConnection() as HttpURLConnection
            conn = c
            c.connectTimeout = 4000
            c.readTimeout = 6000
            c.useCaches = false
            c.setRequestProperty("Accept", "application/json")
            val code = c.responseCode
            val obj = JSONObject(readText(if (code >= 400) c.errorStream else c.inputStream))
            if (code == 200 && obj.optBoolean("ok", false)) obj
            else if (obj.optString("error") == "expired") JSONObject().put("status", "expired")
            else null
        } catch (e: Exception) {
            null
        } finally {
            conn?.disconnect()
        }
    }

    private fun deliverPair(token: Int, json: String) {
        if (pairToken.get() != token) return
        deliverJs("__gloveskyPairResult", json)
    }

    // Trade the 6-digit pairing code (from a scanned QR or typed in) for this
    // phone's own device id + secret token.
    private fun redeemCode(host: String, port: Int, payload: String): JSONObject {
        var conn: HttpURLConnection? = null
        return try {
            val c = URL("http://$host:$port/api/v1/pair/redeem").openConnection() as HttpURLConnection
            conn = c
            c.connectTimeout = 4000
            c.readTimeout = 6000
            c.requestMethod = "POST"
            c.doOutput = true
            c.useCaches = false
            c.setRequestProperty("Content-Type", "application/json; charset=utf-8")
            c.setRequestProperty("Accept", "application/json")
            val bytes = payload.toByteArray(StandardCharsets.UTF_8)
            c.setFixedLengthStreamingMode(bytes.size)
            c.outputStream.use { it.write(bytes) }
            val code = c.responseCode
            val text = readText(if (code >= 400) c.errorStream else c.inputStream)
            when {
                code == 401 -> JSONObject().put("ok", false).put("error", "wrong_pair_code")
                code == 429 -> JSONObject().put("ok", false).put("error", "rate_limited")
                code != 200 -> JSONObject().put("ok", false).put("error", "unreachable")
                else -> {
                    val obj = JSONObject(text)
                    val deviceId = obj.optString("deviceId", "")
                    val token = obj.optString("token", "")
                    if (obj.optBoolean("ok", false) && deviceId.isNotEmpty() && token.isNotEmpty()) {
                        JSONObject().put("ok", true).put("deviceId", deviceId).put("token", token)
                    } else {
                        JSONObject().put("ok", false).put("error", "unreachable")
                    }
                }
            }
        } catch (e: Exception) {
            JSONObject().put("ok", false).put("error", "unreachable")
        } finally {
            conn?.disconnect()
        }
    }

    private inner class Bridge {
        @JavascriptInterface
        fun loadState(): String {
            return try {
                if (!stateFile.exists() || stateFile.length() == 0L) ""
                else stateFile.readText(StandardCharsets.UTF_8)
            } catch (e: Exception) {
                ""
            }
        }

        @JavascriptInterface
        fun saveState(json: String?) {
            if (json == null) return
            val data = json.toByteArray(StandardCharsets.UTF_8)
            val tmp = File(filesDir, "data.json.tmp")
            try {
                FileOutputStream(tmp).use { out ->
                    out.write(data)
                    out.flush()
                    out.fd.sync()
                }
                if (stateFile.exists()) stateFile.delete()
                if (!tmp.renameTo(stateFile)) {
                    // rename can fail if the target is in use; fall back to a direct write
                    FileOutputStream(stateFile).use { direct -> direct.write(data) }
                    tmp.delete()
                }
            } catch (e: Exception) {
                // Best effort: a failed write leaves the previous data.json intact.
            }
            runOnUiThread {
                try { WidgetSupport.updateAll(this@MainActivity) } catch (_: Exception) { /* ignore */ }
            }
        }

        @JavascriptInterface
        fun setAppearance(mode: String?) {
            val m = if (mode == "light" || mode == "dark") mode else "system"
            prefs.edit().putString("appearance", m).apply()
            runOnUiThread { applyAppearanceNative(m) }
        }

        // Wallpaper-derived Material You seed on Android 12+ ("#RRGGBB"); empty means
        // the web layer falls back to Glovesky's green seed.
        @JavascriptInterface
        fun materialSeed(): String {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) return ""
            return try {
                String.format("#%06X", 0xFFFFFF and getColor(android.R.color.system_accent1_500))
            } catch (e: Exception) {
                ""
            }
        }

        // Status and navigation bars tinted to the Material surface (or the Paper &
        // Graphite ground as fallback) with matching light/dark icons.
        @JavascriptInterface
        fun systemInsets(): String = "$insetTopCss,$insetBottomCss,$insetImeCss"

        @JavascriptInterface
        fun setSystemBars(color: String?, dark: Boolean) {
            val fallback = if (dark) 0xFF0D0D0F.toInt() else 0xFFF4F4F2.toInt()
            val bg = try {
                if (color.isNullOrEmpty()) fallback else Color.parseColor(color)
            } catch (e: Exception) {
                fallback
            }
            runOnUiThread { applyBars(bg, dark) }
        }

        @JavascriptInterface
        fun deviceId(): String {
            var id = prefs.getString("deviceId", "") ?: ""
            if (id.isEmpty()) {
                id = "android-" + UUID.randomUUID().toString().lowercase()
                prefs.edit().putString("deviceId", id).apply()
            }
            return id
        }

        // The page reports whether Back would be consumed in-app (sheet open or
        // a section other than Home), so the shell can pick the right callback.
        @JavascriptInterface
        fun setBackHandled(flag: String?) {
            val handled = flag == "1"
            if (handled == backHandledByWeb) return
            backHandledByWeb = handled
            runOnUiThread { updateBackCallback() }
        }

        // Light haptic for saves and toggles; respects the system touch-feedback setting.
        @JavascriptInterface
        fun haptic(kind: String?) {
            runOnUiThread {
                if (!::web.isInitialized) return@runOnUiThread
                val code = when (kind) {
                    "success" -> if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) HapticFeedbackConstants.CONFIRM else HapticFeedbackConstants.VIRTUAL_KEY
                    "warn" -> if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) HapticFeedbackConstants.REJECT else HapticFeedbackConstants.LONG_PRESS
                    else -> HapticFeedbackConstants.CLOCK_TICK
                }
                web.performHapticFeedback(code)
            }
        }

        // Device-local UI state (last section, scroll positions, open form draft),
        // kept in SharedPreferences so it survives the process being killed.
        @JavascriptInterface
        fun loadUiState(): String = prefs.getString("uiState", "") ?: ""

        @JavascriptInterface
        fun saveUiState(json: String?) {
            prefs.edit().putString("uiState", json ?: "").commit()
        }

        // Save the backup through the system document picker (Storage Access Framework).
        @JavascriptInterface
        fun exportBackup(filename: String?, json: String?) {
            exportFile(filename, "application/json", json, "backup")
        }

        // Save any text file (report CSV/PDF or backup) through the document picker.
        @JavascriptInterface
        fun exportFile(filename: String?, mime: String?, content: String?, kind: String?) {
            val payload = content ?: ""
            val mimeType = if (mime.isNullOrBlank()) "application/octet-stream" else mime
            val exportKind = if (kind.isNullOrBlank()) "file" else kind
            runOnUiThread {
                pendingBackupJson = payload
                pendingExportKind = exportKind
                val intent = Intent(Intent.ACTION_CREATE_DOCUMENT).apply {
                    addCategory(Intent.CATEGORY_OPENABLE)
                    type = mimeType
                    putExtra(Intent.EXTRA_TITLE, filename ?: "glovesky-report")
                }
                try {
                    startActivityForResult(intent, REQUEST_SAVE_BACKUP)
                } catch (e: Exception) {
                    pendingBackupJson = null
                    pendingExportKind = "backup"
                    deliverJs("__gloveskyBackupResult", JSONObject().put("ok", false).put("error", "unavailable").put("kind", exportKind).toString())
                }
            }
        }

        // Automatic local backups in a folder the user picks with the system picker.
        @JavascriptInterface
        fun chooseBackupFolder() {
            runOnUiThread {
                val intent = Intent(Intent.ACTION_OPEN_DOCUMENT_TREE).apply {
                    addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION or Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION)
                }
                try {
                    startActivityForResult(intent, REQUEST_BACKUP_FOLDER)
                } catch (_: Exception) {
                    deliverJs("__gloveskyBackupFolder", JSONObject().put("ok", false).put("error", "unavailable").toString())
                }
            }
        }

        @JavascriptInterface
        fun setBackupFolderUri(uri: String?, label: String?, freqDays: Int, keep: Int) {
            val parsed = try { Uri.parse(uri ?: "") } catch (_: Exception) { null }
            if (parsed != null && uri?.isNotEmpty() == true) {
                BackupManager.setFolder(this@MainActivity, parsed, label ?: "Backup folder", freqDays, keep)
            }
        }

        @JavascriptInterface
        fun configureBackup(enabled: String?, freqDays: Int, keep: Int) {
            BackupManager.setConfig(this@MainActivity, enabled == "1", freqDays, keep)
        }

        @JavascriptInterface
        fun backupNow(manual: String?) {
            val isManual = manual == "1"
            Thread {
                val out = BackupManager.runBackup(this@MainActivity, isManual)
                deliverJs("__gloveskyBackupResult", out.toString())
            }.start()
        }

        @JavascriptInterface
        fun backupStatus(): String = BackupManager.status(this@MainActivity).toString()

        @JavascriptInterface
        fun shareText(text: String?) {
            runOnUiThread {
                try {
                    val send = Intent(Intent.ACTION_SEND).apply {
                        type = "text/plain"
                        putExtra(Intent.EXTRA_TEXT, text ?: "")
                    }
                    startActivity(Intent.createChooser(send, "Share Rewind"))
                } catch (_: Exception) { /* ignore */ }
            }
        }

        // Native liquid glass navbar (Android 13+): state sync, backdrop redraw
        // and the compact scroll hint. The web CSS bar stays as the fallback.
        @JavascriptInterface
        fun nativeLiquidBar(): String = if (liquidBar != null) "1" else "0"

        @JavascriptInterface
        fun liquidBarState(json: String?) {
            if (json == null) return
            val parsed = try { JSONObject(json) } catch (e: Exception) { return }
            runOnUiThread { liquidBar?.updateState(parsed) }
        }

        @JavascriptInterface
        fun setLiquidBarCompact(compact: String?) {
            runOnUiThread { liquidBar?.setCompact(compact == "1") }
        }

        @JavascriptInterface
        fun invalidateLiquidBar() {
            val bar = liquidBar ?: return
            web.post { bar.invalidateBackdrop() }
        }

        // Re-arm the on-device date reminder alarms (see Reminders.kt).
        @JavascriptInterface
        fun scheduleReminders(json: String?) {
            val armed = ReminderScheduler.schedule(this@MainActivity, json)
            runOnUiThread { ReminderScheduler.requestPermissionIfNeeded(this@MainActivity, armed, prefs) }
        }

        @JavascriptInterface
        fun saveBackup(filename: String?, json: String?): String {
            val name = (if (filename.isNullOrEmpty()) "glovesky-backup.json" else filename)
                .replace('/', '_')
                .replace('\\', '_')
            try {
                val dir = getExternalFilesDir(null) ?: filesDir
                if (!dir.exists()) dir.mkdirs()
                val out = File(dir, name)
                FileOutputStream(out).use { os ->
                    os.write((json ?: "{}").toByteArray(StandardCharsets.UTF_8))
                }
                return out.absolutePath
            } catch (e: Exception) {
                throw IllegalStateException("backup_failed")
            }
        }

        @JavascriptInterface
        fun sync(host: String?, port: Int, deviceId: String?, token: String?, recordsJson: String?): String {
            return performSync(host, port, deviceId, token, recordsJson)
        }

        // Same exchange as sync(), run off the WebView thread so background
        // auto-sync never blocks the page; the result goes back to
        // window.__gloveskySyncResult as a JSON string.
        @JavascriptInterface
        fun syncAsync(host: String?, port: Int, deviceId: String?, token: String?, recordsJson: String?) {
            Thread {
                val result = performSync(host, port, deviceId, token, recordsJson)
                runOnUiThread {
                    if (::web.isInitialized) {
                        web.evaluateJavascript(
                            "window.__gloveskySyncResult && window.__gloveskySyncResult(" + JSONObject.quote(result) + ")",
                            null
                        )
                    }
                }
            }.start()
        }

        // QR scan / manual code entry: exchange the pairing code for a device token.
        @JavascriptInterface
        fun redeemAsync(host: String?, port: Int, code: String?) {
            val h = host?.trim().orEmpty()
            val p = if (port <= 0 || port > 65535) 47800 else port
            val pairingCode = code?.replace(Regex("\\s+"), "") ?: ""
            Thread {
                val out = if (h.isEmpty()) {
                    JSONObject().put("ok", false).put("error", "unreachable")
                } else {
                    val body = JSONObject()
                        .put("code", pairingCode)
                        .put("deviceName", Build.MODEL ?: "Android phone")
                        .toString()
                    redeemCode(h, p, body)
                }
                deliverJs("__gloveskyRedeemResult", out.toString())
            }.start()
        }

        // Look for a Glovesky hub on this phone's Wi-Fi: probes every host of the
        // local /24 on the hub port and answers with the ones that reply.
        @JavascriptInterface
        fun discoverAsync(port: Int) {
            val hubPort = if (port <= 0 || port > 65535) 47800 else port
            Thread {
                val prefixes = LinkedHashSet<String>()
                val self = HashSet<String>()
                try {
                    val ifaces = NetworkInterface.getNetworkInterfaces()
                    while (ifaces.hasMoreElements()) {
                        val iface = ifaces.nextElement() ?: continue
                        if (!iface.isUp || iface.isLoopback) continue
                        for (addr in iface.inetAddresses) {
                            if (addr is Inet4Address && !addr.isLoopbackAddress && addr.isSiteLocalAddress) {
                                val b = addr.address
                                prefixes.add(
                                    "${b[0].toInt() and 0xff}.${b[1].toInt() and 0xff}.${b[2].toInt() and 0xff}"
                                )
                                addr.hostAddress?.let { self.add(it) }
                            }
                        }
                    }
                } catch (e: Exception) {
                    // fall through with whatever was collected
                }
                if (prefixes.isEmpty()) {
                    deliverJs("__gloveskyDiscoverResult", JSONObject().put("ok", false).put("error", "no_wifi").toString())
                    return@Thread
                }
                val total = prefixes.size * 254
                val latch = CountDownLatch(total)
                val pool = Executors.newFixedThreadPool(48)
                val found = Collections.synchronizedList(ArrayList<JSONObject>())
                for (prefix in prefixes) {
                    for (i in 1..254) {
                        val ip = "$prefix.$i"
                        pool.execute {
                            try {
                                if (!self.contains(ip)) {
                                    val name = pingHub(ip, hubPort)
                                    if (name != null) {
                                        found.add(
                                            JSONObject()
                                                .put("host", ip)
                                                .put("port", hubPort)
                                                .put("name", name)
                                        )
                                    }
                                }
                            } catch (e: Exception) {
                                // unreachable host, keep scanning
                            } finally {
                                latch.countDown()
                            }
                        }
                    }
                }
                latch.await(10, TimeUnit.SECONDS)
                pool.shutdownNow()
                val hubs = JSONArray()
                synchronized(found) {
                    for (h in found) hubs.put(h)
                }
                val out = JSONObject().put("ok", true).put("hubs", hubs)
                deliverJs("__gloveskyDiscoverResult", out.toString())
            }.start()
        }

        // Ask a discovered Mac to pair: sends the request, then polls until the
        // Mac user taps Allow/Deny (or the hub expires it after ~90s).
        @JavascriptInterface
        fun pairAsync(host: String?, port: Int, deviceId: String?) {
            val h = host?.trim().orEmpty()
            val p = if (port <= 0 || port > 65535) 47800 else port
            val token = pairToken.incrementAndGet()
            if (h.isEmpty()) {
                deliverPair(token, JSONObject().put("ok", false).put("status", "unreachable").toString())
                return
            }
            Thread {
                try {
                    val body = JSONObject()
                        .put("deviceId", deviceId ?: "")
                        .put("deviceName", Build.MODEL ?: "Android phone")
                        .toString()
                    val started = pairRequest(h, p, body)
                    if (!started.optBoolean("ok", false)) {
                        val reason = if (started.optString("error") == "busy") "busy" else "unreachable"
                        deliverPair(token, JSONObject().put("ok", false).put("status", reason).toString())
                        return@Thread
                    }
                    val id = started.optString("id")
                    val deadline = System.currentTimeMillis() + 95_000
                    while (System.currentTimeMillis() < deadline) {
                        if (pairToken.get() != token) return@Thread
                        Thread.sleep(1200)
                        if (pairToken.get() != token) return@Thread
                        val st = pairStatus(h, p, id) ?: continue
                        val status = st.optString("status")
                        if (status == "approved") {
                            val out = JSONObject()
                                .put("ok", true)
                                .put("status", "approved")
                                .put("deviceId", st.optString("deviceId"))
                                .put("token", st.optString("token"))
                            deliverPair(token, out.toString())
                            return@Thread
                        }
                        if (status == "denied" || status == "expired") {
                            deliverPair(token, JSONObject().put("ok", false).put("status", status).toString())
                            return@Thread
                        }
                    }
                    deliverPair(token, JSONObject().put("ok", false).put("status", "expired").toString())
                } catch (e: Exception) {
                    deliverPair(token, JSONObject().put("ok", false).put("status", "unreachable").toString())
                }
            }.start()
        }

        @JavascriptInterface
        fun pairCancel() {
            pairToken.incrementAndGet()
        }

        // Live camera preview; ZXing scans the QR code as soon as it is in frame.
        @JavascriptInterface
        fun scanQr() {
            runOnUiThread {
                if (scanner != null) return@runOnUiThread
                if (checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
                    requestPermissions(arrayOf(Manifest.permission.CAMERA), REQUEST_CAMERA_PERM)
                    return@runOnUiThread
                }
                startQrScanner()
            }
        }

        private fun sha256Hex(data: ByteArray): String {
            return hex(MessageDigest.getInstance("SHA-256").digest(data))
        }

        private fun hmacSha256Hex(key: String, data: ByteArray): String {
            val mac = Mac.getInstance("HmacSHA256")
            mac.init(SecretKeySpec(key.toByteArray(StandardCharsets.UTF_8), "HmacSHA256"))
            return hex(mac.doFinal(data))
        }

        private fun hex(bytes: ByteArray): String {
            val digits = "0123456789abcdef"
            val sb = StringBuilder(bytes.size * 2)
            for (b in bytes) {
                val v = b.toInt() and 0xff
                sb.append(digits[v ushr 4]).append(digits[v and 0x0f])
            }
            return sb.toString()
        }

        private fun randomHex(bytes: Int): String {
            val buf = ByteArray(bytes)
            SecureRandom().nextBytes(buf)
            return hex(buf)
        }

        private fun readBytes(input: InputStream?): ByteArray {
            if (input == null) return ByteArray(0)
            return input.use { it.readBytes() }
        }

        private fun performSync(host: String?, port: Int, deviceId: String?, token: String?, recordsJson: String?): String {
            val out = JSONObject()
            var conn: HttpURLConnection? = null
            try {
                val h = host?.trim().orEmpty()
                if (h.isEmpty()) {
                    out.put("ok", false)
                    out.put("error", "connect")
                    return out.toString()
                }
                val dev = deviceId?.trim().orEmpty()
                val key = token?.trim().orEmpty()
                if (dev.isEmpty() || key.isEmpty()) {
                    out.put("ok", false)
                    out.put("error", "unauthorized")
                    return out.toString()
                }
                val records = try {
                    JSONArray(if (recordsJson.isNullOrEmpty()) "[]" else recordsJson)
                } catch (e: Exception) {
                    JSONArray()
                }
                val body = JSONObject()
                body.put("records", records)
                val payload = body.toString().toByteArray(StandardCharsets.UTF_8)
                val ts = System.currentTimeMillis().toString()
                val nonce = randomHex(16)
                val canonical = "v1\nPOST\n/api/v1/sync\n$ts\n$nonce\n${sha256Hex(payload)}"
                val sig = hmacSha256Hex(key, canonical.toByteArray(StandardCharsets.UTF_8))

                val c = URL("http://$h:$port/api/v1/sync").openConnection() as HttpURLConnection
                conn = c
                c.connectTimeout = 4000
                c.readTimeout = 20000
                c.requestMethod = "POST"
                c.doOutput = true
                c.useCaches = false
                c.setRequestProperty("Content-Type", "application/json; charset=utf-8")
                c.setRequestProperty("Accept", "application/json")
                c.setRequestProperty("x-glovesky-device", dev)
                c.setRequestProperty("x-glovesky-ts", ts)
                c.setRequestProperty("x-glovesky-nonce", nonce)
                c.setRequestProperty("x-glovesky-sig", sig)

                c.setFixedLengthStreamingMode(payload.size)
                c.outputStream.use { os ->
                    os.write(payload)
                    os.flush()
                }

                val status = c.responseCode
                val respBytes = readBytes(if (status >= 400) c.errorStream else c.inputStream)
                val text = String(respBytes, StandardCharsets.UTF_8)

                if (status == 401) {
                    val code = try { JSONObject(text).optString("error", "") } catch (e: Exception) { "" }
                    out.put("ok", false)
                    out.put("error", when (code) {
                        "unknown_device" -> "unknown_device"
                        "stale_request" -> "clock_skew"
                        "replayed" -> "replayed"
                        else -> "unauthorized"
                    })
                    return out.toString()
                }
                if (status == 429) {
                    out.put("ok", false)
                    out.put("error", "rate_limited")
                    return out.toString()
                }
                if (status != 200) {
                    out.put("ok", false)
                    out.put("error", "bad_response")
                    return out.toString()
                }

                val respSig = c.getHeaderField("X-Glovesky-Sig")?.trim()?.lowercase().orEmpty()
                val expected = hmacSha256Hex(key, "res\n${sha256Hex(respBytes)}".toByteArray(StandardCharsets.UTF_8))
                if (respSig.isEmpty() || respSig != expected) {
                    out.put("ok", false)
                    out.put("error", "bad_signature")
                    return out.toString()
                }

                val resp = JSONObject(text)
                if (!resp.optBoolean("ok", false)) {
                    out.put("ok", false)
                    out.put("error", "bad_response")
                    return out.toString()
                }
                val merged = resp.optJSONArray("records")
                out.put("ok", true)
                out.put("records", merged ?: JSONArray())
                out.put("serverTime", resp.optLong("serverTime", 0L))
                return out.toString()
            } catch (e: SocketTimeoutException) {
                out.put("ok", false)
                out.put("error", "timeout")
                return out.toString()
            } catch (e: ConnectException) {
                out.put("ok", false)
                out.put("error", "connect")
                return out.toString()
            } catch (e: Exception) {
                out.put("ok", false)
                out.put("error", "connect")
                return out.toString()
            } finally {
                conn?.disconnect()
            }
        }
    }
}
