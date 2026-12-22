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

    fun install(a: MainActivity) = install(a as Context, a)
    fun install(a: Context, w: MainActivity?) {
        val f = file(a)
        fun js(s: String) { w?.runOnUiThread { w.web.evaluateJavascript(s, null) } }
        if (!f.exists()) { js("window.otUpd&&otUpd({type:'dl',ok:false,err:'Downloaded file not found — download again'})"); return }
        if (!a.packageManager.canRequestPackageInstalls()) {
            try { a.startActivity(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + a.packageName))) } catch (_: Exception) {}
            js("window.otUpd&&otUpd({type:'perm'})"); return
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
                js("window.otUpd&&otUpd({type:'installing'})")
            } catch (e: Exception) {
                val m = JSONObject.quote("Install could not start: " + (e.message ?: "error"))
                js("window.otUpd&&otUpd({type:'dl',ok:false,err:$m})")
            }
        }
    }

    /** GitHub Pages: status, and turning the website OFF (turning it on is deliberately not offered: it would publish the files) */
    fun pages(c: Context, token: String, off: Boolean, cb: (String) -> Unit) = ex.execute {
        val r = JSONObject().put("type", "pages")
        fun err(code: Int) = when (code) { 401 -> "Token not accepted"; 403 -> "Token needs Pages: Read and write"; 404 -> "Not found — the token needs access to the ot-log repo"; else -> "GitHub error $code" }
        try {
            val rp = conn("https://api.github.com/repos/$REPO", token, "application/vnd.github+json"); val code = rp.responseCode
            if (code != 200) { cb(r.put("ok", false).put("err", err(code)).toString()); return@execute }
            r.put("private", JSONObject(rp.inputStream.bufferedReader().readText()).optBoolean("private"))
            if (off) { val dl = conn("https://api.github.com/repos/$REPO/pages", token, "application/vnd.github+json"); dl.requestMethod = "DELETE"; val dc = dl.responseCode
                if (dc != 204 && dc != 404) { cb(r.put("ok", false).put("err", err(dc)).toString()); return@execute }
                r.put("deleted", dc == 204); Act.add(c, "GitHub website (Pages) turned off from the app.") }
            val gp = conn("https://api.github.com/repos/$REPO/pages", token, "application/vnd.github+json"); val gc = gp.responseCode
            if (gc != 200 && gc != 404) { cb(r.put("ok", false).put("err", err(gc)).toString()); return@execute }
            cb(r.put("ok", true).put("pages", gc == 200).toString())
        } catch (e: Exception) { cb(r.put("ok", false).put("err", "No connection — check internet and try again").toString()) }
    }

    /** once a day: silent notification when a newer build exists (Install / Cancel) */
    const val ACT_DAILY = "app.otlog.UPD_DAILY"; const val ACT_GO = "app.otlog.UPD_GO"; const val ACT_NO = "app.otlog.UPD_NO"; const val ID_UPD = 3300
    private fun token(c: Context): String = try { JSONObject(Vault.get(c) ?: "{}").optJSONObject("S")?.optString("ghTok") ?: "" } catch (e: Exception) { "" }
    fun scheduleDaily(c: Context) {
        var at = java.time.LocalDateTime.now().withHour(15).withMinute(7).withSecond(0)
        if (at.isBefore(java.time.LocalDateTime.now())) at = at.plusDays(1)
        val p = PendingIntent.getBroadcast(c, 11, Intent(c, TickReceiver::class.java).setAction(ACT_DAILY), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        c.getSystemService(android.app.AlarmManager::class.java).setAndAllowWhileIdle(android.app.AlarmManager.RTC_WAKEUP, at.atZone(java.time.ZoneId.systemDefault()).toInstant().toEpochMilli(), p)
    }
    fun daily(c: Context, done: () -> Unit) {
        scheduleDaily(c)
        check(c, token(c)) { s ->
            try { val j = JSONObject(s)
                val sp = c.getSharedPreferences("upd", 0)
                if (j.optBoolean("ok") && j.optBoolean("newer") && sp.getLong("told", 0L) != j.optLong("remote")) {
                    sp.edit().putLong("told", j.optLong("remote")).apply()
                    val b = androidx.core.app.NotificationCompat.Builder(c, Nt.CH_UPD).setSmallIcon(R.drawable.ic_stat).setContentTitle("New update available").setContentText("Build ${j.optLong("remote")} is ready. Install it now?")
                        .setPriority(androidx.core.app.NotificationCompat.PRIORITY_LOW).setAutoCancel(true)
                        .addAction(0, "Install", Punch.bc(c, ACT_GO, 140)).addAction(0, "Cancel", Punch.bc(c, ACT_NO, 141))
                    Act.bell(c, "New update available", "Build ${j.optLong("remote")} is ready.", "update"); Act.add(c, "A new update (build ${j.optLong("remote")}) is available.")
                    try { androidx.core.app.NotificationManagerCompat.from(c).notify(ID_UPD, b.build()) } catch (_: SecurityException) {}
                }
            } catch (_: Exception) {}
            done()
        }
    }
    /** "Install" in the notification: download in the background, then Android asks you to confirm the install */
    fun goInstall(c: Context) {
        androidx.core.app.NotificationManagerCompat.from(c).cancel(ID_UPD); Act.add(c, "You pressed Install: downloading the update in the background.")
        val tk = token(c)
        check(c, tk) { s -> if (JSONObject(s).optBoolean("newer")) download(c, tk) { r -> val o = JSONObject(r)
            if (o.optString("type") == "dl") { if (o.optBoolean("ok")) { Act.add(c, "Update downloaded — Android will ask you to confirm."); install(c, null) } else Act.add(c, "Update download failed: " + o.optString("err")) } } }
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
