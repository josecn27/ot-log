package app.otlog

import android.content.Context
import android.media.AudioFormat
import android.media.AudioRecord
import android.media.MediaRecorder
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.Executors

/** Optional cloud assistant. The API key stays encrypted in the Keystore vault and is never given to the web layer. Audio is never written to disk. */
object Ai {
    private val ex = Executors.newCachedThreadPool()

    private fun cfg(c: Context): JSONObject = runCatching { JSONObject(Vault.getF(c, "ai") ?: "{}") }.getOrElse { JSONObject() }

    /** settings for the UI — without the key */
    fun get(c: Context): String { val j = cfg(c); val hasKey = j.optString("key").isNotBlank(); j.remove("key"); return j.put("hasKey", hasKey).toString() }

    fun set(c: Context, json: String) {
        val cur = cfg(c); val n = JSONObject(json)
        for (k in listOf("kind", "url", "llm", "stt", "sttOn", "sttUrl")) if (n.has(k)) cur.put(k, n.get(k))
        if (n.optBoolean("clearKey")) cur.remove("key") else if (n.optString("key").isNotBlank()) cur.put("key", n.getString("key").trim())
        Vault.setF(c, "ai", cur.toString())
    }

    private fun base(j: JSONObject) = j.optString("url", "https://api.groq.com/openai/v1").trimEnd('/')

    private fun post(url: String, headers: Map<String, String>, body: ByteArray, ctype: String): Pair<Int, String> {
        val h = URL(url).openConnection() as HttpURLConnection
        h.requestMethod = "POST"; h.connectTimeout = 10000; h.readTimeout = 25000; h.doOutput = true
        h.setRequestProperty("Content-Type", ctype); headers.forEach { (k, v) -> h.setRequestProperty(k, v) }
        h.outputStream.use { it.write(body) }
        val code = h.responseCode
        val txt = (if (code in 200..299) h.inputStream else h.errorStream)?.bufferedReader()?.readText() ?: ""
        h.disconnect(); return code to txt
    }

    private fun err(code: Int, txt: String): String = when (code) {
        401, 403 -> "The API key was rejected — check it in Settings"
        429 -> "Free limit reached for now — try again in a minute"
        else -> "AI service error $code" + (runCatching { ": " + JSONObject(txt).getJSONObject("error").optString("message").take(120) }.getOrDefault(""))
    }

    /** names of the models this key can use, shown when the chosen model is not found */
    private fun models(j: JSONObject, key: String): String = try {
        val h = URL(base(j) + "/models").openConnection() as HttpURLConnection
        h.connectTimeout = 8000; h.readTimeout = 10000; h.setRequestProperty("Authorization", "Bearer $key")
        val arr = JSONObject(h.inputStream.bufferedReader().readText()).getJSONArray("data"); h.disconnect()
        val ids = (0 until arr.length()).map { arr.getJSONObject(it).getString("id") }.filter { !it.contains("whisper") && !it.contains("orpheus") && !it.contains("guard") }
        " — models you can use: " + ids.take(8).joinToString(", ")
    } catch (e: Exception) { "" }

    /** all model ids this key can use, as a JSON array, back to JS as otAiRes(id, ok, text) */
    fun listModels(a: MainActivity, id: String) {
        val c = a.applicationContext
        ex.execute {
            var ok = false; var out = ""
            try {
                val j = cfg(c); val key = j.optString("key"); if (key.isBlank()) throw Exception("No API key set")
                val h = URL(base(j) + "/models").openConnection() as HttpURLConnection
                h.connectTimeout = 8000; h.readTimeout = 12000; h.setRequestProperty("Authorization", "Bearer $key")
                if (h.responseCode !in 200..299) throw Exception(err(h.responseCode, h.errorStream?.bufferedReader()?.readText() ?: ""))
                val arr = JSONObject(h.inputStream.bufferedReader().readText()).getJSONArray("data"); h.disconnect()
                out = JSONArray((0 until arr.length()).map { arr.getJSONObject(it).getString("id") }).toString(); ok = true
            } catch (e: Exception) { out = e.message ?: "Could not load models" }
            val r = JSONObject().put("id", id).put("ok", ok).put("text", out).toString()
            a.runOnUiThread { a.web.evaluateJavascript("window.otAiRes&&otAiRes($r)", null) }
        }
    }

