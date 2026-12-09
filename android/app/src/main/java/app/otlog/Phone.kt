package app.otlog

import android.app.AlarmManager
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.media.AudioManager
import android.os.Build
import org.json.JSONObject
import java.time.DayOfWeek
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.LocalTime
import java.time.ZoneId
import java.time.format.DateTimeFormatter

/** Ringer rules: silent in work hours every day; ring on on-call nights; otherwise leave the user's choice. */
object Phone {
    const val ACT_TICK = "app.otlog.TICK"
    const val ACT_ASK = "app.otlog.ASK"

    class Cfg(j: JSONObject) {
        val oncall: List<LocalDate> = j.optString("oncall", "").split(',').mapNotNull { runCatching { LocalDate.parse(it.trim()) }.getOrNull() }
        val workS: LocalTime = t(j.optString("workS", "06:30"), "06:30")
        val workE: LocalTime = t(j.optString("workE", "14:30"), "14:30")
        val ringS: LocalTime = t(j.optString("ringS", "14:30"), "14:30")
        val ringE: LocalTime = t(j.optString("ringE", "06:30"), "06:30")
        val vol: Int = j.optInt("vol", 100)
        val quiet: String = j.optString("quiet", "vibrate")
        val guard: Boolean = j.optBoolean("guard", true)
        val n8: Boolean = j.optBoolean("n8", true)
        val leave: Set<String> = j.optString("leave", "").split(',').map { it.trim() }.filter { it.isNotEmpty() }.toSet()
        val rest: List<Int> = j.optString("rest", "5,6").split(',').mapNotNull { it.trim().toIntOrNull() }
        private fun t(s: String, d: String): LocalTime = runCatching { LocalTime.parse(s) }.getOrElse { LocalTime.parse(d) }
    }

    fun log(c: Context, msg: String) {
        val sp = c.getSharedPreferences("log", 0)
        val t = java.time.LocalDateTime.now().format(DateTimeFormatter.ofPattern("dd MMM HH:mm:ss"))
        val lines = (sp.getString("l", "") ?: "").split('\n').filter { it.isNotBlank() }.takeLast(199) + "$t  $msg"
        sp.edit().putString("l", lines.joinToString("\n")).apply()
    }
    fun getLog(c: Context): String = (c.getSharedPreferences("log", 0).getString("l", "") ?: "").split('\n').reversed().joinToString("\n")
    fun clearLog(c: Context) { c.getSharedPreferences("log", 0).edit().clear().apply() }
    fun ringerName(c: Context): String = when (c.getSystemService(AudioManager::class.java).ringerMode) {
        AudioManager.RINGER_MODE_SILENT -> "silent"; AudioManager.RINGER_MODE_VIBRATE -> "vibrate"; else -> "normal" }
    fun ringPct(c: Context): Int { val am = c.getSystemService(AudioManager::class.java); val m = am.getStreamMaxVolume(AudioManager.STREAM_RING); return if (m == 0) 0 else am.getStreamVolume(AudioManager.STREAM_RING) * 100 / m }

    fun raw(c: Context): String = c.getSharedPreferences("cfg", 0).getString("cfg", "{}") ?: "{}"
    fun cfg(c: Context) = Cfg(runCatching { JSONObject(raw(c)) }.getOrElse { JSONObject() })
    fun setRaw(c: Context, s: String) { c.getSharedPreferences("cfg", 0).edit().putString("cfg", s).apply(); schedule(c) }

    /** On-call week = 7 nights starting on the chosen Thursday. */
    fun onCallNight(c: Cfg, d: LocalDate) = c.oncall.any { !d.isBefore(it) && d.isBefore(it.plusDays(7)) }

    fun inWork(c: Cfg, t: LocalTime) = if (c.workS <= c.workE) t >= c.workS && t < c.workE else t >= c.workS || t < c.workE

    /** "quiet", "ring" or null (leave as the user set it). */
    fun desired(c: Cfg, now: LocalDateTime): String? {
        val t = now.toLocalTime(); val d = now.toLocalDate()
        if (c.leave.contains(d.toString())) return null   // annual leave: do not touch the ringer
        if (inWork(c, t)) return "quiet"
        if (t >= c.ringS && onCallNight(c, d)) return "ring"
        if (t < c.ringE && onCallNight(c, d.minusDays(1))) return "ring"
        return null
    }

    fun dndOk(c: Context) = c.getSystemService(NotificationManager::class.java).isNotificationPolicyAccessGranted

    fun quiet(c: Context) {
        val am = c.getSystemService(AudioManager::class.java)
        val mode = if (cfg(c).quiet == "vibrate") AudioManager.RINGER_MODE_VIBRATE else AudioManager.RINGER_MODE_SILENT
        if (am.ringerMode == mode) return
        try { am.ringerMode = mode; log(c, "Phone set to " + ringerName(c)) } catch (e: SecurityException) {
            try { am.ringerMode = AudioManager.RINGER_MODE_VIBRATE; log(c, "Silent blocked (no Do Not Disturb access) — set to vibrate") } catch (_: Exception) { log(c, "Could not change ringer: " + e.message) }
        }
    }

