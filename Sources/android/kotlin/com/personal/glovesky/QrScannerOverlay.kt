package com.personal.glovesky

import android.app.Activity
import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.drawable.GradientDrawable
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.view.Gravity
import android.view.Surface
import android.view.View
import android.view.ViewGroup
import android.widget.FrameLayout
import android.widget.TextView
import androidx.camera.core.CameraSelector
import androidx.camera.core.ImageAnalysis
import androidx.camera.core.ImageProxy
import androidx.camera.core.Preview
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.view.PreviewView
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleOwner
import androidx.lifecycle.LifecycleRegistry
import com.google.zxing.BinaryBitmap
import com.google.zxing.DecodeHintType
import com.google.zxing.PlanarYUVLuminanceSource
import com.google.zxing.common.HybridBinarizer
import com.google.zxing.qrcode.QRCodeReader
import java.util.concurrent.Executor
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors

// Full-screen live CameraX preview that decodes QR codes with ZXing core as soon
// as one is in frame (no system camera app, no photo saved to storage). CameraX
// handles preview aspect/rotation and the camera lifecycle; ZXing decodes the Y
// plane of each analysed frame.
class QrScannerOverlay(
    private val activity: Activity,
    private val container: FrameLayout,
    private val topInsetDp: Int,
    private val bottomInsetDp: Int,
    private val listener: Listener
) {

    interface Listener {
        fun onQrScanned(text: String)
        fun onQrFailed(reason: String)
        fun onQrCancelled()
    }

    // The overlay owns its own lifecycle: RESUMED arms the camera through
    // CameraX, DESTROYED releases it when the overlay closes.
    private class CameraLifecycle : LifecycleOwner {
        val registry = LifecycleRegistry(this)
        override fun getLifecycle(): Lifecycle = registry
    }

    private val density = activity.resources.displayMetrics.density
    private val main = Handler(Looper.getMainLooper())
    private val mainExecutor = Executor { command -> main.post(command) }
    private val analyzerExecutor: ExecutorService = Executors.newSingleThreadExecutor()
    private val lifecycle = CameraLifecycle()
    private var overlay: FrameLayout? = null
    private var previewView: PreviewView? = null
    private var analysis: ImageAnalysis? = null
    private var provider: ProcessCameraProvider? = null
    private var lastDecodeAt = 0L
    @Volatile private var done = false

    fun start() {
        val root = FrameLayout(activity).apply {
            setBackgroundColor(Color.BLACK)
            isClickable = true
        }
        val pv = PreviewView(activity).apply {
            implementationMode = PreviewView.ImplementationMode.COMPATIBLE
            scaleType = PreviewView.ScaleType.FILL_CENTER
        }
        root.addView(pv, FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT))
        root.addView(ViewfinderView(activity), FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT))

        val cancel = TextView(activity).apply {
            text = "Cancel"
            setTextColor(Color.WHITE)
            textSize = 16f
            gravity = Gravity.CENTER
            minHeight = dp(48)
            setPadding(dp(18), dp(10), dp(18), dp(10))
            background = GradientDrawable().apply {
                setColor(Color.argb(150, 0, 0, 0))
                cornerRadius = dp(24).toFloat()
            }
            isClickable = true
            setOnClickListener { cancel() }
        }
        root.addView(cancel, FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.WRAP_CONTENT,
            FrameLayout.LayoutParams.WRAP_CONTENT,
            Gravity.TOP or Gravity.START
        ).apply { setMargins(dp(16), dp(topInsetDp + 10), 0, 0) })

        val hint = TextView(activity).apply {
            text = "Point the camera at the QR code in Glovesky on your Mac"
            setTextColor(Color.WHITE)
            textSize = 15f
            gravity = Gravity.CENTER
            setPadding(dp(16), dp(10), dp(16), dp(10))
            background = GradientDrawable().apply {
                setColor(Color.argb(150, 0, 0, 0))
                cornerRadius = dp(20).toFloat()
            }
        }
        root.addView(hint, FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT,
            FrameLayout.LayoutParams.WRAP_CONTENT,
            Gravity.BOTTOM
        ).apply { setMargins(dp(24), 0, dp(24), dp(bottomInsetDp + 28)) })

        overlay = root
        previewView = pv
        container.addView(root, FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT))
        lifecycle.registry.currentState = Lifecycle.State.RESUMED
        startCamera(pv)
    }

    private fun startCamera(pv: PreviewView) {
        val future = try {
            ProcessCameraProvider.getInstance(activity)
        } catch (e: Exception) {
            fail("no_camera")
            return
        }
        future.addListener({
            if (done) return@addListener
            val cameraProvider = try {
                future.get()
            } catch (e: Exception) {
                fail("no_camera")
                return@addListener
            }
            provider = cameraProvider
            val preview = Preview.Builder().build().also { it.setSurfaceProvider(pv.surfaceProvider) }
            val imageAnalysis = ImageAnalysis.Builder()
                .setBackpressureStrategy(ImageAnalysis.STRATEGY_KEEP_ONLY_LATEST)
                .setOutputImageFormat(ImageAnalysis.OUTPUT_IMAGE_FORMAT_YUV_420_888)
                .build()
            imageAnalysis.setAnalyzer(analyzerExecutor, object : ImageAnalysis.Analyzer {
                override fun analyze(image: ImageProxy) { analyzeFrame(image) }
            })
            try {
                imageAnalysis.targetRotation = pv.display?.rotation ?: Surface.ROTATION_0
            } catch (e: Exception) { /* ignore */ }
            analysis = imageAnalysis
            val bound = try {
                cameraProvider.bindToLifecycle(lifecycle, CameraSelector.DEFAULT_BACK_CAMERA, preview, imageAnalysis)
                true
            } catch (e: Exception) {
                try {
                    cameraProvider.bindToLifecycle(lifecycle, CameraSelector.DEFAULT_FRONT_CAMERA, preview, imageAnalysis)
                    true
                } catch (e2: Exception) {
                    false
                }
            }
            if (!bound) fail("no_camera")
        }, mainExecutor)
    }

    fun cancel() {
        if (done) return
        cleanup()
        listener.onQrCancelled()
    }

    // CameraX keeps the preview upright when the display rotates; only the
    // analysis rotation has to be nudged if the phone turns mid-scan.
    fun refreshOrientation() {
        val pv = previewView ?: return
        try { analysis?.targetRotation = pv.display?.rotation ?: Surface.ROTATION_0 } catch (e: Exception) { /* ignore */ }
    }

    private fun analyzeFrame(image: ImageProxy) {
        try {
            if (done) return
            val now = SystemClock.elapsedRealtime()
            if (now - lastDecodeAt < 80) return
            lastDecodeAt = now
            val text = decodeFrame(image)
            if (text != null) main.post { finishWith(text) }
        } catch (e: Exception) {
            // A malformed frame should never stop the scan.
        } finally {
            try { image.close() } catch (e: Exception) { /* ignore */ }
        }
    }

    private fun decodeFrame(image: ImageProxy): String? {
        val plane = image.planes.firstOrNull() ?: return null
        val width = image.width
        val height = image.height
        if (width <= 0 || height <= 0) return null
        val buffer = plane.buffer
        val rowStride = plane.rowStride
        val pixelStride = plane.pixelStride
        val yuv = ByteArray(width * height)
        try {
            buffer.rewind()
            val limit = buffer.limit()
            if (pixelStride == 1 && rowStride == width) {
                val len = minOf(yuv.size, limit)
                if (len > 0) buffer.get(yuv, 0, len)
            } else {
                var offset = 0
                for (row in 0 until height) {
                    val rowStart = row * rowStride
                    if (rowStart >= limit) break
                    if (pixelStride == 1) {
                        val len = minOf(width, limit - rowStart)
                        if (len <= 0) break
                        buffer.position(rowStart)
                        buffer.get(yuv, offset, len)
                    } else {
                        for (col in 0 until width) {
                            val idx = rowStart + col * pixelStride
                            if (idx >= limit) break
                            yuv[offset + col] = buffer.get(idx)
                        }
                    }
                    offset += width
                }
            }
        } catch (e: Exception) {
            return null
        }
        val frame = rotateLuma(yuv, width, height, image.imageInfo.rotationDegrees)
        return decode(frame.data, frame.width, frame.height)
    }

    private class Frame(val data: ByteArray, val width: Int, val height: Int)

    // ImageProxy frames are upright only after rotating by rotationDegrees.
    private fun rotateLuma(src: ByteArray, w: Int, h: Int, degrees: Int): Frame {
        val deg = ((degrees % 360) + 360) % 360
        if (deg == 0) return Frame(src, w, h)
        val out = ByteArray(w * h)
        when (deg) {
            90 -> {
                for (y in 0 until h) {
                    val row = y * w
                    for (x in 0 until w) out[x * h + (h - 1 - y)] = src[row + x]
                }
                return Frame(out, h, w)
            }
            180 -> {
                for (i in 0 until w * h) out[w * h - 1 - i] = src[i]
                return Frame(out, w, h)
            }
            else -> {
                for (y in 0 until h) {
                    val row = y * w
                    for (x in 0 until w) out[(w - 1 - x) * h + y] = src[row + x]
                }
                return Frame(out, h, w)
            }
        }
    }

    private fun decode(yuv: ByteArray, width: Int, height: Int): String? {
        return try {
            val source = PlanarYUVLuminanceSource(yuv, width, height, 0, 0, width, height, false)
            val bitmap = BinaryBitmap(HybridBinarizer(source))
            val hints = HashMap<DecodeHintType, Any>()
            hints[DecodeHintType.TRY_HARDER] = true
            QRCodeReader().decode(bitmap, hints).text
        } catch (e: Exception) {
            null
        }
    }

    private fun finishWith(text: String) {
        if (done) return
        cleanup()
        listener.onQrScanned(text)
    }

    private fun fail(reason: String) {
        if (done) return
        cleanup()
        listener.onQrFailed(reason)
    }

    private fun cleanup() {
        if (done) return
        done = true
        try { analysis?.clearAnalyzer() } catch (e: Exception) { /* ignore */ }
        val p = provider
        provider = null
        try { p?.unbindAll() } catch (e: Exception) { /* ignore */ }
        try { lifecycle.registry.currentState = Lifecycle.State.DESTROYED } catch (e: Exception) { /* ignore */ }
        try { analyzerExecutor.shutdownNow() } catch (e: Exception) { /* ignore */ }
        previewView = null
        val root = overlay
        overlay = null
        try { (root?.parent as? ViewGroup)?.removeView(root) } catch (e: Exception) { /* ignore */ }
    }

    private fun dp(value: Int): Int = (value * density).toInt()

    private inner class ViewfinderView(context: Context) : View(context) {
        private val scrim = Paint().apply { color = Color.argb(155, 0, 0, 0) }
        private val frame = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.WHITE
            style = Paint.Style.STROKE
            strokeWidth = 5f * density
            strokeCap = Paint.Cap.ROUND
            strokeJoin = Paint.Join.ROUND
        }

        override fun onDraw(canvas: Canvas) {
            val w = width.toFloat()
            val h = height.toFloat()
            if (w <= 0f || h <= 0f) return
            val size = minOf(w * 0.74f, h * 0.46f)
            val left = (w - size) / 2f
            val top = (h - size) / 2f - 42f * density
            val right = left + size
            val bottom = top + size
            canvas.drawRect(0f, 0f, w, top, scrim)
            canvas.drawRect(0f, bottom, w, h, scrim)
            canvas.drawRect(0f, top, left, bottom, scrim)
            canvas.drawRect(right, top, w, bottom, scrim)
            val c = size * 0.1f
            canvas.drawLine(left, top + c, left, top, frame)
            canvas.drawLine(left, top, left + c, top, frame)
            canvas.drawLine(right - c, top, right, top, frame)
            canvas.drawLine(right, top, right, top + c, frame)
            canvas.drawLine(left, bottom - c, left, bottom, frame)
            canvas.drawLine(left, bottom, left + c, bottom, frame)
            canvas.drawLine(right - c, bottom, right, bottom, frame)
            canvas.drawLine(right, bottom, right, bottom - c, frame)
        }
    }
}
