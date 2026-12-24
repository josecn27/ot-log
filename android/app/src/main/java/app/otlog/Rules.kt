package app.otlog

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import org.json.JSONObject
import java.time.Duration
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.LocalTime
import java.time.ZoneId
import java.time.format.DateTimeFormatter

/**
 * Duty-day rules, all relative to the real punch-in (never a fixed clock time):
 *   L (punch-out time) = the later of the duty end (14:30) and punch-in + duty hours.
 *   alarm before L, then repeats from L; "overtime today?" question after L + askAfter; planned-overtime alerts; 12 h / call-out limit alarms.
 * Every number is a setting (cfg.r.*) chosen in the app. The plan (per day: en, hrs, st, in, cin, cout) is pushed from the app.
 */
object Rules {
    const val ACT_RULE = "app.otlog.RULE"; const val ACT_STAY = "app.otlog.RULE_STAY"; const val ACT_NOASK = "app.otlog.RULE_NOASK"
    const val ACT_DISMISS = "app.otlog.RULE_DISMISS"; const val ID_RULE = 3110; const val ID_SHORT = 3111; const val ID_LEAVE = 3117
    const val ACT_NDISMISS = "app.otlog.N_DISMISS"; const val ACT_DISMISS2 = "app.otlog.CAP_DISMISS"; const val ACT_MQNO = "app.otlog.RULE_MQNO"; const val ACT_MQLATER = "app.otlog.RULE_MQLATER"; const val ACT_ARM = "app.otlog.RULE_ARM"; const val ACT_CANCEL = "app.otlog.RULE_CANCEL"
    const val ACT_PLUS30 = "app.otlog.RULE_P30"; const val ACT_DECOK = "app.otlog.RULE_DECOK"; const val ACT_DECCANCEL = "app.otlog.RULE_DECCANCEL"; const val ACT_LEAVEOFF = "app.otlog.RULE_LEAVEOFF"
    private val HM = DateTimeFormatter.ofPattern("HH:mm")
    data class Item(val at: LocalDateTime, val key: String, val title: String, val text: String, val strength: Int, val until: LocalDateTime? = null)
    data class Times(val st: LocalTime?, val en: LocalDateTime, val inT: LocalDateTime?, val hrs: Double, val L: LocalDateTime, val E: LocalDateTime, val cin: LocalDateTime?, val cout: String)

    private fun sp(c: Context) = Punch.sp(c)
    private fun r(c: Context): JSONObject = Punch.cfg(c).optJSONObject("r") ?: JSONObject()
    private fun ri(c: Context, k: String, d: Int) = r(c).optInt(k, d)
    fun otGet(c: Context, d: String): Float = sp(c).getFloat("otp_$d", 0f)
    fun otSet(c: Context, d: String, h: Float) { sp(c).edit().putFloat("otp_$d", h).apply(); NotificationManagerCompat.from(c).cancel(ID_RULE); scheduleNext(c) }

    fun times(c: Context, dk: String): Times? {
        val plan = runCatching { JSONObject(sp(c).getString("plan", "{}")!!) }.getOrNull() ?: return null
        val v = plan.opt(dk) ?: return null
        val day = runCatching { LocalDate.parse(dk) }.getOrNull() ?: return null
        var en = ""; var hrs = 8.0; var jin = ""; var st = ""; var cin = ""; var cout = ""
        if (v is JSONObject) { en = v.optString("en"); hrs = v.optDouble("hrs", 8.0); jin = v.optString("in"); st = v.optString("st"); cin = v.optString("cin"); cout = v.optString("cout") } else en = v.toString()
        val end = runCatching { day.atTime(LocalTime.parse(en)) }.getOrNull() ?: return null
        val inS = jin.ifEmpty { sp(c).getString("in_$dk", "") ?: "" }
        val inT = if (inS.isEmpty()) null else runCatching { day.atTime(LocalTime.parse(inS)) }.getOrNull()
        val by = inT?.plusSeconds((hrs * 3600).toLong())
        val L = if (by != null && by.isAfter(end)) by else end
        val floor = end.minusMinutes(ri(c, "grace", 5).toLong())
        val E = if (by != null && by.isAfter(floor)) by else floor
        val ci = if (cin.isEmpty()) null else runCatching { day.atTime(LocalTime.parse(cin)) }.getOrNull()
        return Times(runCatching { LocalTime.parse(st) }.getOrNull(), end, inT, hrs, L, E, ci, cout)
    }

