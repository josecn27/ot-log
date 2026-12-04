package app.otlog

import android.content.ContentValues
import android.content.Intent
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import android.util.Base64
import android.webkit.JavascriptInterface
import androidx.core.content.FileProvider
import org.json.JSONArray
import org.json.JSONObject
import java.io.File

class Bridge(private val a: MainActivity) {
    private val c get() = a.applicationContext

    @JavascriptInterface fun vaultGet(): String? = Vault.get(c)
    @JavascriptInterface fun vaultSet(s: String) = Vault.set(c, s)
    @JavascriptInterface fun getCfg(): String = Phone.raw(c)
    @JavascriptInterface fun setCfg(s: String) { Phone.setRaw(c, s); Phone.enforce(c) }
    @JavascriptInterface fun permStatus(): String = Phone.status(c).toString()
    @JavascriptInterface fun perm(kind: String) = a.runOnUiThread { a.openSettings(kind) }
    @JavascriptInterface fun version(): String = BuildConfigLite.version(c)

    @JavascriptInterface fun media(): String {
        fun list(dir: String, ext: String) = JSONArray((c.assets.list("www/media/$dir") ?: emptyArray()).filter { it.endsWith(ext) }.map { it.removeSuffix(ext) })
        return JSONObject().put("ph", list("ph", ".jpg")).put("v", list("v", ".mp4")).put("offline", true).toString()
    }

    @JavascriptInterface fun test(kind: String): String = when (kind) {
        "silent" -> { Phone.quiet(c); if (Phone.dndOk(c)) "Phone set to quiet mode" else "Set to vibrate — allow Do Not Disturb access for full silent" }
        "ring" -> { Phone.ring(c); if (Phone.dndOk(c)) "Ringer on at your on-call volume" else "Allow Do Not Disturb access first" }
        "notify" -> { Notif.askOt(c, true); "Notification sent" }
        "lock" -> { a.runOnUiThread { a.relock(); a.prompt() }; "" }
        else -> ""
    }

    @JavascriptInterface fun saveFile(name: String, mime: String, b64: String): Boolean = try {
        val bytes = Base64.decode(b64, Base64.DEFAULT)
        if (Build.VERSION.SDK_INT >= 29) {
            val v = ContentValues().apply {
                put(MediaStore.Downloads.DISPLAY_NAME, name)
                put(MediaStore.Downloads.MIME_TYPE, mime)
                put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/OT Log")
            }
            val uri = c.contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v)!!
            c.contentResolver.openOutputStream(uri)!!.use { it.write(bytes) }
        } else {
            val d = File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS), "OT Log").apply { mkdirs() }
            File(d, name).writeBytes(bytes)
        }
        true
    } catch (e: Exception) { false }

    @JavascriptInterface fun shareFile(name: String, mime: String, b64: String, text: String) {
        val dir = File(c.cacheDir, "share").apply { mkdirs(); listFiles()?.forEach { it.delete() } }
        val f = File(dir, name).apply { writeBytes(Base64.decode(b64, Base64.DEFAULT)) }
        val uri = FileProvider.getUriForFile(c, "app.otlog.files", f)
        val i = Intent(Intent.ACTION_SEND).setType(mime).putExtra(Intent.EXTRA_STREAM, uri)
            .putExtra(Intent.EXTRA_TEXT, text).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        a.runOnUiThread { a.startActivity(Intent.createChooser(i, "Share $name")) }
    }
}

object BuildConfigLite {
    fun version(c: android.content.Context): String =
        c.packageManager.getPackageInfo(c.packageName, 0).versionName ?: ""
}
