package app.otlog

import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat

class TickReceiver : BroadcastReceiver() {
    override fun onReceive(c: Context, i: Intent) {
        Batt.wake(c, i.action ?: "?")
        when (i.action) {
            Phone.ACT_TICK -> { Phone.log(c, "Alarm fired"); Phone.enforce(c) }
            Phone.ACT_ASK -> { if (Rules.mqOn(c)) Phone.log(c, "8:00 reminder skipped (the new question after punch-in is on)") else { Phone.log(c, "8:00 reminder sent"); Notif.askOt(c) }; Phone.schedule(c) }
            Notif.ACT_TEST -> { Phone.log(c, "Test notification fired (app was closed: ok)"); Notif.askOt(c, true) }
            Reminders.ACT -> Reminders.fire(c, i)
            Docs.ACT_CHECK -> Docs.check(c)
            Upd.ACT_DAILY -> { val pr = goAsync(); Upd.daily(c) { try { pr.finish() } catch (_: Exception) {} } }
            Upd.ACT_GO -> { val pr = goAsync(); Thread { try { Upd.goInstall(c) } finally { try { pr.finish() } catch (_: Exception) {} } }.start() }
            Upd.ACT_NO -> NotificationManagerCompat.from(c).cancel(Upd.ID_UPD)
            Rules.ACT_DISMISS2 -> NotificationManagerCompat.from(c).cancel(Rules.ID_SHORT + 8)
            Rules.ACT_NDISMISS -> NotificationManagerCompat.from(c).cancel(i.getIntExtra("id", 0))
            Notif.ACT_NO -> c.getSystemService(NotificationManager::class.java).cancel(Notif.ID_ASK)
            Duty.ACT_NET -> Duty.check(c, "net")
            Duty.ACT_CHK -> { Duty.check(c, "timer"); Duty.scheduleAll(c) }
            Duty.ACT_REM -> Duty.fireReminders(c)
            Duty.ACT_YES -> Duty.answer(c, true)
            Duty.ACT_NO -> Duty.answer(c, false)
            Duty.ACT_DONE -> Duty.markDone(c, i.getStringExtra("k") ?: "log")
            Duty.ACT_SNOOZE -> Duty.snooze(c)
            Duty.ACT_LQ -> Duty.lqFire(c)
            Duty.ACT_LQ_WORK -> Duty.lqWork(c)
            Duty.ACT_LQ_HOL -> Duty.lqMark(c, java.time.LocalDate.now(), 1, "hol")
            Batt.ACT -> Batt.sample(c, "hour")
            Punch.ACT_START -> Punch.begin(c, "time")
            Punch.ACT_WATCH -> Punch.begin(c, "watch")
            Punch.ACT_DONE -> Punch.done(c)
            Punch.ACT_STOP -> Punch.stopToday(c)
            Punch.ACT_OUT5, Punch.ACT_OUT0 -> Rules.scheduleNext(c)
            Rules.ACT_RULE -> Rules.fire(c, i)
            Rules.ACT_STAY -> Rules.stay(c)
            Rules.ACT_NOASK -> Rules.noAsk(c)
            Rules.ACT_MQNO -> Rules.mqNo(c)
            Rules.ACT_MQLATER -> Rules.mqLater(c)
            Rules.ACT_ARM -> Rules.arm(c)
            Rules.ACT_CANCEL -> Rules.cancelAlert(c)
            Rules.ACT_PLUS30 -> Rules.plus30(c)
            Rules.ACT_DECOK -> Rules.decOk(c)
            Rules.ACT_DECCANCEL -> Rules.decCancel(c)
            Rules.ACT_LEAVEOFF -> { Act.add(c, "You stopped the walk watch."); c.stopService(Intent(c, PunchService::class.java)) }
            Rules.ACT_DISMISS -> { Act.add(c, "You pressed Leave."); NotificationManagerCompat.from(c).cancel(Rules.ID_SHORT) }
            Punch.ACT_OUTDONE -> Punch.markOut(c)
            Punch.ACT_OT_YES -> Punch.answerOt(c, true)
            Punch.ACT_OT_NO -> Punch.answerOt(c, false)
        }
    }
}

class BootReceiver : BroadcastReceiver() {
    override fun onReceive(c: Context, i: Intent) { Phone.log(c, "Phone restarted / time changed: " + i.action); Phone.enforce(c); Punch.channels(c); Punch.schedule(c); Rules.lockAsk(c); Reminders.schedule(c); Docs.scheduleWeekly(c); Duty.scheduleAll(c); Batt.schedule(c) }
}

object Notif {
    const val ID_ASK = 10
    const val ACT_NO = "app.otlog.NO"
    const val ACT_TEST = "app.otlog.TESTN"
    const val ID_STEP = 11

    fun step(c: Context, title: String, text: String) {
        val nm = NotificationManagerCompat.from(c)
        if (title.isEmpty()) { nm.cancel(ID_STEP); return }
        val open = PendingIntent.getActivity(c, 6, Intent(c, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE)
        val n = Nt.b(c, Nt.CH_STEP, title, text).setOngoing(true).setOnlyAlertOnce(false).setContentIntent(open).build()
        try { nm.notify(ID_STEP, n) } catch (_: SecurityException) {}
    }

    fun askOt(c: Context, test: Boolean = false) {
        val open = PendingIntent.getActivity(
            c, 3, Intent(c, MainActivity::class.java).putExtra("open", "add").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        val no = PendingIntent.getBroadcast(
            c, 4, Intent(c, TickReceiver::class.java).setAction(ACT_NO),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        val n = Nt.b(c, Nt.CH_SAT, if (test) "Control & Safety Toolkit — test" else "Overtime today?", "Tap Yes to log it when you're done.")
            .setContentIntent(open)
            .addAction(0, "Yes", open)
            .addAction(0, "No", no)
            .setAutoCancel(true)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .build()
        Act.bell(c, "Overtime today?", "Tap Yes to log it when you're done.", "ot")
        try { NotificationManagerCompat.from(c).notify(ID_ASK, n) } catch (_: SecurityException) {}
    }
}
