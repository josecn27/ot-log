package app.otlog

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import org.json.JSONArray

/** Reminders for diary tasks: JS sends the full list; we (re)schedule exact alarms. */
object Reminders {
    const val ACT = "app.otlog.REM"
    private fun prefs(c: Context) = c.getSharedPreferences("rem", 0)

    fun set(c: Context, json: String) {
        cancelAll(c)
        prefs(c).edit().putString("list", json).apply()
        schedule(c)
    }

    private fun pi(c: Context, id: Int, title: String = "", text: String = "") = PendingIntent.getBroadcast(
        c, 1000 + (id and 0xFFFF), Intent(c, TickReceiver::class.java).setAction(ACT).putExtra("t", title).putExtra("x", text).putExtra("id", id),
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )

    private fun cancelAll(c: Context) {
        val am = c.getSystemService(AlarmManager::class.java)
        val a = runCatching { JSONArray(prefs(c).getString("list", "[]")) }.getOrElse { JSONArray() }
        for (i in 0 until a.length()) am.cancel(pi(c, a.getJSONObject(i).optString("id").hashCode()))
    }

    fun schedule(c: Context) {
        val am = c.getSystemService(AlarmManager::class.java)
        val a = runCatching { JSONArray(prefs(c).getString("list", "[]")) }.getOrElse { JSONArray() }
        val now = System.currentTimeMillis()
        val exact = Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms()
        for (i in 0 until a.length()) {
            val o = a.getJSONObject(i); val at = o.optLong("at"); if (at <= now) continue
            val p = pi(c, o.optString("id").hashCode(), o.optString("title"), o.optString("text"))
            if (exact) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, p) else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, p)
        }
    }

    fun fire(c: Context, i: Intent) {
        val open = PendingIntent.getActivity(c, 8, Intent(c, MainActivity::class.java).putExtra("open", "diary").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        val n = Nt.b(c, if (Phone.inWork(Phone.cfg(c), java.time.LocalTime.now())) Nt.CH_REMQ else Nt.CH_REM, i.getStringExtra("t") ?: "Reminder", i.getStringExtra("x") ?: "")
            .setContentIntent(open).setAutoCancel(true).addAction(0, "Dismiss", PendingIntent.getBroadcast(c, 2000 + (i.getIntExtra("id", 0) and 0xFFF), Intent(c, TickReceiver::class.java).setAction(Rules.ACT_NDISMISS).putExtra("id", 2000 + (i.getIntExtra("id", 0) and 0xFFF)), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)).build()
        Act.bell(c, i.getStringExtra("t") ?: "Reminder", i.getStringExtra("x") ?: "", "diary")
        try { NotificationManagerCompat.from(c).notify(2000 + (i.getIntExtra("id", 0) and 0xFFF), n) } catch (_: SecurityException) {}
        Phone.log(c, "Reminder: " + (i.getStringExtra("t") ?: ""))
    }
}