    private fun fmtH(h: Float): String = (if (h % 1f == 0f) h.toInt().toString() else h.toString()) + " h"
    private fun limItems(c: Context, res: MutableList<Item>, startAt: LocalDateTime, limH: Int, tag: String, what: String) {
        val lim = startAt.plusHours(limH.toLong()); val a = ri(c, "limA", 30); val b = ri(c, "limB", 15); val cc = ri(c, "limC", 10); val ev = ri(c, "limEvery", 1).coerceAtLeast(1)
        res += Item(lim.minusMinutes(a.toLong()), "$tag:a", "$limH h $what limit in $a min", "Plan to punch out soon.", 1)
        res += Item(lim.minusMinutes(b.toLong()), "$tag:b", "$limH h $what limit in $b min", "Punch out soon. Do not exceed the limit.", 2)
        for (j in 0 until 40) res += Item(lim.minusMinutes(cc.toLong()).plusMinutes((j * ev).toLong()), "$tag:c$j", "YOU ARE EXCEEDING THE $limH h LIMIT", "Punch out now. You are about to cross (or have crossed) the $limH h $what limit.", 3)
    }

    fun items(c: Context, dk: String): List<Item> {
        val t = times(c, dk) ?: return emptyList(); val res = ArrayList<Item>(); val rc = r(c); val L = t.L
        val out = sp(c).getString("out_$dk", "") ?: ""
        val outT = if (out.isEmpty()) null else runCatching { LocalDate.parse(dk).atTime(LocalTime.parse(out)) }.getOrNull()
        if (outT == null) {
            val date = LocalDate.parse(dk); val cancel = sp(c).getString("cancel_$dk", "") != ""
            val lead = ri(c, "lead", 5); val n = ri(c, "repN", 4); val ev = ri(c, "repEvery", 5)
            val inTxt = t.inT?.format(HM)?.let { " You punched in at $it." } ?: ""
            val otp = otGet(c, dk); val dec = sp(c).getString("dec_$dk", "") ?: ""
            if (t.inT != null && !cancel) {
                val md = ri(c, "mqDelay", 30).let { if (it == 2) 30 else it }
                if (otp <= 0f && md > 0 && !Punch.restDay(c, date) && (sp(c).getString("mq_$dk", "") ?: "") == "") {
                    val later = sp(c).getLong("mql_$dk", 0L)
                    val at = if (later > 0) LocalDateTime.ofInstant(java.time.Instant.ofEpochMilli(later), ZoneId.systemDefault()) else t.inT.plusMinutes(md.toLong())
                    if (at.isBefore(L.minusMinutes(lead.toLong()))) res += Item(at, "mq:0", "Overtime today?", "Tap Yes and choose how many hours. No = I will ask again just before your punch-out time.", 2)
                }
            }
            if (!cancel) {
                if (otp > 0f) {
                    val pe = L.plusMinutes((otp * 60).toLong()); val ol = ri(c, "otLead", 5).let { if (it == 10) 5 else it }
                    res += Item(pe.minusMinutes(ol.toLong()), "arm:pre", "Planned overtime ends at ${pe.format(HM)}", "About $ol min left. Overtime planned today: ${fmtH(otp)}. Walk to the gate when you are ready.", 2, pe)
                    for (j in 0 until ri(c, "otN", 2)) res += Item(pe.plusMinutes((j * ri(c, "otEvery", 5)).toLong()), "ote:$j", "Planned overtime is over", "Your planned time ended at ${pe.format(HM)}. Total overtime planned: ${fmtH(otp)}.", 2)
                } else {
                    if (lead > 0 && dec == "") res += Item(L.minusMinutes(lead.toLong()), "dec:pre", "Punch-out time is ${L.format(HM)}", "$lead min left of your duty hours.$inTxt", 2, L)
                    if (t.inT != null) for (k in 0 until n) res += Item(L.plusMinutes((k * ev).toLong()), "out:$k", if (k == 0) "Time to punch out" else "Not punched out yet", "Your punch-out time ${if (k == 0) "is now" else "was"} ${L.format(HM)}.$inTxt", 2)
                }
            }
            if (t.inT != null) limItems(c, res, t.inT, ri(c, "limH", 12), "lim", "duty")
        } else if (outT.isBefore(t.E)) {
            res += Item(t.E, "short:ok", "You can punch out now", "8 h are covered now. Punch out again.", 2)
        }
        if (t.cin != null && t.cout.isEmpty()) limItems(c, res, t.cin, ri(c, "callH", 4), "cl", "call-out")
        return res
    }

