package app.otlog

import android.content.Context
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.content.pm.PackageManager
import android.os.PowerManager
import org.json.JSONArray
import org.json.JSONObject

/**
 * Route test: records how you walk (steps, turns left/right, stops). No location is used.
 * Turn angle = rotation of your body around the vertical axis (gyroscope projected on gravity), so it works
 * with the phone upright, upside down or tilted in the pocket. Right turn = positive heading.
 */
object RouteRec : SensorEventListener {
    private var sm: SensorManager? = null
    private var wl: PowerManager.WakeLock? = null
    @Volatile var on = false; private set
    private var t0 = 0L; private var lastStep = 0L; private var lastGyro = 0L
    private var gx = 0f; private var gy = 0f; private var gz = 0f; private var haveG = false
    private var h = 0.0; private var bias = 0.0; private var stopMs = 800L; private var flip = 1.0
    private val st = ArrayList<Long>(); private val sh = ArrayList<Double>()
    private val stops = ArrayList<LongArray>()   // stepIndex, startMs (rel), durMs

    fun start(c: Context, stopSec: Float, swap: Boolean): String {
        if (on) return "ok"
        val app = c.applicationContext
        if (android.os.Build.VERSION.SDK_INT >= 29 && app.checkSelfPermission(android.Manifest.permission.ACTIVITY_RECOGNITION) != PackageManager.PERMISSION_GRANTED) return "perm"
        val m = app.getSystemService(Context.SENSOR_SERVICE) as SensorManager; sm = m
        val step = m.getDefaultSensor(Sensor.TYPE_STEP_DETECTOR) ?: return "nostep"
        val gyro = m.getDefaultSensor(Sensor.TYPE_GYROSCOPE) ?: return "nogyro"
        st.clear(); sh.clear(); stops.clear(); h = 0.0; bias = 0.0; lastStep = 0; lastGyro = 0; haveG = false
        stopMs = (stopSec * 1000).toLong().coerceAtLeast(200L); flip = if (swap) -1.0 else 1.0; t0 = System.currentTimeMillis()
        (m.getDefaultSensor(Sensor.TYPE_GRAVITY) ?: m.getDefaultSensor(Sensor.TYPE_ACCELEROMETER))?.let { m.registerListener(this, it, SensorManager.SENSOR_DELAY_GAME) }
        m.registerListener(this, gyro, SensorManager.SENSOR_DELAY_GAME)
        m.registerListener(this, step, SensorManager.SENSOR_DELAY_FASTEST)
        try { val pm = app.getSystemService(Context.POWER_SERVICE) as PowerManager; wl = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "otlog:route").apply { acquire(20 * 60_000L) } } catch (_: Exception) {}
        on = true; return "ok"
    }

    fun stop() {
        if (!on) return
        on = false; runCatching { sm?.unregisterListener(this) }; runCatching { if (wl?.isHeld == true) wl?.release() }; wl = null
    }

    override fun onAccuracyChanged(s: Sensor?, a: Int) {}
    @Synchronized override fun onSensorChanged(e: SensorEvent) {
        if (!on) return
        when (e.sensor.type) {
            Sensor.TYPE_GRAVITY, Sensor.TYPE_ACCELEROMETER -> {
                if (e.sensor.type == Sensor.TYPE_GRAVITY || !haveG) { gx = e.values[0]; gy = e.values[1]; gz = e.values[2] }
                else { gx = gx * .92f + e.values[0] * .08f; gy = gy * .92f + e.values[1] * .08f; gz = gz * .92f + e.values[2] * .08f }
                haveG = true
            }
            Sensor.TYPE_GYROSCOPE -> {
                val ts = e.timestamp; val dt = if (lastGyro == 0L) 0.0 else (ts - lastGyro) / 1e9; lastGyro = ts
                if (!haveG || dt <= 0.0 || dt > 0.5) return
                val n = Math.sqrt((gx * gx + gy * gy + gz * gz).toDouble()); if (n < 1.0) return
                // gravity sensor points up in the phone's frame: positive rotation about it = counter-clockwise from above = left turn
                val rate = (e.values[0] * gx + e.values[1] * gy + e.values[2] * gz) / n
                val now = System.currentTimeMillis()
                if (now - lastStep > 1000 && Math.abs(rate) < 0.05) bias = bias * 0.98 + rate * 0.02     // learn the sensor's own drift while standing
                h -= Math.toDegrees(rate - bias) * dt * flip
            }
            Sensor.TYPE_STEP_DETECTOR -> {
                val now = System.currentTimeMillis()
                if (lastStep > 0 && now - lastStep > stopMs) stops.add(longArrayOf(st.size.toLong(), lastStep - t0, now - lastStep))
                lastStep = now; st.add(now - t0); sh.add(h)
            }
        }
    }

    @Synchronized fun json(): String {
        val o = JSONObject().put("on", on).put("t0", t0).put("now", System.currentTimeMillis() - t0)
        val a = JSONArray(); for (i in st.indices) a.put(JSONArray().put(st[i]).put(Math.round(sh[i] * 10) / 10.0)); o.put("steps", a)
        val b = JSONArray(); stops.forEach { b.put(JSONArray().put(it[0]).put(it[1]).put(it[2])) }
        if (on && lastStep > 0 && System.currentTimeMillis() - lastStep > stopMs) b.put(JSONArray().put(st.size.toLong()).put(lastStep - t0).put(System.currentTimeMillis() - lastStep))
        o.put("stops", b).put("h", Math.round(h * 10) / 10.0).put("bias", Math.round(Math.toDegrees(bias) * 100) / 100.0)
        return o.toString()
    }
}
