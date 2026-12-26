package com.personal.glovesky

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.content.ClipData
import android.content.ContentValues
import android.content.Intent
import android.content.SharedPreferences
import android.content.pm.PackageManager
import android.content.res.Configuration
import android.graphics.BitmapFactory
import android.graphics.Color
import android.graphics.drawable.ColorDrawable
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.MediaStore
import android.view.View
import android.view.WindowInsets
import android.view.WindowInsetsController
import android.webkit.JavascriptInterface
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast
import com.google.zxing.BinaryBitmap
import com.google.zxing.DecodeHintType
import com.google.zxing.RGBLuminanceSource
import com.google.zxing.common.HybridBinarizer
import com.google.zxing.qrcode.QRCodeReader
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
import java.util.Collections
import java.util.UUID
import java.util.concurrent.CountDownLatch
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicInteger

// WebView shell around the shared web/ UI. All data lives on the phone (files dir);
// the Mac hub is reached only on the local network (sync, discovery, pairing).
@Suppress("DEPRECATION")
class MainActivity : Activity() {
    companion object {
        private const val REQUEST_FILE = 4321
        private const val REQUEST_QR = 4322
        private const val REQUEST_QR_PERM = 4323
    }

    private lateinit var web: WebView
    private lateinit var stateFile: File
    private lateinit var prefs: SharedPreferences
    @Volatile private var insetTopCss = 0
    @Volatile private var insetBottomCss = 0
    @Volatile private var insetImeCss = 0
    private var filePathCallback: ValueCallback<Array<Uri>>? = null
    private var qrUri: Uri? = null
    private val pairToken = AtomicInteger(0)

    @SuppressLint("SetJavaScriptEnabled")
    public override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        stateFile = File(filesDir, "data.json")
        prefs = getSharedPreferences("glovesky", MODE_PRIVATE)

