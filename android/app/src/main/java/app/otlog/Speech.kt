package app.otlog

import android.content.Context
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import java.util.Locale

/** Read-aloud in Malayalam or English using the phone's text-to-speech engine. */
class Speech(c: Context, private val done: (String) -> Unit) {
    private var ready = false
    private var pending: Pair<String, String>? = null
    private val tts = TextToSpeech(c.applicationContext) { st ->
        ready = st == TextToSpeech.SUCCESS
        pending?.let { speak(it.first, it.second) }; pending = null
    }.also {
        it.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
            override fun onStart(id: String?) {}
            override fun onDone(id: String?) { done("done") }
            @Deprecated("Deprecated in Java") override fun onError(id: String?) { done("error") }
        })
    }

    /** returns "", or a message if the language voice is missing */
    fun speak(text: String, lang: String): String {
        if (!ready) { pending = text to lang; return "" }
        val loc = if (lang == "ml") Locale("ml", "IN") else Locale("en", "IN")
        val r = tts.setLanguage(loc)
        if (r == TextToSpeech.LANG_MISSING_DATA || r == TextToSpeech.LANG_NOT_SUPPORTED) {
            if (lang == "ml") return "missing-ml"
            tts.setLanguage(Locale.US)
        }
        tts.setSpeechRate(0.95f)
        // split long text: engines limit length
        val max = TextToSpeech.getMaxSpeechInputLength() - 10
        var i = 0; var first = true
        while (i < text.length) {
            var e = minOf(text.length, i + max)
            if (e < text.length) { val cut = text.lastIndexOf('.', e).coerceAtLeast(text.lastIndexOf('\n', e)); if (cut > i + 50) e = cut + 1 }
            tts.speak(text.substring(i, e), if (first) TextToSpeech.QUEUE_FLUSH else TextToSpeech.QUEUE_ADD, null, "otlog$i")
            first = false; i = e
        }
        return ""
    }
    fun stop() { tts.stop() }
    fun shutdown() { tts.shutdown() }
}
