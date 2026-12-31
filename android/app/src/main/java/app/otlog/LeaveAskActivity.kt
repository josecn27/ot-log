package app.otlog

import android.app.Activity
import android.app.DatePickerDialog
import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.os.Bundle
import android.view.Gravity
import android.view.View
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast
import java.time.LocalDate

/** Small window: type of leave and for how many days. */
class LeaveAskActivity : Activity() {
    private var type = "annual"; private var days = 1
    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        if (android.os.Build.VERSION.SDK_INT >= 27) { setShowWhenLocked(true) }
        val dp = resources.displayMetrics.density
        fun rr(c: Int, r: Float = 18f) = GradientDrawable().apply { setColor(c); cornerRadius = r * dp }
        val root = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding((20 * dp).toInt(), (24 * dp).toInt(), (20 * dp).toInt(), (24 * dp).toInt()); background = GradientDrawable().apply { setColor(Color.parseColor("#101a30")) } }
        fun tv(t: String, sp: Float, col: String = "#FFFFFF", bold: Boolean = false) = TextView(this).apply { this.text = t; textSize = sp; setTextColor(Color.parseColor(col)); if (bold) setTypeface(null, android.graphics.Typeface.BOLD); setPadding(0, (6 * dp).toInt(), 0, (6 * dp).toInt()) }
        root.addView(tv("Leave", 26f, bold = true)); root.addView(tv("Kind of leave", 13f, "#9fb3c8"))
        val kinds = listOf("annual" to "Annual leave", "medical" to "Medical leave", "normal" to "Normal leave (loss of pay)", "hol" to "Holiday")
        val kb = ArrayList<Pair<String, Button>>()
        fun paint() { kb.forEach { (k, bt) -> bt.background = rr(if (k == type) Color.parseColor("#2E7DFF") else Color.parseColor("#26FFFFFF"), 14f) } }
        fun btn(t: String, click: () -> Unit) = Button(this).apply { this.text = t; isAllCaps = false; textSize = 16f; setTextColor(Color.WHITE); stateListAnimator = null; setOnClickListener { click() } }
        kinds.forEach { (k, n) -> val bt = btn(n) { type = k; if (k == "hol") days = 1; paint() }; kb.add(k to bt); root.addView(bt, LinearLayout.LayoutParams(-1, (50 * dp).toInt()).apply { bottomMargin = (6 * dp).toInt() }) }
        paint()
        root.addView(tv("For how many days (from today)", 13f, "#9fb3c8"))
        val info = tv("1 day", 16f, "#FFFFFF", true)
        val row = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        listOf(1, 2, 3, 5, 7, 14).forEach { n -> row.addView(btn(n.toString()) { days = n; info.text = "$n day" + (if (n > 1) "s" else "") }.apply { background = rr(Color.parseColor("#26FFFFFF"), 12f) }, LinearLayout.LayoutParams(0, (46 * dp).toInt(), 1f).apply { rightMargin = (4 * dp).toInt() }) }
        root.addView(row)
        root.addView(btn("Until a date…") { val t = LocalDate.now(); DatePickerDialog(this, { _, y, m, d -> val to = LocalDate.of(y, m + 1, d); days = (java.time.temporal.ChronoUnit.DAYS.between(t, to).toInt() + 1).coerceAtLeast(1); info.text = "$days day" + (if (days > 1) "s" else "") + " (until $to)" }, t.year, t.monthValue - 1, t.dayOfMonth).show() }.apply { background = rr(Color.parseColor("#26FFFFFF"), 12f) }, LinearLayout.LayoutParams(-1, (46 * dp).toInt()).apply { topMargin = (6 * dp).toInt() })
        root.addView(info)
        root.addView(tv("Weekend days inside the leave are skipped.", 12f, "#9fb3c8"))
        root.addView(btn("Save") { Duty.lqMark(this, LocalDate.now(), days, type); Toast.makeText(this, "Saved", Toast.LENGTH_SHORT).show(); finish() }.apply { background = rr(Color.parseColor("#12A45B"), 28f); textSize = 20f }, LinearLayout.LayoutParams(-1, (58 * dp).toInt()).apply { topMargin = (14 * dp).toInt() })
        root.addView(btn("Cancel") { finish() }.apply { background = rr(Color.parseColor("#6b7280"), 28f) }, LinearLayout.LayoutParams(-1, (48 * dp).toInt()).apply { topMargin = (8 * dp).toInt() })
        setContentView(ScrollView(this).apply { setBackgroundColor(Color.parseColor("#101a30")); addView(root) })
    }
}
