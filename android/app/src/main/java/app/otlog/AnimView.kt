package app.otlog

import android.content.Context
import android.graphics.*
import android.os.SystemClock
import android.view.View
import kotlin.math.*

/** Soft animated background for the alert screens. Ten styles, all drawn with plain canvas calls (light on battery). */
class AnimView(ctx: Context, var style: String, var accent: Int) : View(ctx) {
    private val t0 = SystemClock.uptimeMillis()
    private val d = ctx.resources.displayMetrics.density
    private val p = Paint(Paint.ANTI_ALIAS_FLAG)
    private val path = Path()
    private fun r(i: Int, k: Int): Float { val v = sin((i * 12.9898 + k * 78.233) * 43758.5453) * 43758.5453; return (v - floor(v)).toFloat() }
    private fun a(c: Int, al: Float) = Color.argb((al.coerceIn(0f, 1f) * 255).toInt(), Color.red(c), Color.green(c), Color.blue(c))
    private fun hue(c: Int, deg: Float): Int { val h = FloatArray(3); Color.colorToHSV(c, h); h[0] = (h[0] + deg + 360f) % 360f; h[1] = (h[1] * .9f).coerceAtLeast(.35f); h[2] = max(h[2], .8f); return Color.HSVToColor(h) }

    override fun onDraw(cv: Canvas) {
        if (style == "off" || style.isEmpty()) return
        val w = width.toFloat(); val h = height.toFloat(); val t = (SystemClock.uptimeMillis() - t0) / 1000f
        when (style) {
            "pulse" -> {
                val cx = w / 2; val cy = h * .52f; val mr = hypot(w, h) * .6f
                p.style = Paint.Style.FILL; p.shader = RadialGradient(cx, cy, w * (.5f + .06f * sin(t * 2f)), a(accent, .30f), Color.TRANSPARENT, Shader.TileMode.CLAMP); cv.drawCircle(cx, cy, w, p); p.shader = null
                p.style = Paint.Style.STROKE
                for (k in 0 until 5) { val q = (t * .26f + k / 5f) % 1f; p.strokeWidth = (2f + (1 - q) * 5f) * d; p.color = a(accent, (1 - q).pow(1.6f) * .55f); cv.drawCircle(cx, cy, 60 * d + q * mr, p) }
            }
            "aurora" -> {
                p.style = Paint.Style.FILL
                val cols = intArrayOf(accent, hue(accent, 70f), hue(accent, -80f))
                for (i in 0 until 3) {
                    val x = w * (.5f + .38f * sin(t * .27f + i * 2.1f)); val y = h * (.38f + .26f * cos(t * .21f + i * 1.7f))
                    p.shader = RadialGradient(x, y, w * .85f, a(cols[i], .42f), Color.TRANSPARENT, Shader.TileMode.CLAMP); cv.drawCircle(x, y, w * .85f, p)
                }
                p.shader = null
            }
            "embers" -> {
                p.style = Paint.Style.FILL; val c = hue(accent, 0f)
                for (i in 0 until 48) {
                    val sp = .035f + .08f * r(i, 1); val f = (t * sp + r(i, 2)) % 1f; val y = h * (1.05f - f * 1.1f); val x = r(i, 0) * w + sin(t * .9f + i) * w * .035f
                    val al = sin(PI.toFloat() * f); val rad = (1.6f + 3.8f * r(i, 3)) * d
                    p.color = a(c, al * .12f); cv.drawCircle(x, y, rad * 3.2f, p); p.color = a(Color.WHITE, al * .85f); cv.drawCircle(x, y, rad, p)
                }
            }
            "bubbles" -> {
                for (i in 0 until 18) {
                    val sp = .03f + .05f * r(i, 1); val f = (t * sp + r(i, 2)) % 1f; val rad = (10f + 34f * r(i, 3)) * d; val y = h + rad - f * (h + rad * 2); val x = r(i, 0) * w + sin(t * .7f + i * 1.3f) * 16 * d
                    p.style = Paint.Style.FILL; p.color = a(accent, .10f); cv.drawCircle(x, y, rad, p)
                    p.style = Paint.Style.STROKE; p.strokeWidth = 1.6f * d; p.color = a(Color.WHITE, .38f); cv.drawCircle(x, y, rad, p)
                    p.style = Paint.Style.FILL; p.color = a(Color.WHITE, .55f); cv.drawCircle(x - rad * .35f, y - rad * .35f, rad * .14f, p)
                }
            }
            "waves" -> {
                p.style = Paint.Style.FILL
                for (i in 0 until 4) {
                    path.reset(); val base = h * (.66f + .06f * i); val amp = (16f + 8f * i) * d
                    path.moveTo(0f, h); var x = 0f
                    while (x <= w + 10) { path.lineTo(x, base + sin(x * (.011f + .002f * i) + t * (.7f + .28f * i) + i * 1.7f) * amp + sin(x * .004f - t * .4f) * amp * .5f); x += 10f }
                    path.lineTo(w, h); path.close(); p.color = a(if (i % 2 == 0) accent else hue(accent, 40f), .17f + .05f * i); cv.drawPath(path, p)
                }
            }
            "radar" -> {
                val cx = w / 2; val cy = h * .5f; val rad = min(w, h) * .62f
                p.style = Paint.Style.STROKE; p.strokeWidth = 1.5f * d
                for (k in 1..3) { p.color = a(accent, .22f); cv.drawCircle(cx, cy, rad * k / 3f, p) }
                cv.drawLine(cx - rad, cy, cx + rad, cy, p); cv.drawLine(cx, cy - rad, cx, cy + rad, p)
                p.style = Paint.Style.FILL; val ang = (t * 80f) % 360f
                p.shader = SweepGradient(cx, cy, intArrayOf(Color.TRANSPARENT, Color.TRANSPARENT, a(accent, .5f)), floatArrayOf(0f, .72f, 1f))
                cv.save(); cv.rotate(ang, cx, cy); cv.drawCircle(cx, cy, rad, p); cv.restore(); p.shader = null
            }
            "warp" -> {
                val cx = w / 2; val cy = h * .5f; val mr = hypot(w, h) * .6f
                p.style = Paint.Style.STROKE; p.strokeCap = Paint.Cap.ROUND
                for (i in 0 until 90) {
                    val ang = r(i, 0) * 6.2832f; val f = (t * .22f + r(i, 1)) % 1f; val d1 = f * f * mr; val d0 = max(0f, (f - .07f * (.4f + f)).let { it * it }) * mr
                    p.strokeWidth = (1f + 2.2f * f) * d; p.color = a(Color.WHITE, f * .9f)
                    cv.drawLine(cx + cos(ang) * d0, cy + sin(ang) * d0, cx + cos(ang) * d1, cy + sin(ang) * d1, p)
                }
            }
            "shine" -> {
                val per = 3.6f; val f = (t % per) / per; val bw = w * .28f; val x = -bw + f * (w + bw * 2.4f)
                p.style = Paint.Style.FILL; p.shader = LinearGradient(x, 0f, x + bw, 0f, intArrayOf(Color.TRANSPARENT, a(Color.WHITE, .20f), Color.TRANSPARENT), null, Shader.TileMode.CLAMP)
                cv.save(); cv.rotate(18f, w / 2, h / 2); cv.drawRect(x - w * .2f, -h * .3f, x + bw + w * .2f, h * 1.3f, p); cv.restore(); p.shader = null
            }
            "rain" -> {
                p.style = Paint.Style.STROKE; p.strokeCap = Paint.Cap.ROUND; p.strokeWidth = 2.4f * d
                val cols = 16
                for (i in 0 until cols) {
                    val x = (i + .5f) * w / cols + (r(i, 4) - .5f) * 10 * d; val sp = .16f + .22f * r(i, 1); val f = (t * sp + r(i, 2)) % 1f; val len = (90f + 130f * r(i, 3)) * d; val y = -len + f * (h + len * 2)
                    p.shader = LinearGradient(x, y - len, x, y, Color.TRANSPARENT, a(accent, .75f), Shader.TileMode.CLAMP); cv.drawLine(x, y - len, x, y, p)
                }
                p.shader = null
            }
            "breathe" -> {
                val cx = w / 2; val cy = h * .5f; val k = .5f + .5f * sin(t * 1.5f); p.style = Paint.Style.FILL
                p.shader = RadialGradient(cx, cy, w * (.55f + .16f * k), a(accent, .22f + .22f * k), Color.TRANSPARENT, Shader.TileMode.CLAMP); cv.drawCircle(cx, cy, w, p)
                p.shader = RadialGradient(cx, cy, hypot(w, h) * .62f, Color.TRANSPARENT, a(Color.BLACK, .45f), Shader.TileMode.CLAMP); cv.drawRect(0f, 0f, w, h, p); p.shader = null
            }
        }
        postInvalidateOnAnimation()
    }

    companion object {
        val STYLES = listOf("pulse" to "Pulse", "aurora" to "Aurora", "embers" to "Embers", "bubbles" to "Bubbles", "waves" to "Waves", "radar" to "Radar", "warp" to "Warp", "shine" to "Shine", "rain" to "Rain", "breathe" to "Breathe", "off" to "Off")
    }
}
