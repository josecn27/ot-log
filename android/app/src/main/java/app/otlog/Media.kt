package app.otlog

import android.content.Context
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.io.RandomAccessFile
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.Executors

/** Optional background photos / videos, downloaded only when the user asks. Stored in the app's private files. */
object Media {
    private val ex = Executors.newSingleThreadExecutor()
    private val sizeEx = Executors.newFixedThreadPool(3)
    fun dir(c: Context, kind: String) = File(c.filesDir, "dl/$kind").apply { mkdirs() }
    fun file(c: Context, kind: String, id: String) = File(dir(c, kind), id.replace(Regex("[^A-Za-z0-9_-]"), "_") + if (kind == "v") ".mp4" else ".jpg")

    fun list(c: Context): JSONObject {
        fun l(k: String, ext: String) = JSONArray((dir(c, k).listFiles() ?: emptyArray()).filter { it.name.endsWith(ext) }.map { it.name.removeSuffix(ext) })
        val sz = JSONObject(); for (k in listOf("ph", "v")) (dir(c, k).listFiles() ?: emptyArray()).filter { !it.name.endsWith(".part") }.forEach { sz.put(it.nameWithoutExtension, it.length()) }
        return JSONObject().put("ph", l("ph", ".jpg")).put("v", l("v", ".mp4")).put("offline", true).put("sizes", sz)
    }

    fun wifi(c: Context): Boolean { val cm = c.getSystemService(ConnectivityManager::class.java); val n = cm.getNetworkCapabilities(cm.activeNetwork) ?: return false; return n.hasCapability(NetworkCapabilities.NET_CAPABILITY_NOT_METERED) }

    fun delete(c: Context, kind: String, id: String) { file(c, kind, id).delete() }

    /** sizes of remote files (HEAD), reported one by one */
    fun sizes(c: Context, json: String, cb: (String) -> Unit) {
        val a = JSONArray(json)
        for (i in 0 until a.length()) { val o = a.getJSONObject(i); sizeEx.execute {
            var len = -1L
            try { val h = URL(o.getString("url")).openConnection() as HttpURLConnection; h.requestMethod = "HEAD"; h.connectTimeout = 10000; h.readTimeout = 10000; h.instanceFollowRedirects = true; len = h.contentLengthLong; h.disconnect() } catch (_: Exception) {}
            cb(JSONObject().put("type", "size").put("id", o.getString("id")).put("bytes", len).toString()) } }
    }

    /** download with up to 4 attempts, resuming with HTTP Range after a dropped connection */
    fun download(c: Context, kind: String, id: String, urls: List<String>, cb: (String) -> Unit) = ex.execute {
        val out = file(c, kind, id); val part = File(out.path + ".part")
        val r = JSONObject().put("type", "dl").put("id", id)
        var ok = false; var err = ""
        loop@ for (url in urls) for (attempt in 1..4) {
            try {
                val h = URL(url).openConnection() as HttpURLConnection
                h.connectTimeout = 15000; h.readTimeout = 30000; h.instanceFollowRedirects = true
                val have = if (part.exists()) part.length() else 0L
                if (have > 0) h.setRequestProperty("Range", "bytes=$have-")
                val code = h.responseCode
                if (code == 404) { err = "Not found"; continue@loop }
                if (code != 200 && code != 206) { err = "Server answered $code"; Thread.sleep(1500L * attempt); continue }
                val append = code == 206 && have > 0
                val total = (if (append) have else 0L) + h.contentLengthLong
                RandomAccessFile(part, "rw").use { f ->
                    if (append) f.seek(have) else f.setLength(0)
                    var got = if (append) have else 0L; var last = -1
                    h.inputStream.use { inp -> val buf = ByteArray(64 * 1024)
                        while (true) { val n = inp.read(buf); if (n < 0) break; f.write(buf, 0, n); got += n
                            val pct = if (total > 0) (got * 100 / total).toInt() else 0
                            if (pct >= last + 5) { last = pct; cb(JSONObject().put("type", "prog").put("id", id).put("pct", pct).toString()) } } }
                }
                part.renameTo(out); ok = true; break@loop
            } catch (e: Exception) { err = "Connection lost — retrying"; Thread.sleep(1500L * attempt) }
        }
        if (!ok) err = if (err.startsWith("Connection")) "Connection keeps dropping — try again on Wi-Fi" else err
        cb(r.put("ok", ok).put("err", err).put("bytes", out.length()).toString())
    }
}
