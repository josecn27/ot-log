package app.otlog

import android.app.DownloadManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageInstaller
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.os.StatFs
import android.provider.Settings
import android.widget.Toast
import org.json.JSONObject
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.Executors

/**
 * In-app update from the GitHub release "trial".
 * - check: release name "… (build N)" vs installed versionCode
 * - download: resolve GitHub's redirect to the signed file link (token only goes to GitHub),
 *   then Android DownloadManager (retries, resumes, notification progress)
 * - install: Android's own PackageInstaller session — no other app (e.g. Uptodown) can take over
 */
object Upd {
    private const val REPO = "josecn27/ot-log"
    const val ACT_DONE = "app.otlog.UPD_DONE"
    private val ex = Executors.newSingleThreadExecutor()
    @Volatile private var assetId = 0L
    @Volatile private var assetUrl = ""
    @Volatile private var size = 0L
    @Volatile private var dlId = -1L

    fun local(c: Context): Long = c.packageManager.getPackageInfo(c.packageName, 0).let { if (Build.VERSION.SDK_INT >= 28) it.longVersionCode else @Suppress("DEPRECATION") it.versionCode.toLong() }

    private fun conn(url: String, token: String, accept: String, follow: Boolean = true): HttpURLConnection {
        val h = URL(url).openConnection() as HttpURLConnection
        h.connectTimeout = 15000; h.readTimeout = 30000; h.instanceFollowRedirects = follow
        h.setRequestProperty("Accept", accept); h.setRequestProperty("User-Agent", "cs-toolkit")
        if (token.isNotBlank()) h.setRequestProperty("Authorization", "Bearer " + token.trim())
        return h
    }

    fun freeBytes(c: Context): Long = StatFs(c.filesDir.path).availableBytes

    fun check(c: Context, token: String, cb: (String) -> Unit) = ex.execute {
        val r = JSONObject().put("type", "check").put("local", local(c)).put("free", freeBytes(c))
        try {
            val h = conn("https://api.github.com/repos/$REPO/releases/tags/trial", token, "application/vnd.github+json")
            val code = h.responseCode
            if (code != 200) { r.put("ok", false).put("err", when (code) { 401 -> "Token not accepted"; 404 -> if (token.isBlank()) "Not found — repo is private? Add a read-only token" else "Not found — check the token's repository access"; 403 -> "GitHub limit reached — try later"; else -> "GitHub answered $code" }); cb(r.toString()); return@execute }
            val j = JSONObject(h.inputStream.bufferedReader().readText())
            val build = Regex("build (\\d+)").find(j.optString("name"))?.groupValues?.get(1)?.toLongOrNull() ?: 0
            val assets = j.optJSONArray("assets"); var a: JSONObject? = null
            if (assets != null) for (i in 0 until assets.length()) { val o = assets.getJSONObject(i); if (o.optString("name").endsWith(".apk")) a = o }
            assetId = a?.optLong("id") ?: 0; assetUrl = a?.optString("browser_download_url") ?: ""; size = a?.optLong("size") ?: 0
            r.put("ok", true).put("remote", build).put("newer", build > local(c)).put("size", size).put("notes", j.optString("body")).put("date", j.optString("published_at"))
        } catch (e: Exception) { r.put("ok", false).put("err", "No connection — check internet and try again") }
        cb(r.toString())
    }

