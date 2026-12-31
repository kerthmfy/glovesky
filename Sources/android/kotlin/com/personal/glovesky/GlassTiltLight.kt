package com.personal.glovesky

import android.content.Context
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min

// Reads gravity (or the accelerometer) at about 30 Hz and turns how the phone is
// tilted into a small angle around the bar's rim for the glass glint. A slow
// neutral pose follows the phone so holding it at any angle rests at the same
// spot; only tilting moves the light. No permission needed.
class GlassTiltLight(
    private val context: Context,
    private val onAngle: (Float) -> Unit
) : SensorEventListener {

    companion object {
        private const val PERIOD_US = 33_000
        private const val FOLLOW = 0.25f
        private const val NEUTRAL_FOLLOW = 0.0007f
        private const val ROLL_GAIN = 3.0f
        private const val PITCH_GAIN = 2.2f
        private const val MAX_ANGLE = 2.0f
        private const val STEP = 0.03f
    }

    private var manager: SensorManager? = null
    private var sensor: Sensor? = null
    private var registered = false
    private var active = false
    private var haveFilter = false
    private var fx = 0f
    private var fy = 0f
    private var nx = 0f
    private var ny = 0f
    private var angle = 0f

    fun currentAngle(): Float = angle

    fun setActive(on: Boolean) {
        if (active == on) return
        active = on
        if (on) start() else {
            stop()
            haveFilter = false
            if (angle != 0f) {
                angle = 0f
                onAngle(0f)
            }
        }
    }

    private fun start() {
        if (registered) return
        if (manager == null) {
            manager = context.applicationContext.getSystemService(Context.SENSOR_SERVICE) as? SensorManager
        }
        val m = manager ?: return
        if (sensor == null) {
            sensor = m.getDefaultSensor(Sensor.TYPE_GRAVITY)
                ?: m.getDefaultSensor(Sensor.TYPE_ACCELEROMETER)
        }
        val s = sensor ?: return
        registered = try {
            m.registerListener(this, s, PERIOD_US)
        } catch (_: Throwable) {
            false
        }
    }

    private fun stop() {
        if (!registered) return
        try { manager?.unregisterListener(this) } catch (_: Throwable) { }
        registered = false
    }

    override fun onSensorChanged(event: SensorEvent) {
        if (!active) return
        val v = event.values
        if (v.size < 3) return
        val tx = (v[0] / 9.81f).coerceIn(-1f, 1f)
        val ty = (v[1] / 9.81f).coerceIn(-1f, 1f)
        if (!haveFilter) {
            fx = tx
            fy = ty
            nx = tx
            ny = ty
            haveFilter = true
        }
        fx += (tx - fx) * FOLLOW
        fy += (ty - fy) * FOLLOW
        nx += (fx - nx) * NEUTRAL_FOLLOW
        ny += (fy - ny) * NEUTRAL_FOLLOW
        val raw = (ROLL_GAIN * (fx - nx) - PITCH_GAIN * (fy - ny))
            .coerceIn(-MAX_ANGLE, MAX_ANGLE)
        if (abs(raw - angle) >= STEP) {
            angle = raw
            onAngle(angle)
        }
    }

    override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) {
    }
}
