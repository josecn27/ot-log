package app.otlog

import android.content.Intent
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import org.json.JSONObject

/** Latched voice input: keeps listening (restarting after each phrase) until stop() — JS decides silence timeout. */
class Voice(private val a: MainActivity) {
    private var rec: SpeechRecognizer? = null
    private var on = false
    private var lang = "ml-IN"
    private val h = Handler(Looper.getMainLooper())
    private var lastLv = 0L

    private fun send(type: String, text: String) {
        val j = JSONObject().put("type", type).put("text", text).toString()
        a.runOnUiThread { a.web.evaluateJavascript("window.otVoice&&otVoice($j)", null) }
    }

    fun start(language: String) {
        lang = language.ifBlank { "auto" }
        if (!SpeechRecognizer.isRecognitionAvailable(a)) { send("error", "Speech recognition is not available on this phone (install/enable Google app)"); return }
        on = true
        if (rec == null) { rec = SpeechRecognizer.createSpeechRecognizer(a).also { it.setRecognitionListener(listener) } }
        listen()
    }

    private fun listen() {
        if (!on) return
        val i = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
            .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            .putExtra(RecognizerIntent.EXTRA_LANGUAGE, if (lang == "auto") "en-IN" else lang)
            .putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, if (lang == "auto") "en-IN" else lang)
            .putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
            .putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1)
        if (lang == "auto" && android.os.Build.VERSION.SDK_INT >= 33) {
            i.putExtra(RecognizerIntent.EXTRA_ENABLE_LANGUAGE_DETECTION, true)
            i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_DETECTION_ALLOWED_LANGUAGES, arrayListOf("en-IN", "ml-IN"))
            i.putExtra(RecognizerIntent.EXTRA_ENABLE_LANGUAGE_SWITCH, RecognizerIntent.LANGUAGE_SWITCH_BALANCED)
        }
        try { rec?.startListening(i) } catch (e: Exception) { send("error", e.message ?: "voice error") }
    }

    fun stop() {
        on = false
        h.removeCallbacksAndMessages(null)
        try { rec?.cancel(); rec?.destroy() } catch (_: Exception) {}
        rec = null
    }

    private val listener = object : RecognitionListener {
        override fun onReadyForSpeech(p: Bundle?) { send("ready", "") }
        override fun onBeginningOfSpeech() {}
        override fun onRmsChanged(v: Float) { val n = System.currentTimeMillis(); if (n - lastLv > 90) { lastLv = n; send("level", ((v + 2f) / 12f).coerceIn(0f, 1f).toString()) } }
        override fun onBufferReceived(b: ByteArray?) {}
        override fun onEndOfSpeech() {}
        override fun onError(e: Int) {
            if (!on) return
            if (e == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS) { send("error", "Allow the microphone permission"); on = false; return }
            if (e == SpeechRecognizer.ERROR_NETWORK || e == SpeechRecognizer.ERROR_NETWORK_TIMEOUT) send("error", "No internet for speech — download Malayalam offline speech in Google settings")
            h.postDelayed({ listen() }, 250)
        }
        override fun onResults(r: Bundle?) {
            val t = r?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)?.firstOrNull() ?: ""
            if (t.isNotBlank()) send("final", t)
            h.postDelayed({ listen() }, 150)
        }
        override fun onPartialResults(r: Bundle?) {
            val t = r?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)?.firstOrNull() ?: ""
            if (t.isNotBlank()) send("partial", t)
        }
        override fun onEvent(t: Int, p: Bundle?) {}
    }
}
