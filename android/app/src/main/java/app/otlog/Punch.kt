package app.otlog

import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import org.json.JSONObject
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.LocalTime
import java.time.ZoneId

/**
 * Punch reminder.
 *  A) Time window (default 06:20-06:40, duty days): a sharp "knock" vibration every 30 s until you press Punched.
 *  B) Leaving the home Wi-Fi: after a wait (default 22 min) the phone starts watching for a walk (steps + phone upright); when the walk stops it asks "Gate? Punch?".
 * The Punched button is on the lock-screen notification (no unlock). Nothing is sent anywhere; no GPS is used.
 * Not active on annual leave; on rest days only after you answer "Going to work?" when you leave the home Wi-Fi.
 */
object Punch {
    const val ACT_START = "app.otlog.PUNCH_START"; const val ACT_WATCH = "app.otlog.PUNCH_WATCH"; const val ACT_DONE = "app.otlog.PUNCH_DONE"
    const val ACT_STOP = "app.otlog.PUNCH_STOP"; const val ACT_OT_YES = "app.otlog.PUNCH_OTY"; const val ACT_OT_NO = "app.otlog.PUNCH_OTN"
    const val ACT_OUT5 = "app.otlog.PUNCH_OUT5"; const val ACT_OUT0 = "app.otlog.PUNCH_OUT0"; const val ACT_OUTDONE = "app.otlog.PUNCH_OUTDONE"; const val ID_OUT = 3102
    const val CH = "punch"; const val CHW = "punchw"; const val ID = 3100; const val ID_Q = 3101

    private fun sp(c: Context) = c.getSharedPreferences("punch", 0)
    fun cfg(c: Context): JSONObject = runCatching { JSONObject(sp(c).getString("cfg", "{}")!!) }.getOrElse { JSONObject() }
    fun set(c: Context, s: String) { sp(c).edit().putString("cfg", s).apply(); schedule(c) }
    fun enabled(c: Context) = cfg(c).optBoolean("on", false)
    private fun hm(s: String, d: String): LocalTime = runCatching { LocalTime.parse(s) }.getOrElse { LocalTime.parse(d) }
    private fun today() = LocalDate.now().toString()
    fun punched(c: Context) = sp(c).getString("done", "") == today()
    fun otDay(c: Context) = sp(c).getString("ot", "") == today()

    fun isDuty(c: Context, d: LocalDate = LocalDate.now()): Boolean {
        val cf = Phone.cfg(c); if (cf.leave.contains(d.toString())) return false
        return Duty.dutyDay(c, d) || (d == LocalDate.now() && otDay(c))
    }

    fun channels(c: Context) {
        val nm = c.getSystemService(NotificationManager::class.java)
        nm.createNotificationChannel(NotificationChannel(CH, "Punch reminder", NotificationManager.IMPORTANCE_HIGH).apply { setSound(null, null); enableVibration(false); lockscreenVisibility = Notification.VISIBILITY_PUBLIC; description = "Asks you to punch; vibration is done by the app" })
        nm.createNotificationChannel(NotificationChannel(CHW, "Punch watch (silent)", NotificationManager.IMPORTANCE_LOW).apply { setSound(null, null); enableVibration(false); lockscreenVisibility = Notification.VISIBILITY_PUBLIC })
    }

    /* ---------- vibration ---------- */
    val PATTERNS = listOf(
        "Knock (3 taps)" to longArrayOf(0, 160, 110, 160, 110, 160),
        "Knock + long" to longArrayOf(0, 120, 90, 120, 90, 120, 260, 700),
        "Dance" to longArrayOf(0, 90, 70, 90, 70, 90, 70, 260, 130, 90, 70, 90, 70, 500),
        "Heartbeat" to longArrayOf(0, 220, 120, 220, 500, 220, 120, 220),
        "Shock (rapid)" to longArrayOf(0, 60, 40, 60, 40, 60, 40, 60, 40, 60, 40, 60, 200, 900))
    private var cycle = 0
    fun vibrate(c: Context, id: Int) {
        val i = if (id in PATTERNS.indices) id else (cycle++ % PATTERNS.size)
        val t = PATTERNS[i].second
        val v: Vibrator = if (Build.VERSION.SDK_INT >= 31) c.getSystemService(VibratorManager::class.java).defaultVibrator else @Suppress("DEPRECATION") (c.getSystemService(Context.VIBRATOR_SERVICE) as Vibrator)
        val amp = IntArray(t.size) { if (it % 2 == 1) 255 else 0 }
        val ef = if (v.hasAmplitudeControl()) VibrationEffect.createWaveform(t, amp, -1) else VibrationEffect.createWaveform(t, -1)
        try { @Suppress("DEPRECATION") v.vibrate(ef, AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build()) } catch (_: Exception) { runCatching { v.vibrate(ef) } }
    }