    fun file(c: Context): File = File(c.getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS), "update.apk")

    /** find the real file link GitHub redirects to (signed, short-lived); the token is never sent there */
    private fun resolve(token: String): String {
        val start = if (token.isNotBlank()) "https://api.github.com/repos/$REPO/releases/assets/$assetId" else assetUrl
        var url = start
        for (i in 0..4) {
            val h = conn(url, if (url == start) token else "", "application/octet-stream", false)
            val code = h.responseCode
            if (code in 300..399) { url = h.getHeaderField("Location") ?: break; h.disconnect(); continue }
            h.disconnect(); break
        }
        return url
    }

    fun download(c: Context, token: String, cb: (String) -> Unit) = ex.execute {
        val r = JSONObject().put("type", "dl")
        try {
            if (assetId == 0L) { cb(r.put("ok", false).put("err", "Check for updates first").toString()); return@execute }
            if (freeBytes(c) < size * 3) { cb(r.put("ok", false).put("err", "Not enough storage — free about ${(size * 3 - freeBytes(c)) / 1048576 + 1} MB (delete old OT-Log APKs in Downloads) and try again").toString()); return@execute }
            val url = resolve(token)
            val f = file(c); f.delete()
            val dm = c.getSystemService(DownloadManager::class.java)
            val req = DownloadManager.Request(Uri.parse(url)).setTitle("Control & Safety Toolkit update").setDescription("Downloading the new build")
                .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE).setDestinationUri(Uri.fromFile(f))
                .setAllowedOverMetered(true).setAllowedOverRoaming(false)
            if (url.startsWith("https://api.github.com") && token.isNotBlank()) req.addRequestHeader("Authorization", "Bearer " + token.trim()).addRequestHeader("Accept", "application/octet-stream")
            dlId = dm.enqueue(req)
            var last = -1
            while (true) {
                Thread.sleep(700)
                dm.query(DownloadManager.Query().setFilterById(dlId)).use { cur ->
                    if (!cur.moveToFirst()) { cb(r.put("ok", false).put("err", "Download was cancelled").toString()); return@execute }
                    val st = cur.getInt(cur.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS))
                    val got = cur.getLong(cur.getColumnIndexOrThrow(DownloadManager.COLUMN_BYTES_DOWNLOADED_SO_FAR))
                    val tot = cur.getLong(cur.getColumnIndexOrThrow(DownloadManager.COLUMN_TOTAL_SIZE_BYTES)).let { if (it > 0) it else size }
                    val pct = if (tot > 0) (got * 100 / tot).toInt() else 0
                    when (st) {
                        DownloadManager.STATUS_SUCCESSFUL -> { cb(r.put("ok", true).put("bytes", f.length()).toString()); return@execute }
                        DownloadManager.STATUS_FAILED -> { val why = cur.getInt(cur.getColumnIndexOrThrow(DownloadManager.COLUMN_REASON))
                            cb(r.put("ok", false).put("err", when (why) { DownloadManager.ERROR_INSUFFICIENT_SPACE -> "Not enough storage"; DownloadManager.ERROR_HTTP_DATA_ERROR, DownloadManager.ERROR_CANNOT_RESUME -> "Connection dropped and could not resume — try again"; 403, 404 -> "Link expired — tap Check for updates again"; else -> "Download failed ($why) — try again" }).toString()); return@execute }
                        DownloadManager.STATUS_PAUSED -> if (pct != last) { last = pct; cb(JSONObject().put("type", "prog").put("pct", pct).put("note", "Waiting for network — will resume").toString()) }
                        else -> if (pct >= last + 2) { last = pct; cb(JSONObject().put("type", "prog").put("pct", pct).toString()) }
                    }
                }
            }
        } catch (e: Exception) { cb(r.put("ok", false).put("err", "Download failed: " + (e.message ?: "error")).toString()) }
    }

    fun install(a: MainActivity) {
        val f = file(a)
        if (!f.exists()) { a.web.evaluateJavascript("window.otUpd&&otUpd({type:'dl',ok:false,err:'Downloaded file not found — download again'})", null); return }
        if (!a.packageManager.canRequestPackageInstalls()) {
            try { a.startActivity(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + a.packageName))) } catch (_: Exception) {}
            a.web.evaluateJavascript("window.otUpd&&otUpd({type:'perm'})", null); return
        }
        ex.execute {
            try {
                val pi = a.packageManager.packageInstaller
                val params = PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL).apply { setSize(f.length()); setAppPackageName(a.packageName) }
                val id = pi.createSession(params)
                pi.openSession(id).use { s ->
                    f.inputStream().use { inp -> s.openWrite("app.apk", 0, f.length()).use { out -> inp.copyTo(out, 256 * 1024); s.fsync(out) } }
                    val cbI = Intent(a, InstallReceiver::class.java).setAction(ACT_DONE)
                    val flags = PendingIntent.FLAG_UPDATE_CURRENT or (if (Build.VERSION.SDK_INT >= 31) PendingIntent.FLAG_MUTABLE else 0)
                    s.commit(PendingIntent.getBroadcast(a, 90, cbI, flags).intentSender)
                }
                a.runOnUiThread { a.web.evaluateJavascript("window.otUpd&&otUpd({type:'installing'})", null) }
            } catch (e: Exception) {
                val m = JSONObject.quote("Install could not start: " + (e.message ?: "error"))
                a.runOnUiThread { a.web.evaluateJavascript("window.otUpd&&otUpd({type:'dl',ok:false,err:$m})", null) }
            }
        }
    }

    /** remove the downloaded APK once the new version is running */
    fun cleanup(c: Context) { try { val f = file(c); if (!f.exists()) return
        val v = c.packageManager.getPackageArchiveInfo(f.path, 0)?.let { if (Build.VERSION.SDK_INT >= 28) it.longVersionCode else @Suppress("DEPRECATION") it.versionCode.toLong() } ?: 0
        if (v <= local(c)) f.delete() } catch (_: Exception) {} }
}

class InstallReceiver : BroadcastReceiver() {
    override fun onReceive(c: Context, i: Intent) {
        when (val st = i.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE)) {
            PackageInstaller.STATUS_PENDING_USER_ACTION -> {
                @Suppress("DEPRECATION") val confirm = if (Build.VERSION.SDK_INT >= 33) i.getParcelableExtra(Intent.EXTRA_INTENT, Intent::class.java) else i.getParcelableExtra(Intent.EXTRA_INTENT)
                confirm?.let { try { c.startActivity(it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) } catch (_: Exception) {} }
            }
            PackageInstaller.STATUS_SUCCESS -> Phone.log(c, "Update installed")
            else -> {
                val msg = i.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE) ?: ""
                val why = when (st) { PackageInstaller.STATUS_FAILURE_STORAGE -> "not enough storage"; PackageInstaller.STATUS_FAILURE_CONFLICT -> "conflicts with the installed app (different signature?)"; PackageInstaller.STATUS_FAILURE_INCOMPATIBLE -> "not compatible"; PackageInstaller.STATUS_FAILURE_ABORTED -> "cancelled"; PackageInstaller.STATUS_FAILURE_INVALID -> "file damaged — download again"; PackageInstaller.STATUS_FAILURE_BLOCKED -> "blocked by the phone"; else -> "failed" }
                Phone.log(c, "Update install $why $msg")
                Toast.makeText(c, "Update not installed: $why", Toast.LENGTH_LONG).show()
            }
        }
    }
}
