package app.otlog

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.net.Uri
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.time.DayOfWeek
import java.time.LocalDateTime
import java.time.ZoneId
import java.util.concurrent.Executors

/** Vendor PDFs: download into app storage (offline), add own PDFs, weekly check for new revisions. */
object Docs {
    const val ACT_CHECK = "app.otlog.DOCCHK"
    private val pool = Executors.newSingleThreadExecutor()
    fun dir(c: Context) = File(c.filesDir, "docs").apply { mkdirs() }
    fun file(c: Context, id: String) = File(dir(c), id.replace(Regex("[^A-Za-z0-9._-]"), "_") + ".pdf")
    private fun meta(c: Context) = c.getSharedPreferences("docmeta", 0)

    fun list(c: Context): String {
        val o = JSONObject()
        dir(c).listFiles()?.forEach { f -> o.put(f.name.removeSuffix(".pdf"), JSONObject().put("size", f.length()).put("time", f.lastModified())) }
        return o.toString()
    }

    private fun open(url: String, method: String = "GET"): HttpURLConnection {
        var u = URL(url); var hops = 0
        while (true) {
            val h = u.openConnection() as HttpURLConnection
            h.instanceFollowRedirects = false; h.requestMethod = method; h.connectTimeout = 20000; h.readTimeout = 60000
            h.setRequestProperty("User-Agent", "Mozilla/5.0 (Android) OTLog")
            val code = h.responseCode
            if (code in 300..399 && hops++ < 6) { u = URL(u, h.getHeaderField("Location")); h.disconnect(); continue }
            return h
        }
    }

    fun download(c: Context, id: String, url: String, cb: (JSONObject) -> Unit) = pool.execute {
        val out = file(c, id); val tmp = File(out.path + ".part")
        try {
            val h = open(url)
            if (h.responseCode !in 200..299) throw Exception("HTTP " + h.responseCode)
            val type = h.contentType ?: ""
            val total = h.contentLengthLong
            h.inputStream.use { inp -> tmp.outputStream().use { o ->
                val buf = ByteArray(64 * 1024); var n: Int; var got = 0L; var last = 0L
                while (inp.read(buf).also { n = it } > 0) { o.write(buf, 0, n); got += n
                    if (got - last > 512 * 1024) { last = got; cb(JSONObject().put("id", id).put("pct", if (total > 0) (got * 100 / total) else -1).put("got", got)) } }
            } }
            val head = tmp.inputStream().use { val b = ByteArray(5); it.read(b); String(b) }
            if (!head.startsWith("%PDF")) { tmp.delete(); throw Exception(if (type.contains("html")) "The site returned a web page, not a PDF (login or new address)" else "Not a PDF") }
            tmp.renameTo(out)
            meta(c).edit().putString(id, JSONObject().put("url", url).put("etag", h.getHeaderField("ETag") ?: "").put("lm", h.getHeaderField("Last-Modified") ?: "").put("len", out.length()).toString()).apply()
            cb(JSONObject().put("id", id).put("done", true).put("size", out.length()))
        } catch (e: Exception) { tmp.delete(); cb(JSONObject().put("id", id).put("err", e.message ?: "error")) }
    }

    fun copyFrom(c: Context, id: String, uri: Uri): Boolean = try {
        c.contentResolver.openInputStream(uri)!!.use { i -> file(c, id).outputStream().use { o -> i.copyTo(o) } }; true
    } catch (e: Exception) { false }

    fun delete(c: Context, id: String) { file(c, id).delete(); meta(c).edit().remove(id).apply() }

    /** JS sends [{id,url}] for documents to watch */
    fun setWatch(c: Context, json: String) { c.getSharedPreferences("docwatch", 0).edit().putString("w", json).apply(); scheduleWeekly(c) }

    fun scheduleWeekly(c: Context) {
        var at = LocalDateTime.now().withHour(10).withMinute(5).withSecond(0)
        while (at.dayOfWeek != DayOfWeek.SATURDAY || at.isBefore(LocalDateTime.now())) at = at.plusDays(1)
        val p = PendingIntent.getBroadcast(c, 9, Intent(c, TickReceiver::class.java).setAction(ACT_CHECK), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        c.getSystemService(AlarmManager::class.java).setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at.atZone(ZoneId.systemDefault()).toInstant().toEpochMilli(), p)
    }

    /** HEAD each watched URL; compare with what we downloaded; notify if changed. */
    fun check(c: Context, notify: Boolean = true, cb: ((String) -> Unit)? = null) = pool.execute {
        val w = runCatching { JSONArray(c.getSharedPreferences("docwatch", 0).getString("w", "[]")) }.getOrElse { JSONArray() }
        val changed = JSONArray()
        for (i in 0 until w.length()) {
            val o = w.getJSONObject(i); val id = o.optString("id"); val url = o.optString("url")
            val m = runCatching { JSONObject(meta(c).getString(id, "{}")) }.getOrElse { JSONObject() }
            if (m.length() == 0) continue // not downloaded: nothing to compare
            try {
                val h = open(url, "HEAD")
                val et = h.getHeaderField("ETag") ?: ""; val lm = h.getHeaderField("Last-Modified") ?: ""; val len = h.contentLengthLong
                val diff = (et.isNotEmpty() && et != m.optString("etag")) || (lm.isNotEmpty() && lm != m.optString("lm")) || (len > 0 && len != m.optLong("len"))
                if (diff) changed.put(id)
                h.disconnect()
            } catch (_: Exception) {}
        }
        c.getSharedPreferences("docwatch", 0).edit().putString("changed", changed.toString()).putLong("checked", System.currentTimeMillis()).apply()
        Phone.log(c, "Document check: ${changed.length()} changed")
        if (notify && changed.length() > 0) {
            val open = PendingIntent.getActivity(c, 10, Intent(c, MainActivity::class.java).putExtra("open", "docs").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
            val n = Nt.b(c, Nt.CH_DOCS, "New document versions", "${changed.length()} manual(s) may have a newer version. Tap to review and download.")
                .setContentIntent(open).setAutoCancel(true).addAction(0, "Dismiss", PendingIntent.getBroadcast(c, 30, Intent(c, TickReceiver::class.java).setAction(Rules.ACT_NDISMISS).putExtra("id", 30), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)).build()
            try { NotificationManagerCompat.from(c).notify(30, n) } catch (_: SecurityException) {}
        }
        cb?.invoke(changed.toString())
        if (notify) scheduleWeekly(c)
    }
}
