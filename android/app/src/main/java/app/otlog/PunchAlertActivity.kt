package app.otlog

import android.app.Activity
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.content.Intent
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
        val T = intent.getBooleanExtra("test", false)
        fun A(f: () -> Unit) { if (T) android.widget.Toast.makeText(this, "Test only — nothing was saved", android.widget.Toast.LENGTH_SHORT).show() else f() }
        val isIn = intent.getBooleanExtra("in", false); val md0 = intent.getStringExtra("mode") ?: ""
        val sit = if (isIn) "in" else when (md0) { "gate" -> "out"; "pre" -> "pre"; "dec" -> "dec"; else -> "lim" }
        val al = Punch.cfg(this).optJSONObject("al")?.optJSONObject(sit)
        fun cs(k: String): String? = al?.optString(k, "")?.takeIf { it.isNotBlank() }
        fun cc(k: String): Int? {
            var key = k
            if (k == "bg" && cs("bg2") != null && cs("t2") != null) { val p = cs("t2")!!.split(":"); val m = (p.getOrNull(0)?.toIntOrNull() ?: 0) * 60 + (p.getOrNull(1)?.toIntOrNull() ?: 0); val n = java.time.LocalTime.now(); if (n.hour * 60 + n.minute >= m) key = "bg2" }
            return cs(key)?.let { runCatching { Color.parseColor(it) }.getOrNull() }
        }
        val title = cs("title") ?: (intent.getStringExtra("title") ?: "Punch out"); val text = cs("text") ?: (intent.getStringExtra("text") ?: "")
        val custTitle = cs("title") != null
        val untilMs = intent.getLongExtra("until", 0L); val strong = intent.getBooleanExtra("strong", false); val canPunch = intent.getBooleanExtra("punch", true)
        val root = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER; setPadding(40, 40, 40, 40); setBackgroundColor(cc("bg") ?: if (strong) Color.parseColor("#7a0d0d") else Color.parseColor("#101a30")) }
        fun tv(t: String, sp: Float, bold: Boolean = false) = TextView(this).apply { this.text = t; textSize = sp; setTextColor(Color.WHITE); gravity = Gravity.CENTER; if (bold) typeface = Typeface.DEFAULT_BOLD }
        root.addView(tv(if (isIn || custTitle) title else "Jo, " + title, 26f, true))
        if (untilMs > 0) {
            val ch = Chronometer(this).apply { textSize = 88f; setTextColor(Color.WHITE); gravity = Gravity.CENTER; typeface = Typeface.DEFAULT_BOLD
                if (Build.VERSION.SDK_INT >= 24) { isCountDown = true; base = SystemClock.elapsedRealtime() + (untilMs - System.currentTimeMillis()) } else { base = SystemClock.elapsedRealtime() }
                start() }
            root.addView(ch, LinearLayout.LayoutParams(-1, -2).apply { topMargin = 30; bottomMargin = 30 })
        }
        root.addView(tv(text, 18f))
        if (intent.getBooleanExtra("in", false)) {
            val dp = resources.displayMetrics.density
            if (cc("bg") != null) root.setBackgroundColor(cc("bg")!!) else root.background = GradientDrawable(GradientDrawable.Orientation.TL_BR, intArrayOf(Color.parseColor("#2b1055"), Color.parseColor("#1e4fd8"), Color.parseColor("#0aa5a0")))
            val size = (240 * dp).toInt()
            val round = Button(this).apply {
                this.text = cs("label") ?: "Punched"; textSize = 30f; setTextColor(Color.WHITE); typeface = Typeface.DEFAULT_BOLD; isAllCaps = false; stateListAnimator = null; elevation = 12 * dp
                background = (if (cc("btn") != null) GradientDrawable().apply { setColor(cc("btn")!!) } else GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM, intArrayOf(Color.parseColor("#7CFFB2"), Color.parseColor("#12C46B"), Color.parseColor("#0A8F5A")))).apply { shape = GradientDrawable.OVAL; setStroke((6 * dp).toInt(), Color.parseColor("#CFFFE4")) }
                setOnClickListener { A { Punch.done(this@PunchAlertActivity) }; finish() }
            }
            root.addView(round, LinearLayout.LayoutParams(size, size).apply { topMargin = (36 * dp).toInt(); gravity = Gravity.CENTER_HORIZONTAL })
            fun pill(t: String, color: String, sp: Float, onClick: () -> Unit) = Button(this).apply {
                this.text = t; textSize = sp; setTextColor(Color.WHITE); isAllCaps = false; stateListAnimator = null
                background = GradientDrawable().apply { cornerRadius = 60 * dp; setColor(Color.parseColor(color)) }; setOnClickListener { onClick() }
            }
            root.addView(pill("Not now", "#E8A100", 20f) { A { Learn.outcome(this@PunchAlertActivity, false); Punch.sp(this@PunchAlertActivity).edit().putLong("innow", System.currentTimeMillis() + 5 * 60_000L).apply() }; finish() }, LinearLayout.LayoutParams(-1, (64 * dp).toInt()).apply { topMargin = (28 * dp).toInt() })
            root.addView(pill("Cancel today", "#C62828", 16f) { A { Punch.stopToday(this@PunchAlertActivity) }; finish() }, LinearLayout.LayoutParams(-1, (52 * dp).toInt()).apply { topMargin = (16 * dp).toInt() })
            setContentView(root); return
        }
        val mode = md0
        if (mode.isNotEmpty()) {
            val dp = resources.displayMetrics.density
            fun pill(t: String, color: String, sp: Float, h: Int, onClick: () -> Unit) = Button(this).apply {
                this.text = t; textSize = sp; setTextColor(Color.WHITE); isAllCaps = false; stateListAnimator = null; typeface = Typeface.DEFAULT_BOLD
                background = GradientDrawable().apply { cornerRadius = 60 * dp; setColor(Color.parseColor(color)) }; setOnClickListener { onClick() }
            }.also { root.addView(it, LinearLayout.LayoutParams(-1, (h * dp).toInt()).apply { topMargin = (14 * dp).toInt() }) }
            val ctx = this
            when (mode) {
                "gate" -> { pill(cs("label") ?: "Punch out", cs("btn") ?: "#12A45B", 34f, 150) { A { Punch.markOut(ctx) }; finish() }; pill("Cancel", "#6b7280", 18f, 56) { A { Rules.cancelAlert(ctx) }; finish() } }
                "pre" -> { pill(cs("label") ?: "I will punch", cs("btn") ?: "#12A45B", 28f, 110) { A { Rules.arm(ctx) }; finish() }; pill("+30 min", "#E8A100", 20f, 64) { A { Rules.plus30(ctx) }; finish() }; pill("Cancel", "#6b7280", 18f, 56) { A { Rules.cancelAlert(ctx) }; finish() } }
                "dec" -> { pill(cs("label") ?: "OK", cs("btn") ?: "#12A45B", 28f, 110) { A { Rules.decOk(ctx) }; finish() }; pill("Overtime", "#E8A100", 22f, 70) { startActivity(Intent(ctx, PunchAlertActivity::class.java).putExtra("mode", "hours").putExtra("title", "how many hours overtime?").putExtra("text", "Choose the hours you plan to stay after your duty hours.")); finish() }; pill("Cancel", "#C62828", 18f, 56) { A { Rules.decCancel(ctx) }; finish() } }
                "hours" -> {
                    val grid = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
                    val hs = floatArrayOf(1f, 1.5f, 2f, 2.5f, 3f, 3.5f, 4f)
                    var row: LinearLayout? = null
                    hs.forEachIndexed { idx, hv ->
                        if (idx % 2 == 0) { row = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }; grid.addView(row, LinearLayout.LayoutParams(-1, -2)) }
                        row!!.addView(Button(this).apply { this.text = (if (hv % 1f == 0f) hv.toInt().toString() else hv.toString()) + " h"; textSize = 24f; setTextColor(Color.WHITE); isAllCaps = false; typeface = Typeface.DEFAULT_BOLD; stateListAnimator = null
                            background = GradientDrawable().apply { cornerRadius = 40 * dp; setColor(Color.parseColor("#1e4fd8")) }; setOnClickListener { A { Rules.otPlan(ctx, hv) }; finish() } }, LinearLayout.LayoutParams(0, (80 * dp).toInt(), 1f).apply { setMargins((6 * dp).toInt(), (6 * dp).toInt(), (6 * dp).toInt(), (6 * dp).toInt()) })
                    }
                    root.addView(grid, LinearLayout.LayoutParams(-1, -2).apply { topMargin = (20 * dp).toInt() })
                    pill("Close", "#6b7280", 16f, 52) { finish() }
                }
            }
            setContentView(root); return
        }
        if (canPunch) root.addView(Button(this).apply { this.text = cs("label") ?: "Punch out"; textSize = 26f; cc("btn")?.let { setBackgroundColor(it); setTextColor(Color.WHITE) }; setOnClickListener { A { Punch.markOut(this@PunchAlertActivity) }; finish() } }, LinearLayout.LayoutParams(-1, 220).apply { topMargin = 50 })
        root.addView(Button(this).apply { this.text = "Close"; textSize = 18f; setOnClickListener { finish() } }, LinearLayout.LayoutParams(-1, -2).apply { topMargin = 24 })
        setContentView(root)
    }
}
