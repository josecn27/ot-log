package app.otlog

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.SystemClock
import android.provider.Settings
import android.view.View
import android.view.WindowManager
import android.webkit.*
import android.widget.FrameLayout
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.biometric.BiometricManager
import androidx.biometric.BiometricManager.Authenticators.*
import androidx.biometric.BiometricPrompt
import androidx.core.content.ContextCompat
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.webkit.WebViewAssetLoader
import java.io.InputStream

class MainActivity : AppCompatActivity() {
    lateinit var web: WebView
    private lateinit var lock: LockView
    private var unlocked = false
    private var leftAt = 0L
    private var fileCb: ValueCallback<Array<Uri>>? = null
    private var pendingOpen: String? = null
    private var pendingShare: String? = null
    lateinit var voice: Voice
    val cloud by lazy { CloudRec(this) }
    private var wantCloud = false
    lateinit var speech: Speech
    private var pickDocId: String? = null
    private val pickPdf = registerForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        val id = pickDocId ?: return@registerForActivityResult; pickDocId = null
        val ok = uri != null && Docs.copyFrom(this, id, uri)
        web.evaluateJavascript("window.otDoc&&otDoc({id:'$id',done:$ok,picked:true})", null)
    }
    fun pickDoc(id: String) { pickDocId = id; try { pickPdf.launch(arrayOf("application/pdf")) } catch (_: Exception) {} }
    private var voiceLang = "auto"
    private val askWifi = registerForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) { r ->
        val ok = r.values.any { it }; web.evaluateJavascript("window.otWifiPerm&&otWifiPerm($ok)", null); Duty.check(this, "perm")
    }
    fun askWifiPerm() {
        val l = mutableListOf(Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION)
        if (android.os.Build.VERSION.SDK_INT >= 33) l.add(Manifest.permission.NEARBY_WIFI_DEVICES)
        askWifi.launch(l.toTypedArray())
    }
    private val askMic = registerForActivityResult(ActivityResultContracts.RequestPermission()) { ok ->
        if (ok) { if (wantCloud) cloud.start() else voice.start(voiceLang) } else web.evaluateJavascript("window.otVoice&&otVoice({type:'error',text:'Microphone permission needed'})", null)
    }
    private val askAct = registerForActivityResult(ActivityResultContracts.RequestPermission()) { }
    fun askActivity() { if (Build.VERSION.SDK_INT >= 29) askAct.launch(Manifest.permission.ACTIVITY_RECOGNITION) }
    private var liveM: Motion? = null
    fun liveMotion(on: Boolean, tilt: Float, up: Boolean) { liveM?.stop(); liveM = null; if (on) liveM = Motion(this, tilt, 20, 8f, up).also { it.start() } }
    fun liveJson(): String = liveM?.json()?.toString() ?: "{}"
    override fun onPause() { super.onPause(); liveMotion(false, 20f, true) }
    fun cloudStart() {
        wantCloud = true
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO) != 0) askMic.launch(Manifest.permission.RECORD_AUDIO) else cloud.start()
    }
    fun voiceStart(lang: String) {
        voiceLang = lang; wantCloud = false
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO) != 0) askMic.launch(Manifest.permission.RECORD_AUDIO) else voice.start(lang)
    }
    fun openXiaomi(kind: String) {
        val p = packageName
        val tries = when (kind) {
            "autostart" -> listOf(Intent().setComponent(android.content.ComponentName("com.miui.securitycenter", "com.miui.permcenter.autostart.AutostartManagementActivity")))
            "other" -> listOf(Intent("miui.intent.action.APP_PERM_EDITOR").setClassName("com.miui.securitycenter", "com.miui.permcenter.permissions.PermissionsEditorActivity").putExtra("extra_pkgname", p),
                              Intent("miui.intent.action.APP_PERM_EDITOR").setClassName("com.miui.securitycenter", "com.miui.permcenter.permissions.AppPermissionsEditorActivity").putExtra("extra_pkgname", p))
            "battery" -> listOf(Intent().setComponent(android.content.ComponentName("com.miui.powerkeeper", "com.miui.powerkeeper.ui.HiddenAppsConfigActivity")).putExtra("package_name", p).putExtra("package_label", "OT Log"))
            else -> emptyList()
        }
        for (i in tries) { try { startActivity(i); return } catch (_: Exception) {} }
        try { startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:$p"))) } catch (_: Exception) {}
    }

    private val pickFile = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { r ->
        val uri = r.data?.data
        fileCb?.onReceiveValue(if (uri != null) arrayOf(uri) else null); fileCb = null
    }
    private val askNotif = registerForActivityResult(ActivityResultContracts.RequestPermission()) { }

    private var insetJs = ""
    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        // pure-black lock style also asks Android for dark mode so the system fingerprint popup tends to follow
        if (getSharedPreferences("sec", 0).getBoolean("lockBlack", false)) androidx.appcompat.app.AppCompatDelegate.setDefaultNightMode(androidx.appcompat.app.AppCompatDelegate.MODE_NIGHT_YES)
        applySecure()
        val root = FrameLayout(this)
        web = WebView(this)
        lock = LockView(this)
        root.addView(web, FrameLayout.LayoutParams(-1, -1))
        root.addView(lock, FrameLayout.LayoutParams(-1, -1))
        setContentView(root)
        // WebView ignores padding for its content, so pass the bar sizes to CSS instead:
        // backgrounds run under the status bar, controls start below it (var(--sat)).
        ViewCompat.setOnApplyWindowInsetsListener(web) { _, ins ->
            val bars = ins.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout())
            val ime = ins.getInsets(WindowInsetsCompat.Type.ime())
            val d = resources.displayMetrics.density
            insetJs = "document.documentElement.style.setProperty('--sat','${(bars.top / d).toInt()}px');document.documentElement.style.setProperty('--sab','${(maxOf(bars.bottom, ime.bottom) / d).toInt()}px');document.documentElement.style.setProperty('--sal','${(bars.left / d).toInt()}px');document.documentElement.style.setProperty('--sar','${(bars.right / d).toInt()}px')"
            web.evaluateJavascript(insetJs, null); ins
        }
        lock.setOnClickListener { prompt() }

        val loader = WebViewAssetLoader.Builder().addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this)).build()
        with(web.settings) {
            javaScriptEnabled = true
            domStorageEnabled = true
            mediaPlaybackRequiresUserGesture = false
            allowFileAccess = false
            allowContentAccess = false
            setGeolocationEnabled(false)
        }
        web.addJavascriptInterface(Bridge(this), "Android")
        voice = Voice(this)
        speech = Speech(this) { st -> runOnUiThread { web.evaluateJavascript("window.otSpeakDone&&otSpeakDone('$st')", null) } }
        web.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(v: WebView, req: WebResourceRequest): WebResourceResponse? {
                val u = req.url
                if (u.host == HOST && (u.path ?: "").startsWith("/assets/www/media/")) return media(u.path!!.removePrefix("/assets/"), req.requestHeaders)
                if (u.host == HOST && (u.path ?: "").startsWith("/local-docs/")) return localDoc(u.lastPathSegment ?: "", req.requestHeaders)
                return loader.shouldInterceptRequest(u)
            }
            override fun shouldOverrideUrlLoading(v: WebView, req: WebResourceRequest): Boolean {
                if (req.url.host == HOST) return false
                try { startActivity(Intent(Intent.ACTION_VIEW, req.url)) } catch (_: Exception) {}
                return true
            }
            override fun onPageFinished(v: WebView, url: String) { if (insetJs.isNotEmpty()) v.evaluateJavascript(insetJs, null); deliverOpen() }
            // the page renderer was killed (usually out of memory): recover instead of crashing the app
            override fun onRenderProcessGone(v: WebView, detail: android.webkit.RenderProcessGoneDetail): Boolean {
                val why = if (detail.didCrash()) "renderer crashed" else "renderer killed by Android (low memory)"
                getSharedPreferences("crash", 0).edit().putInt("n", getSharedPreferences("crash", 0).getInt("n", 0) + 1).putString("last", java.text.SimpleDateFormat("dd MMM HH:mm", java.util.Locale.US).format(java.util.Date()) + " — " + why).apply()
                Phone.log(this@MainActivity, "Recovered: $why")
                try { (v.parent as? android.view.ViewGroup)?.removeView(v); v.destroy() } catch (_: Exception) {}
                if (visibleNow) android.widget.Toast.makeText(this@MainActivity, "Recovered from a display problem — reopening", android.widget.Toast.LENGTH_SHORT).show()
                recreate(); return true
            }
        }
        web.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(v: WebView, cb: ValueCallback<Array<Uri>>, p: FileChooserParams): Boolean {
                fileCb?.onReceiveValue(null); fileCb = cb
                val i = Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*")
                return try { pickFile.launch(i); true } catch (e: Exception) { fileCb = null; false }
            }
        }
        web.loadUrl("https://$HOST/assets/www/index.html")
        pendingOpen = intent?.getStringExtra("open")
        takeShare(intent)

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                web.evaluateJavascript("window.otBack?otBack():false") { r -> if (r != "true") { isEnabled = false; onBackPressedDispatcher.onBackPressed(); isEnabled = true } }
            }
        })
        if (Build.VERSION.SDK_INT >= 33 && ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) != 0)
            askNotif.launch(Manifest.permission.POST_NOTIFICATIONS)
        Phone.enforce(this)
    }

    override fun onNewIntent(i: Intent) { super.onNewIntent(i); pendingOpen = i.getStringExtra("open"); takeShare(i); deliverOpen() }
    private fun takeShare(i: Intent?) {
        if (i?.action == Intent.ACTION_SEND && i.type?.startsWith("text/") == true) pendingShare = i.getStringExtra(Intent.EXTRA_TEXT)
    }
    private fun deliverOpen() {
        if (!unlocked) return
        pendingOpen?.let { o -> pendingOpen = null; web.evaluateJavascript("window.otOpen&&otOpen('$o')", null) }
        pendingShare?.let { t -> pendingShare = null; val q = org.json.JSONObject.quote(t); web.postDelayed({ web.evaluateJavascript("window.otIncoming&&otIncoming($q)", null) }, 600) }
    }

    @Volatile private var visibleNow = false
    override fun onStart() {
        visibleNow = true
        super.onStart()
        if (unlocked && SystemClock.elapsedRealtime() - leftAt > AUTO_LOCK_MS) relock()
        applySecure()
        if (!unlocked) prompt()
        web.resumeTimers(); if (unlocked) web.onResume()
        web.evaluateJavascript("window.otResume&&otResume()", null)
        Batt.fg(this, true); watchCapture(true)
    }
    override fun onStop() {
        visibleNow = false
        super.onStop(); voice.stop(); cloud.stop(); web.evaluateJavascript("window.otVoiceStop&&otVoiceStop()", null); leftAt = SystemClock.elapsedRealtime()
        web.evaluateJavascript("window.otPause&&otPause()", null)
        // stop every animation and timer while the app is not on screen (battery)
        web.postDelayed({ if (!hasWindowFocus()) { web.onPause(); web.pauseTimers() } }, 400)
        Batt.fg(this, false); watchCapture(false)
    }

    /* ---- screen recording / screenshot detection (Android 15 / 14) ---- */
    private var recCb: java.util.function.Consumer<Int>? = null
    private var shotCb: Any? = null
    private fun shotsAllowed(): Boolean { val sp = getSharedPreferences("sec", 0); return sp.getBoolean("allow", false) || sp.getLong("until", 0) > System.currentTimeMillis() }
    private fun watchCapture(on: Boolean) {
        try {
            if (Build.VERSION.SDK_INT >= 35) {
                if (on && recCb == null) {
                    val cb = java.util.function.Consumer<Int> { st ->
                        if (st == WindowManager.SCREEN_RECORDING_STATE_VISIBLE && !shotsAllowed()) runOnUiThread {
                            Phone.log(this, "Screen recording attempt — blocked (screen hidden)")
                            android.widget.Toast.makeText(this, "Screen recording not allowed — screen hidden", android.widget.Toast.LENGTH_LONG).show()
                            web.evaluateJavascript("window.otRec&&otRec(true)", null)
                        }
                    }
                    recCb = cb
                    val st = windowManager.addScreenRecordingCallback(mainExecutor, cb)
                    cb.accept(st)
                } else if (!on && recCb != null) { windowManager.removeScreenRecordingCallback(recCb!!); recCb = null }
            }
            if (Build.VERSION.SDK_INT >= 34) {
                if (on && shotCb == null) {
                    val cb = Activity.ScreenCaptureCallback { if (!shotsAllowed()) runOnUiThread {
                        Phone.log(this, "Screenshot attempt — blocked")
                        android.widget.Toast.makeText(this, "Screenshots not allowed", android.widget.Toast.LENGTH_SHORT).show() } }
                    shotCb = cb; registerScreenCaptureCallback(mainExecutor, cb)
                } else if (!on && shotCb != null) { unregisterScreenCaptureCallback(shotCb as Activity.ScreenCaptureCallback); shotCb = null }
            }
        } catch (e: Exception) { Phone.log(this, "Capture watch: " + e.message) }
    }

    fun relock() { unlocked = false; lock.reset(); lock.visibility = View.VISIBLE; lock.alpha = 1f; web.onPause() }

    private fun authenticators() =
        if (Build.VERSION.SDK_INT >= 30) BIOMETRIC_STRONG or DEVICE_CREDENTIAL else BIOMETRIC_WEAK or DEVICE_CREDENTIAL

    private var prompting = false
    fun prompt() {
        if (unlocked || prompting) return
        val bm = BiometricManager.from(this)
        if (bm.canAuthenticate(authenticators()) != BiometricManager.BIOMETRIC_SUCCESS) {
            lock.msg = "No screen lock on this phone — set one in Settings"
            open(); return
        }
        prompting = true
        val p = BiometricPrompt(this, ContextCompat.getMainExecutor(this), object : BiometricPrompt.AuthenticationCallback() {
            override fun onAuthenticationSucceeded(r: BiometricPrompt.AuthenticationResult) { prompting = false; open() }
            override fun onAuthenticationError(code: Int, s: CharSequence) { prompting = false; lock.msg = "Tap to try again" }
        })
        p.authenticate(
            BiometricPrompt.PromptInfo.Builder()
                .setTitle("Unlock Control & Safety Toolkit")
                .setSubtitle("Fingerprint, face or phone PIN")
                .setAllowedAuthenticators(authenticators())
                .build()
        )
    }

    /** screenshots blocked unless the user allowed them (permanently, or for a few minutes) */
    fun applySecure() {
        val sp = getSharedPreferences("sec", 0)
        val allow = sp.getBoolean("allow", false) || sp.getLong("until", 0) > System.currentTimeMillis()
        if (allow) window.clearFlags(WindowManager.LayoutParams.FLAG_SECURE)
        else window.setFlags(WindowManager.LayoutParams.FLAG_SECURE, WindowManager.LayoutParams.FLAG_SECURE)
    }
    fun setShots(mode: String) {
        val e = getSharedPreferences("sec", 0).edit()
        when (mode) { "on" -> e.putBoolean("allow", true).putLong("until", 0); "off" -> e.putBoolean("allow", false).putLong("until", 0); else -> e.putBoolean("allow", false).putLong("until", System.currentTimeMillis() + 5 * 60000L) }
        e.apply(); applySecure()
        if (mode == "5") web.postDelayed({ applySecure() }, 5 * 60000L + 500)
    }

    private fun open() {
        unlocked = true; web.resumeTimers(); web.onResume()
        lock.unlock { lock.animate().alpha(0f).setDuration(380).withEndAction { lock.visibility = View.GONE }.start() }
        web.evaluateJavascript("window.otUnlocked&&otUnlocked()", null)
        deliverOpen()
    }

    fun openSettings(kind: String) {
        val i = when (kind) {
            "dnd" -> Intent(Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS)
            "notif" -> if (Build.VERSION.SDK_INT >= 33 && ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) != 0) {
                askNotif.launch(Manifest.permission.POST_NOTIFICATIONS); return
            } else Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, packageName)
            "alarm" -> if (Build.VERSION.SDK_INT >= 31) Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:$packageName")) else return
            "mic" -> { askMic.launch(Manifest.permission.RECORD_AUDIO); return }
            "battery" -> Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:$packageName"))
            else -> return
        }
        try { startActivity(i) } catch (_: Exception) {
            try { startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:$packageName"))) } catch (_: Exception) {}
        }
    }

    /** Serves bundled photos/videos with HTTP Range support so videos stream and loop smoothly. */
    private fun media(path: String, h: Map<String, String>): WebResourceResponse? {
        // downloaded backgrounds first (www/media/ph/x.jpg → files/dl/ph/x.jpg)
        val dl = java.io.File(filesDir, "dl/" + path.removePrefix("www/media/"))
        if (dl.exists() && !dl.name.endsWith(".part")) return fileResponse(dl, if (path.endsWith(".mp4")) "video/mp4" else "image/jpeg", h)
        return try {
            val fd = assets.openFd(path)
            val len = fd.length
            val mime = when { path.endsWith(".mp4") -> "video/mp4"; path.endsWith(".webp") -> "image/webp"; else -> "image/jpeg" }
            val range = (h["Range"] ?: h["range"])?.removePrefix("bytes=")?.split("-")
            val start = range?.getOrNull(0)?.toLongOrNull() ?: 0L
            var end = range?.getOrNull(1)?.toLongOrNull() ?: (len - 1)
            if (end >= len) end = len - 1
            val stream: InputStream = fd.createInputStream().also { it.skip(start) }
            val size = end - start + 1
            val limited = object : InputStream() {
                var left = size
                override fun read(): Int { if (left <= 0) return -1; val r = stream.read(); if (r >= 0) left--; return r }
                override fun read(b: ByteArray, off: Int, l: Int): Int {
                    if (left <= 0) return -1
                    val n = stream.read(b, off, minOf(l.toLong(), left).toInt()); if (n > 0) left -= n; return n
                }
                override fun close() { stream.close(); fd.close() }
            }
            val hdr = mutableMapOf("Accept-Ranges" to "bytes", "Content-Length" to size.toString(), "Cache-Control" to "max-age=31536000")
            if (range != null) {
                hdr["Content-Range"] = "bytes $start-$end/$len"
                WebResourceResponse(mime, null, 206, "Partial Content", hdr, limited)
            } else WebResourceResponse(mime, null, 200, "OK", hdr, limited)
        } catch (e: Exception) { null }
    }

    /** Serves downloaded PDFs (app storage) with Range support for the PDF viewer. */
    private fun localDoc(name: String, h: Map<String, String>): WebResourceResponse? {
        val f = java.io.File(Docs.dir(this), name.replace(Regex("[^A-Za-z0-9._-]"), "_"))
        if (!f.exists()) return WebResourceResponse("text/plain", "utf-8", 404, "Not found", mapOf(), java.io.ByteArrayInputStream(ByteArray(0)))
        return fileResponse(f, "application/pdf", h)
    }
    private fun fileResponse(f: java.io.File, mime: String, h: Map<String, String>): WebResourceResponse? {
        val len = f.length()
        val range = (h["Range"] ?: h["range"])?.removePrefix("bytes=")?.split("-")
        val start = range?.getOrNull(0)?.toLongOrNull() ?: 0L
        var end = range?.getOrNull(1)?.toLongOrNull() ?: (len - 1); if (end >= len) end = len - 1
        val raf = java.io.RandomAccessFile(f, "r"); raf.seek(start)
        val size = end - start + 1
        val s = object : InputStream() {
            var left = size
            override fun read(): Int { if (left <= 0) return -1; val r = raf.read(); if (r >= 0) left--; return r }
            override fun read(b: ByteArray, off: Int, l: Int): Int { if (left <= 0) return -1; val n = raf.read(b, off, minOf(l.toLong(), left).toInt()); if (n > 0) left -= n; return n }
            override fun close() { raf.close() }
        }
        val hdr = mutableMapOf("Accept-Ranges" to "bytes", "Content-Length" to size.toString(), "Access-Control-Allow-Origin" to "*")
        return if (range != null) { hdr["Content-Range"] = "bytes $start-$end/$len"; WebResourceResponse(mime, null, 206, "Partial Content", hdr, s) }
        else WebResourceResponse(mime, null, 200, "OK", hdr, s)
    }

    override fun onDestroy() { try { speech.shutdown() } catch (_: Exception) {}; super.onDestroy() }

    companion object {
        const val HOST = "appassets.androidplatform.net"
        const val AUTO_LOCK_MS = 60_000L
    }
}
