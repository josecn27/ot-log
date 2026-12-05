package app.otlog

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.core.content.FileProvider
import org.json.JSONObject
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.Executors

/**
 * Update check against the GitHub release "trial" of the app's repo.
 * Works for a public repo without a token; for a private repo the user enters a read-only token
 * (kept in the encrypted app data and passed in on each call).
 */
object Upd {
    private const val REPO = "josecn27/ot-log"
    private val ex = Executors.newSingleThreadExecutor()
    @Volatile private var assetId = 0L
    @Volatile private var assetUrl = ""
    @Volatile private var size = 0L

    fun local(c: Context): Long = c.packageManager.getPackageInfo(c.packageName, 0).let { if (Build.VERSION.SDK_INT >= 28) it.longVersionCode else @Suppress("DEPRECATION") it.versionCode.toLong() }

    private fun get(url: String, token: String, accept: String, follow: Boolean = true): HttpURLConnection {
        val h = URL(url).openConnection() as HttpURLConnection
        h.connectTimeout = 15000; h.readTimeout = 30000; h.instanceFollowRedirects = follow
        h.setRequestProperty("Accept", accept); h.setRequestProperty("User-Agent", "cs-toolkit")
        if (token.isNotBlank()) h.setRequestProperty("Authorization", "Bearer " + token.trim())
        return h
    }

    fun check(c: Context, token: String, cb: (String) -> Unit) = ex.execute {
        val r = JSONObject().put("type", "check").put("local", local(c))
        try {
            val h = get("https://api.github.com/repos/$REPO/releases/tags/trial", token, "application/vnd.github+json")
            val code = h.responseCode
            if (code != 200) { r.put("ok", false).put("err", when (code) { 401 -> "Token not accepted"; 404 -> if (token.isBlank()) "Not found — repo is private? Add a read-only token" else "Not found — check the token's repository access"; 403 -> "GitHub limit reached — try later"; else -> "GitHub answered $code" }); cb(r.toString()); return@execute }
            val j = JSONObject(h.inputStream.bufferedReader().readText())
            val name = j.optString("name"); val build = Regex("build (\\d+)").find(name)?.groupValues?.get(1)?.toLongOrNull() ?: 0
            val assets = j.optJSONArray("assets"); var a: JSONObject? = null
            if (assets != null) for (i in 0 until assets.length()) { val o = assets.getJSONObject(i); if (o.optString("name").endsWith(".apk")) a = o }
            assetId = a?.optLong("id") ?: 0; assetUrl = a?.optString("browser_download_url") ?: ""; size = a?.optLong("size") ?: 0
            r.put("ok", true).put("remote", build).put("newer", build > local(c)).put("size", size)
                .put("notes", j.optString("body")).put("date", j.optString("published_at"))
        } catch (e: Exception) { r.put("ok", false).put("err", "No connection: " + (e.message ?: "")) }
        cb(r.toString())
    }

    fun file(c: Context) = File(File(c.cacheDir, "upd").apply { mkdirs() }, "update.apk")

    fun download(c: Context, token: String, cb: (String) -> Unit) = ex.execute {
        val r = JSONObject().put("type", "dl")
        try {
            if (assetId == 0L) { cb(r.put("ok", false).put("err", "Check for updates first").toString()); return@execute }
            var h = if (token.isNotBlank()) get("https://api.github.com/repos/$REPO/releases/assets/$assetId", token, "application/octet-stream", false)
                    else get(assetUrl, "", "application/octet-stream")
            if (h.responseCode in 300..399) { val loc = h.getHeaderField("Location"); h.disconnect(); h = get(loc, "", "application/octet-stream") } // signed link: no token sent
            if (h.responseCode != 200) { cb(r.put("ok", false).put("err", "Download failed (${h.responseCode})").toString()); return@execute }
            val total = if (h.contentLengthLong > 0) h.contentLengthLong else size
            val f = file(c); var got = 0L; var lastPct = -1
            h.inputStream.use { inp -> f.outputStream().use { out ->
                val buf = ByteArray(64 * 1024)
                while (true) { val n = inp.read(buf); if (n < 0) break; out.write(buf, 0, n); got += n
                    val pct = if (total > 0) (got * 100 / total).toInt() else 0
                    if (pct >= lastPct + 5) { lastPct = pct; cb(JSONObject().put("type", "prog").put("pct", pct).toString()) } } } }
            r.put("ok", true).put("bytes", got)
        } catch (e: Exception) { r.put("ok", false).put("err", e.message ?: "error") }
        cb(r.toString())
    }

    fun install(a: MainActivity) {
        val f = file(a)
        if (!f.exists()) return
        if (Build.VERSION.SDK_INT >= 26 && !a.packageManager.canRequestPackageInstalls()) {
            try { a.startActivity(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + a.packageName))) } catch (_: Exception) {}
            a.web.evaluateJavascript("window.otUpd&&otUpd({type:'perm'})", null); return
        }
        val uri = FileProvider.getUriForFile(a, "app.otlog.files", f)
        val i = Intent(Intent.ACTION_VIEW).setDataAndType(uri, "application/vnd.android.package-archive")
            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
        try { a.startActivity(i) } catch (_: Exception) {}
    }
}
