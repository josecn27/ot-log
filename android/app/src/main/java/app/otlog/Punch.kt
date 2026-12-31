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
    const val CH = "punch"; const val CHW = "punchw"; const val ID = 3100; const val ID_Q = 3101; const val ID_IN = 3103

    fun sp(c: Context) = c.getSharedPreferences("punch", 0)
    fun cfg(c: Context): JSONObject = runCatching { JSONObject(sp(c).getString("cfg", "{}")!!) }.getOrElse { JSONObject() }
    fun set(c: Context, s: String) { sp(c).edit().putString("cfg", s).apply(); schedule(c); Rules.lockAsk(c) }
    fun enabled(c: Context) = cfg(c).optBoolean("on", true)
    private fun hm(s: String, d: String): LocalTime = runCatching { LocalTime.parse(s) }.getOrElse { LocalTime.parse(d) }
    fun today() = LocalDate.now().toString()
    fun punched(c: Context) = sp(c).getString("done", "") == today()
    fun otDay(c: Context) = sp(c).getString("ot", "") == today()

    /** weekend (rest) day that is not an annual-leave day */
    fun restDay(c: Context, d: LocalDate = LocalDate.now()): Boolean { val cf = Phone.cfg(c); return !cf.leave.contains(d.toString()) && cf.rest.contains(d.dayOfWeek.value % 7) }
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
    fun bc(c: Context, act: String, req: Int) = PendingIntent.getBroadcast(c, req, Intent(c, TickReceiver::class.java).setAction(act), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    fun prompt(c: Context, text: String): Notification {
        val open = PendingIntent.getActivity(c, 9, Intent(c, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        return NotificationCompat.Builder(c, CH).setSmallIcon(R.drawable.ic_stat).setColor(0xFFC9973B.toInt()).setContentTitle("Punch now?").setContentText(text)
            .setStyle(NotificationCompat.BigTextStyle().bigText(text)).setPriority(NotificationCompat.PRIORITY_MAX).setCategory(NotificationCompat.CATEGORY_ALARM)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC).setAutoCancel(false).setContentIntent(open)
            .addAction(0, "Punched", bc(c, ACT_DONE, 91)).addAction(0, "Not today", bc(c, ACT_STOP, 92)).also { b ->
                if (cfg(c).optBoolean("big", true) && System.currentTimeMillis() > sp(c).getLong("innow", 0L)) {
                    val ai = Intent(c, PunchAlertActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_NO_USER_ACTION).putExtra("in", true).putExtra("title", "Punch now?").putExtra("text", "Gate? Press Punched after you punch.")
                    b.setFullScreenIntent(PendingIntent.getActivity(c, 132, ai, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE), true)
                }
            }.build()
    }
    fun watching(c: Context, leave: Boolean = false): Notification = NotificationCompat.Builder(c, CHW).setSmallIcon(R.drawable.ic_stat).setContentTitle("Walk watch on").setContentText(if (leave) "Waiting for you to reach the gate to punch out." else "Waiting for you to reach the gate. Tap Not today to stop.")
        .setVisibility(NotificationCompat.VISIBILITY_PUBLIC).setOngoing(true).setPriority(NotificationCompat.PRIORITY_LOW).also { if (leave) it.addAction(0, "Stop watching", bc(c, Rules.ACT_LEAVEOFF, 135)) else it.addAction(0, "Not today", bc(c, ACT_STOP, 92)) }.build()
    /** after "I will punch" / OK / a cancelled alert: watch for you to walk to the gate and stop, then show the big Punch out screen */
    fun arm(c: Context, again: Boolean) {
        sp(c).edit().putBoolean("reAlert", again).apply()
        val t = Rules.times(c, today()); val otp = Rules.otGet(c, today())
        val until = if (otp > 0f || t == null) 0L else t.E.atZone(ZoneId.systemDefault()).toInstant().toEpochMilli()
        try { c.startForegroundService(Intent(c, PunchService::class.java).putExtra("mode", "leave").putExtra("until", until)) } catch (e: Exception) { Phone.log(c, "Leave watch blocked: " + e.message) }
    }

    /* ---------- scheduling ---------- */
    fun alarm(c: Context, at: LocalDateTime, act: String, req: Int) {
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
            if (at.isAfter(now.plusSeconds(5)) && (isDuty(c, day) || restDay(c, day))) { alarm(c, at, ACT_START, 90); Phone.log(c, "Punch reminder set for $at"); return } }
    }

    /* ---------- events ---------- */
    fun begin(c: Context, mode: String) {
        if (!enabled(c)) return
        sp(c).edit().putBoolean("test", false).apply()
        val rest = !isDuty(c) && restDay(c)
        if (rest && mode == "time" && Duty.atHome(c)) { Act.add(c, "Weekend: it is " + LocalTime.now().format(java.time.format.DateTimeFormatter.ofPattern("HH:mm")) + " and you are on your home Wi-Fi, so I am not watching your steps."); schedule(c); return }
        if (punched(c) || !(isDuty(c) || rest)) { Phone.log(c, "Punch $mode skipped (done / not a duty day / leave)"); Act.add(c, "Did not start counting: you have already punched in, or today is not a duty day."); if (mode == "time") schedule(c); return }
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
        Act.bell(c, "Going to work (OT)?", "You left the home Wi-Fi on a rest day.", "punch")
        try { NotificationManagerCompat.from(c).notify(ID_Q, n) } catch (_: SecurityException) {}
    }
    fun watchSoon(c: Context) {
        val mins = cfg(c).optInt("waitMin", 22).coerceIn(0, 90)
        alarm(c, LocalDateTime.now().plusMinutes(mins.toLong()), ACT_WATCH, 95); Phone.log(c, "Left home Wi-Fi: walk watch starts in $mins min")
        Act.add(c, "Planned: I will start counting your steps and phone tilt in $mins min (about when you reach work).")
    }
    fun answerOt(c: Context, yes: Boolean) {
        NotificationManagerCompat.from(c).cancel(ID_Q)
        if (yes) { sp(c).edit().putString("ot", today()).apply(); if (Duty.atHome(c)) watchSoon(c) else begin(c, "watch") }
    }
    /** Punched pressed: remember the time as today's punch-in (the first press wins). A test run does not count. */
    fun done(c: Context) {
        runCatching { Duty.lqClear(c) }
        val e = sp(c).edit()
        if (sp(c).getBoolean("test", false)) { e.putBoolean("test", false).apply(); end(c); return }
        val k = "in_" + today(); if (sp(c).getString(k, "") == "") e.putString(k, LocalTime.now().format(java.time.format.DateTimeFormatter.ofPattern("HH:mm:ss")))
        e.putString("done", today()).apply(); end(c)
        Learn.outcome(c, true); Act.add(c, "You pressed Punched — punch-in saved at " + sp(c).getString("in_" + today(), "") + ".")
        Rules.afterIn(c, today()); Rules.scheduleNext(c); Duty.scheduleAll(c)
    }
    /** punch times the phone has recorded: {"2026-12-10":{"in":"06:31","out":"14:30"}} */
    fun log(c: Context): String {
        val o = JSONObject()
        sp(c).all.forEach { (k, v) -> if (v is String && v.isNotEmpty() && (k.startsWith("in_") || k.startsWith("out_"))) { val d = k.substringAfter('_'); val r = o.optJSONObject(d) ?: JSONObject().also { o.put(d, it) }; r.put(k.substringBefore('_'), v) } }
        return o.toString()
    }
    /* ---------- punch-out rules live in Rules.kt ---------- */
    fun setPlan(c: Context, json: String) { sp(c).edit().putString("plan", json).apply(); Rules.scheduleNext(c) }
    fun scheduleOut(c: Context) = Rules.scheduleNext(c)
    /** the app (JS) saved or cleared today's punch: keep alarms in step with it */
    fun fromApp(c: Context, kind: String, d: String, time: String) {
        if (d != today()) return
        val e = sp(c).edit()
        if (kind == "out") {
            if (time.isEmpty()) { e.remove("out_$d").apply(); Act.add(c, "Punch-out removed in the app — alarms resume."); Rules.scheduleNext(c); return }
            if (sp(c).getString("out_$d", "") == time) return
            e.putString("out_$d", time).apply(); Act.add(c, "You saved punch-out $time in the app — alarms stopped.")
            val nm = NotificationManagerCompat.from(c)
            nm.cancel(ID_OUT); nm.cancel(Rules.ID_RULE); nm.cancel(Rules.ID_SHORT); nm.cancel(Rules.ID_SHORT + 5)
            c.stopService(Intent(c, PunchService::class.java)); Rules.scheduleNext(c)
        } else if (kind == "in" && time.isNotEmpty() && sp(c).getString("in_$d", "") == "") {
            e.putString("in_$d", time).apply(); Act.add(c, "You saved punch-in $time in the app.")
            NotificationManagerCompat.from(c).cancel(ID); NotificationManagerCompat.from(c).cancel(ID_IN); c.stopService(Intent(c, PunchService::class.java)); Rules.scheduleNext(c)
        }
    }
    fun markOut(c: Context) {
        Learn.outcome(c, true)
        val e = sp(c).edit(); val k = today()
        e.putString("out_$k", LocalTime.now().format(java.time.format.DateTimeFormatter.ofPattern("HH:mm:ss"))).apply()
        Act.add(c, "You punched out (recorded " + sp(c).getString("out_$k", "") + ").")
        NotificationManagerCompat.from(c).cancel(ID_OUT); NotificationManagerCompat.from(c).cancel(Rules.ID_RULE); NotificationManagerCompat.from(c).cancel(Rules.ID_LEAVE); c.stopService(Intent(c, PunchService::class.java))
        Rules.afterOut(c, k); Rules.scheduleNext(c)
    }
    fun stopToday(c: Context) { sp(c).edit().putString("done", today()).apply(); end(c); Act.add(c, "You pressed Not today — no more punch-in reminders today.") }
    private fun end(c: Context) { c.stopService(Intent(c, PunchService::class.java)); NotificationManagerCompat.from(c).cancel(ID); NotificationManagerCompat.from(c).cancel(ID_IN); Phone.log(c, "Punch reminder stopped") }

    fun status(c: Context): JSONObject {
        val cf = cfg(c); val m = Motion(c)
        return JSONObject().put("cfg", cf).put("punched", punched(c)).put("duty", isDuty(c)).put("stepPerm", m.hasStepPerm())
            .put("patterns", org.json.JSONArray(PATTERNS.map { it.first }))
    }
}

