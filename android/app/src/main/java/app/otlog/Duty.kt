package app.otlog

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.net.NetworkRequest
import android.net.wifi.WifiManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import org.json.JSONArray
import org.json.JSONObject
import java.time.DayOfWeek
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.LocalTime
import java.time.ZoneId

/**
 * Home Wi-Fi watcher + duty-day reminders.
 * - Saturday morning (window) leaving home Wi-Fi -> "Overtime today?" (Yes/No).
 * - On-call week Saturday: leaving home = callout; coming back -> "Write the callout report + log OT".
 * - Duty days (work days + Saturdays answered Yes): OT-log and report reminders at set times until marked done.
 * Never changes the ringer. All settings come from JS (JSON) and can be switched off.
 */
object Duty {
    const val ACT_NET = "app.otlog.NET"
    const val ACT_CHK = "app.otlog.DCHK"
    const val ACT_REM = "app.otlog.DREM"
    const val ACT_YES = "app.otlog.DYES"
    const val ACT_NO = "app.otlog.DNO"
    const val ACT_DONE = "app.otlog.DDONE"
    const val ACT_SNOOZE = "app.otlog.DSNZ"
    const val ACT_LQ = "app.otlog.LQ"; const val ACT_LQ_WORK = "app.otlog.LQW"; const val ACT_LQ_HOL = "app.otlog.LQH"
    private const val ID_ASK = 30; private const val ID_LOG = 31; private const val ID_REP = 32; private const val ID_CALL = 33; private const val ID_LQ = 34

    private fun sp(c: Context) = c.getSharedPreferences("duty", 0)
    fun settings(c: Context): JSONObject = runCatching { JSONObject(sp(c).getString("set", "{}")!!) }.getOrElse { JSONObject() }
    fun setSettings(c: Context, s: String) { sp(c).edit().putString("set", s).apply(); scheduleAll(c) }
    private fun sec(c: Context, k: String): JSONObject = settings(c).optJSONObject(k) ?: JSONObject()
    private fun on(c: Context, k: String, def: Boolean = true) = sec(c, k).optBoolean("on", def)
    private fun paused(c: Context) = settings(c).optLong("pauseUntil", 0) > System.currentTimeMillis()

    fun homeSet(c: Context): Set<String> {
        val a = settings(c).optJSONArray("home") ?: JSONArray().put("Abraham")
        return (0 until a.length()).map { a.optString(it).trim() }.filter { it.isNotEmpty() }.toSet()
    }

