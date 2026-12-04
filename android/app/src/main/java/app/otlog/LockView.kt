package app.otlog

import android.animation.ValueAnimator
import android.content.Context
import android.graphics.*
import android.view.View
import android.view.animation.LinearInterpolator
import java.time.LocalDateTime
import java.time.format.DateTimeFormatter
import kotlin.math.*

/** Animated lock screen: drifting aurora, twinkling stars, pulsing fingerprint rings. */
class LockView(c: Context) : View(c) {
    var msg = "Touch the sensor to unlock"
    private var t = 0f
    private val dp = resources.displayMetrics.density
    private val stars = List(90) { floatArrayOf(Math.random().toFloat(), Math.random().toFloat(), (Math.random() * 6.28).toFloat(), (0.6 + Math.random() * 1.6).toFloat()) }
    private val p = Paint(Paint.ANTI_ALIAS_FLAG)
    private val txt = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.WHITE; textAlign = Paint.Align.CENTER }
    private val anim = ValueAnimator.ofFloat(0f, 1000f).apply {
        duration = 1_000_000; interpolator = LinearInterpolator(); repeatCount = ValueAnimator.INFINITE
        addUpdateListener { t = it.animatedValue as Float; invalidate() }
    }

    override fun onAttachedToWindow() { super.onAttachedToWindow(); anim.start() }
    override fun onDetachedFromWindow() { anim.cancel(); super.onDetachedFromWindow() }

    override fun onDraw(cv: Canvas) {
        val w = width.toFloat(); val h = height.toFloat()
        p.shader = LinearGradient(0f, 0f, 0f, h, intArrayOf(0xFF050B1C.toInt(), 0xFF0B1F45.toInt(), 0xFF123C5E.toInt()), null, Shader.TileMode.CLAMP)
        cv.drawRect(0f, 0f, w, h, p); p.shader = null
        // aurora ribbons
        for (k in 0..2) {
            val path = Path(); val base = h * (0.22f + k * 0.07f)
            path.moveTo(0f, base)
            var x = 0f
            while (x <= w) { path.lineTo(x, base + sin(x / w * 6f + t * (0.35f + k * 0.1f) + k) * 40f * dp); x += 12f }
            path.lineTo(w, 0f); path.lineTo(0f, 0f); path.close()
            val col = intArrayOf(0x3322E6A8, 0x2A3AA0FF, 0x22A06BFF)[k]
            p.shader = LinearGradient(0f, base - 160 * dp, 0f, base + 40 * dp, intArrayOf(0, col, 0), floatArrayOf(0f, .8f, 1f), Shader.TileMode.CLAMP)
            cv.drawPath(path, p)
        }
        p.shader = null
        for (s in stars) {
            p.color = Color.WHITE; p.alpha = (120 + 120 * sin(t * s[3] + s[2])).toInt().coerceIn(20, 255)
            cv.drawCircle(s[0] * w, s[1] * h * 0.75f, s[3] * dp * 0.9f, p)
        }
        p.alpha = 255
        val now = LocalDateTime.now()
        txt.textSize = 64 * dp; txt.typeface = Typeface.create("sans-serif-light", Typeface.NORMAL)
        cv.drawText(now.format(DateTimeFormatter.ofPattern("HH:mm")), w / 2, h * 0.2f, txt)
        txt.textSize = 17 * dp; txt.alpha = 200
        cv.drawText(now.format(DateTimeFormatter.ofPattern("EEEE, d MMMM")), w / 2, h * 0.2f + 30 * dp, txt)
        // fingerprint rings
        val cx = w / 2; val cy = h * 0.62f
        for (i in 0..2) {
            val ph = ((t * 0.5f + i / 3f) % 1f)
            p.style = Paint.Style.STROKE; p.strokeWidth = 2 * dp
            p.color = 0xFF4FD1FF.toInt(); p.alpha = ((1 - ph) * 160).toInt()
            cv.drawCircle(cx, cy, 46 * dp + ph * 70 * dp, p)
        }
        p.style = Paint.Style.FILL; p.alpha = 255
        p.shader = RadialGradient(cx, cy, 48 * dp, 0x5520A8FF, 0x1120A8FF, Shader.TileMode.CLAMP)
        cv.drawCircle(cx, cy, 46 * dp, p); p.shader = null
        p.style = Paint.Style.STROKE; p.strokeCap = Paint.Cap.ROUND; p.strokeWidth = 2.6f * dp; p.color = Color.WHITE
        for (r in 1..5) {
            val rr = r * 6.5f * dp
            val sweep = 200f + 20f * sin(t * 2 + r)
            p.alpha = 150 + r * 20
            cv.drawArc(cx - rr, cy - rr + 6 * dp, cx + rr, cy + rr + 6 * dp, 270f - sweep / 2, sweep, false, p)
        }
        p.style = Paint.Style.FILL; p.alpha = 255
        txt.alpha = 255; txt.textSize = 22 * dp; txt.typeface = Typeface.create("sans-serif-medium", Typeface.NORMAL)
        cv.drawText("OT Log", w / 2, cy + 110 * dp, txt)
        txt.textSize = 15 * dp; txt.alpha = 190; txt.typeface = Typeface.DEFAULT
        cv.drawText(msg, w / 2, cy + 138 * dp, txt)
        txt.textSize = 12 * dp; txt.alpha = 120
        cv.drawText("Encrypted · stays on this phone", w / 2, h - 36 * dp, txt)
    }
}
