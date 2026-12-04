package app.otlog

import android.app.Application
import android.app.NotificationChannel
import android.app.NotificationManager

class App : Application() {
    override fun onCreate() {
        super.onCreate()
        val nm = getSystemService(NotificationManager::class.java)
        nm.createNotificationChannel(NotificationChannel(CH_ASK, "OT reminders", NotificationManager.IMPORTANCE_HIGH))
        nm.createNotificationChannel(NotificationChannel(CH_GUARD, "Work-hours guard", NotificationManager.IMPORTANCE_MIN))
        Phone.schedule(this)
        Reminders.schedule(this)
        Docs.scheduleWeekly(this)
        Duty.register(this)
        Duty.scheduleAll(this)
    }
    companion object {
        const val CH_ASK = "ask"
        const val CH_GUARD = "guard"
    }
}
