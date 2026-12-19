package app.otlog

import android.app.Activity
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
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
            val dp = resources.displayMetrics.density
            root.background = GradientDrawable(GradientDrawable.Orientation.TL_BR, intArrayOf(Color.parseColor("#2b1055"), Color.parseColor("#1e4fd8"), Color.parseColor("#0aa5a0")))
            val size = (240 * dp).toInt()
            val round = Button(this).apply {
                this.text = "Punched"; textSize = 30f; setTextColor(Color.WHITE); typeface = Typeface.DEFAULT_BOLD; isAllCaps = false; stateListAnimator = null; elevation = 12 * dp
                background = GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM, intArrayOf(Color.parseColor("#7CFFB2"), Color.parseColor("#12C46B"), Color.parseColor("#0A8F5A"))).apply { shape = GradientDrawable.OVAL; setStroke((6 * dp).toInt(), Color.parseColor("#CFFFE4")) }
                setOnClickListener { Punch.done(this@PunchAlertActivity); finish() }
            }
            root.addView(round, LinearLayout.LayoutParams(size, size).apply { topMargin = (36 * dp).toInt(); gravity = Gravity.CENTER_HORIZONTAL })
            fun pill(t: String, color: String, sp: Float, onClick: () -> Unit) = Button(this).apply {
                this.text = t; textSize = sp; setTextColor(Color.WHITE); isAllCaps = false; stateListAnimator = null
                background = GradientDrawable().apply { cornerRadius = 60 * dp; setColor(Color.parseColor(color)) }; setOnClickListener { onClick() }
            }
            root.addView(pill("Not now", "#E8A100", 20f) { Punch.sp(this@PunchAlertActivity).edit().putLong("innow", System.currentTimeMillis() + 5 * 60_000L).apply(); finish() }, LinearLayout.LayoutParams(-1, (64 * dp).toInt()).apply { topMargin = (28 * dp).toInt() })
            root.addView(pill("Cancel today", "#C62828", 16f) { Punch.stopToday(this@PunchAlertActivity); finish() }, LinearLayout.LayoutParams(-1, (52 * dp).toInt()).apply { topMargin = (16 * dp).toInt() })
            setContentView(root); return
        }
        if (canPunch) root.addView(Button(this).apply { this.text = "Punch out"; textSize = 26f; setOnClickListener { Punch.markOut(this@PunchAlertActivity); finish() } }, LinearLayout.LayoutParams(-1, 220).apply { topMargin = 50 })
        root.addView(Button(this).apply { this.text = "Close"; textSize = 18f; setOnClickListener { finish() } }, LinearLayout.LayoutParams(-1, -2).apply { topMargin = 24 })
        setContentView(root)
    }
}
