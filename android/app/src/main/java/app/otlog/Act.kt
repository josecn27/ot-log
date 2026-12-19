package app.otlog

import android.content.Context
import java.io.File
import java.time.LocalDateTime
import java.time.format.DateTimeFormatter

/** Plain-language activity log: what the phone checked, counted, decided and showed. Stays on the phone. */
object Act {
    private val F = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss")
    private fun f(c: Context) = File(c.filesDir, "activity.log")
    @Synchronized fun add(c: Context, text: String) {
        runCatching {
            val file = f(c); file.appendText(LocalDateTime.now().format(F) + "|" + text.replace('\n', ' ') + "\n")
            if (file.length() > 400_000) { val l = file.readLines().takeLast(2500); file.writeText(l.joinToString("\n") + "\n") }
        }
    }
    @Synchronized fun get(c: Context): String = runCatching { f(c).readText() }.getOrDefault("")
    @Synchronized fun clear(c: Context) { runCatching { f(c).delete() } }
}
