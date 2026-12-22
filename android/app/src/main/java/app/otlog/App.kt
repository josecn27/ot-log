package app.otlog

import android.app.Application
import android.app.NotificationChannel
import android.app.NotificationManager

class App : Application() {
    override fun onCreate() {
        super.onCreate()
        val nm = getSystemService(NotificationManager::class.java)
        nm.createNotificationChannel(NotificationChannel(CH_ASK, "OT reminders", NotificationManager.IMPORTANCE_HIGH))
        runCatching { nm.deleteNotificationChannel(CH_GUARD) }
        nm.createNotificationChannel(NotificationChannel(CH_UPD, "App updates", NotificationManager.IMPORTANCE_LOW))
        Nt.channels(this)
        Punch.channels(this)
        Phone.schedule(this)
        Punch.schedule(this)
        Reminders.schedule(this)
        Docs.scheduleWeekly(this)
        Upd.scheduleDaily(this)
        Duty.scheduleAll(this)
        Batt.schedule(this)
        Upd.cleanup(this)
    }
    companion object {
        const val CH_ASK = "ask"
        const val CH_GUARD = "guard"
        const val CH_UPD = "upd"
    }
}
