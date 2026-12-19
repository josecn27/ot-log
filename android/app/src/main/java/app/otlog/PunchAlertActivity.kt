package app.otlog

import android.app.Activity
import android.graphics.Color
import android.graphics.Typeface
import android.os.Build
import android.os.Bundle
import android.os.SystemClock
import android.view.Gravity
import android.view.WindowManager
import android.widget.Button
import android.widget.Chronometer
import android.widget.LinearLayout
import android.widget.TextView

/** Big alert over the lock screen: large countdown, large Punch out button. Shown by a full-screen notification. */
class PunchAlertActivity : Activity() {
    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        if (Build.VERSION.SDK_INT >= 27) { setShowWhenLocked(true); setTurnScreenOn(true) }
        @Suppress("DEPRECATION") window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON or WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON)
        val title = intent.getStringExtra("title") ?: "Punch out"; val text = intent.getStringExtra("text") ?: ""
        val untilMs = intent.getLongExtra("until", 0L); val strong = intent.getBooleanExtra("strong", false); val canPunch = intent.getBooleanExtra("punch", true)
        val root = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER; setPadding(40, 40, 40, 40); setBackgroundColor(if (strong) Color.parseColor("#7a0d0d") else Color.parseColor("#101a30")) }
        fun tv(t: String, sp: Float, bold: Boolean = false) = TextView(this).apply { this.text = t; textSize = sp; setTextColor(Color.WHITE); gravity = Gravity.CENTER; if (bold) typeface = Typeface.DEFAULT_BOLD }
        root.addView(tv(if (intent.getBooleanExtra("in", false)) title else "Jo, " + title, 26f, true))
        if (untilMs > 0) {
            val ch = Chronometer(this).apply { textSize = 88f; setTextColor(Color.WHITE); gravity = Gravity.CENTER; typeface = Typeface.DEFAULT_BOLD
                if (Build.VERSION.SDK_INT >= 24) { isCountDown = true; base = SystemClock.elapsedRealtime() + (untilMs - System.currentTimeMillis()) } else { base = SystemClock.elapsedRealtime() }
                start() }
            root.addView(ch, LinearLayout.LayoutParams(-1, -2).apply { topMargin = 30; bottomMargin = 30 })
        }
        root.addView(tv(text, 18f))
        if (intent.getBooleanExtra("in", false)) {
            root.addView(Button(this).apply { this.text = "Punched"; textSize = 28f; setOnClickListener { Punch.done(this@PunchAlertActivity); finish() } }, LinearLayout.LayoutParams(-1, 240).apply { topMargin = 50 })
            root.addView(Button(this).apply { this.text = "Not now"; textSize = 20f; setOnClickListener { Punch.sp(this@PunchAlertActivity).edit().putLong("innow", System.currentTimeMillis() + 5 * 60_000L).apply(); finish() } }, LinearLayout.LayoutParams(-1, 150).apply { topMargin = 24 })
            root.addView(Button(this).apply { this.text = "Not today"; textSize = 14f; setOnClickListener { Punch.stopToday(this@PunchAlertActivity); finish() } }, LinearLayout.LayoutParams(-2, -2).apply { topMargin = 24; gravity = Gravity.CENTER_HORIZONTAL })
            setContentView(root); return
        }
        if (canPunch) root.addView(Button(this).apply { this.text = "Punch out"; textSize = 26f; setOnClickListener { Punch.markOut(this@PunchAlertActivity); finish() } }, LinearLayout.LayoutParams(-1, 220).apply { topMargin = 50 })
        root.addView(Button(this).apply { this.text = "Close"; textSize = 18f; setOnClickListener { finish() } }, LinearLayout.LayoutParams(-1, -2).apply { topMargin = 24 })
        setContentView(root)
    }
}