    fun scheduleNext(c: Context) {
        val am = c.getSystemService(AlarmManager::class.java)
        val pi = { extra: Pair<String, String>? -> PendingIntent.getBroadcast(c, 120, Intent(c, TickReceiver::class.java).setAction(ACT_RULE).apply { extra?.let { putExtra("d", it.first); putExtra("key", it.second) } }, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE) }
        am.cancel(pi(null))
        if (!Punch.enabled(c) || !Punch.cfg(c).optBoolean("outOn", true)) return
        val plan = runCatching { JSONObject(sp(c).getString("plan", "{}")!!) }.getOrNull() ?: return
        val now = LocalDateTime.now(); var best: Item? = null; var bd = ""
        plan.keys().forEach { dk ->
            if (Phone.cfg(c).leave.contains(dk)) return@forEach
            items(c, dk).forEach { it -> if (it.at.isAfter(now.plusSeconds(1)) && (best == null || it.at.isBefore(best!!.at))) { best = it; bd = dk } }
        }
        best?.let { b ->
            val ms = b.at.atZone(ZoneId.systemDefault()).toInstant().toEpochMilli()
            val show = PendingIntent.getActivity(c, 10, Intent(c, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE)
            val pl = "Next alarm planned for " + b.at.format(java.time.format.DateTimeFormatter.ofPattern("EEE HH:mm")) + ": " + (b.title.ifBlank { "gate watch start" }) + "."
            if (pl != lastPlan) { lastPlan = pl; Act.add(c, pl) }
            runCatching { am.setAlarmClock(AlarmManager.AlarmClockInfo(ms, show), pi(Pair(bd, b.key))) }.onFailure { Phone.log(c, "Rule alarm failed: " + it.message) }
        }
    }

    private var lastPlan = ""
    fun fire(c: Context, i: Intent) {
        val dk = i.getStringExtra("d") ?: return; val key = i.getStringExtra("key") ?: return
        val it = items(c, dk).firstOrNull { x -> x.key == key }
        if (it != null && it.key == "gw:start") startGate(c, it.until) else if (it != null && Punch.enabled(c)) show(c, it, dk)
        scheduleNext(c)
    }

    private fun show(c: Context, it: Item, dk: String) {
        Punch.channels(c)
        val open = PendingIntent.getActivity(c, 9, Intent(c, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        val key = it.key; val kind = when { key.startsWith("mq:") -> "mq"; key == "dec:pre" -> "dec"; key.startsWith("arm:") || key.startsWith("ote:") || key.startsWith("out:") -> "pre"; else -> "out" }
        val b = NotificationCompat.Builder(c, Punch.CH).setSmallIcon(R.drawable.ic_stat).setColor(if (it.strength >= 3) 0xFFD32F2F.toInt() else 0xFFC9973B.toInt())
            .setContentTitle(it.title).setContentText(it.text).setStyle(NotificationCompat.BigTextStyle().bigText(it.text)).setPriority(NotificationCompat.PRIORITY_MAX)
            .setCategory(NotificationCompat.CATEGORY_ALARM).setVisibility(NotificationCompat.VISIBILITY_PUBLIC).setAutoCancel(true)
        if (kind == "out") b.setContentIntent(open)
        if (it.until != null) { val ms = it.until.atZone(ZoneId.systemDefault()).toInstant().toEpochMilli(); b.setShowWhen(true).setWhen(ms).setUsesChronometer(true); if (Build.VERSION.SDK_INT >= 24) b.setChronometerCountDown(true) }
        val big = Punch.cfg(c).optBoolean("big", true) && (kind == "dec" || key == "arm:pre" || key == "ote:0" || key == "out:0" || key.startsWith("lim") || key == "short:ok")
        if (big) {
            val ai = Intent(c, PunchAlertActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_NO_USER_ACTION).putExtra("title", it.title).putExtra("text", it.text)
                .putExtra("until", it.until?.atZone(ZoneId.systemDefault())?.toInstant()?.toEpochMilli() ?: 0L).putExtra("strong", it.strength >= 3).putExtra("punch", true)
                .putExtra("mode", when (kind) { "dec" -> "dec"; "pre" -> "pre"; else -> "" })
            b.setFullScreenIntent(PendingIntent.getActivity(c, 130, ai, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE), true)
        }
        when (kind) {
            "mq" -> b.addAction(0, "Yes", hoursPi(c)).addAction(0, "No", Punch.bc(c, ACT_MQNO, 121)).addAction(0, "Later", Punch.bc(c, ACT_MQLATER, 125))
            "dec" -> b.addAction(0, "OK", Punch.bc(c, ACT_DECOK, 126)).addAction(0, "Overtime", hoursPi(c)).addAction(0, "Cancel", Punch.bc(c, ACT_DECCANCEL, 127))
            "pre" -> b.addAction(0, "I will punch", Punch.bc(c, ACT_ARM, 128)).addAction(0, "+30 min", Punch.bc(c, ACT_PLUS30, 129)).addAction(0, "Cancel", Punch.bc(c, ACT_CANCEL, 124)).setDeleteIntent(Punch.bc(c, ACT_CANCEL, 124))
            else -> if (!key.startsWith("cl:")) b.addAction(0, "Punch out", Punch.bc(c, Punch.ACT_OUTDONE, 98))
        }
        Act.bell(c, it.title, it.text, if (kind == "mq") "otplan" else "punch")
        try { NotificationManagerCompat.from(c).notify(ID_RULE, b.build()) } catch (_: SecurityException) {}
        val p = Punch.cfg(c).optInt("pattern", -1)
        Punch.vibrate(c, when (it.strength) { 1 -> 0; 3 -> 4; else -> if (p in 0..4) p else 1 })
        Phone.log(c, "Rule ${it.key}: ${it.title}"); Act.add(c, "Alarm shown: " + it.title + " — " + it.text)
        if (key == "arm:pre" || key == "out:0") Punch.arm(c, true)   // the walk watch starts with the alarm, even if no button is pressed
    }
    fun hoursPi(c: Context): PendingIntent = PendingIntent.getActivity(c, 133, Intent(c, PunchAlertActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP).putExtra("mode", "hours").putExtra("title", "how many hours overtime?").putExtra("text", "Choose the hours you plan to stay after your duty hours."), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    fun mqOn(c: Context) = ri(c, "mqDelay", 30).let { if (it == 2) 30 else it } > 0

    /* ---------- monthly overtime limit ---------- */
    private fun capSp(c: Context) = c.getSharedPreferences("cap", 0)
    /** the app tells me how much overtime is logged this month and the limit */
    fun capSet(c: Context, used: Float, cap: Float, warn: Float) {
        val s = capSp(c); val changed = s.getFloat("used", -1f) != used || s.getFloat("cap", -1f) != cap
        s.edit().putFloat("used", used).putFloat("cap", cap).putFloat("warn", warn).apply()
        if (changed) capCheck(c, 0f)
    }
    fun capCheck(c: Context, planned: Float) {
        val s = capSp(c); val cap = s.getFloat("cap", 0f); if (cap <= 0f) return
        val used = s.getFloat("used", 0f); val warn = s.getFloat("warn", 3.5f); val left = cap - used
        val exceed = planned > 0f && planned > left
        val text = when {
            exceed -> "You are exceeding the monthly overtime limit: ${fmtH(planned)} planned, but only ${fmtH(maxOf(left, 0f))} left of ${fmtH(cap)} this month."
            left <= warn && s.getString("warned", "") != Punch.today() + "|" + used -> (if (left <= 0f) "You have used all ${fmtH(cap)} of overtime this month." else "Only ${fmtH(left)} of overtime left this month (limit ${fmtH(cap)}).")
            else -> return
        }
        if (!exceed) s.edit().putString("warned", Punch.today() + "|" + used).apply()
        Punch.channels(c)
        val b = NotificationCompat.Builder(c, Punch.CH).setSmallIcon(R.drawable.ic_stat).setColor(0xFFD32F2F.toInt()).setContentTitle("Overtime limit").setContentText(text)
            .setStyle(NotificationCompat.BigTextStyle().bigText(text)).setPriority(NotificationCompat.PRIORITY_HIGH).setCategory(NotificationCompat.CATEGORY_STATUS).setVisibility(NotificationCompat.VISIBILITY_PUBLIC).setAutoCancel(true)
            .addAction(0, "Dismiss", Punch.bc(c, ACT_DISMISS2, 142))
        Act.bell(c, "Overtime limit", text, "ot"); Act.add(c, "Overtime limit: $text")
        try { NotificationManagerCompat.from(c).notify(ID_SHORT + 8, b.build()) } catch (_: SecurityException) {}
        Punch.vibrate(c, 1)
    }

    /* ---------- answers ---------- */
    private fun clearAlerts(c: Context) { val nm = NotificationManagerCompat.from(c); nm.cancel(ID_RULE); nm.cancel(ID_LEAVE) }
    fun otPlan(c: Context, h: Float) {
        val k = Punch.today(); sp(c).edit().putString("mq_$k", "yes").putString("cancel_$k", "").apply(); otSet(c, k, h)
        Act.add(c, "You planned ${fmtH(h)} of overtime today. I will remind you 5 min before the end; the overtime logged is your real punch-out time.")
        clearAlerts(c); scheduleNext(c); Duty.scheduleAll(c); capCheck(c, h)
    }
    fun mqNo(c: Context) { sp(c).edit().putString("mq_" + Punch.today(), "no").apply(); Act.add(c, "You answered 'Overtime today?': No. I will ask again just before your punch-out time."); clearAlerts(c); scheduleNext(c) }
    fun mqLater(c: Context) { val m = ri(c, "mqLater", 15); sp(c).edit().putLong("mql_" + Punch.today(), System.currentTimeMillis() + m * 60_000L).apply(); Act.add(c, "You pressed Later: I will ask again in $m min."); clearAlerts(c); scheduleNext(c) }
    fun decOk(c: Context) { sp(c).edit().putString("dec_" + Punch.today(), "ok").apply(); Act.add(c, "You pressed OK: no overtime planned, watching for you to reach the gate."); clearAlerts(c); Punch.arm(c, false); scheduleNext(c) }
    fun decCancel(c: Context) { sp(c).edit().putString("cancel_" + Punch.today(), "1").apply(); Act.add(c, "You pressed Cancel: nothing more for today."); clearAlerts(c); c.stopService(Intent(c, PunchService::class.java)); scheduleNext(c) }
    fun arm(c: Context) { Act.add(c, "You pressed I will punch: watching for you to reach the gate."); clearAlerts(c); Punch.arm(c, false) }
    fun cancelAlert(c: Context) { Learn.outcome(c, false); if ((sp(c).getString("out_" + Punch.today(), "") ?: "") != "") return; Act.add(c, "You cancelled the punch-out alert. I will remind you again after you walk for a minute."); clearAlerts(c); Punch.arm(c, true) }
    fun plus30(c: Context) {
        val k = Punch.today(); val o = otGet(c, k); val t = times(c, k)
        val h = if (o > 0f) o + 0.5f else ((t?.let { Duration.between(it.L, LocalDateTime.now()).toMinutes().coerceAtLeast(0) } ?: 0L) + 30) / 60f
        Act.add(c, "You added 30 min: overtime planned is now ${fmtH(Math.round(h * 100) / 100f)}."); sp(c).edit().putString("mq_$k", "yes").apply()
        c.stopService(Intent(c, PunchService::class.java)); clearAlerts(c); otSet(c, k, Math.round(h * 100) / 100f); Duty.scheduleAll(c); capCheck(c, Math.round(h * 100) / 100f)
    }
    /** the walk watch saw you walk and stop (at the gate) or walk out again: big Punch out screen */
    fun leaveAlert(c: Context, again: Boolean) {
        if ((sp(c).getString("out_" + Punch.today(), "") ?: "") != "") return
        Punch.channels(c)
        val title = if (again) "you are walking out" else "are you at the gate?"; val text = if (again) "Punch out now?" else "You stopped at the gate. Punch out now?"
        val b = NotificationCompat.Builder(c, Punch.CH).setSmallIcon(R.drawable.ic_stat).setColor(0xFFC9973B.toInt()).setContentTitle("Jo, $title").setContentText(text)
            .setPriority(NotificationCompat.PRIORITY_MAX).setCategory(NotificationCompat.CATEGORY_ALARM).setVisibility(NotificationCompat.VISIBILITY_PUBLIC).setAutoCancel(true)
            .addAction(0, "Punch out", Punch.bc(c, Punch.ACT_OUTDONE, 98)).addAction(0, "Cancel", Punch.bc(c, ACT_CANCEL, 124)).setDeleteIntent(Punch.bc(c, ACT_CANCEL, 124))
        if (Punch.cfg(c).optBoolean("big", true)) {
            val ai = Intent(c, PunchAlertActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_NO_USER_ACTION).putExtra("title", title).putExtra("text", text).putExtra("mode", "gate").putExtra("punch", true)
            b.setFullScreenIntent(PendingIntent.getActivity(c, 134, ai, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE), true)
        }
        Act.bell(c, "Jo, $title", text, "punch"); Act.add(c, "Showed the big screen: Punch out / Cancel.")
        try { NotificationManagerCompat.from(c).notify(ID_LEAVE, b.build()) } catch (_: SecurityException) {}
        Punch.vibrate(c, 4)
    }

    /** afternoon walk watch: warns if you head for the gate before the earliest punch-out time */
    fun startGate(c: Context, until: LocalDateTime?) {
        val ms = until?.atZone(ZoneId.systemDefault())?.toInstant()?.toEpochMilli() ?: return
        if (!Punch.enabled(c) || sp(c).getString("out_" + Punch.today(), "") != "") return
        try { c.startForegroundService(Intent(c, PunchService::class.java).putExtra("mode", "gate").putExtra("until", ms)) } catch (e: Exception) { Phone.log(c, "Gate watch blocked: " + e.message) }
    }
    fun gateWarn(c: Context, untilMs: Long) {
        val m = (untilMs - System.currentTimeMillis() + 59_999) / 60_000
        if (m < 1) return
        val hm = LocalDateTime.ofInstant(java.time.Instant.ofEpochMilli(untilMs), ZoneId.systemDefault()).format(HM)
        Punch.channels(c)
        val b = NotificationCompat.Builder(c, Punch.CH).setSmallIcon(R.drawable.ic_stat).setColor(0xFFD32F2F.toInt()).setContentTitle("Jo, you still have $m min").setContentText("Going out now does not cover the duty hours. Earliest punch-out time: $hm.")
            .setStyle(NotificationCompat.BigTextStyle().bigText("Going out now does not cover the duty hours. Earliest punch-out time: $hm.")).setPriority(NotificationCompat.PRIORITY_MAX).setCategory(NotificationCompat.CATEGORY_ALARM)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC).setAutoCancel(true)
            .setUsesChronometer(true).setShowWhen(true).setWhen(untilMs).addAction(0, "Punch out", Punch.bc(c, Punch.ACT_OUTDONE, 98))
        if (Build.VERSION.SDK_INT >= 24) b.setChronometerCountDown(true)
        if (Punch.cfg(c).optBoolean("big", true)) {
            val ai = Intent(c, PunchAlertActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_NO_USER_ACTION).putExtra("title", "you still have $m min").putExtra("text", "Do not go out yet. Earliest punch-out time: $hm.").putExtra("until", untilMs).putExtra("strong", true).putExtra("punch", true)
            b.setFullScreenIntent(PendingIntent.getActivity(c, 131, ai, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE), true)
        }
        Act.bell(c, "Jo, you still have $m min", "Going out now does not cover the duty hours. Earliest punch-out time: $hm.", "punch")
        try { NotificationManagerCompat.from(c).notify(ID_SHORT + 5, b.build()) } catch (_: SecurityException) {}
        Punch.vibrate(c, 4)
    }
    /** optional lock-screen button that opens Linda (the phone asks you to unlock first) */
    fun lockAsk(c: Context) {
        val nm = NotificationManagerCompat.from(c)
        if (!Punch.cfg(c).optBoolean("lockAsk", false)) { nm.cancel(ID_SHORT + 9); return }
        Punch.channels(c)
        val open = PendingIntent.getActivity(c, 140, Intent(c, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK).putExtra("open", "linda"), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        val n = NotificationCompat.Builder(c, Punch.CHW).setSmallIcon(R.drawable.ic_stat).setContentTitle("Linda").setContentText("Tap Ask Linda, then speak").setOngoing(true).setPriority(NotificationCompat.PRIORITY_LOW)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC).setContentIntent(open).addAction(0, "Ask Linda", open).build()
        try { nm.notify(ID_SHORT + 9, n) } catch (_: SecurityException) {}
    }

    fun noAsk(c: Context) { Act.add(c, "You pressed 'No overtime' — the overtime question is off for today."); sp(c).edit().putString("noask_" + Punch.today(), "1").apply(); NotificationManagerCompat.from(c).cancel(ID_RULE); scheduleNext(c) }
    fun stay(c: Context) { Act.add(c, "You pressed Stay — punch-out removed, waiting for the full hour.");
        val k = Punch.today(); sp(c).edit().remove("out_$k").putFloat("otp_$k", maxOf(otGet(c, k), 1f)).apply()
        NotificationManagerCompat.from(c).cancel(ID_SHORT); scheduleNext(c)
    }

    /** after a punch-in: say if late */
    fun afterIn(c: Context, dk: String) {
        val t = times(c, dk) ?: return; val inT = t.inT ?: return; val st = t.st ?: return
        val late = Duration.between(LocalDate.parse(dk).atTime(st), inT).toMinutes()
        if (late >= 1) notifyOne(c, "${late} min late", "Your punch-out time is ${t.L.format(HM)}.", null)
    }

    /** after a punch-out: short of the duty time? close to one hour of overtime? */
    fun afterOut(c: Context, dk: String) {
        val t = times(c, dk) ?: return; val inT = t.inT ?: return; val now = LocalDateTime.now()
        if (now.isBefore(t.E)) {
            val m = Duration.between(now, t.E).seconds.let { (it + 59) / 60 }
            notifyOne(c, "$m min short", "Your punch-out time is ${t.L.format(HM)}. The duty hours are not covered. Wait and punch again.", null); return
        }
        val extra = Duration.between(t.L, now).toMinutes(); val ask = ri(c, "askAfter", 30)
        if (extra in ask until 60) {
            val left = 60 - extra
            notifyOne(c, "$extra min of overtime so far", "Stay $left more min and it becomes 1 h overtime.", Punch.bc(c, ACT_STAY, 122))
        }
    }
    private fun notifyOne(c: Context, title: String, text: String, stay: PendingIntent?) {
        Punch.channels(c)
        val open = PendingIntent.getActivity(c, 9, Intent(c, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        val b = NotificationCompat.Builder(c, Punch.CH).setSmallIcon(R.drawable.ic_stat).setColor(0xFFC9973B.toInt()).setContentTitle("Jo, $title").setContentText(text)
            .setStyle(NotificationCompat.BigTextStyle().bigText(text)).setPriority(NotificationCompat.PRIORITY_MAX).setCategory(NotificationCompat.CATEGORY_ALARM)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC).setAutoCancel(true).setContentIntent(open)
        if (stay != null) b.addAction(0, "Stay", stay).addAction(0, "Leave", Punch.bc(c, ACT_DISMISS, 123))
        Act.bell(c, "Jo, $title", text, "punch")
        try { NotificationManagerCompat.from(c).notify(ID_SHORT, b.build()) } catch (_: SecurityException) {}
        Punch.vibrate(c, 1)
    }
}
