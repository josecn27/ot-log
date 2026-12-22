package app.otlog

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

/** Remembers how each "you stopped walking" alert ended (right = you punched, wrong = you cancelled) and suggests a better "Stopped for" value. Stays on the phone. */
object Learn {
    private fun sp(c: Context) = c.getSharedPreferences("learn", 0)
    fun shown(c: Context, stood: Float, gap: Float) { sp(c).edit().putLong("shownAt", System.currentTimeMillis()).putFloat("gap", gap).putFloat("stood", stood).apply() }
    fun outcome(c: Context, ok: Boolean) {
        val s = sp(c); val at = s.getLong("shownAt", 0L); if (at == 0L || System.currentTimeMillis() - at > 180_000L) return
        val a = JSONArray(s.getString("ev", "[]")); a.put(JSONObject().put("t", at).put("ok", ok).put("gap", s.getFloat("gap", 0f).toDouble()).put("stood", s.getFloat("stood", 0f).toDouble()))
        val keep = JSONArray(); for (i in maxOf(0, a.length() - 30) until a.length()) keep.put(a.get(i))
        s.edit().putString("ev", keep.toString()).remove("shownAt").apply()
    }
    fun summary(c: Context): String {
        val a = JSONArray(sp(c).getString("ev", "[]")); val n = a.length(); var ok = 0; val gaps = ArrayList<Double>()
        for (i in 0 until n) { val o = a.getJSONObject(i); if (o.optBoolean("ok")) ok++; gaps += o.optDouble("gap") }
        gaps.sort(); val med = if (gaps.isEmpty()) 0.0 else gaps[gaps.size / 2]
        val cur = (Punch.cfg(c).optDouble("stopSec", 0.8)); val no = n - ok
        var suggest: Double? = null; var msg: String
        if (n < 5) msg = "I have seen $n alert(s). After 5 I will suggest a value for 'Stopped for'."
        else {
            msg = "Last $n alerts: $ok were right, $no were cancelled. Typical longest gap between your steps: " + String.format(java.util.Locale.US, "%.1f", med) + " s (the phone reports steps about once a second)."
            if (no * 100 / n >= 40) { suggest = Math.min(3.0, Math.round((cur + 0.3) * 10) / 10.0); msg += " Many were cancelled, so a longer 'Stopped for' may help." }
            else if (no == 0 && cur > 0.8) { suggest = Math.max(0.8, Math.round((cur - 0.2) * 10) / 10.0); msg += " All were right, so you can try a shorter value." }
            else msg += " This looks fine, no change needed."
        }
        return JSONObject().put("n", n).put("ok", ok).put("cur", cur).put("msg", msg).put("suggest", suggest ?: JSONObject.NULL).toString()
    }
}