class PunchService : Service() {
    private val h = Handler(Looper.getMainLooper()); private var motion: Motion? = null; private var wl: PowerManager.WakeLock? = null
    private var promptUntil = 0L; private var watchUntil = 0L; private var running = false; private var gate = false; private var gateUntil = 0L; private var leave = false; private var leaveEnd = 0L; private var walkSince = 0L

    override fun onBind(i: Intent?): IBinder? = null
    override fun onStartCommand(i: Intent?, f: Int, id: Int): Int {
        val c = applicationContext; Punch.channels(c)
        val cf = Punch.cfg(c); val mode = i?.getStringExtra("mode") ?: "time"; val now = System.currentTimeMillis()
        var watchMode = mode == "watch"
        if (mode == "gate") { gate = true; watchMode = true; watchUntil = i?.getLongExtra("until", now + 40 * 60_000L) ?: (now + 40 * 60_000L); gateUntil = watchUntil }
        if (mode == "leave") { leave = true; gate = true; watchMode = true; val u = i?.getLongExtra("until", 0L) ?: 0L; gateUntil = u; leaveEnd = now + cf.optJSONObject("r").let { it?.optInt("leaveMax", 120) ?: 120 }.coerceIn(10, 480) * 60_000L; watchUntil = leaveEnd; walkSince = 0L }
        if (mode == "test") promptUntil = now + 60_000L
        else if (mode == "time") {
            val e = LocalDateTime.now().toLocalDate().atTime(LocalTime.parse(cf.optString("to", "06:40"))).atZone(ZoneId.systemDefault()).toInstant().toEpochMilli()
            val end = if (e > now) e else now + 60_000
            // default: inside the time window only a walk (steps, phone upright) that then stops makes the phone buzz; "timeBuzz" buzzes by the clock regardless
            if (cf.optBoolean("timeBuzz", false)) promptUntil = maxOf(promptUntil, end) else { watchMode = true; watchUntil = maxOf(watchUntil, end) }
        } else { watchUntil = now + cf.optInt("watchMin", 45) * 60_000L }
        val prompting = now < promptUntil
        try { if (Build.VERSION.SDK_INT >= 34) startForeground(Punch.ID, Punch.watching(c, leave), android.content.pm.ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE) else startForeground(Punch.ID, Punch.watching(c, leave)) }
        catch (e: Exception) { Phone.log(c, "Punch foreground failed: " + e.message); stopSelf(); return START_NOT_STICKY }
        if (wl == null) { wl = c.getSystemService(PowerManager::class.java).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "otlog:punch").apply { acquire(60 * 60_000L) } }
        if (watchMode && motion == null) {
            motion = Motion(c, cf.optDouble("tilt", 20.0).toFloat(), cf.optInt("minSteps", 20), cf.optDouble("stopSec", 0.8).toFloat(), cf.optBoolean("needUpright", true)).also { it.start() }
            Phone.log(c, "Walk watch started (" + motion!!.source + ")")
            Act.add(c, (if (gate) "Gate watch" else "Counting") + " started: I am watching your steps and phone tilt (" + motion!!.source + ").")
        }
        if (!running) { running = true; h.post(loop) }
        return START_NOT_STICKY
    }
    private var lastBuzz = 0L; private var lastCount = 0L; private var lastSteps = -1
    private fun gapNote(c: Context, m: Motion) { Learn.shown(c, (System.currentTimeMillis() - m.lastStepAt()) / 1000f, m.maxGap / 1000f); Act.add(c, "Walk stopped. Longest gap between steps in this walk: " + String.format(java.util.Locale.US, "%.2f", m.maxGap / 1000f) + " s; you stood still for " + String.format(java.util.Locale.US, "%.2f", (System.currentTimeMillis() - m.lastStepAt()) / 1000f) + " s ('Stopped for' is set to " + m.stopSec + " s).") }
    private fun traceLine(c: Context, m: Motion, pre: String) {
        val moving = lastSteps >= 0 && m.steps > lastSteps; lastSteps = m.steps
        Act.trace(c, pre + (if (moving) "walking" else "not walking") + " · ${m.walkSteps} steps in this walk (${m.steps} in total) · phone tilt ${m.tilt.toInt()}° · " + (if (m.upright) "upright" else "not upright"))
    }
    private val loop = object : Runnable { override fun run() {
        val c = applicationContext; val cf = Punch.cfg(c); val now = System.currentTimeMillis()
        if (leave) {
            motion?.let { traceLine(c, it, "Leave watch: ") }
            if (now > leaveEnd || Punch.sp(c).getString("out_" + Punch.today(), "") != "") { stopSelf(); return }
            motion?.let { m ->
                if (m.poll()) { gapNote(c, m); if (gateUntil > now) Rules.gateWarn(c, gateUntil) else Rules.leaveAlert(c, false); walkSince = 0L }
                else if (Punch.sp(c).getBoolean("reAlert", false) && gateUntil <= now) {
                    if (m.walking()) { if (walkSince == 0L) walkSince = now else if (now - walkSince >= (cf.optJSONObject("r")?.optDouble("walkMin", 1.0) ?: 1.0).coerceIn(0.1, 30.0).times(60_000.0).toLong()) { walkSince = 0L; Punch.sp(c).edit().putBoolean("reAlert", false).apply(); Rules.leaveAlert(c, true) } } else walkSince = 0L
                }
            }
            h.postDelayed(this, 100); return
        }
        if (gate) {
            motion?.let { traceLine(c, it, "Gate watch: ") }
            if (now > gateUntil + 120_000L || Punch.sp(c).getString("out_" + Punch.today(), "") != "") { stopSelf(); return }
            motion?.let { m -> if (m.poll()) { gapNote(c, m); Rules.gateWarn(c, gateUntil) } }
            h.postDelayed(this, 100); return
        }
        if (Punch.punched(c)) { stopSelf(); return }
        motion?.let { m -> if (m.poll()) { gapNote(c, m); val add = cf.optInt("promptMin", 10) * 60_000L; promptUntil = maxOf(promptUntil, now + add); lastBuzz = 0; Phone.log(c, "Walk stopped after ${m.walkSteps} steps — asking to punch"); Act.add(c, "Walk stopped: you stopped walking after ${m.walkSteps} steps — I will remind you to punch.") } }
        motion?.let { traceLine(c, it, "") }
        val prompting = now < promptUntil
        if (prompting && now - lastBuzz >= cf.optInt("every", 30).coerceIn(10, 600) * 1000L) {
            lastBuzz = now; Punch.vibrate(c, cf.optInt("pattern", -1)); Act.add(c, "Buzzed: 'Punch now?' reminder (Punched / Not now / Not today).")
            Act.bell(c, "Punch now?", "Gate? Punch? Press Punched when done.", "punch")
            NotificationManagerCompat.from(c).let { try { it.notify(Punch.ID_IN, Punch.prompt(c, "Gate? Punch? Press Punched when done.")) } catch (_: SecurityException) {} }
        }
        if (!prompting && (motion == null || now > watchUntil)) { Phone.log(c, "Punch session ended"); stopSelf(); return }
        h.postDelayed(this, 250)
    } }
    override fun onDestroy() { Act.add(applicationContext, "Counting stopped."); h.removeCallbacksAndMessages(null); motion?.stop(); runCatching { wl?.release() }; running = false; super.onDestroy() }
}
