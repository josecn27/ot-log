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
    @JavascriptInterface fun lockBlack(): Boolean = c.getSharedPreferences("sec", 0).getBoolean("lockBlack", false)
    @JavascriptInterface fun lockGhost(): Boolean = c.getSharedPreferences("sec", 0).getBoolean("lockGhost", true)
    @JavascriptInterface fun setLockGhost(on: Boolean) { c.getSharedPreferences("sec", 0).edit().putBoolean("lockGhost", on).apply() }
    @JavascriptInterface fun setLockBlack(on: Boolean) { c.getSharedPreferences("sec", 0).edit().putBoolean("lockBlack", on).apply() }
    @JavascriptInterface fun setShots(mode: String) = a.runOnUiThread { a.setShots(mode) }
    @JavascriptInterface fun shots(): String { val sp = c.getSharedPreferences("sec", 0); return if (sp.getBoolean("allow", false)) "on" else if (sp.getLong("until", 0) > System.currentTimeMillis()) "5" else "off" }
    @JavascriptInterface fun dutySet(s: String) = Duty.setSettings(c, s)
    @JavascriptInterface fun dutyGet(): String = Duty.settings(c).toString()
    @JavascriptInterface fun dutyStatus(): String = Duty.status(c)
    @JavascriptInterface fun dutyDone(k: String) = Duty.markDone(c, k)
    @JavascriptInterface fun dutyTest(k: String) { when (k) { "sat" -> Duty.askSat(c, true); "leaveq" -> Duty.lqAsk(c, true); "check" -> Duty.check(c, "test"); else -> { Duty.fireRemindersTest(c, k) } } }
    @JavascriptInterface fun wifiScan(): String = Duty.scan(c)
    @JavascriptInterface fun wifiPerm() = a.runOnUiThread { a.askWifiPerm() }
    @JavascriptInterface fun punchGet(): String = Punch.status(c).toString()
    @JavascriptInterface fun punchSet(s: String) { Punch.set(c, s); Duty.scheduleAll(c) }
    @JavascriptInterface fun punchVib(i: Int) = Punch.vibrate(c, i)
    @JavascriptInterface fun punchTest() { Punch.begin2(c) }
    @JavascriptInterface fun punchDone() = Punch.done(c)
    @JavascriptInterface fun actAdd(t: String) { Act.add(c, t) }
    @JavascriptInterface fun actGet(kind: String): String = Act.get(c, kind)
    @JavascriptInterface fun actClear(kind: String) { Act.clear(c, kind) }
    @JavascriptInterface fun notifGet(): String = Act.notifJson(c)
    @JavascriptInterface fun notifUnread(): Int = Act.notifUnread(c)
    @JavascriptInterface fun notifRead(id: String) { Act.notifRead(c, id) }
    @JavascriptInterface fun notifReadAll() { Act.notifReadAll(c) }
    @JavascriptInterface fun notifClear() { Act.notifClear(c) }
    @JavascriptInterface fun actCfgGet(): String = Act.cfg(c)
    @JavascriptInterface fun actCfgSet(j: String) { Act.setCfg(c, j) }
    @JavascriptInterface fun punchLog(): String = Punch.log(c)
    @JavascriptInterface fun punchPlan(s: String) = Punch.setPlan(c, s)
    @JavascriptInterface fun openAssistant(kind: String): Boolean {
        val tries = ArrayList<Intent>()
        if (kind == "gemini") c.packageManager.getLaunchIntentForPackage("com.google.android.apps.bard")?.let { tries.add(it) }
        tries.add(Intent(Intent.ACTION_VOICE_COMMAND)); tries.add(Intent(Intent.ACTION_ASSIST))
        for (i in tries) { i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); if (runCatching { c.startActivity(i) }.isSuccess) return true }
        return false
    }
    @JavascriptInterface fun ghPages(token: String, off: Boolean) = Upd.pages(c, token, off) { r -> a.runOnUiThread { a.web.evaluateJavascript("window.otGhp&&otGhp($r)", null) } }
    @JavascriptInterface fun learnGet(): String = Learn.summary(c)
    @JavascriptInterface fun routeStart(stopSec: Double, swap: Boolean): String = RouteRec.start(c, stopSec.toFloat(), swap)
    @JavascriptInterface fun leaveTake(): String = Duty.leaveTake(c)
    @JavascriptInterface fun leaveAskTest() { Duty.lqAsk(c, true) }
    @JavascriptInterface fun routeStop() { RouteRec.stop() }
    @JavascriptInterface fun routeGet(): String = RouteRec.json()
    @JavascriptInterface fun testAlert(kind: String) {
        val i = Intent(c, PunchAlertActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK).putExtra("test", true).putExtra("punch", true)
        when (kind) {
            "in" -> i.putExtra("in", true).putExtra("title", "Punch now?").putExtra("text", "Gate? Press Punched after you punch.")
            "out" -> i.putExtra("mode", "gate").putExtra("title", "are you at the gate?").putExtra("text", "You stopped at the gate. Punch out now?")
            "pre" -> i.putExtra("mode", "pre").putExtra("title", "Planned overtime ends at 18:05").putExtra("text", "About 5 min left. Walk to the gate when you are ready.").putExtra("until", System.currentTimeMillis() + 5 * 60_000L)
            "dec" -> i.putExtra("mode", "dec").putExtra("title", "Punch-out time is 14:35").putExtra("text", "5 min left of your duty hours.").putExtra("until", System.currentTimeMillis() + 5 * 60_000L)
            else -> i.putExtra("title", "12 hours on duty").putExtra("text", "You are close to the 12-hour limit.").putExtra("strong", true).putExtra("until", System.currentTimeMillis() + 30 * 60_000L)
        }
        try { c.startActivity(i) } catch (e: Exception) { Act.add(c, "Test screen could not open: " + e.message) }
    }
    @JavascriptInterface fun otCapSet(used: Float, cap: Float, warn: Float) { Rules.capSet(c, used, cap, warn) }
    @JavascriptInterface fun fsiOk(): Boolean = if (Build.VERSION.SDK_INT >= 34) c.getSystemService(android.app.NotificationManager::class.java).canUseFullScreenIntent() else true
    @JavascriptInterface fun fsiOpen() { try { c.startActivity(Intent(android.provider.Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, android.net.Uri.parse("package:" + c.packageName)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) } catch (e: Exception) { try { c.startActivity(Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS, android.net.Uri.parse("package:" + c.packageName)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) } catch (_: Exception) {} } }
    @JavascriptInterface fun punchOtGet(d: String): Float = Rules.otGet(c, d)
    @JavascriptInterface fun punchFromApp(kind: String, d: String, time: String) { Punch.fromApp(c, kind, d, time) }
    @JavascriptInterface fun punchOtSet(d: String, h: Float) = Rules.otSet(c, d, h)
    @JavascriptInterface fun punchPerm() = a.runOnUiThread { a.askActivity() }
    @JavascriptInterface fun liveStart(tilt: Double, upright: Boolean) { a.runOnUiThread { a.liveMotion(true, tilt.toFloat(), upright) } }
    @JavascriptInterface fun liveStop() { a.runOnUiThread { a.liveMotion(false, 20f, true) } }
    @JavascriptInterface fun liveGet(): String = a.liveJson()
    @JavascriptInterface fun getCfg(): String = Phone.raw(c)
    @JavascriptInterface fun setCfg(s: String) { Phone.setRaw(c, s); Phone.enforce(c) }
    @JavascriptInterface fun permStatus(): String = Phone.status(c).toString()
    @JavascriptInterface fun perm(kind: String) = a.runOnUiThread { a.openSettings(kind) }
    @JavascriptInterface fun version(): String = BuildConfigLite.version(c)

    @JavascriptInterface fun memInfo(): String {
        val am = c.getSystemService(android.app.ActivityManager::class.java)
        val mi = android.app.ActivityManager.MemoryInfo().also { am.getMemoryInfo(it) }
        val pss = runCatching { am.getProcessMemoryInfo(intArrayOf(android.os.Process.myPid()))[0].totalPss }.getOrDefault(0)
        val cr = c.getSharedPreferences("crash", 0)
        return org.json.JSONObject().put("pss", pss).put("avail", mi.availMem).put("total", mi.totalMem).put("low", mi.lowMemory)
            .put("cpuMs", android.os.Process.getElapsedCpuTime()).put("cores", Runtime.getRuntime().availableProcessors())
            .put("crashes", cr.getInt("n", 0)).put("lastCrash", cr.getString("last", "")).toString()
    }
    @JavascriptInterface fun ntLarge(): Boolean = Nt.large(c)
    @JavascriptInterface fun ntSetLarge(on: Boolean) = Nt.setLarge(c, on)
    @JavascriptInterface fun ntSample(kind: String) = Nt.sample(c, kind)
    @JavascriptInterface fun media(): String = Media.list(c).toString()
    @JavascriptInterface fun mediaWifi(): Boolean = Media.wifi(c)
    @JavascriptInterface fun mediaDel(kind: String, id: String) = Media.delete(c, kind, id)
    @JavascriptInterface fun mediaSizes(json: String) = Media.sizes(c, json) { r -> a.runOnUiThread { a.web.evaluateJavascript("window.otMedia&&otMedia($r)", null) } }
    @JavascriptInterface fun mediaGet(kind: String, id: String, urls: String) {
        val l = org.json.JSONArray(urls); Media.download(c, kind, id, (0 until l.length()).map { l.getString(it) }) { r -> a.runOnUiThread { a.web.evaluateJavascript("window.otMedia&&otMedia($r)", null) } } }

    @JavascriptInterface fun ringerMode(): String = Phone.ringerName(c)
    @JavascriptInterface fun ringVolume(): Int = Phone.ringPct(c)
    @JavascriptInterface fun guardRunning(): Boolean = false
    @JavascriptInterface fun wifiState(): String = Duty.wifiState(c)
    @JavascriptInterface fun wifiScan2(): String = Duty.scan2(c)
    @JavascriptInterface fun openLocation() = a.runOnUiThread { try { a.startActivity(Intent(android.provider.Settings.ACTION_LOCATION_SOURCE_SETTINGS)) } catch (_: Exception) {} }
    @JavascriptInterface fun battData(): String = Batt.data(c)
    @JavascriptInterface fun battNow(): String = Batt.now(c).toString()
    @JavascriptInterface fun battClear() = Batt.clear(c)
    @JavascriptInterface fun battSystem() = a.runOnUiThread { try { a.startActivity(Intent(Intent.ACTION_POWER_USAGE_SUMMARY)) } catch (_: Exception) { try { a.startActivity(Intent(android.provider.Settings.ACTION_BATTERY_SAVER_SETTINGS)) } catch (_: Exception) {} } }
    @JavascriptInterface fun updCheck(token: String) = Upd.check(c, token) { r -> a.runOnUiThread { a.web.evaluateJavascript("window.otUpd&&otUpd($r)", null) } }
    @JavascriptInterface fun updDownload(token: String) = Upd.download(c, token) { r -> a.runOnUiThread { a.web.evaluateJavascript("window.otUpd&&otUpd($r)", null) } }
    @JavascriptInterface fun updInstall() = a.runOnUiThread { Upd.install(a) }
    @JavascriptInterface fun versionCode(): Long = Upd.local(c)
    @JavascriptInterface fun getLog(): String = Phone.getLog(c)
    @JavascriptInterface fun clearLog() = Phone.clearLog(c)
    @JavascriptInterface fun notifyIn(sec: Int) = Phone.notifyIn(c, sec)
    @JavascriptInterface fun isXiaomi(): Boolean = Build.MANUFACTURER.lowercase().let { it.contains("xiaomi") || it.contains("redmi") || it.contains("poco") }
    @JavascriptInterface fun openXiaomi(kind: String) = a.runOnUiThread { a.openXiaomi(kind) }
    @JavascriptInterface fun stepNotify(title: String, text: String) = Notif.step(c, title, text)
    @JavascriptInterface fun voiceStart(lang: String, silenceSec: Int, maxMin: Int) = a.runOnUiThread { a.voiceStart(lang) }
    @JavascriptInterface fun voiceStop() = a.runOnUiThread { a.voice.stop() }
    @JavascriptInterface fun askClaude(q: String): String {
        val cm = c.getSystemService(android.content.ClipboardManager::class.java)
        try { cm.setPrimaryClip(android.content.ClipData.newPlainText("Question for Claude", q)) } catch (_: Exception) {}
        val i = Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, q).setPackage("com.anthropic.claude").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        return try { c.startActivity(i); "app" } catch (e: Exception) {
            try { c.startActivity(Intent(Intent.ACTION_VIEW, android.net.Uri.parse("https://claude.ai/new?q=" + android.net.Uri.encode(q))).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) } catch (_: Exception) {}
            "web"
        }
    }

    // read-aloud
    @JavascriptInterface fun speak(text: String, lang: String): String { sx.execute { try { val r = a.speech.speak(text, lang); if (r.isNotEmpty()) a.runOnUiThread { a.web.evaluateJavascript("window.otSpeakDone&&otSpeakDone('$r')", null) } } catch (_: Exception) {} }; return "" }
    private val sx = java.util.concurrent.Executors.newSingleThreadExecutor()
    @JavascriptInterface fun stopSpeak() = a.speech.stop()
    @JavascriptInterface fun ttsVoices(): String = a.speech.voices()
    @JavascriptInterface fun speakV(text: String, voice: String, rate: Double, pitch: Double, lang: String): String = a.speech.speakV(text, voice, rate.toFloat(), pitch.toFloat(), lang)
    @JavascriptInterface fun ttsStop() { a.speech.stop() }
    @JavascriptInterface fun ttsInstall() = a.runOnUiThread { try { a.startActivity(Intent(android.speech.tts.TextToSpeech.Engine.ACTION_INSTALL_TTS_DATA).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) } catch (_: Exception) { try { a.startActivity(Intent("com.android.settings.TTS_SETTINGS").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) } catch (_: Exception) {} } }
    @JavascriptInterface fun ttsSettings() = a.runOnUiThread { try { a.startActivity(Intent("com.android.settings.TTS_SETTINGS").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) } catch (_: Exception) {} }
    // AI assistant (key stays native)
    @JavascriptInterface fun aiGet(): String = Ai.get(c)
    @JavascriptInterface fun aiSet(json: String) = Ai.set(c, json)
    @JavascriptInterface fun aiChat(id: String, system: String, user: String) = Ai.chat(a, id, system, user)
    @JavascriptInterface fun aiModels(id: String) = Ai.listModels(a, id)
    @JavascriptInterface fun cloudStart() = a.runOnUiThread { a.cloudStart() }
    @JavascriptInterface fun cloudStop() = a.cloud.stop()
    // reminders
    @JavascriptInterface fun setReminders(json: String) = Reminders.set(c, json)
    // documents
    @JavascriptInterface fun docList(): String = Docs.list(c)
    @JavascriptInterface fun docDownload(id: String, url: String) = Docs.download(c, id, url) { j -> a.runOnUiThread { a.web.evaluateJavascript("window.otDoc&&otDoc($j)", null) } }
    @JavascriptInterface fun docDelete(id: String) = Docs.delete(c, id)
    @JavascriptInterface fun docPick(id: String) = a.runOnUiThread { a.pickDoc(id) }
    @JavascriptInterface fun docWatch(json: String) = Docs.setWatch(c, json)
    @JavascriptInterface fun docCheckNow() = Docs.check(c, false) { r -> a.runOnUiThread { a.web.evaluateJavascript("window.otDocCheck&&otDocCheck($r)", null) } }
    @JavascriptInterface fun docChanged(): String = c.getSharedPreferences("docwatch", 0).getString("changed", "[]") ?: "[]"
    @JavascriptInterface fun openUrl(u: String) = a.runOnUiThread { try { a.startActivity(Intent(Intent.ACTION_VIEW, android.net.Uri.parse(u)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) } catch (_: Exception) {} }

    @JavascriptInterface fun test(kind: String): String = when (kind) {
        "silent" -> { Phone.quiet(c); if (Phone.dndOk(c)) "Phone set to quiet mode" else "Set to vibrate — allow Do Not Disturb access for full silent" }
        "ring" -> { Phone.ring(c); if (Phone.dndOk(c)) "Ringer on at your on-call volume" else "Allow Do Not Disturb access first" }
        "notify" -> { Notif.askOt(c, true); Phone.log(c, "Test notification sent"); "Notification sent" }
        "guardtest" -> { Phone.ring(c); android.os.Handler(android.os.Looper.getMainLooper()).postDelayed({ Phone.enforce(c) }, 3000); "Ringer turned on, the check puts it back in 3 s" }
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