    /* ---------- notifications ---------- */
    private fun bc(c: Context, act: String, req: Int) = PendingIntent.getBroadcast(c, req, Intent(c, TickReceiver::class.java).setAction(act), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    fun prompt(c: Context, text: String): Notification {
        val open = PendingIntent.getActivity(c, 9, Intent(c, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        return NotificationCompat.Builder(c, CH).setSmallIcon(R.drawable.ic_stat).setColor(0xFFC9973B.toInt()).setContentTitle("Punch now?").setContentText(text)
            .setStyle(NotificationCompat.BigTextStyle().bigText(text)).setPriority(NotificationCompat.PRIORITY_MAX).setCategory(NotificationCompat.CATEGORY_ALARM)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC).setOnlyAlertOnce(true).setOngoing(true).setContentIntent(open)
            .addAction(0, "Punched", bc(c, ACT_DONE, 91)).addAction(0, "Not today", bc(c, ACT_STOP, 92)).build()
    }
    fun watching(c: Context): Notification = NotificationCompat.Builder(c, CHW).setSmallIcon(R.drawable.ic_stat).setContentTitle("Walk watch on").setContentText("Waiting for you to reach the gate. Tap Not today to stop.")
        .setVisibility(NotificationCompat.VISIBILITY_PUBLIC).setOngoing(true).setPriority(NotificationCompat.PRIORITY_LOW).addAction(0, "Not today", bc(c, ACT_STOP, 92)).build()

    /* ---------- scheduling ---------- */
    private fun alarm(c: Context, at: LocalDateTime, act: String, req: Int) {
        val am = c.getSystemService(AlarmManager::class.java); val ms = at.atZone(ZoneId.systemDefault()).toInstant().toEpochMilli()
        val show = PendingIntent.getActivity(c, 10, Intent(c, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE)
        runCatching { am.setAlarmClock(AlarmManager.AlarmClockInfo(ms, show), bc(c, act, req)) }.onFailure { Phone.log(c, "Punch alarm failed: " + it.message) }
    }
    /** next window start on a duty day (looks 8 days ahead) */
    fun schedule(c: Context) {
        val am = c.getSystemService(AlarmManager::class.java)
        scheduleOut(c)
        if (!enabled(c) || !cfg(c).optBoolean("timeOn", true)) { am.cancel(bc(c, ACT_START, 90)); return }
        val s = hm(cfg(c).optString("from", "06:20"), "06:20"); val now = LocalDateTime.now()
        for (d in 0..8) { val day = now.toLocalDate().plusDays(d.toLong()); val at = day.atTime(s)
            if (at.isAfter(now.plusSeconds(5)) && isDuty(c, day)) { alarm(c, at, ACT_START, 90); Phone.log(c, "Punch reminder set for $at"); return } }
    }

    /* ---------- events ---------- */
    fun begin(c: Context, mode: String) {
        if (!enabled(c)) return
        sp(c).edit().putBoolean("test", false).apply()
        if (punched(c) || !isDuty(c)) { Phone.log(c, "Punch $mode skipped (done / not a duty day / leave)"); if (mode == "time") schedule(c); return }
        val i = Intent(c, PunchService::class.java).putExtra("mode", mode)
        try { c.startForegroundService(i) } catch (e: Exception) { Phone.log(c, "Punch service blocked: " + e.message) }
        if (mode == "time") schedule(c)
    }
    /** test: one minute of prompts right now, ignoring duty day / time window */
    fun begin2(c: Context) { sp(c).edit().remove("done").putBoolean("test", true).apply(); val i = Intent(c, PunchService::class.java).putExtra("mode", "test"); try { c.startForegroundService(i) } catch (e: Exception) { Phone.log(c, "Punch test blocked: " + e.message) } }
    fun onLeftHome(c: Context) {
        if (!enabled(c) || !cfg(c).optBoolean("wifiOn", true)) return
        val cf = Phone.cfg(c); val d = LocalDate.now()
        if (cf.leave.contains(d.toString()) || punched(c)) return
        if (isDuty(c)) { watchSoon(c); return }
        // weekend / holiday: ask first
        val yes = bc(c, ACT_OT_YES, 93); val no = bc(c, ACT_OT_NO, 94)
        val n = NotificationCompat.Builder(c, Nt.CH_SAT).setSmallIcon(R.drawable.ic_stat).setContentTitle("Going to work (OT)?").setContentText("You left the home Wi-Fi on a rest day. Yes = I will remind you to punch.")
            .addAction(0, "Yes", yes).addAction(0, "No", no).setAutoCancel(true).setPriority(NotificationCompat.PRIORITY_HIGH).setVisibility(NotificationCompat.VISIBILITY_PUBLIC).build()
        try { NotificationManagerCompat.from(c).notify(ID_Q, n) } catch (_: SecurityException) {}
    }
    fun watchSoon(c: Context) {
        val mins = cfg(c).optInt("waitMin", 22).coerceIn(0, 90)
        alarm(c, LocalDateTime.now().plusMinutes(mins.toLong()), ACT_WATCH, 95); Phone.log(c, "Left home Wi-Fi: walk watch starts in $mins min")
    }
    fun answerOt(c: Context, yes: Boolean) {
        NotificationManagerCompat.from(c).cancel(ID_Q)
        if (yes) { sp(c).edit().putString("ot", today()).apply(); watchSoon(c) }
    }
    /** Punched pressed: remember the time as today's punch-in (the first press wins). A test run does not count. */
    fun done(c: Context) {
        val e = sp(c).edit()
        if (sp(c).getBoolean("test", false)) { e.putBoolean("test", false).apply(); end(c); return }
        val k = "in_" + today(); if (sp(c).getString(k, "") == "") e.putString(k, LocalTime.now().format(java.time.format.DateTimeFormatter.ofPattern("HH:mm:ss")))
        e.putString("done", today()).apply(); end(c)
    }
    /** punch times the phone has recorded: {"2026-12-10":{"in":"06:31","out":"14:30"}} */
    fun log(c: Context): String {
        val o = JSONObject()
        sp(c).all.forEach { (k, v) -> if (v is String && v.isNotEmpty() && (k.startsWith("in_") || k.startsWith("out_"))) { val d = k.substringAfter('_'); val r = o.optJSONObject(d) ?: JSONObject().also { o.put(d, it) }; r.put(k.substringBefore('_'), v) } }
        return o.toString()
    }
    /* ---------- punch-out reminder: 5 minutes before leaving time, and again at leaving time ---------- */
    fun setPlan(c: Context, json: String) { sp(c).edit().putString("plan", json).apply(); scheduleOut(c) }
    /** Leaving time of a day: plan end, but not before punch-in + duty hours (late arrival), and not earlier than end - grace (early arrival). */
    fun leaveAt(c: Context, dk: String): LocalDateTime? {
        val plan = runCatching { JSONObject(sp(c).getString("plan", "{}")!!) }.getOrNull() ?: return null
        val v = plan.opt(dk) ?: return null
        var en = ""; var hrs = 8.0; var jin = ""
        if (v is JSONObject) { en = v.optString("en"); hrs = v.optDouble("hrs", 8.0); jin = v.optString("in") } else en = v.toString()
        val day = runCatching { LocalDate.parse(dk) }.getOrNull() ?: return null
        val end = runCatching { day.atTime(LocalTime.parse(en)) }.getOrNull() ?: return null
        val inS = jin.ifEmpty { sp(c).getString("in_$dk", "") ?: "" }
        if (inS.isEmpty()) return end
        val inT = runCatching { day.atTime(LocalTime.parse(inS)) }.getOrNull() ?: return end
        val floor = end.minusMinutes(cfg(c).optInt("grace", 5).toLong())
        val byHours = inT.plusSeconds((hrs * 3600).toLong())
        return if (byHours.isAfter(floor)) byHours else floor
    }
    fun scheduleOut(c: Context) {
        val am = c.getSystemService(AlarmManager::class.java)
        am.cancel(bc(c, ACT_OUT5, 96)); am.cancel(bc(c, ACT_OUT0, 97))
        if (!enabled(c) || !cfg(c).optBoolean("outOn", true)) return
        val plan = runCatching { JSONObject(sp(c).getString("plan", "{}")!!) }.getOrNull() ?: return
        val now = LocalDateTime.now(); var best: LocalDateTime? = null; var act = ACT_OUT0; var req = 97
        plan.keys().forEach { dk ->
            val day = runCatching { LocalDate.parse(dk) }.getOrNull() ?: return@forEach
            if (sp(c).getString("out_$dk", "") != "") return@forEach
            val end = leaveAt(c, dk) ?: return@forEach
            val lead = cfg(c).optInt("outLead", 3).toLong()
            for ((t, a, r) in listOf(Triple(end.minusMinutes(lead), ACT_OUT5, 96), Triple(end, ACT_OUT0, 97))) { val b = best; if (t.isAfter(now.plusSeconds(3)) && (b == null || t.isBefore(b))) { best = t; act = a; req = r } }
        }
        best?.let { alarm(c, it, act, req); Phone.log(c, "Punch-out reminder set for $it") }
    }
    fun outRemind(c: Context, five: Boolean) {
        val today = LocalDate.now(); val plan = runCatching { JSONObject(sp(c).getString("plan", "{}")!!) }.getOrNull()
        val end = leaveAt(c, today.toString())?.format(java.time.format.DateTimeFormatter.ofPattern("HH:mm")) ?: ""
        val lead = cfg(c).optInt("outLead", 3)
        if (enabled(c) && end.isNotEmpty() && sp(c).getString("out_$today", "") == "" && !Phone.cfg(c).leave.contains(today.toString())) {
            val inT = sp(c).getString("in_$today", "") ?: ""
            val worked = if (inT.isNotEmpty()) runCatching { val m = java.time.Duration.between(LocalTime.parse(inT), LocalTime.now()).toMinutes().coerceAtLeast(0); "  ·  worked ${m / 60} h ${m % 60} min" }.getOrDefault("") else ""
            val title = if (five) "Punch out in $lead minutes" else "Time to punch out"
            val text = "Leave at $end$worked"
            val open = PendingIntent.getActivity(c, 9, Intent(c, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
            channels(c)
            val n = NotificationCompat.Builder(c, CH).setSmallIcon(R.drawable.ic_stat).setColor(0xFFC9973B.toInt()).setContentTitle(title).setContentText(text).setStyle(NotificationCompat.BigTextStyle().bigText(text))
                .setPriority(NotificationCompat.PRIORITY_MAX).setCategory(NotificationCompat.CATEGORY_ALARM).setVisibility(NotificationCompat.VISIBILITY_PUBLIC).setAutoCancel(true).setContentIntent(open)
                .addAction(0, "Punched out", bc(c, ACT_OUTDONE, 98)).build()
            try { NotificationManagerCompat.from(c).notify(ID_OUT, n) } catch (_: SecurityException) {}
            vibrate(c, cfg(c).optInt("pattern", -1))
        }
        scheduleOut(c)
    }
    fun markOut(c: Context) { sp(c).edit().putString("out_" + today(), LocalTime.now().format(java.time.format.DateTimeFormatter.ofPattern("HH:mm:ss"))).apply(); NotificationManagerCompat.from(c).cancel(ID_OUT); scheduleOut(c) }
    fun stopToday(c: Context) { sp(c).edit().putString("done", today()).apply(); end(c) }
    private fun end(c: Context) { c.stopService(Intent(c, PunchService::class.java)); NotificationManagerCompat.from(c).cancel(ID) ; Phone.log(c, "Punch reminder stopped") }

    fun status(c: Context): JSONObject {
        val cf = cfg(c); val m = Motion(c)
        return JSONObject().put("cfg", cf).put("punched", punched(c)).put("duty", isDuty(c)).put("stepPerm", m.hasStepPerm())
            .put("patterns", org.json.JSONArray(PATTERNS.map { it.first }))
    }
}

class PunchService : Service() {
    private val h = Handler(Looper.getMainLooper()); private var motion: Motion? = null; private var wl: PowerManager.WakeLock? = null
    private var promptUntil = 0L; private var watchUntil = 0L; private var running = false

    override fun onBind(i: Intent?): IBinder? = null
    override fun onStartCommand(i: Intent?, f: Int, id: Int): Int {
        val c = applicationContext; Punch.channels(c)
        val cf = Punch.cfg(c); val mode = i?.getStringExtra("mode") ?: "time"; val now = System.currentTimeMillis()
        var watchMode = mode == "watch"
        if (mode == "test") promptUntil = now + 60_000L
        else if (mode == "time") {
            val e = LocalDateTime.now().toLocalDate().atTime(LocalTime.parse(cf.optString("to", "06:40"))).atZone(ZoneId.systemDefault()).toInstant().toEpochMilli()
            val end = if (e > now) e else now + 60_000
            // default: inside the time window only a walk (steps, phone upright) that then stops makes the phone buzz; "timeBuzz" buzzes by the clock regardless
            if (cf.optBoolean("timeBuzz", false)) promptUntil = maxOf(promptUntil, end) else { watchMode = true; watchUntil = maxOf(watchUntil, end) }
        } else { watchUntil = now + cf.optInt("watchMin", 45) * 60_000L }
        val prompting = now < promptUntil
        try { if (Build.VERSION.SDK_INT >= 34) startForeground(Punch.ID, if (prompting) Punch.prompt(c, "Gate? Punch? Press Punched when done.") else Punch.watching(c), android.content.pm.ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE) else startForeground(Punch.ID, if (prompting) Punch.prompt(c, "Gate? Punch? Press Punched when done.") else Punch.watching(c)) }
        catch (e: Exception) { Phone.log(c, "Punch foreground failed: " + e.message); stopSelf(); return START_NOT_STICKY }
        if (wl == null) { wl = c.getSystemService(PowerManager::class.java).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "otlog:punch").apply { acquire(60 * 60_000L) } }
        if (watchMode && motion == null) {
            motion = Motion(c, cf.optDouble("tilt", 20.0).toFloat(), cf.optInt("minSteps", 20), cf.optInt("stopSec", 8), cf.optBoolean("needUpright", true)).also { it.start() }
            Phone.log(c, "Walk watch started (" + motion!!.source + ")")
        }
        if (!running) { running = true; h.post(loop) }
        return START_NOT_STICKY
    }
    private var lastBuzz = 0L
    private val loop = object : Runnable { override fun run() {
        val c = applicationContext; val cf = Punch.cfg(c); val now = System.currentTimeMillis()
        if (Punch.punched(c)) { stopSelf(); return }
        motion?.let { m -> if (m.poll()) { val add = cf.optInt("promptMin", 10) * 60_000L; promptUntil = maxOf(promptUntil, now + add); lastBuzz = 0; Phone.log(c, "Walk stopped after ${m.walkSteps} steps — asking to punch") } }
        val prompting = now < promptUntil
        if (prompting && now - lastBuzz >= cf.optInt("every", 30).coerceIn(10, 600) * 1000L) {
            lastBuzz = now; Punch.vibrate(c, cf.optInt("pattern", -1))
            NotificationManagerCompat.from(c).let { try { it.notify(Punch.ID, Punch.prompt(c, "Gate? Punch? Press Punched when done.")) } catch (_: SecurityException) {} }
        }
        if (!prompting && (motion == null || now > watchUntil)) { Phone.log(c, "Punch session ended"); stopSelf(); return }
        h.postDelayed(this, 1000)
    } }
    override fun onDestroy() { h.removeCallbacksAndMessages(null); motion?.stop(); runCatching { wl?.release() }; running = false; super.onDestroy() }
}
