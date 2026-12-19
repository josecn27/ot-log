package app.otlog

import android.content.Context
import org.json.JSONObject
import java.io.File
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.format.DateTimeFormatter

/** Plain-language logs, kept on the phone only: "activity" (what happened) and "steps" (detail while counting). */
object Act {
    private val F = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss")
    private fun f(c: Context, kind: String) = File(c.filesDir, if (kind == "steps") "steps.log" else "activity.log")
    private fun sp(c: Context) = c.getSharedPreferences("actcfg", 0)
    fun enabled(c: Context) = sp(c).getBoolean("on", true)
    fun interval(c: Context) = sp(c).getInt("sec", 5).coerceIn(1, 600)
    fun keepDays(c: Context) = sp(c).getInt("days", 10).coerceIn(1, 90)
    fun cfg(c: Context): String = JSONObject().put("on", enabled(c)).put("sec", interval(c)).put("days", keepDays(c)).toString()
    fun setCfg(c: Context, j: String) { runCatching { val o = JSONObject(j); sp(c).edit().putBoolean("on", o.optBoolean("on", true)).putInt("sec", o.optInt("sec", 5)).putInt("days", o.optInt("days", 10)).apply() } }

    @Synchronized private fun write(c: Context, kind: String, text: String) {
        runCatching {
            val file = f(c, kind); file.appendText(LocalDateTime.now().format(F) + "|" + text.replace('\n', ' ') + "\n")
            val p = c.getSharedPreferences("actprune", 0); val now = System.currentTimeMillis()
            if (now - p.getLong("t_$kind", 0L) > 3_600_000L || file.length() > 2_000_000L) { p.edit().putLong("t_$kind", now).apply(); prune(c, kind) }
        }
    }
    fun add(c: Context, text: String) { if (enabled(c)) write(c, "activity", text) }
    private var lastTrace = 0L
    /** one line per chosen interval while counting steps */
    fun trace(c: Context, text: String, force: Boolean = false) {
        if (!enabled(c)) return
        val n = System.currentTimeMillis(); if (!force && n - lastTrace < interval(c) * 1000L - 200) return
        lastTrace = n; write(c, "steps", text)
    }
    @Synchronized private fun prune(c: Context, kind: String) {
        val file = f(c, kind); if (!file.exists()) return
        val cut = LocalDate.now().minusDays(keepDays(c).toLong()).toString()
        var l = file.readLines().filter { it.length > 10 && it.substring(0, 10) >= cut }
        if (l.size > 60_000) l = l.takeLast(60_000)
        file.writeText(l.joinToString("\n") + (if (l.isEmpty()) "" else "\n"))
    }
    @Synchronized fun get(c: Context, kind: String = "activity"): String = runCatching { f(c, kind).readText() }.getOrDefault("")
    @Synchronized fun clear(c: Context, kind: String) { runCatching { if (kind == "all") { f(c, "steps").delete(); f(c, "activity").delete() } else f(c, kind).delete() } }
}