    fun ring(c: Context) {
        val am = c.getSystemService(AudioManager::class.java)
        try { am.ringerMode = AudioManager.RINGER_MODE_NORMAL } catch (e: SecurityException) { log(c, "Ring blocked (no Do Not Disturb access)") }
        val pct = cfg(c).vol.coerceIn(10, 100)
        for (s in intArrayOf(AudioManager.STREAM_RING, AudioManager.STREAM_NOTIFICATION)) {
            try { am.setStreamVolume(s, (am.getStreamMaxVolume(s) * pct + 99) / 100, 0) } catch (_: Exception) {}
        }
        log(c, "Ringer ON at $pct% (now " + ringerName(c) + ")")
    }

    /** Apply the rule for this moment, then set the next alarm. No background service: short checks only. */
    fun enforce(c: Context) {
        val cf = cfg(c)
        log(c, "Check: rule = " + (desired(cf, LocalDateTime.now()) ?: "leave as is") + ", ringer = " + ringerName(c))
        when (desired(cf, LocalDateTime.now())) {
            "quiet" -> quiet(c)
            "ring" -> ring(c)
        }
        schedule(c)
    }

    private fun nextAt(t: LocalTime, now: LocalDateTime): LocalDateTime {
        val today = now.toLocalDate().atTime(t)
        return if (today.isAfter(now.plusSeconds(5))) today else today.plusDays(1)
    }

    /** Work-hour check points: start, +10 min, 06:55 (before 07:00), then every hour until the end. */
    fun checkPoints(cf: Cfg): List<LocalTime> {
        val l = mutableListOf(cf.workS, cf.workS.plusMinutes(10), LocalTime.of(6, 55), cf.workE)
        if (cf.guard) { var t = cf.workS.plusHours(1).withMinute(0); var n = 0
            while (n++ < 24 && inWork(cf, t)) { l.add(t); t = t.plusHours(1) } }
        return l.filter { it == cf.workE || inWork(cf, it) }
    }

    fun nextTick(c: Context): LocalDateTime {
        val cf = cfg(c); val now = LocalDateTime.now()
        val l = checkPoints(cf).toMutableList()
        // evening/morning ring changes only when an on-call night is marked in the next 8 days
        if ((0..8).any { onCallNight(cf, now.toLocalDate().plusDays(it.toLong())) || onCallNight(cf, now.toLocalDate().minusDays(1)) }) { l.add(cf.ringS); l.add(cf.ringE) }
        return l.map { nextAt(it, now) }.minOrNull()!!
    }

    private fun pi(c: Context, act: String, req: Int) = PendingIntent.getBroadcast(
        c, req, Intent(c, TickReceiver::class.java).setAction(act),
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )

    private fun setAlarm(c: Context, at: LocalDateTime, p: PendingIntent) {
        val am = c.getSystemService(AlarmManager::class.java)
        val ms = at.atZone(ZoneId.systemDefault()).toInstant().toEpochMilli()
        val exact = Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms()
        if (exact) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, ms, p)
        else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, ms, p)
    }

    fun notifyIn(c: Context, sec: Int) { setAlarm(c, LocalDateTime.now().plusSeconds(sec.toLong()), pi(c, Notif.ACT_TEST, 7)); log(c, "Test notification set for $sec s") }

    fun schedule(c: Context) {
        setAlarm(c, nextTick(c), pi(c, ACT_TICK, 1))
        val cf = cfg(c); val now = LocalDateTime.now()
        if (cf.n8) {
            var at = nextAt(LocalTime.of(8, 0), now)
            // JS uses 0=Sun..6=Sat; java DayOfWeek 1=Mon..7=Sun
            var guard = 0
            while ((cf.rest.contains(at.dayOfWeek.value % 7) || cf.leave.contains(at.toLocalDate().toString())) && guard++ < 120) at = at.plusDays(1)
            setAlarm(c, at, pi(c, ACT_ASK, 2))
        } else c.getSystemService(AlarmManager::class.java).cancel(pi(c, ACT_ASK, 2))
    }

    fun status(c: Context): JSONObject {
        val cf = cfg(c)
        val am = c.getSystemService(AlarmManager::class.java)
        val pm = c.getSystemService(android.os.PowerManager::class.java)
        val notif = Build.VERSION.SDK_INT < 33 ||
            c.checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) == android.content.pm.PackageManager.PERMISSION_GRANTED
        return JSONObject()
            .put("dnd", dndOk(c))
            .put("notif", notif)
            .put("alarm", Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms())
            .put("battery", pm.isIgnoringBatteryOptimizations(c.packageName))
            .put("next", nextTick(c).format(DateTimeFormatter.ofPattern("EEE HH:mm")))
            .put("oncallTonight", onCallNight(cf, LocalDate.now()))
            .put("mic", c.checkSelfPermission(android.Manifest.permission.RECORD_AUDIO) == android.content.pm.PackageManager.PERMISSION_GRANTED)
    }

    @Suppress("unused") private val thu = DayOfWeek.THURSDAY
}
