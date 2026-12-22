package app.otlog

import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.RectF
import android.widget.RemoteViews
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat

/** One place that builds every notification: logo, accent colour, readable text, optional large-text layout. */
object Nt {
    const val CH_UPD = "upd"; const val CH_DUTY = "duty"; const val CH_SAT = "sat"; const val CH_CALL = "callout"; const val CH_DIARY = "diary"; const val CH_DOCS = "docs"; const val CH_STEP = "steps"; const val CH_REM = "rem2"; const val CH_REMQ = "remq"
    private const val ACCENT = 0xFFC9973B.toInt()

    fun channels(c: Context) {
        val nm = c.getSystemService(NotificationManager::class.java)
        listOf(Triple(CH_DUTY, "Duty reminders (OT log, reports)", NotificationManager.IMPORTANCE_HIGH), Triple(CH_SAT, "Overtime question", NotificationManager.IMPORTANCE_HIGH),
            Triple(CH_CALL, "Callout reminders", NotificationManager.IMPORTANCE_HIGH), Triple(CH_DIARY, "Diary task reminders", NotificationManager.IMPORTANCE_HIGH),
            Triple(CH_DOCS, "Document updates", NotificationManager.IMPORTANCE_DEFAULT), Triple(CH_STEP, "On-call guided steps", NotificationManager.IMPORTANCE_LOW), Triple(CH_UPD, "App updates (silent)", NotificationManager.IMPORTANCE_LOW))
            .forEach { (id, name, imp) -> nm.createNotificationChannel(NotificationChannel(id, name, imp)) }
        // assistant reminders: normal (sound + vibration) and work-hours (vibration only, never a sound)
        nm.createNotificationChannel(NotificationChannel(CH_REM, "Reminders", NotificationManager.IMPORTANCE_HIGH).apply { enableVibration(true) })
        nm.createNotificationChannel(NotificationChannel(CH_REMQ, "Reminders in work hours (vibrate only)", NotificationManager.IMPORTANCE_HIGH).apply { setSound(null, null); enableVibration(true); vibrationPattern = longArrayOf(0, 250, 150, 250) })
    }

    fun large(c: Context) = c.getSharedPreferences("nt", 0).getBoolean("large", true)
    fun setLarge(c: Context, on: Boolean) = c.getSharedPreferences("nt", 0).edit().putBoolean("large", on).apply()

    @Volatile private var logoBmp: Bitmap? = null
    fun logo(c: Context): Bitmap {
        logoBmp?.let { return it }
        val s = 144; val b = Bitmap.createBitmap(s, s, Bitmap.Config.ARGB_8888); val cv = Canvas(b)
        val p = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = 0xFF1D2125.toInt() }
        cv.drawRoundRect(RectF(0f, 0f, s.toFloat(), s.toFloat()), 34f, 34f, p)
        ContextCompat.getDrawable(c, R.drawable.ic_logo_fg)?.let { it.setBounds(-6, -6, s + 6, s + 6); it.draw(cv) }
        logoBmp = b; return b
    }

    /** builder with logo, accent, full text; large layout when the user chose it */
    fun b(c: Context, ch: String, title: String, text: String): NotificationCompat.Builder {
        val nb = NotificationCompat.Builder(c, ch).setSmallIcon(R.drawable.ic_stat).setColor(ACCENT).setContentTitle(title).setContentText(text)
            .setLargeIcon(logo(c)).setStyle(NotificationCompat.BigTextStyle().bigText(text).setBigContentTitle(title))
            .setPriority(NotificationCompat.PRIORITY_HIGH).setCategory(NotificationCompat.CATEGORY_REMINDER)
        if (large(c)) {
            val small = RemoteViews(c.packageName, R.layout.nt_small).apply { setTextViewText(R.id.nt_title, title); setTextViewText(R.id.nt_text, text); setImageViewBitmap(R.id.nt_logo, logo(c)) }
            val big = RemoteViews(c.packageName, R.layout.nt_big).apply { setTextViewText(R.id.nt_title, title); setTextViewText(R.id.nt_text, text); setImageViewBitmap(R.id.nt_logo, logo(c)) }
            nb.setStyle(NotificationCompat.DecoratedCustomViewStyle()).setCustomContentView(small).setCustomBigContentView(big).setLargeIcon(null as Bitmap?)
        }
        return nb
    }

    fun sample(c: Context, kind: String) {
        when (kind) {
            "sat" -> Duty.askSat(c, true)
            "log", "report", "callout" -> Duty.fireRemindersTest(c, kind, true)
            "diary" -> { val n = b(c, CH_DIARY, "Reminder", "Call the panel about the FT-1011 calibration (sample).").setAutoCancel(true).build(); post(c, 2999, n) }
            "docs" -> { val n = b(c, CH_DOCS, "New document versions", "2 manual(s) may have a newer version. Tap to review and download. (sample)").setAutoCancel(true).build(); post(c, 31, n) }
        }
    }
    fun post(c: Context, id: Int, n: android.app.Notification) { try { androidx.core.app.NotificationManagerCompat.from(c).notify(id, n) } catch (_: SecurityException) {} }
}
