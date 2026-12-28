package app.otlog

import android.app.Activity
import android.animation.ValueAnimator
import android.widget.FrameLayout
import android.widget.EditText
import android.widget.HorizontalScrollView
import android.widget.ScrollView
import android.text.Editable
import android.text.TextWatcher
import android.view.View
import org.json.JSONObject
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
        var curBg: Int? = cc("bg"); var curBtn: Int? = cc("btn"); var animStyle = Punch.cfg(this).optString("anim", "pulse").ifBlank { "pulse" }
        val dens = resources.displayMetrics.density; val anims = ArrayList<ValueAnimator>(); animsRef = anims
        fun shade(c: Int) = Color.rgb((Color.red(c) * .55).toInt(), (Color.green(c) * .55).toInt(), (Color.blue(c) * .55).toInt())
        fun hex(c: Int) = String.format("#%06X", c and 0xFFFFFF)
        fun showScreen() {
            val bgd = root.background; root.background = null
            val fr = FrameLayout(this); fr.background = bgd
            val av = AnimView(this, animStyle, curBtn ?: Color.parseColor("#7CFFB2"))
            fr.addView(av, FrameLayout.LayoutParams(-1, -1)); fr.addView(root, FrameLayout.LayoutParams(-1, -1))
            val main = (0 until root.childCount).map { root.getChildAt(it) }.firstOrNull { it is Button }.takeIf { md0 != "hours" }
            main?.let { m -> anims.add(ValueAnimator.ofFloat(0f, 1f).apply { duration = 1100; repeatCount = ValueAnimator.INFINITE; repeatMode = ValueAnimator.REVERSE
                addUpdateListener { v -> val s = if (animStyle == "off") 1f else 1f + .045f * (v.animatedValue as Float); m.scaleX = s; m.scaleY = s }; start() }) }
            fun applyCols() {
                curBg?.let { c -> fr.background = GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM, intArrayOf(c, shade(c))) }
                curBtn?.let { c -> av.accent = c; main?.let { m -> val b0 = m.background
                    if (isIn) m.background = GradientDrawable().apply { shape = GradientDrawable.OVAL; setColor(c); setStroke((6 * dens).toInt(), Color.parseColor("#CFFFE4")) }
                    else if (b0 is GradientDrawable) b0.setColor(c) else m.setBackgroundColor(c) } }
            }
            if (T) {
                val sheet = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding((16 * dens).toInt(), (12 * dens).toInt(), (16 * dens).toInt(), (16 * dens).toInt()); visibility = View.GONE
                    background = GradientDrawable().apply { setColor(Color.parseColor("#EE0E141C")); cornerRadii = floatArrayOf(28 * dens, 28 * dens, 28 * dens, 28 * dens, 0f, 0f, 0f, 0f) } }
                fun lab(t: String) = TextView(this).apply { this.text = t; setTextColor(Color.parseColor("#9fb3c8")); textSize = 12f; setPadding(0, (8 * dens).toInt(), 0, (4 * dens).toInt()) }
                sheet.addView(lab("Palettes — touch one"))
                val pal = listOf("#0B1226" to "#12A45B", "#0B3A66" to "#27C7E8", "#0D2B1D" to "#3DDC84", "#4A1530" to "#FF8A3D", "#2A1458" to "#B388FF", "#5A0F16" to "#FF5252", "#1C2430" to "#FFC247", "#06363A" to "#2EE6C2", "#111111" to "#4AA3FF", "#4A1535" to "#FF6FB1")
                val bgE = EditText(this); val btE = EditText(this)
                val pr = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
                pal.forEach { (b, c) -> pr.addView(View(this).apply {
                    background = GradientDrawable().apply { shape = GradientDrawable.OVAL; setColor(Color.parseColor(b)); setStroke((5 * dens).toInt(), Color.parseColor(c)) }
                    setOnClickListener { curBg = Color.parseColor(b); curBtn = Color.parseColor(c); bgE.setText(b); btE.setText(c); applyCols() } }, LinearLayout.LayoutParams((46 * dens).toInt(), (46 * dens).toInt()).apply { rightMargin = (10 * dens).toInt() }) }
                sheet.addView(HorizontalScrollView(this).apply { isHorizontalScrollBarEnabled = false; addView(pr) })
                sheet.addView(lab("Colour codes (type your own, e.g. #1E4FD8)"))
                fun hx(e: EditText, hint: String, cur: Int?, set: (Int) -> Unit) { e.hint = hint; cur?.let { e.setText(hex(it)) }; e.setTextColor(Color.WHITE); e.setHintTextColor(Color.GRAY); e.textSize = 16f; e.setSingleLine(); e.isAllCaps = true
                    e.background = GradientDrawable().apply { cornerRadius = 14 * dens; setColor(Color.parseColor("#26FFFFFF")) }; e.setPadding((12 * dens).toInt(), (8 * dens).toInt(), (12 * dens).toInt(), (8 * dens).toInt())
                    e.addTextChangedListener(object : TextWatcher { override fun beforeTextChanged(s: CharSequence?, a: Int, b: Int, c: Int) {} override fun onTextChanged(s: CharSequence?, a: Int, b: Int, c: Int) {}
                        override fun afterTextChanged(s: Editable?) { val t = s.toString().trim().let { if (it.startsWith("#")) it else "#$it" }; if (Regex("^#[0-9a-fA-F]{6}$").matches(t)) { set(Color.parseColor(t)); applyCols() } } }) }
                hx(bgE, "Background #RRGGBB", curBg) { curBg = it }; hx(btE, "Button #RRGGBB", curBtn) { curBtn = it }
                val hr = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
                hr.addView(bgE, LinearLayout.LayoutParams(0, -2, 1f).apply { rightMargin = (8 * dens).toInt() }); hr.addView(btE, LinearLayout.LayoutParams(0, -2, 1f)); sheet.addView(hr)
                sheet.addView(lab("Animation"))
                val chips = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
                fun paintChips() { for (i in 0 until chips.childCount) { val c = chips.getChildAt(i) as TextView; val on = AnimView.STYLES[i].first == animStyle; (c.background as GradientDrawable).setColor(if (on) Color.parseColor("#2E7DFF") else Color.parseColor("#26FFFFFF")) } }
                AnimView.STYLES.forEach { (k, n) -> chips.addView(TextView(this).apply { this.text = n; textSize = 15f; setTextColor(Color.WHITE); setPadding((16 * dens).toInt(), (9 * dens).toInt(), (16 * dens).toInt(), (9 * dens).toInt()); background = GradientDrawable().apply { cornerRadius = 40 * dens }
                    setOnClickListener { animStyle = k; av.style = k; av.invalidate(); paintChips() } }, LinearLayout.LayoutParams(-2, -2).apply { rightMargin = (8 * dens).toInt() }) }
                paintChips(); sheet.addView(HorizontalScrollView(this).apply { isHorizontalScrollBarEnabled = false; addView(chips) })
                val br = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; setPadding(0, (14 * dens).toInt(), 0, 0) }
                fun btn(t: String, col: String, click: () -> Unit) = Button(this).apply { this.text = t; isAllCaps = false; setTextColor(Color.WHITE); stateListAnimator = null; background = GradientDrawable().apply { cornerRadius = 40 * dens; setColor(Color.parseColor(col)) }; setOnClickListener { click() } }
                br.addView(btn("Save these for this screen", "#12A45B") {
                    val cfg = Punch.cfg(this); val al2 = cfg.optJSONObject("al") ?: JSONObject(); val o = al2.optJSONObject(sit) ?: JSONObject()
                    curBg?.let { o.put("bg", hex(it)) }; curBtn?.let { o.put("btn", hex(it)) }; o.remove("bg2"); o.remove("t2"); al2.put(sit, o); cfg.put("al", al2).put("anim", animStyle); Punch.set(this, cfg.toString())
                    android.widget.Toast.makeText(this, "Saved. The real alert will look like this.", android.widget.Toast.LENGTH_SHORT).show() }, LinearLayout.LayoutParams(0, (50 * dens).toInt(), 1f).apply { rightMargin = (8 * dens).toInt() })
                br.addView(btn("Hide", "#6b7280") { sheet.visibility = View.GONE }, LinearLayout.LayoutParams(0, (50 * dens).toInt(), .5f))
                sheet.addView(br)
                fr.addView(sheet, FrameLayout.LayoutParams(-1, -2, Gravity.BOTTOM))
                fr.addView(TextView(this).apply { this.text = "🎨  Colours and animation"; textSize = 14f; setTextColor(Color.WHITE); setPadding((14 * dens).toInt(), (9 * dens).toInt(), (14 * dens).toInt(), (9 * dens).toInt())
                    background = GradientDrawable().apply { cornerRadius = 40 * dens; setColor(Color.parseColor("#AA000000")) }; setOnClickListener { sheet.visibility = if (sheet.visibility == View.GONE) View.VISIBLE else View.GONE } },
                    FrameLayout.LayoutParams(-2, -2, Gravity.TOP or Gravity.END).apply { topMargin = (44 * dens).toInt(); rightMargin = (12 * dens).toInt() })
            }
            setContentView(fr)
        }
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
            showScreen(); return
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
            showScreen(); return
        }
        if (canPunch) root.addView(Button(this).apply { this.text = cs("label") ?: "Punch out"; textSize = 26f; cc("btn")?.let { setBackgroundColor(it); setTextColor(Color.WHITE) }; setOnClickListener { A { Punch.markOut(this@PunchAlertActivity) }; finish() } }, LinearLayout.LayoutParams(-1, 220).apply { topMargin = 50 })
        root.addView(Button(this).apply { this.text = "Close"; textSize = 18f; setOnClickListener { finish() } }, LinearLayout.LayoutParams(-1, -2).apply { topMargin = 24 })
        showScreen()
    }
    private var animsRef: List<ValueAnimator>? = null
    override fun onDestroy() { animsRef?.forEach { it.cancel() }; super.onDestroy() }
}
