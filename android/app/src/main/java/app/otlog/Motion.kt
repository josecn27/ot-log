package app.otlog

import android.content.Context
import android.content.pm.PackageManager
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import org.json.JSONObject
import kotlin.math.abs
import kotlin.math.acos
import kotlin.math.sqrt

/**
 * Walking + phone-upright detector (no GPS, no camera, nothing leaves the phone).
 * - tilt: angle between the phone's long edge and straight up/down. Upright either way (speaker up or down) counts.
 * - steps: hardware step detector when the Activity-recognition permission is given, otherwise a simple peak counter on the accelerometer.
 * - walking: enough recent steps. stopped: walking for a while, then no step for stopSec.
 */
class Motion(private val c: Context, var maxTilt: Float = 20f, var minSteps: Int = 20, var stopSec: Float = 0.8f, var needUpright: Boolean = true) : SensorEventListener {
    private val sm = c.getSystemService(SensorManager::class.java)
    private val stepTimes = ArrayDeque<Long>()
    @Volatile var tilt = 90f; @Volatile var upright = false; @Volatile var steps = 0; @Volatile var source = "none"
    @Volatile var walkSteps = 0; @Volatile var maxGap = 0L; private var lastStep = 0L; private var uprightAt = 0L
    private var gx = 0f; private var gy = 0f; private var gz = 0f; private var lp = 9.8f; private var lastPeak = 0L; private var above = false
    var onStopped: (() -> Unit)? = null; private var fired = false
    private val uprightHist = ArrayDeque<Pair<Long, Boolean>>()

    fun hasStepPerm() = android.os.Build.VERSION.SDK_INT < 29 || c.checkSelfPermission(android.Manifest.permission.ACTIVITY_RECOGNITION) == PackageManager.PERMISSION_GRANTED

    fun start() {
        val g = sm.getDefaultSensor(Sensor.TYPE_GRAVITY)
        if (g != null) sm.registerListener(this, g, SensorManager.SENSOR_DELAY_UI) else sm.getDefaultSensor(Sensor.TYPE_ACCELEROMETER)?.let { sm.registerListener(this, it, SensorManager.SENSOR_DELAY_UI) }
        val sd = if (hasStepPerm()) sm.getDefaultSensor(Sensor.TYPE_STEP_DETECTOR) else null
        if (sd != null) { sm.registerListener(this, sd, SensorManager.SENSOR_DELAY_FASTEST); source = "step sensor" }
        else { sm.getDefaultSensor(Sensor.TYPE_ACCELEROMETER)?.let { sm.registerListener(this, it, SensorManager.SENSOR_DELAY_GAME); source = "accelerometer" } }
    }
    fun stop() { runCatching { sm.unregisterListener(this) } }
    fun lastStepAt() = lastStep
    fun reset() { stepTimes.clear(); steps = 0; walkSteps = 0; maxGap = 0; lastStep = 0; fired = false; uprightHist.clear() }

    override fun onAccuracyChanged(s: Sensor?, a: Int) {}
    override fun onSensorChanged(e: SensorEvent) {
        val now = System.currentTimeMillis()
        when (e.sensor.type) {
            Sensor.TYPE_GRAVITY -> setG(e.values[0], e.values[1], e.values[2], now)
            Sensor.TYPE_ACCELEROMETER -> {
                // slow filter = gravity (only when there is no gravity sensor), fast part = walking bumps
                if (sm.getDefaultSensor(Sensor.TYPE_GRAVITY) == null) { gx = gx * .9f + e.values[0] * .1f; gy = gy * .9f + e.values[1] * .1f; gz = gz * .9f + e.values[2] * .1f; setG(gx, gy, gz, now) }
                if (source == "accelerometer") {
                    val m = sqrt(e.values[0] * e.values[0] + e.values[1] * e.values[1] + e.values[2] * e.values[2]); lp = lp * .8f + m * .2f
                    val d = m - lp
                    if (d > 1.8f && !above && now - lastPeak > 280) { above = true; lastPeak = now; step(now) } else if (d < .6f) above = false
                }
            }
            Sensor.TYPE_STEP_DETECTOR -> step(now)
        }
    }
    private fun setG(x: Float, y: Float, z: Float, now: Long) {
        val g = sqrt(x * x + y * y + z * z); if (g < 1f) return
        tilt = Math.toDegrees(acos((abs(y) / g).coerceIn(0f, 1f).toDouble())).toFloat(); upright = tilt <= maxTilt
        uprightHist.addLast(now to upright); while (uprightHist.isNotEmpty() && now - uprightHist.first().first > 8000) uprightHist.removeFirst()
    }
    private fun uprightFrac(): Float = if (uprightHist.isEmpty()) 0f else uprightHist.count { it.second }.toFloat() / uprightHist.size
    private fun step(now: Long) {
        if (fired) { fired = false; walkSteps = 0; maxGap = 0 }
        if (lastStep > 0 && now - lastStep < 3000 && now - lastStep > maxGap) maxGap = now - lastStep   // a new walk after a prompt arms it again
        steps++; lastStep = now; stepTimes.addLast(now); while (stepTimes.isNotEmpty() && now - stepTimes.first() > 6000) stepTimes.removeFirst()
        if (!needUpright || uprightFrac() >= .5f) walkSteps++ else if (stepTimes.size < 3) walkSteps = 0
    }
    fun cadence(): Float { val n = System.currentTimeMillis(); val k = stepTimes.count { n - it <= 6000 }; return k / 6f }   // steps per second
    fun walking(): Boolean = stepTimes.count { System.currentTimeMillis() - it <= 5000 } >= 5 && (!needUpright || uprightFrac() >= .5f)
    /** call about once a second: true once, when a real walk (>= minSteps) has just stopped */
    fun poll(): Boolean {
        val now = System.currentTimeMillis()
        if (!fired && walkSteps >= minSteps && lastStep > 0 && now - lastStep >= (stopSec * 1000f).toLong()) { fired = true; onStopped?.invoke(); return true }
        if (lastStep > 0 && now - lastStep > 20000 && walkSteps < minSteps) walkSteps = 0
        return false
    }
    fun json(): JSONObject = JSONObject().put("tilt", Math.round(tilt)).put("upright", upright).put("steps", steps).put("walkSteps", walkSteps)
        .put("cadence", Math.round(cadence() * 10) / 10.0).put("walking", walking()).put("source", source).put("stepPerm", hasStepPerm())
}
