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
        when (i.action) {
            Phone.ACT_TICK -> Phone.enforce(c)
            Phone.ACT_ASK -> { Notif.askOt(c); Phone.schedule(c) }
            Notif.ACT_NO -> c.getSystemService(NotificationManager::class.java).cancel(Notif.ID_ASK)
        }
    }
}

class BootReceiver : BroadcastReceiver() {
    override fun onReceive(c: Context, i: Intent) = Phone.enforce(c)
}

object Notif {
    const val ID_ASK = 10
    const val ACT_NO = "app.otlog.NO"

    fun askOt(c: Context, test: Boolean = false) {
        val open = PendingIntent.getActivity(
            c, 3, Intent(c, MainActivity::class.java).putExtra("open", "add").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        val no = PendingIntent.getBroadcast(
            c, 4, Intent(c, TickReceiver::class.java).setAction(ACT_NO),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        val n = NotificationCompat.Builder(c, App.CH_ASK)
            .setSmallIcon(R.drawable.ic_stat)
            .setContentTitle(if (test) "OT Log — test" else "Overtime today?")
            .setContentText("Tap Yes to log it when you're done.")
            .setContentIntent(open)
            .addAction(0, "Yes", open)
            .addAction(0, "No", no)
            .setAutoCancel(true)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .build()
        try { NotificationManagerCompat.from(c).notify(ID_ASK, n) } catch (_: SecurityException) {}
    }
}