        web = WebView(this)
        web.setBackgroundColor(getColor(R.color.paper))
        web.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            allowFileAccess = false
            allowContentAccess = false
            // Follow the system text size and keep pinch zoom: the page has no other way to scale.
            textZoom = (resources.configuration.fontScale * 100).toInt().coerceIn(50, 200)
            setSupportZoom(true)
            builtInZoomControls = true
            displayZoomControls = false
        }
        web.webViewClient = WebViewClient()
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

        setContentView(web)
        applyEdgeToEdge()
        applyAppearanceNative(prefs.getString("appearance", "system"))
        web.loadUrl("file:///android_asset/web/index.html")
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
        if (::web.isInitialized) {
            web.evaluateJavascript("window.__gloveskyOnResume && window.__gloveskyOnResume()", null)
        }
    }

    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        if (::web.isInitialized) {
            web.settings.textZoom = (newConfig.fontScale * 100).toInt().coerceIn(50, 200)
            web.requestApplyInsets()
        }
        applyAppearanceNative(prefs.getString("appearance", "system"))
    }

    override fun onBackPressed() {
        if (!::web.isInitialized) { finish(); return }
        web.evaluateJavascript("(window.__gloveskyBack && window.__gloveskyBack()) === true") { handled ->
            if (handled != "true") finish()
        }
    }

    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        if (requestCode == REQUEST_FILE && filePathCallback != null) {
            filePathCallback?.onReceiveValue(
                WebChromeClient.FileChooserParams.parseResult(resultCode, data)
            )
            filePathCallback = null
            return
        }
        if (requestCode == REQUEST_QR) {
            val uri = qrUri
            qrUri = null
            if (resultCode != RESULT_OK || uri == null) {
                cleanupQr(uri)
                deliverJs("__gloveskyQrResult", JSONObject().put("ok", false).put("error", "cancelled").toString())
                return
            }
            Thread {
                val text = decodeQr(uri)
                cleanupQr(uri)
                val out = JSONObject()
                if (text != null) {
                    out.put("ok", true)
                    out.put("text", text)
                } else {
                    out.put("ok", false)
                    out.put("error", "no_qr")
                }
                deliverJs("__gloveskyQrResult", out.toString())
            }.start()
            return
        }
        super.onActivityResult(requestCode, resultCode, data)
    }

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (requestCode == REQUEST_QR_PERM) {
            if (grantResults.isNotEmpty() && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
                launchQrCapture()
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

    // ---------- pairing QR (camera photo → ZXing) ----------

    private fun launchQrCapture() {
        try {
            val values = ContentValues().apply {
                put(MediaStore.Images.Media.DISPLAY_NAME, "glovesky-qr.jpg")
                put(MediaStore.Images.Media.MIME_TYPE, "image/jpeg")
            }
            val uri = contentResolver.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values)
            if (uri == null) {
                deliverJs("__gloveskyQrResult", JSONObject().put("ok", false).put("error", "no_camera").toString())
                return
            }
            qrUri = uri
            val intent = Intent(MediaStore.ACTION_IMAGE_CAPTURE).apply {
                putExtra(MediaStore.EXTRA_OUTPUT, uri)
                clipData = ClipData.newRawUri("qr", uri)
                addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION or Intent.FLAG_GRANT_READ_URI_PERMISSION)
            }
            startActivityForResult(intent, REQUEST_QR)
        } catch (e: Exception) {
            cleanupQr(qrUri)
            qrUri = null
            deliverJs("__gloveskyQrResult", JSONObject().put("ok", false).put("error", "no_camera").toString())
        }
    }

    private fun cleanupQr(uri: Uri?) {
        if (uri == null) return
        try { contentResolver.delete(uri, null, null) } catch (e: Exception) { /* ignore */ }
    }

    private fun decodeQr(uri: Uri): String? {
        return try {
            val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
            contentResolver.openInputStream(uri)?.use { BitmapFactory.decodeStream(it, null, bounds) }
            var sample = 1
            val maxDim = maxOf(bounds.outWidth, bounds.outHeight)
            while (maxDim / sample > 1600) sample *= 2
            val opts = BitmapFactory.Options().apply { inSampleSize = sample }
            val bmp = contentResolver.openInputStream(uri)?.use { BitmapFactory.decodeStream(it, null, opts) } ?: return null
            val w = bmp.width
            val h = bmp.height
            val pixels = IntArray(w * h)
            bmp.getPixels(pixels, 0, w, 0, 0, w, h)
            bmp.recycle()
            val source = RGBLuminanceSource(w, h, pixels)
            val bitmap = BinaryBitmap(HybridBinarizer(source))
            val hints = HashMap<DecodeHintType, Any>()
            hints[DecodeHintType.TRY_HARDER] = true
            hints[DecodeHintType.ALSO_INVERTED] = true
            QRCodeReader().decode(bitmap, hints).text
        } catch (e: Exception) {
            null
        }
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
        fun sync(host: String?, port: Int, code: String?, recordsJson: String?): String {
            return performSync(host, port, code, recordsJson)
        }

        // Same exchange as sync(), run off the WebView thread so background
        // auto-sync never blocks the page; the result goes back to
        // window.__gloveskySyncResult as a JSON string.
        @JavascriptInterface
        fun syncAsync(host: String?, port: Int, code: String?, recordsJson: String?) {
            Thread {
                val result = performSync(host, port, code, recordsJson)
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
                                .put("code", st.optString("code"))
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

        // Take a photo of the QR code shown in the Mac app; ZXing reads it back.
        @JavascriptInterface
        fun scanQr() {
            runOnUiThread {
                if (Build.VERSION.SDK_INT < 29 &&
                    checkSelfPermission(Manifest.permission.WRITE_EXTERNAL_STORAGE) != PackageManager.PERMISSION_GRANTED
                ) {
                    requestPermissions(arrayOf(Manifest.permission.WRITE_EXTERNAL_STORAGE), REQUEST_QR_PERM)
                    return@runOnUiThread
                }
                launchQrCapture()
            }
        }

        private fun performSync(host: String?, port: Int, code: String?, recordsJson: String?): String {
            val out = JSONObject()
            var conn: HttpURLConnection? = null
            try {
                val h = host?.trim().orEmpty()
                if (h.isEmpty()) {
                    out.put("ok", false)
                    out.put("error", "connect")
                    return out.toString()
                }
                val records = try {
                    JSONArray(if (recordsJson.isNullOrEmpty()) "[]" else recordsJson)
                } catch (e: Exception) {
                    JSONArray()
                }
                val body = JSONObject()
                body.put("code", code ?: "")
                body.put("records", records)

                val c = URL("http://$h:$port/api/v1/sync").openConnection() as HttpURLConnection
                conn = c
                c.connectTimeout = 4000
                c.readTimeout = 20000
                c.requestMethod = "POST"
                c.doOutput = true
                c.useCaches = false
                c.setRequestProperty("Content-Type", "application/json; charset=utf-8")
                c.setRequestProperty("Accept", "application/json")
                c.setRequestProperty("x-pair-code", code ?: "")

                val payload = body.toString().toByteArray(StandardCharsets.UTF_8)
                c.setFixedLengthStreamingMode(payload.size)
                c.outputStream.use { os ->
                    os.write(payload)
                    os.flush()
                }

                val status = c.responseCode
                val text = readText(if (status >= 400) c.errorStream else c.inputStream)

                if (status == 401) {
                    out.put("ok", false)
                    out.put("error", "wrong_pair_code")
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
