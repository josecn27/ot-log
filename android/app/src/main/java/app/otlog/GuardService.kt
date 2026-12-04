package app.otlog

import android.app.PendingIntent
import android.app.Service
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.ServiceInfo
import android.media.AudioManager
import android.os.Build
import android.os.IBinder
import androidx.core.app.NotificationCompat
import androidx.core.app.ServiceCompat
import java.time.LocalTime

/** Runs only during work hours: if anything turns the ringer on, switch it straight back. */
class GuardService : Service() {
    private val rx = object : BroadcastReceiver() {
        override fun onReceive(c: Context, i: Intent) {
            val cf = Phone.cfg(c)
            val test = System.currentTimeMillis() < testUntil
            if (!test && (!cf.guard || !Phone.inWork(cf, LocalTime.now()))) { stopSelf(); return }
            val am = c.getSystemService(AudioManager::class.java)
            if (am.ringerMode == AudioManager.RINGER_MODE_NORMAL) { Phone.log(c, "Guard: ringer was turned ON — switching back"); Phone.quiet(c) }
        }
    }

    override fun onCreate() {
        super.onCreate()
        val open = PendingIntent.getActivity(this, 5, Intent(this, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE)
        val n = NotificationCompat.Builder(this, App.CH_GUARD)
            .setSmallIcon(R.drawable.ic_stat)
            .setContentTitle("Work hours — phone kept silent")
            .setContentIntent(open)
            .setOngoing(true)
            .setPriority(NotificationCompat.PRIORITY_MIN)
            .build()
        val type = if (Build.VERSION.SDK_INT >= 34) ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE else 0
        try { ServiceCompat.startForeground(this, 20, n, type) } catch (e: Exception) { stopSelf(); return }
        registerReceiver(rx, IntentFilter(AudioManager.RINGER_MODE_CHANGED_ACTION))
        running = true
        Phone.log(this, "Guard started")
        if (System.currentTimeMillis() >= testUntil) Phone.quiet(this)
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int = START_STICKY
    override fun onDestroy() { running = false; try { unregisterReceiver(rx) } catch (_: Exception) {}; Phone.log(this, "Guard stopped"); super.onDestroy() }
    override fun onBind(i: Intent?): IBinder? = null

    companion object {
        @Volatile var running = false
        @Volatile var testUntil = 0L
        fun start(c: Context) {
            try { androidx.core.content.ContextCompat.startForegroundService(c, Intent(c, GuardService::class.java)) } catch (_: Exception) {}
        }
        fun stop(c: Context) { c.stopService(Intent(c, GuardService::class.java)) }
    }
}