    /** text → JSON intent. Result comes back to JS as otAiRes(id, ok, text) */
    fun chat(a: MainActivity, id: String, system: String, user: String) {
        val c = a.applicationContext
        ex.execute {
            var ok = false; var out = ""
            try {
                val j = cfg(c); val key = j.optString("key"); if (key.isBlank()) throw Exception("No API key set")
                val kind = j.optString("kind", "openai")
                if (kind == "anthropic") {
                    val body = JSONObject().put("model", j.optString("llm", "claude-haiku-4-5")).put("max_tokens", 400).put("system", system)
                        .put("messages", JSONArray().put(JSONObject().put("role", "user").put("content", user)))
                    val (code, txt) = post(j.optString("url").ifBlank { "https://api.anthropic.com/v1" }.trimEnd('/') + "/messages", mapOf("x-api-key" to key, "anthropic-version" to "2023-06-01"), body.toString().toByteArray(), "application/json")
                    if (code !in 200..299) throw Exception(err(code, txt))
                    out = JSONObject(txt).getJSONArray("content").getJSONObject(0).getString("text")
                } else {
                    val body = JSONObject().put("model", j.optString("llm", "openai/gpt-oss-20b")).put("temperature", 0).put("response_format", JSONObject().put("type", "json_object"))
                        .put("messages", JSONArray().put(JSONObject().put("role", "system").put("content", system)).put(JSONObject().put("role", "user").put("content", user)))
                    var (code, txt) = post(base(j) + "/chat/completions", mapOf("Authorization" to "Bearer $key"), body.toString().toByteArray(), "application/json")
                    if (code == 400) { body.remove("response_format"); val r2 = post(base(j) + "/chat/completions", mapOf("Authorization" to "Bearer $key"), body.toString().toByteArray(), "application/json"); code = r2.first; txt = r2.second }
                    if (code == 404) throw Exception(err(code, txt) + models(j, key))
                    if (code !in 200..299) throw Exception(err(code, txt))
                    out = JSONObject(txt).getJSONArray("choices").getJSONObject(0).getJSONObject("message").getString("content")
                }
                ok = true
            } catch (e: Exception) { out = e.message ?: "AI error" }
            val r = JSONObject().put("id", id).put("ok", ok).put("text", out).toString()
            a.runOnUiThread { a.web.evaluateJavascript("window.otAiRes&&otAiRes($r)", null) }
        }
    }

    private fun wav(pcm: ByteArray): ByteArray {
        val o = ByteArrayOutputStream(); val n = pcm.size
        fun i32(v: Int) { o.write(v and 255); o.write(v shr 8 and 255); o.write(v shr 16 and 255); o.write(v shr 24 and 255) }
        fun i16(v: Int) { o.write(v and 255); o.write(v shr 8 and 255) }
        o.write("RIFF".toByteArray()); i32(36 + n); o.write("WAVEfmt ".toByteArray()); i32(16); i16(1); i16(1); i32(16000); i32(32000); i16(2); i16(16)
        o.write("data".toByteArray()); i32(n); o.write(pcm); return o.toByteArray()
    }

    /** one Whisper-style transcription; language is auto-detected */
    fun transcribe(c: Context, pcm: ByteArray): String {
        val j = cfg(c); val key = j.optString("key"); if (key.isBlank()) throw Exception("No API key set")
        val bd = "----otlog" + System.nanoTime(); val o = ByteArrayOutputStream()
        fun field(n: String, v: String) { o.write("--$bd\r\nContent-Disposition: form-data; name=\"$n\"\r\n\r\n$v\r\n".toByteArray()) }
        field("model", j.optString("stt", "whisper-large-v3-turbo")); field("response_format", "json"); field("temperature", "0")
        field("prompt", "Short voice note in English or Malayalam: diary, reminder, permission, leaving early.")
        o.write("--$bd\r\nContent-Disposition: form-data; name=\"file\"; filename=\"a.wav\"\r\nContent-Type: audio/wav\r\n\r\n".toByteArray()); o.write(wav(pcm)); o.write("\r\n--$bd--\r\n".toByteArray())
        val url = (j.optString("sttUrl").ifBlank { base(j) }).trimEnd('/') + "/audio/transcriptions"
        val (code, txt) = post(url, mapOf("Authorization" to "Bearer $key"), o.toByteArray(), "multipart/form-data; boundary=$bd")
        if (code !in 200..299) throw Exception(err(code, txt))
        return JSONObject(txt).optString("text").trim()
    }
}

