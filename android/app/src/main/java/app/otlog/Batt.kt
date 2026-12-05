package app.otlog

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.os.BatteryManager
import android.os.PowerManager
import android.os.Process
import org.json.JSONArray
import org.json.JSONObject
import java.time.LocalDateTime
import java.time.ZoneId

/**
 * Battery monitor. Android does not let a normal app read its own exact battery share, so we record:
 * phone battery %, charging, temperature, this app's CPU time, how often it woke the phone (and why),
 * and how long it was on screen. One sample every hour plus one when the app opens / closes.
 * Kept 14 days, on the phone only.
 */
object Batt {
    const val ACT = "app.otlog.BATT"
    private fun sp(c: Context) = c.getSharedPreferences("batt", 0)

    private fun pi(c: Context) = PendingIntent.getBroadcast(c, 80, Intent(c, TickReceiver::class.java).setAction(ACT),
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)

    /** next full hour; inexact-while-idle is enough and cheaper than exact */
    fun schedule(c: Context) {
        val at = LocalDateTime.now().withMinute(0).withSecond(0).withNano(0).plusHours(1)
        val ms = at.atZone(ZoneId.systemDefault()).toInstant().toEpochMilli()
        c.getSystemService(AlarmManager::class.java).setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, ms, pi(c))
    }

    fun now(c: Context): JSONObject {
        val i = c.registerReceiver(null, IntentFilter(Intent.ACTION_BATTERY_CHANGED))
        val lvl = i?.getIntExtra(BatteryManager.EXTRA_LEVEL, -1) ?: -1
        val sc = i?.getIntExtra(BatteryManager.EXTRA_SCALE, 100) ?: 100
        val st = i?.getIntExtra(BatteryManager.EXTRA_STATUS, -1) ?: -1
        val chg = st == BatteryManager.BATTERY_STATUS_CHARGING || st == BatteryManager.BATTERY_STATUS_FULL
        val temp = (i?.getIntExtra(BatteryManager.EXTRA_TEMPERATURE, 0) ?: 0) / 10.0
        val bm = c.getSystemService(BatteryManager::class.java)
        val ua = runCatching { bm.getIntProperty(BatteryManager.BATTERY_PROPERTY_CURRENT_NOW) }.getOrDefault(0)
        return JSONObject().put("lvl", if (lvl >= 0) lvl * 100.0 / sc else -1.0).put("chg", chg).put("temp", temp).put("ma", ua / 1000)
            .put("screen", c.getSystemService(PowerManager::class.java).isInteractive)
    }

    /** count a wake-up of the app by an alarm / broadcast, by reason */
    fun wake(c: Context, action: String) {
        val p = sp(c); val k = action.substringAfterLast('.')
        val w = runCatching { JSONObject(p.getString("wk", "{}")!!) }.getOrElse { JSONObject() }
        w.put(k, w.optInt(k) + 1)
        p.edit().putString("wk", w.toString()).apply()
    }

    fun fg(c: Context, on: Boolean) {
        val p = sp(c); val t = System.currentTimeMillis()
        if (on) p.edit().putLong("fgAt", t).apply()
        else { val a = p.getLong("fgAt", 0); if (a > 0) p.edit().putLong("fgMs", p.getLong("fgMs", 0) + (t - a)).putLong("fgAt", 0).apply() }
        sample(c, if (on) "open" else "close")
    }

    @Synchronized fun sample(c: Context, why: String) {
        val p = sp(c); val t = System.currentTimeMillis()
        // CPU time of this process; a new process starts again from 0, so keep a running total
        val pid = Process.myPid(); val cpu = Process.getElapsedCpuTime()
        val lastPid = p.getInt("pid", -1); val lastCpu = p.getLong("cpu", 0)
        val dCpu = if (pid == lastPid) (cpu - lastCpu).coerceAtLeast(0) else cpu
        var fgMs = p.getLong("fgMs", 0); val fgAt = p.getLong("fgAt", 0)
        if (fgAt > 0) { fgMs += t - fgAt; p.edit().putLong("fgAt", t).apply() }
        val n = now(c)
        val s = JSONObject().put("t", t).put("why", why).put("lvl", n.getDouble("lvl")).put("chg", n.getBoolean("chg"))
            .put("temp", n.getDouble("temp")).put("ma", n.getInt("ma")).put("cpu", dCpu).put("fg", fgMs)
            .put("wk", JSONObject(p.getString("wk", "{}")!!)).put("screen", n.getBoolean("screen"))
        val arr = runCatching { JSONArray(p.getString("s", "[]")!!) }.getOrElse { JSONArray() }
        arr.put(s)
        val keep = JSONArray(); val from = t - 14L * 86400_000
        for (i in 0 until arr.length()) { val o = arr.getJSONObject(i); if (o.getLong("t") >= from) keep.put(o) }
        p.edit().putString("s", keep.toString()).putInt("pid", pid).putLong("cpu", cpu).putLong("fgMs", 0).putString("wk", "{}").apply()
        if (why == "hour") schedule(c)
    }

    fun data(c: Context): String = JSONObject().put("s", JSONArray(sp(c).getString("s", "[]"))).put("now", now(c)).toString()
    fun clear(c: Context) { sp(c).edit().putString("s", "[]").apply() }
}
