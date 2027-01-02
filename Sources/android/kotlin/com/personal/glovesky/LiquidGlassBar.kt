package com.personal.glovesky

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.LinearGradient
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RadialGradient
import android.graphics.Rect
import android.graphics.RectF
import android.graphics.RenderEffect
import android.graphics.RenderNode
import android.graphics.RuntimeShader
import android.graphics.Shader
import android.graphics.Typeface
import android.os.Build
import android.os.SystemClock
import android.provider.Settings
import android.view.Choreographer
import android.view.HapticFeedbackConstants
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import org.json.JSONObject
import kotlin.math.abs
import kotlin.math.ceil
import kotlin.math.cos
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sin
import kotlin.math.sqrt

// Native Liquid Glass navigation bar for Android 13+. It records the WebView
// behind the pill into a RenderNode, blurs it, then draws it back through an
// AGSL refraction shader. Pressing a tab swells the selection into a clear
// glass drop with chromatic fringes that can be dragged across the bar.
// The interaction and shader approach follow southstar21-patches' floating bar
// (github.com/southstar21dev/southstar21-patches) and Kyant's AndroidLiquidGlass
// lens (Apache-2.0, see web/licenses/AndroidLiquidGlass-Apache-2.0.txt).
@SuppressLint("ViewConstructor", "NewApi")
class LiquidGlassBar(
    context: Context,
    private val backdropView: View,
    private val listener: Listener
) : ViewGroup(context) {

    interface Listener {
        fun onTab(id: String)
        fun onFallback()
    }

    companion object {
        private val IDS = listOf("dash", "services", "costs", "reminders", "reports", "garage")
        private val ICONS = mapOf(
            "dash" to "dashboard",
            "services" to "build",
            "costs" to "receipt_long",
            "reminders" to "notifications",
            "reports" to "bar_chart",
            "garage" to "directions_car"
        )

        private const val BAR_SHADER = """
uniform shader content;
layout(color) uniform half4 sdrWhite;
uniform float2 origin;
uniform float2 size;
uniform float radius;
uniform float bezel;
uniform float strength;
uniform float dispersion;
uniform half4 tint;
uniform float dark;
uniform float saturation;
uniform float edgeClear;
uniform float edgeWidth;
uniform float sideGlare;
uniform float2 light;
uniform float rimK;
uniform float4 glint;
uniform float2 glintOpp;

float sdRoundRect(float2 p, float2 b, float r) {
  float2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

float bendProfile(float t) {
  float t2 = t * t;
  return t2 * t2 * t * (4.0 - 3.0 * t);
}

half4 main(float2 coord) {
  float2 halfSize = size * 0.5;
  float2 p = coord - origin - halfSize;
  float sd = sdRoundRect(p, halfSize, radius);
  float coverage = clamp(0.5 - sd, 0.0, 1.0);
  if (coverage <= 0.0) return half4(0.0);
  half w = sdrWhite.g;
  float e = 0.75;
  float2 n = float2(
    sdRoundRect(p + float2(e, 0.0), halfSize, radius) - sdRoundRect(p - float2(e, 0.0), halfSize, radius),
    sdRoundRect(p + float2(0.0, e), halfSize, radius) - sdRoundRect(p - float2(0.0, e), halfSize, radius));
  n = n / max(length(n), 1e-4);
  float t = clamp(1.0 + sd / bezel, 0.0, 1.0);
  float bend = bendProfile(t);
  float2 src = coord + n * bend * strength;
  float2 fringe = n * bend * dispersion;
  half4 col;
  col.r = 0.5 * (content.eval(src + fringe).r + content.eval(src + fringe * 0.5).r);
  col.g = content.eval(src).g;
  col.b = 0.5 * (content.eval(src - fringe).b + content.eval(src - fringe * 0.5).b);
  col.a = content.eval(src).a;
  half luma = dot(col.rgb, half3(0.2126, 0.7152, 0.0722));
  col.rgb = mix(half3(luma), col.rgb, saturation);
  float clearing = 1.0 - smoothstep(0.0, edgeWidth, -sd);
  half amount = tint.a * (1.0 - edgeClear * clearing * clearing);
  col.rgb = mix(col.rgb, tint.rgb * w, amount);
  col.a = mix(col.a, 1.0, amount);
  float rim = smoothstep(0.55, 1.0, t);
  float spec = pow(max(dot(n, light), 0.0), 2.0) + 0.45 * pow(max(dot(n, -light), 0.0), 2.0);
  col.rgb += half3(rim * spec * mix(0.22, 0.18, dark) * rimK) * w;
  col.rgb += half3(rim * pow(abs(n.x), 3.0) * sideGlare * rimK) * w;
  float2 ga = p - glint.xy;
  float2 gb = p - glintOpp;
  float gk = -0.5 / max(glint.z * glint.z, 1.0);
  float g = exp(dot(ga, ga) * gk) + 0.35 * exp(dot(gb, gb) * gk);
  col.rgb += half3(rim * g * glint.w) * w;
  float top = 1.0 - smoothstep(0.0, size.y * 0.55, coord.y - origin.y);
  col.rgb += half3(top * mix(0.06, 0.03, dark)) * w;
  col.a = clamp(col.a, 0.0, 1.0);
  col.rgb = clamp(col.rgb, 0.0, w * col.a);
  return col * coverage;
}
"""

        // Kyant0/AndroidLiquidGlass's lens (Apache-2.0), the drop southstar21 draws: seven-tap
        // dispersion, surface darkening, inner shadow and a 45 degree highlight.
        private const val DROP_SHADER = """
uniform shader content;
layout(color) uniform half4 sdrWhite;
uniform float2 center;
uniform float2 halfSize;
uniform float radius;
uniform float mag;
uniform float band;
uniform float amount;
uniform float chromaticAberration;
uniform float darken;
uniform float innerRadius;
uniform float innerAlpha;
uniform float highlightWidth;
uniform float highlight;
uniform float2 light;
uniform float4 glint;
uniform float2 glintOpp;
uniform float2 barCenter;
uniform float2 barHalf;
uniform float barRadius;
uniform half4 barTint;
uniform float saturation;
uniform half4 wash;

float sdRoundedRect(float2 coord, float2 halfSize, float radius) {
  float2 cornerCoord = abs(coord) - (halfSize - float2(radius));
  float outside = length(max(cornerCoord, 0.0)) - radius;
  float inside = min(max(cornerCoord.x, cornerCoord.y), 0.0);
  return outside + inside;
}

float2 gradSdRoundedRect(float2 coord, float2 halfSize, float radius) {
  float2 s = float2(coord.x < 0.0 ? -1.0 : 1.0, coord.y < 0.0 ? -1.0 : 1.0);
  float2 cornerCoord = abs(coord) - (halfSize - float2(radius));
  float2 outside = max(cornerCoord, 0.0);
  float len = length(outside);
  if ((cornerCoord.x >= 0.0 || cornerCoord.y >= 0.0) && len > 1e-4) {
    return s * (outside / len);
  }
  float gradX = step(cornerCoord.y, cornerCoord.x);
  return s * float2(gradX, 1.0 - gradX);
}

float circleMap(float x) {
  return 1.0 - sqrt(max(0.0, 1.0 - x * x));
}

half4 main(float2 coord) {
  float2 c = coord - center;
  float sd = sdRoundedRect(c, halfSize, radius);
  float coverage = clamp(0.5 - sd, 0.0, 1.0);
  if (coverage <= 0.0) return half4(0.0);
  half w = sdrWhite.g;
  float2 base = center + c / mag;
  float gradRadius = min(radius * 1.5, min(halfSize.x, halfSize.y));
  float2 grad = gradSdRoundedRect(c, halfSize, gradRadius);
  grad = grad / max(length(grad), 1e-4);
  half4 color = half4(0.0);
  if (-sd >= band) {
    color = content.eval(base);
  } else {
    float d = circleMap(1.0 - -min(sd, 0.0) / band) * amount;
    float2 refracted = base + d * grad;
    float intensity = chromaticAberration * ((c.x * c.y) / max(halfSize.x * halfSize.y, 1.0));
    float2 dispersed = d * grad * intensity;
    half4 red = content.eval(refracted + dispersed);
    color.r += red.r / 3.5; color.a += red.a / 7.0;
    half4 orange = content.eval(refracted + dispersed * (2.0 / 3.0));
    color.r += orange.r / 3.5; color.g += orange.g / 7.0; color.a += orange.a / 7.0;
    half4 yellow = content.eval(refracted + dispersed * (1.0 / 3.0));
    color.r += yellow.r / 3.5; color.g += yellow.g / 3.5; color.a += yellow.a / 7.0;
    half4 green = content.eval(refracted);
    color.g += green.g / 3.5; color.a += green.a / 7.0;
    half4 cyan = content.eval(refracted - dispersed * (1.0 / 3.0));
    color.g += cyan.g / 3.5; color.b += cyan.b / 3.0; color.a += cyan.a / 7.0;
    half4 blue = content.eval(refracted - dispersed * (2.0 / 3.0));
    color.b += blue.b / 3.0; color.a += blue.a / 7.0;
    half4 purple = content.eval(refracted - dispersed);
    color.r += purple.r / 7.0; color.b += purple.b / 3.0; color.a += purple.a / 7.0;
  }
  // Where the drop lies over the bar, show the bar's own tinted glass underneath,
  // not the raw page: southstar records the bar itself; this matches its material.
  float bd = sdRoundedRect(coord - barCenter, barHalf, barRadius);
  float inBar = clamp(0.5 - bd, 0.0, 1.0);
  if (inBar > 0.0) {
    half luma = dot(color.rgb, half3(0.2126, 0.7152, 0.0722));
    color.rgb = mix(color.rgb, mix(half3(luma), color.rgb, saturation), inBar);
    half amount = barTint.a * inBar;
    color.rgb = mix(color.rgb, barTint.rgb * w, amount);
    color.a = mix(color.a, 1.0, amount);
  }
  // A soft grey wash over the whole drop, like Instagram's simple glass pill.
  color.rgb = mix(color.rgb, wash.rgb * w, wash.a);
  color.a = mix(color.a, 1.0, wash.a);
  color.rgb = mix(color.rgb, half3(0.0), darken);
  float inner = 1.0 - smoothstep(0.0, max(innerRadius, 1.0), -sd);
  color.rgb *= 1.0 - innerAlpha * inner;
  float lit = abs(dot(grad, light));
  float rim = 1.0 - smoothstep(0.0, max(highlightWidth, 1.0), -sd);
  float2 ga = c - glint.xy;
  float2 gb = c - glintOpp;
  float gk = -0.5 / max(glint.z * glint.z, 1.0);
  float g = exp(dot(ga, ga) * gk) + 0.35 * exp(dot(gb, gb) * gk);
  float gband = 1.0 - smoothstep(0.0, max(highlightWidth * 2.5, 1.0), -sd);
  half shine = half(highlight * lit * rim + gband * g * glint.w);
  color.rgb += half3(shine) * w;
  color.a = max(color.a, shine);
  color.a = clamp(color.a, 0.0, 1.0);
  color.rgb = clamp(color.rgb, 0.0, w * color.a);
  return color * coverage;
}
"""
    }

    private class Spring(
        var stiffness: Float,
        dampingRatio: Float,
        var epsilon: Float
    ) {
        var value = 0f
        var target = 0f
        var velocity = 0f
        private val damping = 2f * dampingRatio * sqrt(stiffness)

        fun step(dt: Float) {
            var remaining = dt
            while (remaining > 0f) {
                val h = min(remaining, 1f / 240f)
                val force = -stiffness * (value - target) - damping * velocity
                velocity += force * h
                value += velocity * h
                remaining -= h
            }
            if (isAtRest()) {
                value = target
                velocity = 0f
            }
        }

        fun snap(v: Float) {
            value = v
            target = v
            velocity = 0f
        }

        fun isAtRest(): Boolean =
            abs(velocity) < epsilon * 10f && abs(value - target) < epsilon
    }

    private data class TabData(
        val id: String,
        val label: String,
        val badge: Int,
        val spoken: String
    )

    private data class Palette(
        val surface: Int,
        val surfaceContainer: Int,
        val onSurface: Int,
        val onSurfaceVariant: Int,
        val secondaryContainer: Int,
        val onSecondaryContainer: Int,
        val primary: Int,
        val error: Int,
        val onError: Int,
        val outlineVariant: Int
    )

    private data class GlassStyle(
        val blur: Float = 8f,
        val refraction: Float = 60f,
        val opacity: Float = 86f,
        val vibrancy: Float = 140f,
        val clarity: Float = 30f,
        val rim: Float = 100f,
        val glare: Float = 30f,
        val shadow: Float = 50f,
        val drop: Float = 130f,
        val tilt: Boolean = true
    )

    private val density = resources.displayMetrics.density
    private fun dp(v: Float): Float = v * density

    private val barHeight = dp(56f)
    private val tabPadding = dp(4f)
    private val expansionTop = dp(12f)
    private val touchSlop = dp(8f)

    private val capsule = RectF()
    private val inner = RectF()
    private val slotLeft = FloatArray(6)
    private var slotWidth = 0f
    private var bottomInsetPx = 0
    private var imePx = 0

    private var selectedId = "dash"
    private var selectedIndex = 0
    private var previewIndex = -1
    private var visibleState = false
    private var effectiveVisible = false
    private var dark = false
    private var failed = false
    private var fallbackSent = false
    private var geometryReady = false
    private var glassStyle = GlassStyle()
    private var attached = false
    private var activityActive = true
    private var tiltAngle = 0f
    private var nodeBlurPx = -1f
    private var lastPillLeft = Float.NaN
    private var lastPillTop = Float.NaN
    private var lastPillW = Float.NaN
    private var lastPillH = Float.NaN

    private var tabs: List<TabData> = IDS.map { TabData(it, it, 0, it) }
    private var palette = Palette(
        surface = 0xFFF4F4F2.toInt(),
        surfaceContainer = 0xFFF3EDF7.toInt(),
        onSurface = 0xFF1D1B20.toInt(),
        onSurfaceVariant = 0xFF49454F.toInt(),
        secondaryContainer = 0xFFE8DEF8.toInt(),
        onSecondaryContainer = 0xFF1D192B.toInt(),
        primary = 0xFF6750A4.toInt(),
        error = 0xFFB3261E.toInt(),
        onError = 0xFFFFFFFF.toInt(),
        outlineVariant = 0xFFCAC4D0.toInt()
    )

    private val selX = Spring(1000f, 0.9f, 0.3f)
    private val selW = Spring(900f, 0.85f, 0.25f)
    private val press = Spring(560f, 0.62f, 0.001f)
    private val scaleX = Spring(300f, 0.55f, 0.002f)
    private val scaleY = Spring(300f, 0.6f, 0.002f)
    private val glow = Spring(300f, 0.5f, 0.002f)
    private val lean = Spring(300f, 1f, 0.5f)
    private val hoverX = Spring(750f, 0.9f, 0.3f)
    private val hoverAmt = Spring(450f, 0.9f, 0.002f)
    private var hoverIndex = -1
    private val tiltLight = GlassTiltLight(context.applicationContext) { angle ->
        tiltAngle = angle
        barEffectDirty = true
        invalidate()
    }

    private val children = ArrayList<TabView>()

    private var pressing = false
    private var dragging = false
    private var activePointer = -1
    private var downX = 0f
    private var downY = 0f
    private var downTab = 0
    private var dragAnchor = 0f
    private var lastMoveX = 0f
    private var lastMoveT = 0L
    private var dragVX = 0f
    private var dragTarget = 0
    private var glowX = 0f
    private var glowY = 0f

    private var outlinedTypeface: Typeface? = null
    private var filledTypeface: Typeface? = null

    private var backdropNode: RenderNode? = null
    private var glassNode: RenderNode? = null
    private var dropNode: RenderNode? = null
    private var nodeW = 0
    private var nodeH = 0
    private var nodePad = 0
    private var blurEffect: RenderEffect? = null
    private var barShader: RuntimeShader? = null
    private var dropShader: RuntimeShader? = null
    private var barEffect: RenderEffect? = null
    private var barEffectDirty = true
    private var backdropDirty = true
    private var shaderFailed = false
    private var recordedOriginX = Float.NaN
    private var recordedOriginY = Float.NaN

    private val frameCallback = Choreographer.FrameCallback { frameTimeNanos ->
        frameScheduled = false
        val now = frameTimeNanos / 1_000_000_000f
        val dt = if (lastFrameTime > 0f) (now - lastFrameTime).coerceIn(0f, 0.05f) else 1f / 60f
        lastFrameTime = now
        stepFrame(dt)
        invalidate()
        if (animating()) scheduleFrame()
    }
    private var frameScheduled = false
    private var lastFrameTime = 0f

    private val shadowPaint = Paint(Paint.ANTI_ALIAS_FLAG)
    private val dropShadowPaint = Paint(Paint.ANTI_ALIAS_FLAG)
    private val restPaint = Paint(Paint.ANTI_ALIAS_FLAG)
    private val glowPaint = Paint(Paint.ANTI_ALIAS_FLAG)
    private val rimPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE }
    private val capsulePath = Path()
    private val tmpRect = RectF()
    private val pillRect = RectF()
    private val shaderMatrix = Matrix()
    private var glowShader: RadialGradient? = null
    private var rimShader: LinearGradient? = null
    private var rimShaderKey = 0L

    init {
        setWillNotDraw(false)
        clipChildren = false
        clipToPadding = false
        importantForAccessibility = IMPORTANT_FOR_ACCESSIBILITY_NO
        try {
            val base = Typeface.Builder(context.assets, "web/fonts/MaterialSymbolsRounded-nav.ttf")
            outlinedTypeface = base.setFontVariationSettings("'FILL' 0").build()
        } catch (_: Throwable) { outlinedTypeface = null }
        try {
            val base = Typeface.Builder(context.assets, "web/fonts/MaterialSymbolsRounded-nav.ttf")
            filledTypeface = base.setFontVariationSettings("'FILL' 1").build()
        } catch (_: Throwable) { filledTypeface = null }
        if (outlinedTypeface == null) outlinedTypeface = Typeface.DEFAULT
        if (filledTypeface == null) filledTypeface = outlinedTypeface

        for (i in IDS.indices) {
            val tab = TabView(i)
            tab.isClickable = true
            tab.isFocusable = true
            tab.setOnClickListener { selectFromUser(i) }
            children.add(tab)
            addView(tab)
        }
        updateTabVisuals()
    }

    fun updateState(json: JSONObject) {
        val newVisible = json.optBoolean("visible", false)
        val newDark = json.optBoolean("dark", false)
        val newActive = json.optString("active", selectedId)
        var colorsChanged = newDark != dark
        dark = newDark
        if (json.optJSONObject("colors") != null) {
            val c = json.optJSONObject("colors")!!
            val old = palette
            palette = Palette(
                surface = colorOf(c, "surface", old.surface),
                surfaceContainer = colorOf(c, "surfaceContainer", old.surfaceContainer),
                onSurface = colorOf(c, "onSurface", old.onSurface),
                onSurfaceVariant = colorOf(c, "onSurfaceVariant", old.onSurfaceVariant),
                secondaryContainer = colorOf(c, "secondaryContainer", old.secondaryContainer),
                onSecondaryContainer = colorOf(c, "onSecondaryContainer", old.onSecondaryContainer),
                primary = colorOf(c, "primary", old.primary),
                error = colorOf(c, "error", old.error),
                onError = colorOf(c, "onError", old.onError),
                outlineVariant = colorOf(c, "outlineVariant", old.outlineVariant)
            )
            if (palette != old) {
                colorsChanged = true
                barEffectDirty = true
            }
        }
        val g = json.optJSONObject("glass")
        if (g != null) {
            val old = glassStyle
            val next = GlassStyle(
                blur = g.optDouble("blur", old.blur.toDouble()).toFloat().coerceIn(0f, 30f),
                refraction = g.optDouble("refraction", old.refraction.toDouble()).toFloat().coerceIn(0f, 100f),
                opacity = g.optDouble("opacity", old.opacity.toDouble()).toFloat().coerceIn(20f, 100f),
                vibrancy = g.optDouble("vibrancy", old.vibrancy.toDouble()).toFloat().coerceIn(50f, 200f),
                clarity = g.optDouble("clarity", old.clarity.toDouble()).toFloat().coerceIn(0f, 100f),
                rim = g.optDouble("rim", old.rim.toDouble()).toFloat().coerceIn(0f, 200f),
                glare = g.optDouble("glare", old.glare.toDouble()).toFloat().coerceIn(0f, 100f),
                shadow = g.optDouble("shadow", old.shadow.toDouble()).toFloat().coerceIn(0f, 100f),
                drop = g.optDouble("drop", old.drop.toDouble()).toFloat().coerceIn(100f, 160f),
                tilt = g.optBoolean("tilt", old.tilt)
            )
            if (next != old) {
                glassStyle = next
                if (next.blur != old.blur || next.refraction != old.refraction) discardNodes()
                barEffectDirty = true
                backdropDirty = true
                updateTiltSensor()
                invalidate()
            }
        }
        val arr = json.optJSONArray("tabs")
        if (arr != null) {
            val list = ArrayList<TabData>()
            for (i in 0 until arr.length()) {
                val o = arr.optJSONObject(i) ?: continue
                val id = o.optString("id", "")
                if (id !in IDS) continue
                val label = o.optString("label", "")
                val badge = o.optInt("badge", 0)
                val spoken = o.optString("spoken", label)
                list.add(TabData(id, label, badge, spoken))
            }
            if (list.isNotEmpty()) {
                tabs = list
                for (i in children.indices) {
                    val data = tabs.firstOrNull { it.id == IDS[i] }
                    children[i].applyData(data?.label ?: "", data?.badge ?: 0, data?.spoken ?: "")
                }
            }
        }
        val newIndex = IDS.indexOf(newActive)
        if (newIndex >= 0 && newIndex != selectedIndex && !dragging) {
            selectedIndex = newIndex
            selectedId = newActive
            previewIndex = -1
            targetSelection(selectedIndex)
        } else if (newIndex >= 0) {
            selectedId = newActive
        }
        val wasVisible = effectiveVisible
        visibleState = newVisible
        applyEffectiveVisibility()
        if (wasVisible != effectiveVisible) {
            if (!effectiveVisible) cancelPressAndDrag()
            backdropDirty = true
        }
        if (colorsChanged) backdropDirty = true
        updateTabVisuals()
        invalidateBackdrop()
    }

    fun setWindowInsets(bottomInset: Int, imeBottom: Int) {
        var changed = false
        if (bottomInset != bottomInsetPx) {
            bottomInsetPx = bottomInset
            changed = true
        }
        if (imeBottom != imePx) {
            imePx = imeBottom
            changed = true
            val wasVisible = effectiveVisible
            applyEffectiveVisibility()
            if (wasVisible != effectiveVisible && !effectiveVisible) cancelPressAndDrag()
            backdropDirty = true
        }
        if (changed) {
            requestLayout()
            invalidate()
        }
    }

    // The bar stays fixed while scrolling: no tuck/shrink, so the captured
    // backdrop and refraction stay aligned through the whole scroll.
    @Suppress("UNUSED_PARAMETER")
    fun setCompact(on: Boolean) {
    }

    fun invalidateBackdrop() {
        backdropDirty = true
        postInvalidateOnAnimation()
    }

    override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) {
        val w = MeasureSpec.getSize(widthMeasureSpec)
        val h = (expansionTop + barHeight + dp(12f) + bottomInsetPx + 0.5f).toInt()
        setMeasuredDimension(w, max(1, h))
    }

    override fun onSizeChanged(w: Int, h: Int, oldw: Int, oldh: Int) {
        super.onSizeChanged(w, h, oldw, oldh)
        val wasReady = geometryReady
        updateGeometry()
        if (!wasReady && geometryReady) {
            selW.snap(selectionWidth())
            selX.snap(slotCenter(selectedIndex) - selW.value / 2f)
            backdropDirty = true
        } else if (wasReady) {
            backdropDirty = true
            barEffectDirty = true
            targetSelection(selectedIndex)
        }
    }

    override fun onLayout(changed: Boolean, l: Int, t: Int, r: Int, b: Int) {
        updateGeometry()
        for (i in children.indices) {
            val left = (inner.left + i * slotWidth).toInt()
            val right = (inner.left + (i + 1) * slotWidth).toInt()
            children[i].layout(left, inner.top.toInt(), right, inner.bottom.toInt())
        }
    }

    private fun updateGeometry() {
        val w = width.toFloat()
        if (w <= 0f) return
        val sideMargin = dp(8f)
        val cw = min(dp(440f), w - sideMargin * 2f)
        val left = (w - cw) / 2f
        val top = expansionTop
        val bottom = top + barHeight
        val changed = capsule.left != left || capsule.top != top || capsule.right != left + cw || capsule.bottom != bottom
        capsule.set(left, top, left + cw, bottom)
        inner.set(left + tabPadding, top + tabPadding, left + cw - tabPadding, bottom - tabPadding)
        slotWidth = inner.width() / 6f
        for (i in 0 until 6) slotLeft[i] = inner.left + i * slotWidth
        geometryReady = true
        if (changed) {
            backdropDirty = true
            barEffectDirty = true
        }
    }

    // The selected capsule is exactly one tab wide and the height of the icon row
    // inside the pill's 4dp padding, so it centers on the tab and stays inside the pill.
    private fun selectionWidth(): Float = if (slotWidth > 0f) min(inner.width(), slotWidth) else slotWidth

    private fun slotCenter(index: Int): Float = slotLeft[index] + slotWidth / 2f

    private fun applyEffectiveVisibility() {
        val eff = visibleState && imePx == 0
        if (eff == effectiveVisible) return
        effectiveVisible = eff
        val vis = if (eff) View.VISIBLE else View.INVISIBLE
        for (c in children) c.visibility = vis
        if (!eff) {
            previewIndex = -1
            hoverIndex = -1
            hoverAmt.snap(0f)
            updateTabVisuals()
        }
        updateTiltSensor()
        postInvalidateOnAnimation()
    }

    private fun updateTiltSensor() {
        val on = attached && activityActive && effectiveVisible && glassStyle.tilt && !failed
        tiltLight.setActive(on)
        if (!on && tiltAngle != 0f) {
            tiltAngle = 0f
            barEffectDirty = true
            invalidate()
        }
    }

    fun setActivityActive(on: Boolean) {
        if (activityActive == on) return
        activityActive = on
        updateTiltSensor()
    }

    override fun onAttachedToWindow() {
        super.onAttachedToWindow()
        attached = true
        updateTiltSensor()
    }

    override fun onDetachedFromWindow() {
        super.onDetachedFromWindow()
        attached = false
        updateTiltSensor()
        try { Choreographer.getInstance().removeFrameCallback(frameCallback) } catch (_: Throwable) { }
        frameScheduled = false
    }

    private fun isShownBar(): Boolean = effectiveVisible && visibility == View.VISIBLE && !failed

    override fun dispatchTouchEvent(ev: MotionEvent): Boolean {
        if (!isShownBar()) return false
        if (ev.actionMasked == MotionEvent.ACTION_DOWN) {
            clearHover()
            if (!hitBar(ev.x, ev.y)) return false
            beginPress(ev.x, ev.y, ev.getPointerId(ev.actionIndex))
        }
        val handled = super.dispatchTouchEvent(ev)
        if (!handled && ev.actionMasked == MotionEvent.ACTION_DOWN) {
            cancelPressAndDrag()
            activePointer = -1
            return false
        }
        when (ev.actionMasked) {
            MotionEvent.ACTION_UP -> {
                if (!dragging && pressing) endTap()
                activePointer = -1
            }
            MotionEvent.ACTION_CANCEL -> {
                if (pressing || dragging) cancelPressAndDrag()
                activePointer = -1
            }
            MotionEvent.ACTION_POINTER_UP -> {
                if (ev.getPointerId(ev.actionIndex) == activePointer) {
                    if (pressing || dragging) cancelPressAndDrag()
                    activePointer = -1
                }
            }
            MotionEvent.ACTION_OUTSIDE -> {
                if (pressing || dragging) cancelPressAndDrag()
                activePointer = -1
            }
        }
        return handled
    }

    override fun dispatchHoverEvent(ev: MotionEvent): Boolean {
        if (!isShownBar()) {
            clearHover()
            return false
        }
        when (ev.actionMasked) {
            MotionEvent.ACTION_HOVER_ENTER, MotionEvent.ACTION_HOVER_MOVE -> {
                if (geometryReady && hitBar(ev.x, ev.y) && ev.x >= inner.left && ev.x <= inner.right) {
                    setHover(tabAt(ev.x))
                    return true
                }
                clearHover()
                return false
            }
            MotionEvent.ACTION_HOVER_EXIT -> {
                clearHover()
                return true
            }
        }
        return super.dispatchHoverEvent(ev)
    }

    private fun setHover(index: Int) {
        if (index == hoverIndex) return
        hoverIndex = index
        if (index >= 0 && geometryReady && slotWidth > 0f) {
            val w = selectionWidth()
            val hx = slotCenter(index) - w / 2f
            if (hoverAmt.value <= 0.01f) hoverX.snap(hx) else hoverX.target = hx
            hoverAmt.target = if (index == selectedIndex) 0f else 1f
        } else {
            hoverAmt.target = 0f
        }
        startFrameLoop()
        invalidate()
    }

    private fun clearHover() {
        if (hoverIndex < 0 && hoverAmt.target == 0f) return
        hoverIndex = -1
        hoverAmt.target = 0f
        startFrameLoop()
        invalidate()
    }

    private fun activePointerIndex(ev: MotionEvent): Int = ev.findPointerIndex(activePointer)

    override fun onInterceptTouchEvent(ev: MotionEvent): Boolean {
        if (!isShownBar()) return false
        if (ev.actionMasked == MotionEvent.ACTION_MOVE && pressing && !dragging) {
            val pi = activePointerIndex(ev)
            if (pi >= 0) {
                val x = ev.getX(pi)
                val y = ev.getY(pi)
                val dx = x - downX
                val dy = y - downY
                if (abs(dx) > touchSlop && abs(dx) > abs(dy)) {
                    dragging = true
                    try { parent?.requestDisallowInterceptTouchEvent(true) } catch (_: Throwable) { }
                    dragTarget = downTab
                    lastMoveX = x
                    lastMoveT = SystemClock.uptimeMillis()
                    dragVX = 0f
                    handleDragMove(x, y)
                    return true
                }
            }
        }
        return false
    }

    override fun onTouchEvent(ev: MotionEvent): Boolean {
        if (!isShownBar()) return false
        when (ev.actionMasked) {
            MotionEvent.ACTION_MOVE -> {
                if (dragging) {
                    val pi = activePointerIndex(ev)
                    if (pi >= 0) handleDragMove(ev.getX(pi), ev.getY(pi))
                }
                return true
            }
            MotionEvent.ACTION_UP -> {
                if (dragging) {
                    val pi = activePointerIndex(ev)
                    if (pi >= 0) handleDragMove(ev.getX(pi), ev.getY(pi))
                    finishDrag(ev)
                } else if (pressing) endTap()
                return true
            }
            MotionEvent.ACTION_CANCEL -> {
                if (dragging || pressing) cancelPressAndDrag()
                return true
            }
        }
        return true
    }

    private fun hitBar(x: Float, y: Float): Boolean {
        tmpRect.set(capsule)
        val ex = dp(2f)
        tmpRect.inset(-ex, -ex)
        return tmpRect.contains(x, y)
    }

    private fun tabAt(x: Float): Int {
        if (slotWidth <= 0f) return 0
        val raw = ((x - inner.left) / slotWidth).toInt()
        return raw.coerceIn(0, 5)
    }

    private fun beginPress(x: Float, y: Float, pointerId: Int) {
        pressing = true
        dragging = false
        activePointer = pointerId
        downX = x
        downY = y
        downTab = tabAt(x)
        previewIndex = if (downTab == selectedIndex) -1 else downTab
        val restW = selectionWidth()
        if (downTab != selectedIndex) {
            selW.target = restW
            selX.target = slotCenter(downTab) - restW / 2f
        }
        dragAnchor = slotCenter(downTab) - x
        val dropScale = (glassStyle.drop / 100f).coerceIn(1f, 1.6f)
        press.target = 1f
        scaleX.target = dropScale
        scaleY.target = dropScale
        lean.target = 0f
        hoverAmt.target = 0f
        glowX = x
        glowY = y
        glow.target = if (downTab == selectedIndex) 1f else 0f
        setCompact(false)
        updateTabVisuals()
        startFrameLoop()
        invalidate()
    }

    private fun handleDragMove(x: Float, y: Float) {
        val now = SystemClock.uptimeMillis()
        val dt = now - lastMoveT
        if (dt > 0) {
            val inst = (x - lastMoveX) / dt.toFloat()
            dragVX = dragVX * 0.6f + inst * 0.4f
        }
        lastMoveX = x
        lastMoveT = now
        val restW = selectionWidth()
        val firstCenter = slotCenter(0)
        val lastCenter = slotCenter(5)
        val center = (dragAnchor + x).coerceIn(firstCenter, lastCenter)
        selW.snap(restW)
        selX.snap(center - restW / 2f)
        val target = tabAt(center)
        if (target != dragTarget) {
            dragTarget = target
            performHapticFeedback(HapticFeedbackConstants.CLOCK_TICK)
        }
        previewIndex = if (target == selectedIndex) -1 else target
        updateTabVisuals()
        val dropScale = (glassStyle.drop / 100f).coerceIn(1f, 1.6f)
        val range = max(1f, slotWidth * 5f)
        val v = (dragVX * 1000f / range / 10f).coerceIn(-0.2f, 0.2f)
        scaleX.target = dropScale / (1f - v * 0.75f)
        scaleY.target = dropScale * (1f - v * 0.25f)
        lean.target = ((x - downX) * 0.02f).coerceIn(-dp(4f), dp(4f))
        glowX = x
        glowY = y
        startFrameLoop()
        invalidate()
    }

    private fun finishDrag(ev: MotionEvent) {
        dragging = false
        pressing = false
        previewIndex = -1
        press.target = 0f
        lean.target = 0f
        glow.target = 0f
        scaleX.target = 1f
        scaleY.target = 1f
        val target = tabAt(selX.value + selW.value / 2f)
        if (target != selectedIndex) {
            selectedIndex = target
            selectedId = IDS[target]
            listener.onTab(selectedId)
        }
        targetSelection(selectedIndex)
        updateTabVisuals()
        startFrameLoop()
        invalidate()
    }

    private fun endTap() {
        pressing = false
        previewIndex = -1
        press.target = 0f
        lean.target = 0f
        glow.target = 0f
        scaleX.target = 1f
        scaleY.target = 1f
        targetSelection(selectedIndex)
        updateTabVisuals()
        startFrameLoop()
        invalidate()
    }

    private fun cancelPressAndDrag() {
        pressing = false
        dragging = false
        previewIndex = -1
        press.target = 0f
        lean.target = 0f
        glow.target = 0f
        scaleX.target = 1f
        scaleY.target = 1f
        targetSelection(selectedIndex)
        updateTabVisuals()
        startFrameLoop()
        invalidate()
    }

    private fun selectFromUser(index: Int) {
        if (index < 0 || index >= IDS.size) return
        val id = IDS[index]
        if (id != selectedId) {
            selectedIndex = index
            selectedId = id
            previewIndex = -1
            targetSelection(index)
            updateTabVisuals()
            listener.onTab(id)
            startFrameLoop()
            invalidate()
        }
    }

    private fun targetSelection(index: Int) {
        if (!geometryReady || slotWidth <= 0f) return
        selW.target = selectionWidth()
        selX.target = slotCenter(index) - selW.target / 2f
        if (hoverIndex >= 0) {
            val w = selectionWidth()
            val hx = slotCenter(hoverIndex) - w / 2f
            if (hoverAmt.value <= 0.01f) hoverX.snap(hx) else hoverX.target = hx
            hoverAmt.target = if (hoverIndex == selectedIndex || pressing || dragging) 0f else 1f
        }
        startFrameLoop()
    }

    private fun updateTabVisuals() {
        // Icon colours never flash on press or hover: only the selected tab changes.
        for (i in children.indices) {
            children[i].setState(i == selectedIndex, false, false, palette)
        }
    }

    private fun hasDrop(): Boolean = press.value > 0.02f

    /** The pill shrinks back behind the lifted drop, as southstar21's bar does. */
    private fun pressBarScale(): Float =
        1f - (dp(20f) / max(1f, capsule.width())) * press.value.coerceIn(0f, 1f)

    // ---------- animation ----------

    private fun animating(): Boolean =
        !selX.isAtRest() || !selW.isAtRest() || !press.isAtRest() ||
            !scaleX.isAtRest() || !scaleY.isAtRest() || !glow.isAtRest() ||
            !lean.isAtRest() || !hoverX.isAtRest() || !hoverAmt.isAtRest()

    private fun stepFrame(dt: Float) {
        selX.step(dt)
        selW.step(dt)
        press.step(dt)
        scaleX.step(dt)
        scaleY.step(dt)
        glow.step(dt)
        lean.step(dt)
        hoverX.step(dt)
        hoverAmt.step(dt)
    }

    private fun reduceMotion(): Boolean = try {
        Settings.Global.getFloat(context.contentResolver, Settings.Global.ANIMATOR_DURATION_SCALE, 1f) == 0f
    } catch (_: Throwable) {
        false
    }

    // With "Remove animations" on, every spring lands on its target at once.
    private fun settle() {
        selX.snap(selX.target); selW.snap(selW.target); press.snap(press.target)
        scaleX.snap(scaleX.target); scaleY.snap(scaleY.target); glow.snap(glow.target)
        lean.snap(lean.target); hoverX.snap(hoverX.target); hoverAmt.snap(hoverAmt.target)
    }

    private fun startFrameLoop() {
        if (reduceMotion()) {
            settle()
            return
        }
        if (frameScheduled || !isAttachedToWindow) return
        frameScheduled = true
        lastFrameTime = 0f
        Choreographer.getInstance().postFrameCallback(frameCallback)
    }

    private fun scheduleFrame() {
        if (frameScheduled || !isAttachedToWindow) return
        frameScheduled = true
        Choreographer.getInstance().postFrameCallback(frameCallback)
    }

    // ---------- drawing ----------

    override fun dispatchDraw(canvas: Canvas) {
        if (!effectiveVisible || width == 0 || capsule.width() <= 0f) {
            return
        }
        if (failed) return
        try {
            drawGlass(canvas)
        } catch (t: Throwable) {
            failed = true
            if (!fallbackSent) {
                fallbackSent = true
                post { listener.onFallback() }
            }
            return
        }
        val pressAmt = press.value.coerceIn(0f, 1.2f)
        val barScale = pressBarScale()
        val lx = lean.value
        if (pressAmt > 0.001f || abs(lx) > 0.01f) {
            val save = canvas.save()
            canvas.translate(lx, 0f)
            canvas.scale(barScale, barScale, capsule.centerX(), capsule.centerY())
            super.dispatchDraw(canvas)
            canvas.restoreToCount(save)
        } else {
            super.dispatchDraw(canvas)
        }
    }

    private fun drawGlass(canvas: Canvas) {
        val w = capsule.width()
        val h = capsule.height()
        if (w <= 0f || h <= 0f) return
        val g = glassStyle
        val blurPx = dp(g.blur)
        val strength = -dp(28f) * (g.refraction / 60f).coerceIn(0f, 2f)
        val pad = ceil(max(max(abs(strength) * 1.1f, blurPx * 2f), dp(6f))).toInt() + 2
        val nw = ceil(w).toInt() + pad * 2
        val nh = ceil(h).toInt() + pad * 2
        ensureNodes(nw, nh, pad, blurPx)

        val originX = capsule.left
        val originY = capsule.top
        if (backdropDirty || recordedOriginX != originX || recordedOriginY != originY) {
            recordBackdrop(nw, nh, pad)
            recordedOriginX = originX
            recordedOriginY = originY
            backdropDirty = false
        }

        val pressAmt = press.value.coerceIn(0f, 1.2f)
        val barScale = pressBarScale()
        val lx = lean.value
        val cx = capsule.centerX()
        val cy = capsule.centerY()
        val hw = w * 0.5f * barScale
        val hh = h * 0.5f * barScale
        pillRect.set(cx + lx - hw, cy - hh, cx + lx + hw, cy + hh)
        val pw = pillRect.width()
        val ph = pillRect.height()
        val radius = ph / 2f
        val bezel = min(radius, dp(20f))
        val dispersion = max(-dp(3f), min(dp(3f), strength * 0.12f))

        // Shadow under the glass, scaled with the Shadow setting.
        val shadowK = (g.shadow / 50f).coerceIn(0f, 2f)
        if (shadowK > 0.01f) {
            shadowPaint.color = Color.argb(((if (dark) 0x26 else 0x12) * shadowK).toInt().coerceIn(0, 255), 0, 0, 0)
            try {
                shadowPaint.setShadowLayer(dp(6f), 0f, dp(2f), Color.argb(((if (dark) 0x66 else 0x38) * shadowK).toInt().coerceIn(0, 255), 0, 0, 0))
            } catch (_: Throwable) { }
            canvas.drawRoundRect(pillRect, radius, radius, shadowPaint)
            try { shadowPaint.clearShadowLayer() } catch (_: Throwable) { }
        }

        val geometryChanged = lastPillLeft != pillRect.left || lastPillTop != pillRect.top ||
            lastPillW != pw || lastPillH != ph
        if (geometryChanged) {
            lastPillLeft = pillRect.left
            lastPillTop = pillRect.top
            lastPillW = pw
            lastPillH = ph
            barEffectDirty = true
        }

        // Glass pill: blurred, refracted, tinted WebView backdrop.
        val shader = ensureBarShader()
        if (shader == null) {
            drawFallbackGlass(canvas, pillRect, radius)
        } else {
            if (barEffectDirty || barEffect == null) {
                val rimK = (g.rim / 100f).coerceIn(0f, 2f)
                val glint = FloatArray(5)
                val glintOn = g.tilt
                glintFor(pw * 0.5f, ph * 0.5f, radius, if (glintOn) tiltAngle else -0.5f, glint)
                shader.setFloatUniform("origin", pad + (pillRect.left - capsule.left), pad + (pillRect.top - capsule.top))
                shader.setFloatUniform("size", pw, ph)
                shader.setFloatUniform("radius", radius)
                shader.setFloatUniform("bezel", bezel)
                shader.setFloatUniform("strength", strength)
                shader.setFloatUniform("dispersion", dispersion)
                shader.setColorUniform("sdrWhite", Color.WHITE)
                val tc = palette.surfaceContainer
                shader.setFloatUniform(
                    "tint",
                    Color.red(tc) / 255f,
                    Color.green(tc) / 255f,
                    Color.blue(tc) / 255f,
                    (g.opacity / 100f).coerceIn(0.1f, 1f)
                )
                shader.setFloatUniform("dark", if (dark) 1f else 0f)
                shader.setFloatUniform("saturation", (g.vibrancy / 100f).coerceIn(0.5f, 2f))
                val clarity = g.clarity / 100f
                shader.setFloatUniform("edgeClear", (clarity * (if (dark) 1f else 0.5f)).coerceIn(0f, 1f))
                shader.setFloatUniform("edgeWidth", dp(4f))
                shader.setFloatUniform("sideGlare", if (dark) 0f else (g.glare / 100f).coerceIn(0f, 1f))
                shader.setFloatUniform("light", -0.6f, -0.8f)
                shader.setFloatUniform("rimK", rimK)
                shader.setFloatUniform("glint", glint[0], glint[1], glint[4], if (glintOn) 0.5f * min(1.6f, rimK) else 0f)
                shader.setFloatUniform("glintOpp", glint[2], glint[3])
                barEffect = RenderEffect.createRuntimeShaderEffect(shader, "content")
                barEffectDirty = false
            }
            val node = glassNode
            val backdrop = backdropNode
            if (node != null && backdrop != null && barEffect != null) {
                node.setPosition(0, 0, nw, nh)
                val rc = node.beginRecording(nw, nh)
                rc.drawRenderNode(backdrop)
                node.endRecording()
                node.setRenderEffect(barEffect)
                val save = canvas.save()
                canvas.translate(capsule.left - pad, capsule.top - pad)
                canvas.drawRenderNode(node)
                canvas.restoreToCount(save)
            } else {
                drawFallbackGlass(canvas, pillRect, radius)
            }
        }

        // Soft light under the finger while pressed.
        if (glow.value > 0.001f) drawGlow(canvas, pillRect, radius)

        // Resting selection capsule, moving with the shrinking/leaning bar.
        val save = canvas.save()
        canvas.translate(lx, 0f)
        canvas.scale(barScale, barScale, cx, cy)
        val selLeft = selX.value
        val selTop = capsule.top + tabPadding
        val selBottom = capsule.bottom - tabPadding
        val selRight = selLeft + selW.value
        val selRadius = (selBottom - selTop) / 2f
        drawRestingCapsule(canvas, selLeft, selTop, selRight, selBottom, selRadius)
        // Pointer hover (mouse, trackpad, stylus): a plain translucent capsule only;
        // icon colours stay the same so nothing flashes.
        val hv = hoverAmt.value.coerceIn(0f, 1f)
        if (hv > 0.01f && !pressing && !dragging && hoverIndex >= 0 && hoverIndex != selectedIndex) {
            val hw = selectionWidth()
            val hl = hoverX.value
            val base = (if (dark) 0x24 else 0x14) * hv
            val a = max(0, min(255, base.toInt()))
            restPaint.shader = null
            restPaint.color = if (dark) Color.argb(a, 255, 255, 255) else Color.argb(a, 0, 0, 0)
            canvas.drawRoundRect(hl, selTop, hl + hw, selBottom, selRadius, selRadius, restPaint)
        }
        canvas.restoreToCount(save)

        // Clear glass drop while pressing or dragging. Drawn under the same shrink/lean
        // transform as the tab children, so its center stays on the selected tab.
        if (hasDrop()) {
            val dropSave = canvas.save()
            canvas.translate(lx, 0f)
            canvas.scale(barScale, barScale, cx, cy)
            drawDrop(canvas, pad, selLeft, selTop, selRight, selBottom)
            canvas.restoreToCount(dropSave)
        }

        // Subtle outer rim stroke for a crisp edge.
        drawRim(canvas, pillRect, radius)
    }

    private fun recordBackdrop(nw: Int, nh: Int, pad: Int) {
        val node = backdropNode ?: return
        node.setPosition(0, 0, nw, nh)
        val rc = node.beginRecording(nw, nh)
        try {
            rc.drawColor(palette.surface)
            val srcLoc = IntArray(2)
            val hostLoc = IntArray(2)
            backdropView.getLocationInWindow(srcLoc)
            getLocationInWindow(hostLoc)
            rc.translate(
                pad - capsule.left + (srcLoc[0] - hostLoc[0]),
                pad - capsule.top + (srcLoc[1] - hostLoc[1])
            )
            // Draw the bounded wrapper above the WebView. With the WebView on a
            // hardware layer, Chromium's functor is cached once and shared with
            // this capture instead of running twice per frame (which flickered).
            backdropView.draw(rc)
        } finally {
            node.endRecording()
        }
    }

    private fun ensureNodes(nw: Int, nh: Int, pad: Int, blurPx: Float) {
        if (backdropNode != null && nodeW == nw && nodeH == nh && nodePad == pad && nodeBlurPx == blurPx) return
        discardNodes()
        nodeW = nw
        nodeH = nh
        nodePad = pad
        nodeBlurPx = blurPx
        try {
            backdropNode = RenderNode("gloveskyGlassBackdrop")
            glassNode = RenderNode("gloveskyGlassBar")
            dropNode = RenderNode("gloveskyGlassDrop")
            blurEffect = if (blurPx > 0f) {
                RenderEffect.createBlurEffect(blurPx, blurPx, Shader.TileMode.CLAMP)
            } else null
            backdropNode?.setRenderEffect(blurEffect)
            glassNode?.setPosition(0, 0, nw, nh)
            dropNode?.setPosition(0, 0, nw, nh)
            barEffect = null
            barEffectDirty = true
            backdropDirty = true
        } catch (t: Throwable) {
            discardNodes()
            shaderFailed = true
        }
    }

    private fun discardNodes() {
        try { backdropNode?.discardDisplayList() } catch (_: Throwable) { }
        try { glassNode?.discardDisplayList() } catch (_: Throwable) { }
        try { dropNode?.discardDisplayList() } catch (_: Throwable) { }
        backdropNode = null
        glassNode = null
        dropNode = null
        nodeW = 0
        nodeH = 0
        nodePad = 0
        nodeBlurPx = -1f
        blurEffect = null
        barEffect = null
        barEffectDirty = true
    }

    private fun ensureBarShader(): RuntimeShader? {
        if (shaderFailed) return null
        if (barShader == null) {
            try {
                barShader = RuntimeShader(BAR_SHADER)
            } catch (t: Throwable) {
                shaderFailed = true
                barShader = null
            }
        }
        return barShader
    }

    private fun ensureDropShader(): RuntimeShader? {
        if (shaderFailed) return null
        if (dropShader == null) {
            try {
                dropShader = RuntimeShader(DROP_SHADER)
            } catch (t: Throwable) {
                shaderFailed = true
                dropShader = null
            }
        }
        return dropShader
    }

    private fun drawFallbackGlass(canvas: Canvas, rect: RectF, radius: Float) {
        val c = palette.surfaceContainer
        restPaint.shader = null
        restPaint.color = Color.argb(if (dark) 210 else 225, Color.red(c), Color.green(c), Color.blue(c))
        canvas.drawRoundRect(rect, radius, radius, restPaint)
    }

    private fun drawGlow(canvas: Canvas, rect: RectF, radius: Float) {
        val g = min(press.value, 1.2f) * 0.9f
        if (g <= 0.001f) return
        capsulePath.reset()
        capsulePath.addRoundRect(rect, radius, radius, Path.Direction.CW)
        val save = canvas.save()
        canvas.clipPath(capsulePath)
        glowPaint.shader = null
        glowPaint.color = Color.argb((255 * min(1f, 0.08f * g)).toInt(), 255, 255, 255)
        canvas.drawRect(rect, glowPaint)
        var radial = glowShader
        if (radial == null) {
            radial = RadialGradient(
                0f, 0f, 1f,
                intArrayOf(Color.WHITE, Color.WHITE, Color.argb(0, 255, 255, 255)),
                floatArrayOf(0f, 0.45f, 1f),
                Shader.TileMode.CLAMP
            )
            glowShader = radial
        }
        val spot = rect.height() * 1.5f
        val gx = glowX.coerceIn(rect.left, rect.right)
        val gy = glowY.coerceIn(rect.top, rect.bottom)
        shaderMatrix.setScale(spot, spot)
        shaderMatrix.postTranslate(gx, gy)
        radial.setLocalMatrix(shaderMatrix)
        glowPaint.shader = radial
        glowPaint.color = Color.argb((255 * min(1f, 0.16f * g)).toInt(), 255, 255, 255)
        canvas.drawRect(rect, glowPaint)
        canvas.restoreToCount(save)
    }

    private fun drawRestingCapsule(
        canvas: Canvas,
        left: Float, top: Float, right: Float, bottom: Float,
        radius: Float
    ) {
        if (right <= left || bottom <= top) return
        // iOS Instagram's selection, and Kyant's: white 21% on dark, black 16% on light,
        // a flat capsule behind the tab. It fades out while the drop opens.
        val fade = 1f - press.value.coerceIn(0f, 1f)
        if (fade <= 0.01f) return
        val base = (if (dark) 0x36 else 0x29) * fade
        val alpha = max(0, min(255, base.toInt()))
        restPaint.shader = null
        restPaint.color = if (dark) Color.argb(alpha, 255, 255, 255) else Color.argb(alpha, 0, 0, 0)
        canvas.drawRoundRect(left, top, right, bottom, radius, radius, restPaint)
    }

    private fun drawRim(canvas: Canvas, rect: RectF, radius: Float) {
        val rimK = (glassStyle.rim / 100f).coerceIn(0f, 2f)
        if (rimK <= 0.01f) return
        val top = Color.argb(((if (dark) 110 else 164) * rimK).toInt().coerceIn(0, 255), 255, 255, 255)
        val mid = Color.argb(((if (dark) 14 else 22) * rimK).toInt().coerceIn(0, 255), 255, 255, 255)
        val bottom = Color.argb(((if (dark) 54 else 76) * rimK).toInt().coerceIn(0, 255), 255, 255, 255)
        val key = (top.toLong() shl 33) xor (mid.toLong() shl 17) xor bottom.toLong()
        if (rimShader == null || rimShaderKey != key) {
            rimShader = LinearGradient(
                0f, 0f, 0f, 1f,
                intArrayOf(top, mid, bottom),
                floatArrayOf(0f, 0.55f, 1f),
                Shader.TileMode.CLAMP
            )
            rimShaderKey = key
        }
        val sh = rimShader
        if (sh != null) {
            shaderMatrix.setScale(1f, max(1f, rect.height()))
            shaderMatrix.postTranslate(0f, rect.top)
            sh.setLocalMatrix(shaderMatrix)
        }
        rimPaint.strokeWidth = max(1f, dp(1f))
        rimPaint.shader = sh
        rimPaint.color = Color.WHITE
        canvas.drawRoundRect(rect, radius, radius, rimPaint)
    }

    private fun drawDrop(
        canvas: Canvas,
        pad: Int,
        selLeft: Float, selTop: Float, selRight: Float, selBottom: Float
    ) {
        val node = dropNode ?: return
        val shader = ensureDropShader() ?: return
        val baseW = max(dp(1f), selRight - selLeft)
        val baseH = max(dp(1f), selBottom - selTop)
        val dropW = baseW * max(0.2f, scaleX.value)
        val dropH = baseH * max(0.2f, scaleY.value)
        val cxBase = (selLeft + selRight) / 2f
        val cyBase = (selTop + selBottom) / 2f
        val dropRadius = min(dropW, dropH) / 2f
        val cx = cxBase - capsule.left + pad
        val cy = cyBase - capsule.top + pad
        val scale = (scaleX.value + scaleY.value) / 2f
        val open = press.value.coerceIn(0f, 1f)

        shader.setFloatUniform("center", cx, cy)
        shader.setFloatUniform("halfSize", dropW / 2f, dropH / 2f)
        shader.setFloatUniform("radius", dropRadius)
        shader.setFloatUniform("mag", 1f)
        shader.setFloatUniform("band", dp(9f) * scale)
        shader.setFloatUniform("amount", dp(8f) * scale)
        shader.setFloatUniform("chromaticAberration", 0.04f)
        shader.setFloatUniform("darken", 0f)
        shader.setFloatUniform("innerRadius", (dp(4f) + dp(4f) * open) * scale)
        shader.setFloatUniform("innerAlpha", 0.06f * open)
        shader.setFloatUniform("highlightWidth", dp(1.5f) * scale)
        shader.setFloatUniform("highlight", 0f)
        shader.setFloatUniform("light", 0.70710678f, 0.70710678f)
        val tc = palette.surfaceContainer
        shader.setFloatUniform("barCenter", capsule.centerX() - capsule.left + pad, capsule.centerY() - capsule.top + pad)
        shader.setFloatUniform("barHalf", capsule.width() / 2f, capsule.height() / 2f)
        shader.setFloatUniform("barRadius", capsule.height() / 2f)
        shader.setFloatUniform(
            "barTint",
            Color.red(tc) / 255f,
            Color.green(tc) / 255f,
            Color.blue(tc) / 255f,
            (glassStyle.opacity / 100f).coerceIn(0.1f, 1f)
        )
        shader.setFloatUniform("saturation", (glassStyle.vibrancy / 100f).coerceIn(0.5f, 2f))
        val washA = if (dark) 0.15f else 0.07f
        val washC = if (dark) 1f else 0f
        shader.setFloatUniform("wash", washC, washC, washC, washA)
        val glint = FloatArray(5)
        val glintOn = glassStyle.tilt
        glintFor(dropW * 0.5f, dropH * 0.5f, dropRadius, if (glintOn) tiltAngle else 0f, glint)
        val glintPeak = 0f
        shader.setFloatUniform("glint", glint[0], glint[1], glint[4], glintPeak)
        shader.setFloatUniform("glintOpp", glint[2], glint[3])
        shader.setColorUniform("sdrWhite", Color.WHITE)
        val effect = RenderEffect.createRuntimeShaderEffect(shader, "content")
        val backdrop = backdropNode ?: return
        node.setPosition(0, 0, nodeW, nodeH)
        val rc = node.beginRecording(nodeW, nodeH)
        rc.drawRenderNode(backdrop)
        node.endRecording()
        node.setRenderEffect(effect)
        node.setAlpha(min(1f, open * 3f))
        val save = canvas.save()
        canvas.translate(capsule.left - pad, capsule.top - pad)
        canvas.drawRenderNode(node)
        canvas.restoreToCount(save)
    }

    private fun glintFor(hw: Float, hh: Float, radius: Float, tilt: Float, out: FloatArray) {
        val r = radius.coerceIn(0f, min(hw, hh))
        val sx = 2f * (hw - r)
        val sy = 2f * (hh - r)
        val arc = 1.5707964f * r
        val perimeter = 2f * sx + 2f * sy + 4f * arc
        out[4] = max(dp(4f), 0.9f * min(hw, hh))
        if (perimeter < 1e-3f) {
            out[0] = 0f; out[1] = 0f; out[2] = 0f; out[3] = 0f
            return
        }
        var s = (-0.5f + tilt) / 6.2831855f * perimeter
        s -= perimeter * floor(s / perimeter)
        pointAt(hw, hh, r, sx, sy, arc, perimeter, s, out, 0)
        var opp = s + perimeter * 0.5f
        if (opp >= perimeter) opp -= perimeter
        pointAt(hw, hh, r, sx, sy, arc, perimeter, opp, out, 2)
    }

    private fun pointAt(
        hw: Float, hh: Float, r: Float, sx: Float, sy: Float, arc: Float,
        perimeter: Float, start: Float, out: FloatArray, at: Int
    ) {
        var s = start
        val ix = hw - r
        val iy = hh - r
        val x: Float
        val y: Float
        when {
            s < sx * 0.5f -> { x = s; y = -hh }
            else -> {
                s -= sx * 0.5f
                if (s < arc) {
                    val a = if (r > 0f) s / r else 0f
                    x = ix + r * sin(a); y = -iy - r * cos(a)
                } else {
                    s -= arc
                    if (s < sy) { x = hw; y = -iy + s }
                    else {
                        s -= sy
                        if (s < arc) {
                            val a = if (r > 0f) s / r else 0f
                            x = ix + r * cos(a); y = iy + r * sin(a)
                        } else {
                            s -= arc
                            if (s < sx) { x = ix - s; y = hh }
                            else {
                                s -= sx
                                if (s < arc) {
                                    val a = if (r > 0f) s / r else 0f
                                    x = -ix - r * sin(a); y = iy + r * cos(a)
                                } else {
                                    s -= arc
                                    if (s < sy) { x = -hw; y = iy - s }
                                    else {
                                        s -= sy
                                        if (s < arc) {
                                            val a = if (r > 0f) s / r else 0f
                                            x = -ix - r * cos(a); y = -iy - r * sin(a)
                                        } else {
                                            s -= arc
                                            x = -ix + s; y = -hh
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
        out[at] = x
        out[at + 1] = y
    }

    private fun colorOf(o: JSONObject, key: String, fallback: Int): Int {
        val raw = o.optString(key, "")
        if (raw.isEmpty()) return fallback
        return try { Color.parseColor(raw) } catch (_: Throwable) { fallback }
    }

    private fun withAlpha(color: Int, alpha: Int): Int =
        Color.argb(alpha.coerceIn(0, 255), Color.red(color), Color.green(color), Color.blue(color))

    // ---------- tab child ----------

    private inner class TabView(private val index: Int) : View(context) {
        private val id = IDS[index]
        private val iconName = ICONS[id] ?: "circle"
        private var label = ""
        private var badge = 0
        private var spoken = ""
        private var selected = false
        private var preview = false
        private var dim = false
        private var style = palette

        private val iconPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { textAlign = Paint.Align.LEFT }
        private val labelPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            textAlign = Paint.Align.CENTER
            typeface = Typeface.DEFAULT
            textSize = 11f * density
            letterSpacing = 0.01f
        }
        private val badgeBg = Paint(Paint.ANTI_ALIAS_FLAG)
        private val badgeText = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            textAlign = Paint.Align.CENTER
            typeface = Typeface.DEFAULT_BOLD
            textSize = 10f * density
        }
        private val bounds = Rect()

        init {
            importantForAccessibility = IMPORTANT_FOR_ACCESSIBILITY_YES
        }

        fun applyData(label: String, badge: Int, spoken: String) {
            if (this.label == label && this.badge == badge && this.spoken == spoken) return
            this.label = label
            this.badge = badge
            this.spoken = spoken
            contentDescription = when {
                badge <= 0 -> spoken
                else -> "$spoken, $badge need attention"
            }
            invalidate()
        }

        fun setState(selected: Boolean, preview: Boolean, dim: Boolean, style: Palette) {
            if (this.selected == selected && this.preview == preview && this.dim == dim && this.style == style) return
            val wasSelected = this.selected
            this.selected = selected
            this.preview = preview
            this.dim = dim
            this.style = style
            isSelected = selected
            if (wasSelected != selected) sendAccessibilityEvent(AccessibilityEvent.TYPE_VIEW_SELECTED)
            invalidate()
        }

        override fun onInitializeAccessibilityNodeInfo(info: AccessibilityNodeInfo) {
            super.onInitializeAccessibilityNodeInfo(info)
            info.className = "android.widget.Button"
            info.isClickable = true
            info.isSelected = selected
        }

        override fun onDraw(canvas: Canvas) {
            val active = selected
            val ink = if (active) style.onSecondaryContainer else style.onSurfaceVariant
            val cx = width / 2f
            // Icons only, like iOS 26's floating Liquid Glass tab bar. Labels stay
            // as the accessibility names (contentDescription).
            val iconCenterY = height / 2f
            iconPaint.color = ink
            iconPaint.textSize = 24f * density
            iconPaint.typeface = if (active) (filledTypeface ?: outlinedTypeface) else (outlinedTypeface ?: filledTypeface)
            iconPaint.getTextBounds(iconName, 0, iconName.length, bounds)
            canvas.drawText(iconName, cx - bounds.exactCenterX(), iconCenterY - bounds.exactCenterY(), iconPaint)

            if (badge > 0) {
                val words = if (badge > 99) "99+" else badge.toString()
                badgeText.getTextBounds(words, 0, words.length, bounds)
                val tw = badgeText.measureText(words)
                val r = 7.5f * density
                val h = 16f * density
                val wBadge = max(h, tw + 10f * density)
                val left = cx + 6f * density
                val top = 2f * density
                tmpRect.set(left, top, left + wBadge, top + h)
                badgeBg.color = style.error
                canvas.drawRoundRect(tmpRect, r, r, badgeBg)
                badgeText.color = style.onError
                val fm = badgeText.fontMetrics
                canvas.drawText(words, left + wBadge / 2f, top + h / 2f - (fm.ascent + fm.descent) / 2f, badgeText)
            }
        }
    }
}