/** Records from the mic and sends only speech to the speech-to-text service: a growing partial every ~3.5 s, a final after a pause. */
class CloudRec(private val a: MainActivity) {
    @Volatile private var on = false
    @Volatile private var utt = 0
    @Volatile private var gen = 0
    private var th: Thread? = null
    private val single = Executors.newSingleThreadExecutor()

    private fun send(type: String, text: String) {
        val j = JSONObject().put("type", type).put("text", text).toString()
        a.runOnUiThread { a.web.evaluateJavascript("window.otVoice&&otVoice($j)", null) }
    }

    fun start() {
        if (on) return; on = true; val g = ++gen
        th = Thread {
            val sr = 16000; val blk = 1600
            val min = AudioRecord.getMinBufferSize(sr, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT)
            val rec = try { AudioRecord(MediaRecorder.AudioSource.VOICE_RECOGNITION, sr, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT, maxOf(min, blk * 8)) } catch (e: Exception) { null }
            if (rec == null || rec.state != AudioRecord.STATE_INITIALIZED) { send("error", "Could not open the microphone"); on = false; return@Thread }
            rec.startRecording(); send("ready", "")
            val buf = ShortArray(blk); val pre = ArrayDeque<ByteArray>(); var pcm = ByteArrayOutputStream()
            var lastLv = 0L; var speaking = false; var lastSpeech = 0L; var lastUp = 0L; var floor = 300.0; var speechMs = 0
            try {
                while (on && gen == g) {
                    val n = rec.read(buf, 0, blk); if (n <= 0) continue
                    var s = 0.0; for (i in 0 until n) s += buf[i] * buf[i].toDouble()
                    val rms = Math.sqrt(s / n); val thr = maxOf(550.0, floor * 2.6); val voiced = rms > thr
                    val tn = System.currentTimeMillis(); if (tn - lastLv > 90) { lastLv = tn; send("level", (rms / 5000.0).coerceIn(0.0, 1.0).toString()) }
                    if (!voiced) floor = floor * 0.95 + rms * 0.05
                    val bytes = ByteArray(n * 2); for (i in 0 until n) { bytes[i * 2] = (buf[i].toInt() and 255).toByte(); bytes[i * 2 + 1] = (buf[i].toInt() shr 8).toByte() }
                    val now = System.currentTimeMillis()
                    if (!speaking) {
                        pre.addLast(bytes); if (pre.size > 8) pre.removeFirst()
                        if (voiced) { speaking = true; pcm = ByteArrayOutputStream(); pre.forEach { pcm.write(it) }; pre.clear(); lastSpeech = now; lastUp = now; speechMs = 0 }
                    } else {
                        pcm.write(bytes); if (voiced) { lastSpeech = now; speechMs += 100 }
                        val id = utt
                        if (now - lastSpeech >= 1500 || pcm.size() > 32000 * 55) {
                            val data = pcm.toByteArray(); val keep = speechMs >= 500
                            speaking = false; utt++
                            if (keep) single.execute { job(data, id, true) }
                        } else if (now - lastUp >= 3500) { lastUp = now; val data = pcm.toByteArray(); single.execute { job(data, id, false) } }
                    }
                }
            } finally { try { rec.stop(); rec.release() } catch (_: Exception) {} }
        }.also { it.start() }
    }

    private fun job(pcm: ByteArray, id: Int, fin: Boolean) {
        if (!on) return
        if (!fin && id != utt) return
        try {
            val t = Ai.transcribe(a.applicationContext, pcm)
            if (!on) return
            if (fin) { if (t.isNotBlank()) send("final", t) } else if (id == utt && t.isNotBlank()) send("partial", t)
        } catch (e: Exception) { if (on) { send("error", e.message ?: "Speech service error"); stop() } }
    }

    /** stop listening; anything not yet sent is dropped, nothing is stored */
    fun stop() { on = false; utt++ }
}
