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
    fun add(c: Context, text: String) {
        if (text.startsWith("You pressed") || text.startsWith("You punched out") || text.startsWith("You answered") || text.startsWith("You saved") || text.startsWith("In the app you saved")) notifReadAll(c)
        if (enabled(c)) write(c, "activity", text)
    }

    /** bell list: every notification the phone showed. line = time|id|unread|target|title|text */
    private fun nf(c: Context) = File(c.filesDir, "notifs.log")
    private fun clean(s: String) = s.replace('|', '/').replace('\n', ' ')
    @Synchronized fun bell(c: Context, title: String, text: String, target: String = "punch") {
        runCatching {
            val file = nf(c); val t = clean(title); val x = clean(text)
            val last = if (file.exists()) file.readLines().lastOrNull() else null
            if (last != null) { val p = last.split("|"); if (p.size >= 6 && p[4] == t && p[5] == x) { val ago = java.time.Duration.between(LocalDateTime.parse(p[0].replace(' ', 'T')), LocalDateTime.now()).toMinutes(); if (ago < 10) return } }
            file.appendText(LocalDateTime.now().format(F) + "|" + System.currentTimeMillis() + "|1|" + target + "|" + t + "|" + x + "\n")
            val p = c.getSharedPreferences("actprune", 0); val now = System.currentTimeMillis()
            if (now - p.getLong("t_n", 0L) > 3_600_000L) { p.edit().putLong("t_n", now).apply(); pruneNotifs(c) }
        }
    }
    @Synchronized private fun pruneNotifs(c: Context) {
        val file = nf(c); if (!file.exists()) return
        val cut = LocalDate.now().minusDays(keepDays(c).toLong()).toString()
        file.writeText(file.readLines().filter { it.length > 10 && it.substring(0, 10) >= cut }.takeLast(2000).joinToString("\n") + "\n")
    }
    @Synchronized fun notifJson(c: Context): String {
        val a = org.json.JSONArray()
        runCatching { nf(c).readLines().forEach { l -> val p = l.split("|", limit = 6); if (p.size == 6) a.put(JSONObject().put("t", p[0]).put("id", p[1]).put("unread", p[2] == "1").put("target", p[3]).put("title", p[4]).put("text", p[5])) } }
        return a.toString()
    }
    @Synchronized fun notifUnread(c: Context): Int = runCatching { nf(c).readLines().count { it.split("|").getOrNull(2) == "1" } }.getOrDefault(0)
    @Synchronized fun notifRead(c: Context, id: String) { runCatching { val f = nf(c); f.writeText(f.readLines().joinToString("\n") { l -> val p = l.split("|", limit = 6); if (p.size == 6 && p[1] == id) p[0] + "|" + p[1] + "|0|" + p[3] + "|" + p[4] + "|" + p[5] else l } + "\n") } }
    @Synchronized fun notifReadAll(c: Context) { runCatching { val f = nf(c); if (f.exists()) f.writeText(f.readLines().joinToString("\n") { l -> val p = l.split("|", limit = 6); if (p.size == 6) p[0] + "|" + p[1] + "|0|" + p[3] + "|" + p[4] + "|" + p[5] else l } + "\n") } }
    @Synchronized fun notifClear(c: Context) { runCatching { nf(c).delete() } }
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