    /* ---------- network ---------- */
    private fun netPi(c: Context) = PendingIntent.getBroadcast(c, 70, Intent(c, TickReceiver::class.java).setAction(ACT_NET), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_MUTABLE)
    fun unregister(c: Context) { runCatching { c.getSystemService(ConnectivityManager::class.java).unregisterNetworkCallback(netPi(c)) } }
    fun register(c: Context) {
        try {
            val cm = c.getSystemService(ConnectivityManager::class.java)
            val req = NetworkRequest.Builder().addCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET).build()
            val p = netPi(c)
            runCatching { cm.unregisterNetworkCallback(p) }
            cm.registerNetworkCallback(req, p)
        } catch (e: Exception) { Phone.log(c, "Wi-Fi watch not started: " + e.message) }
    }

    fun currentSsid(c: Context): String? = try {
        val cm = c.getSystemService(ConnectivityManager::class.java)
        val caps = cm.getNetworkCapabilities(cm.activeNetwork)
        if (caps == null || !caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)) null
        else {
            @Suppress("DEPRECATION")
            val s = c.applicationContext.getSystemService(WifiManager::class.java).connectionInfo?.ssid?.trim('"')
            if (s == null || s == "<unknown ssid>") "?" else s
        }
    } catch (_: Exception) { null }

    /** true = on home Wi-Fi. If the SSID can't be read (no location permission) any Wi-Fi counts as home. */
    fun atHome(c: Context): Boolean { val s = currentSsid(c) ?: return false; return s == "?" || homeSet(c).any { it.equals(s, true) } }

    fun check(c: Context, why: String) {
        val home = atHome(c); val p = sp(c); val was = p.getBoolean("home", home)
        p.edit().putBoolean("home", home).apply()
        if (was && !home) left(c) else if (!was && home) back(c)
        if (was != home) Act.add(c, if (home) "Wi-Fi: connected to your home Wi-Fi." else "Wi-Fi: disconnected from your home Wi-Fi (you have probably left home).")
        else if (why == "timer") Act.add(c, "Checked the Wi-Fi: " + (if (home) "still on your home Wi-Fi, so nothing to do." else "still away from home Wi-Fi."))
        else if (why == "perm") Act.add(c, "Checked the Wi-Fi after the permission change: " + (if (home) "at home." else "away from home."))
        if (why == "timer") runCatching { satFallback(c) }
        if (why != "net") Phone.log(c, "Wi-Fi check ($why): " + (if (home) "home" else "away") + " · " + (currentSsid(c) ?: "no Wi-Fi"))
    }

    private fun today() = LocalDate.now()
    private fun hm(s: String, d: String): LocalTime = runCatching { LocalTime.parse(s) }.getOrElse { LocalTime.parse(d) }
    private fun onCallWeek(c: Context, d: LocalDate): Boolean { val cf = Phone.cfg(c); return Phone.onCallNight(cf, d) || Phone.onCallNight(cf, d.minusDays(1)) }

    /** Saturday: ask "Overtime today?" by the clock, so it never depends on the Wi-Fi leave detection */
    private fun satFallback(c: Context) {
        val now = LocalDateTime.now(); val d = now.toLocalDate()
        if (!Punch.restDay(c, d) || !on(c, "sat") || paused(c)) return
        if (Phone.cfg(c).leave.contains(d.toString()) || sp(c).getString("asked", "") == d.toString() || satDuty(c, d) || Punch.punched(c)) return
        val from = hm(sec(c, "sat").optString("askAt", "06:30"), "06:30")
        if (now.toLocalTime() < from || now.toLocalTime() > LocalTime.of(12, 0)) return
        sp(c).edit().putString("asked", d.toString()).apply(); Act.add(c, "Weekend: nothing else came up, so I asked 'Overtime today?' by the clock."); askSat(c)
    }

    private fun left(c: Context) {
        val now = LocalDateTime.now(); val d = now.toLocalDate(); val t = now.toLocalTime()
        Phone.log(c, "Left home Wi-Fi"); runCatching { Punch.onLeftHome(c) }
        if (Punch.restDay(c, d) && on(c, "sat")) {
            val s = sec(c, "sat"); val from = hm(s.optString("from", "06:30"), "06:30"); val to = hm(s.optString("to", "07:30"), "07:30")
            if (t >= from && t <= to && sp(c).getString("asked", "") != d.toString()) { sp(c).edit().putString("asked", d.toString()).apply(); askSat(c) }
        }
        if (on(c, "callout") && d.dayOfWeek == DayOfWeek.SATURDAY && onCallWeek(c, d) && !(t >= Phone.cfg(c).workS && t < Phone.cfg(c).workE && satDuty(c, d))) {
            sp(c).edit().putLong("calloutAt", System.currentTimeMillis()).apply(); Phone.log(c, "Callout started (on-call Saturday)")
        }
    }

    private fun back(c: Context) {
        Phone.log(c, "Back on home Wi-Fi")
        val at = sp(c).getLong("calloutAt", 0)
        if (at > 0) { sp(c).edit().remove("calloutAt").apply(); if (System.currentTimeMillis() - at > 10 * 60000) note(c, ID_CALL, "Callout finished", "Write the callout report and log the OT while it's fresh.", "report") }
    }

    /* ---------- Saturday question ---------- */
    fun askSat(c: Context, test: Boolean = false) {
        if (paused(c) && !test) return
        val yes = bc(c, ACT_YES, 71); val no = bc(c, ACT_NO, 72)
        val n = Nt.b(c, Nt.CH_SAT, if (test) "Overtime today? (sample)" else "Overtime today?", "Tap Yes and I'll remind you to log it and write the report.")
            .addAction(0, "Yes, on duty", yes).addAction(0, "No", no).setContentIntent(open(c, "home", 73))
            .setAutoCancel(true).setPriority(NotificationCompat.PRIORITY_HIGH).build()
        post(c, ID_ASK, n); Phone.log(c, "Asked: Overtime today?"); Act.add(c, "Showed the question: Overtime today? (Yes / No)")
    }
    fun satDuty(c: Context, d: LocalDate = today()) = sp(c).getBoolean("sat_$d", false)
    fun answer(c: Context, yes: Boolean) {
        NotificationManagerCompat.from(c).cancel(ID_ASK)
        sp(c).edit().putBoolean("sat_${today()}", yes).apply(); Phone.log(c, "Saturday duty: " + (if (yes) "YES" else "no")); Act.add(c, "You answered 'Overtime today?': " + (if (yes) "Yes, on duty — gate punch reminders will start." else "No."))
        if (yes) runCatching { Punch.answerOt(c, true) }
        scheduleAll(c)
    }


    /* ---------- "Are you on leave today?" (work days, no punch yet) ---------- */
    private fun lqOn(c: Context) = sec(c, "lq").optBoolean("on", true) && !paused(c)
    private fun lqTime(c: Context) = hm(sec(c, "lq").optString("time", "08:00"), "08:00")
    private fun lqState(c: Context, d: LocalDate = today()) = sp(c).getString("lq_$d", "") ?: ""
    private fun workDay(c: Context, d: LocalDate): Boolean { val cf = Phone.cfg(c); return !cf.rest.contains(d.dayOfWeek.value % 7) && !cf.leave.contains(d.toString()) }
    /** a work day, nothing punched and nothing answered: the OT-log / report reminders make no sense then */
    fun noPunchDay(c: Context, d: LocalDate = today()): Boolean = workDay(c, d) && !Punch.punched(c) && lqState(c, d) != "work"
    fun lqSchedule(c: Context) {
        val am = c.getSystemService(AlarmManager::class.java); val p = bc(c, ACT_LQ, 79); am.cancel(p)
        if (!sec(c, "lq").optBoolean("on", true)) return
        val now = LocalDateTime.now()
        for (i in 0..8) { val day = now.toLocalDate().plusDays(i.toLong()); if (!workDay(c, day)) continue
            val ts = if (i == 0) { if (Punch.punched(c) || lqState(c, day) != "") continue; listOf(lqTime(c), lqTime(c).plusMinutes(30), lqTime(c).plusMinutes(75)) } else listOf(lqTime(c))
            val at = ts.map { day.atTime(it) }.firstOrNull { it.isAfter(now.plusSeconds(20)) }
            if (at != null) { set(am, at.atZone(ZoneId.systemDefault()).toInstant().toEpochMilli(), p); return } }
    }
    fun lqFire(c: Context) { if (lqOn(c) && workDay(c, today()) && !Punch.punched(c) && lqState(c) == "") lqAsk(c); lqSchedule(c) }
    fun lqAsk(c: Context, sample: Boolean = false) {
        val leave = PendingIntent.getActivity(c, 78, Intent(c, LeaveAskActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        val n = Nt.b(c, Nt.CH_SAT, if (sample) "Are you on leave today? (sample)" else "Are you on leave today?", "No punch yet. Tell me, so I do not ask for the report tonight.")
            .addAction(0, "Working", bc(c, ACT_LQ_WORK, 76)).addAction(0, "Leave…", leave).addAction(0, "Holiday", bc(c, ACT_LQ_HOL, 77)).setContentIntent(leave)
            .setAutoCancel(true).setPriority(NotificationCompat.PRIORITY_HIGH).build()
        post(c, ID_LQ, n); Phone.log(c, "Asked: Are you on leave today?"); Act.add(c, "Asked: Are you on leave today? (Working / Leave / Holiday)")
    }
    fun lqClear(c: Context) { NotificationManagerCompat.from(c).cancel(ID_LQ) }
    fun lqWork(c: Context) { sp(c).edit().putString("lq_${today()}", "work").apply(); NotificationManagerCompat.from(c).cancel(ID_LQ); Act.add(c, "You answered: working today."); scheduleAll(c) }
    /** mark [days] calendar days from [from] as leave of [type] (annual, medical, normal, hol); rest days inside are skipped */
    fun lqMark(c: Context, from: LocalDate, days: Int, type: String) {
        val cf = Phone.cfg(c); val list = ArrayList<String>()
        for (i in 0 until days.coerceIn(1, 120)) { val d = from.plusDays(i.toLong()); if (!cf.rest.contains(d.dayOfWeek.value % 7)) list.add(d.toString()) }
        if (list.isEmpty()) return
        val pend = runCatching { JSONArray(sp(c).getString("lq_pending", "[]")) }.getOrElse { JSONArray() }
        list.forEach { pend.put(JSONObject().put("d", it).put("type", type)) }; sp(c).edit().putString("lq_pending", pend.toString()).apply()
        val j = runCatching { JSONObject(Phone.raw(c)) }.getOrElse { JSONObject() }
        val all = (cf.leave + list).toSortedSet(); j.put("leave", all.joinToString(","))
        Phone.setRaw(c, j.toString())
        if (list.contains(today().toString())) sp(c).edit().putString("lq_${today()}", "leave").apply()
        val nm = NotificationManagerCompat.from(c); nm.cancel(ID_LQ); nm.cancel(ID_LOG); nm.cancel(ID_REP)
        Act.add(c, "Marked ${list.size} day(s) as " + (when (type) { "annual" -> "annual leave"; "medical" -> "medical leave"; "normal" -> "normal leave (loss of pay)"; else -> "holiday" }) + " from $from.")
        runCatching { Rules.scheduleNext(c) }; scheduleAll(c)
    }
    /** the app picks these up and writes them into its own data */
    fun leaveTake(c: Context): String { val s = sp(c).getString("lq_pending", "[]") ?: "[]"; sp(c).edit().remove("lq_pending").apply(); return s }

    /* ---------- duty-day reminders ---------- */
    fun dutyDay(c: Context, d: LocalDate): Boolean {
        val cf = Phone.cfg(c)
        if (cf.leave.contains(d.toString())) return false
        val js = (d.dayOfWeek.value % 7) // Mon=1..Sun=0 in JS getDay terms
        return !cf.rest.contains(js) || satDuty(c, d)
    }
    /** on a day with planned overtime the OT-log / report reminders follow the planned end, not the normal times */
    private fun timesFor(c: Context, k: String, def: String, day: java.time.LocalDate): List<LocalTime> {
        if (day == java.time.LocalDate.now()) { val ds = day.toString(); val otp = Rules.otGet(c, ds); val t = Rules.times(c, ds)
            if (t != null && (otp > 0f || t.inT != null)) { val end = if (otp > 0f) t.L.plusMinutes((otp * 60).toLong()) else t.L
                if (end.toLocalDate() == day) return listOf(end.minusMinutes(30), end.minusMinutes(15), end).map { it.toLocalTime() } } }
        return times(c, k, def)
    }
    private fun times(c: Context, k: String, def: String) = sec(c, k).optString("times", def).split(',').mapNotNull { runCatching { LocalTime.parse(it.trim()) }.getOrNull() }.sorted()
    private fun done(c: Context, k: String, d: LocalDate = today()) = sp(c).getBoolean("done_${k}_$d", false)
    fun markDone(c: Context, k: String) { sp(c).edit().putBoolean("done_${k}_${today()}", true).apply(); NotificationManagerCompat.from(c).cancel(if (k == "log") ID_LOG else ID_REP); scheduleAll(c) }

    private val KINDS = listOf("log" to "13:00,13:30,14:00", "report" to "13:00,13:30,14:00,14:15")

    fun scheduleAll(c: Context) {
        val am = c.getSystemService(AlarmManager::class.java)
        val now = LocalDateTime.now()
        // reminders
        var next: LocalDateTime? = null
        for (d in 0..7) { val day = now.toLocalDate().plusDays(d.toLong()); if (!dutyDay(c, day)) continue
            for ((k, def) in KINDS) { if (!on(c, k) || (d == 0 && done(c, k))) continue
                for (t in timesFor(c, k, def, day)) { val at = day.atTime(t); if (at.isAfter(now.plusSeconds(20)) && (next == null || at.isBefore(next))) next = at } }
            if (next != null) break }
        val snooze = sp(c).getLong("snoozeAt", 0)
        var nextMs = next?.atZone(ZoneId.systemDefault())?.toInstant()?.toEpochMilli()
        if (snooze > System.currentTimeMillis() && (nextMs == null || snooze < nextMs)) nextMs = snooze
        val pr = bc(c, ACT_REM, 74); am.cancel(pr)
        if (nextMs != null) set(am, nextMs, pr)
        // Wi-Fi is watched on Saturdays only (battery): register on Saturday, unregister otherwise
        val sat = Punch.restDay(c, now.toLocalDate())
        if ((sat && (on(c, "sat") || on(c, "callout"))) || Punch.enabled(c)) register(c) else unregister(c)
        // Saturday morning checks every 10 min inside the window (backup for the network callback),
        // plus wake-ups at Saturday 00:01 (start watching Wi-Fi) and Sunday 00:01 (stop watching)
        val pc = bc(c, ACT_CHK, 75); am.cancel(pc)
        var at: LocalDateTime? = null
        if (on(c, "sat")) { val s = sec(c, "sat"); val f0 = hm(s.optString("from", "06:30"), "06:30"); val a0 = hm(s.optString("askAt", "06:30"), "06:30"); val from = if (a0 < f0) a0 else f0
            val to = maxOf(hm(s.optString("to", "07:30"), "07:30"), LocalTime.of(9, 0))
            for (d in 0..7) { val day = now.toLocalDate().plusDays(d.toLong()); if (!Punch.restDay(c, day)) continue
                var t = day.atTime(from); while (!t.toLocalTime().isAfter(to)) { if (t.isAfter(now.plusSeconds(20))) { at = t; break }; t = t.plusMinutes(10) }
                if (at != null) break } }
        if (on(c, "sat") || on(c, "callout")) {
            val d0 = now.toLocalDate(); var satStart = d0
            var guard = 0
            while ((!Punch.restDay(c, satStart) || !satStart.atTime(0, 1).isAfter(now)) && guard++ < 20) satStart = satStart.plusDays(1)
            val edge = if (sat) d0.plusDays(1).atTime(0, 1) else satStart.atTime(0, 1)
            if (at == null || edge.isBefore(at)) at = edge }
        at?.let { set(am, it.atZone(ZoneId.systemDefault()).toInstant().toEpochMilli(), pc) }
        lqSchedule(c)
    }

    /** What the Wi-Fi scan needs, so the app can say exactly what is missing. */
    fun wifiState(c: Context): String {
        val lm = c.getSystemService(android.location.LocationManager::class.java)
        val loc = if (Build.VERSION.SDK_INT >= 28) lm.isLocationEnabled else true
        val g = { p: String -> c.checkSelfPermission(p) == android.content.pm.PackageManager.PERMISSION_GRANTED }
        val wm = c.applicationContext.getSystemService(WifiManager::class.java)
        return JSONObject().put("loc", loc).put("fine", g(android.Manifest.permission.ACCESS_FINE_LOCATION))
            .put("nearby", Build.VERSION.SDK_INT < 33 || g(android.Manifest.permission.NEARBY_WIFI_DEVICES))
            .put("wifi", wm.isWifiEnabled).put("current", currentSsid(c) ?: "").toString()
    }

    fun scan2(c: Context): String = try {
        val wm = c.applicationContext.getSystemService(WifiManager::class.java)
        @Suppress("DEPRECATION") val started = runCatching { wm.startScan() }.getOrDefault(false)
        val list = JSONArray(wm.scanResults.mapNotNull { r -> @Suppress("DEPRECATION") r.SSID?.takeIf { it.isNotBlank() }?.let { JSONObject().put("ssid", it).put("ghz", if (r.frequency > 4900) "5" else "2.4").put("lvl", r.level) } }
            .distinctBy { it.optString("ssid") + it.optString("ghz") }.sortedByDescending { it.optInt("lvl") })
        JSONObject().put("ok", true).put("started", started).put("list", list).put("state", JSONObject(wifiState(c))).toString()
    } catch (e: Exception) { JSONObject().put("ok", false).put("err", e.message ?: "error").put("state", JSONObject(wifiState(c))).toString() }

    fun fireReminders(c: Context) {
        val snoozed = sp(c).getLong("snoozeAt", 0) > 0; sp(c).edit().remove("snoozeAt").apply()
        val now = LocalDateTime.now(); val d = now.toLocalDate()
        if (!paused(c) && dutyDay(c, d) && noPunchDay(c, d)) { if (lqState(c, d) == "" && snoozed.not()) lqAsk(c) }
        else if (!paused(c) && dutyDay(c, d)) for ((k, def) in KINDS) {
            if (!on(c, k) || done(c, k)) continue
            if (snoozed || timesFor(c, k, def, d).any { Math.abs(java.time.Duration.between(d.atTime(it), now).toMinutes()) <= 2 }) {
                if (k == "log") note(c, ID_LOG, "Log today's OT", "Takes 30 seconds — tap to open the OT entry.", "add", "log")
                else note(c, ID_REP, "Save today's report", "Even a short voice note is enough — tap to dictate.", "report", "report")
            }
        }
        scheduleAll(c)
    }

    fun fireRemindersTest(c: Context, k: String, sample: Boolean = false) { if (k == "log") note(c, ID_LOG, if (sample) "Log today's OT (sample)" else "Test — Log today's OT", "Tap to open the OT entry.", "add", "log") else if (k == "callout") note(c, ID_CALL, "Test — Callout finished", "Write the callout report and log the OT.", "report") else note(c, ID_REP, "Test — Save today's report", "Tap to dictate.", "report", "report") }

    /* ---------- helpers ---------- */
    private fun set(am: AlarmManager, ms: Long, p: PendingIntent) {
        val exact = Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms()
        if (exact) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, ms, p) else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, ms, p)
    }
    private fun bc(c: Context, act: String, req: Int, kind: String = "") = PendingIntent.getBroadcast(c, req, Intent(c, TickReceiver::class.java).setAction(act).putExtra("k", kind), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    private fun open(c: Context, what: String, req: Int) = PendingIntent.getActivity(c, req, Intent(c, MainActivity::class.java).putExtra("open", what).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    private fun note(c: Context, id: Int, title: String, text: String, openWhat: String, kind: String = "") {
        val b = Nt.b(c, if (id == ID_CALL) Nt.CH_CALL else Nt.CH_DUTY, title, text).setContentIntent(open(c, openWhat, 80 + id)).setAutoCancel(true)
        if (kind.isNotEmpty()) { b.addAction(0, "I will do it later", bc(c, ACT_SNOOZE, 95 + id, kind)); b.addAction(0, "Done", bc(c, ACT_DONE, 90 + id, kind)); b.addAction(0, "Cancel", bc(c, ACT_DONE, 100 + id, kind)) }
        post(c, id, b.build()); Phone.log(c, "Reminder: $title")
    }
    private fun post(c: Context, id: Int, n: android.app.Notification) { try { NotificationManagerCompat.from(c).notify(id, n) } catch (_: SecurityException) {} }
    fun snooze(c: Context) { sp(c).edit().putLong("snoozeAt", System.currentTimeMillis() + 20 * 60000).apply(); NotificationManagerCompat.from(c).cancel(ID_LOG); NotificationManagerCompat.from(c).cancel(ID_REP); scheduleAll(c) }

    fun status(c: Context): String = JSONObject().put("ssid", currentSsid(c) ?: "").put("home", atHome(c)).put("homeSet", JSONArray(homeSet(c).toList()))
        .put("satDuty", satDuty(c)).put("callout", sp(c).getLong("calloutAt", 0) > 0).put("dutyToday", dutyDay(c, today()))
        .put("logDone", done(c, "log")).put("repDone", done(c, "report")).put("loc", c.checkSelfPermission(android.Manifest.permission.ACCESS_FINE_LOCATION) == 0).toString()

    @Suppress("DEPRECATION")
    fun scan(c: Context): String = try {
        val wm = c.applicationContext.getSystemService(WifiManager::class.java)
        runCatching { wm.startScan() }
        JSONArray(wm.scanResults.mapNotNull { r -> r.SSID?.takeIf { it.isNotBlank() }?.let { JSONObject().put("ssid", it).put("ghz", if (r.frequency > 4900) "5" else "2.4").put("lvl", r.level) } }
            .distinctBy { it.optString("ssid") + it.optString("ghz") }.sortedByDescending { it.optInt("lvl") }).toString()
    } catch (e: Exception) { "[]" }
}
