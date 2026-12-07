package app.otlog

import android.animation.ValueAnimator
import android.content.Context
import android.graphics.*
import android.view.View
import android.view.animation.LinearInterpolator
import java.time.LocalDateTime
import java.time.format.DateTimeFormatter

/**
 * Professional lock screen: graphite background, clock, app name, live process-trend lines
 * drifting slowly across the bottom (PV + SP, like a control-room trend), and a fingerprint
 * button with a calm breathing ring. Tap anywhere to unlock (MainActivity shows the biometric prompt).
 */
class LockView(c: Context) : View(c) {
    var msg = "Touch the sensor to unlock"
        set(v) { field = v; invalidate() }
    private val dp = resources.displayMetrics.density
    private var t = 0f
    private var flash = 0f
    private val p = Paint(Paint.ANTI_ALIAS_FLAG)
    private val txt = Paint(Paint.ANTI_ALIAS_FLAG).apply { textAlign = Paint.Align.CENTER; typeface = Typeface.create("sans-serif", Typeface.NORMAL) }
    private val black = c.getSharedPreferences("sec", 0).getBoolean("lockBlack", false)
    private val BG1 = if (black) 0xFF000000.toInt() else 0xFF1D2125.toInt(); private val BG2 = if (black) 0xFF000000.toInt() else 0xFF121417.toInt()
    private val INK = 0xFFE6E8EA.toInt(); private val MUTE = 0xFF98A1AA.toInt(); private val LINE = 0xFF2A2F34.toInt()
    private val PV = 0xFF9FB0C0.toInt(); private val AMB = 0xFFC9973B.toInt()
    private val ghostOn = c.getSharedPreferences("sec", 0).getBoolean("lockGhost", true)
    /** irregular ghost flicker 0.12..1: slow fades with sudden brief drops */
    private fun gh(t: Float, o: Float): Float {
        val a = Math.sin((t * 1.1 + o).toDouble()) + Math.sin((t * 2.7 + o * 2).toDouble()) * .6 + Math.sin((t * 6.3 + o * 3).toDouble()) * .25
        return (0.55 + 0.4 * a / 1.85).toFloat().coerceIn(0.12f, 1f)
    }
    private val path = Path()
    private val anim = ValueAnimator.ofFloat(0f, 1f).apply {
        duration = 1000; interpolator = LinearInterpolator(); repeatCount = ValueAnimator.INFINITE
        addUpdateListener { t = (System.nanoTime() / 1e9).toFloat(); invalidate() }
    }
    private var bg: Shader? = null

    override fun onAttachedToWindow() { super.onAttachedToWindow(); anim.start() }
    override fun onDetachedFromWindow() { anim.cancel(); super.onDetachedFromWindow() }
    override fun onSizeChanged(w: Int, h: Int, ow: Int, oh: Int) { bg = LinearGradient(0f, 0f, 0f, h.toFloat(), BG1, BG2, Shader.TileMode.CLAMP) }

    fun reset() { flash = 0f; msg = "Touch the sensor to unlock"; invalidate() }
    fun unlock(done: () -> Unit) {
        ValueAnimator.ofFloat(0f, 1f).apply { duration = 420; addUpdateListener { flash = it.animatedValue as Float }; start() }
        postDelayed(done, 380)
    }

    private fun pv(x: Float, w: Float): Float {
        val u = x / w * 6.283f
        return (Math.sin((u * 1.3 + t * 0.35).toDouble()) * 0.45 + Math.sin((u * 3.1 - t * 0.6).toDouble()) * 0.18 + Math.sin((u * 7.7 + t * 1.1).toDouble()) * 0.06).toFloat()
    }

    override fun onDraw(cv: Canvas) {
        val w = width.toFloat(); val h = height.toFloat()
        p.shader = bg; p.style = Paint.Style.FILL; cv.drawRect(0f, 0f, w, h, p); p.shader = null

        // trend panel (lower third)
        val top = h * 0.58f; val bot = h * 0.80f; val mid = (top + bot) / 2; val amp = (bot - top) * 0.32f
        p.style = Paint.Style.STROKE; p.strokeWidth = 1f * dp; p.color = LINE
        for (i in 0..4) { val y = top + (bot - top) * i / 4; cv.drawLine(0f, y, w, y, p) }
        var gx = -((t * 18 * dp) % (48 * dp)); while (gx < w) { cv.drawLine(gx, top, gx, bot, p); gx += 48 * dp }
        // setpoint (dashed amber)
        p.color = AMB; p.alpha = 150; p.strokeWidth = 1.4f * dp; p.pathEffect = DashPathEffect(floatArrayOf(6 * dp, 6 * dp), -(t * 18 * dp) % (12 * dp))
        cv.drawLine(0f, mid - amp * 0.15f, w, mid - amp * 0.15f, p); p.pathEffect = null; p.alpha = 255
        // process value
        path.reset(); var x = 0f; while (x <= w) { val y = mid - pv(x, w) * amp; if (x == 0f) path.moveTo(x, y) else path.lineTo(x, y); x += 3 * dp }
        p.color = PV; p.strokeWidth = 2f * dp; cv.drawPath(path, p)
        // fade edges
        p.style = Paint.Style.FILL
        p.shader = LinearGradient(0f, 0f, w * 0.18f, 0f, BG1, Color.TRANSPARENT, Shader.TileMode.CLAMP); cv.drawRect(0f, top - 2, w * 0.18f, bot + 2, p)
        p.shader = LinearGradient(w * 0.82f, 0f, w, 0f, Color.TRANSPARENT, BG2, Shader.TileMode.CLAMP); cv.drawRect(w * 0.82f, top - 2, w, bot + 2, p); p.shader = null
        txt.color = MUTE; txt.textSize = 11 * dp; txt.textAlign = Paint.Align.LEFT
        cv.drawText("PV", 18 * dp, top - 6 * dp, txt); txt.color = AMB; cv.drawText("SP", 40 * dp, top - 6 * dp, txt); txt.textAlign = Paint.Align.CENTER

        // clock + date
        val now = LocalDateTime.now()
        txt.color = INK; txt.textSize = 64 * dp; txt.typeface = Typeface.create("sans-serif-light", Typeface.NORMAL)
        cv.drawText(now.format(DateTimeFormatter.ofPattern("HH:mm")), w / 2, h * 0.20f, txt)
        txt.typeface = Typeface.create("sans-serif", Typeface.NORMAL); txt.textSize = 15 * dp; txt.color = MUTE
        cv.drawText(now.format(DateTimeFormatter.ofPattern("EEEE d MMMM")), w / 2, h * 0.20f + 28 * dp, txt)

        // app name
        txt.color = INK; txt.textSize = 22 * dp; txt.typeface = Typeface.create("sans-serif-medium", Typeface.NORMAL)
        cv.drawText("Control & Safety Toolkit", w / 2, h * 0.40f, txt)
        txt.typeface = Typeface.create("sans-serif", Typeface.NORMAL); txt.textSize = 14 * dp; txt.color = MUTE
        cv.drawText("Instrumentation · Control · Safety", w / 2, h * 0.40f + 24 * dp, txt)

        // fingerprint button — ghost flicker (irregular fade in/out, slight float), or the calm static ring when switched off
        val ghost = ghostOn
        val g1 = if (ghost) gh(t, 0f) else 1f
        val g2 = if (ghost) gh(t, 1.7f) else 1f
        val cx = w / 2; val cy = h * 0.885f - (if (ghost) (Math.sin((t * 1.4).toDouble()).toFloat() * 3 * dp) else 0f); val r = 30 * dp
        p.style = Paint.Style.STROKE; p.strokeCap = Paint.Cap.ROUND
        if (ghost) {
            p.color = 0xFF9FD8FF.toInt()
            p.alpha = (255 * .06f * g2).toInt(); p.strokeWidth = 14 * dp; cv.drawCircle(cx, cy, r + 14 * dp, p)
            p.alpha = (255 * .13f * g2).toInt(); p.strokeWidth = 7 * dp; cv.drawCircle(cx, cy, r + 9 * dp, p)
        } else {
            val breathe = (Math.sin((t * 1.6).toDouble()).toFloat() + 1) / 2
            p.color = INK; p.alpha = (40 + 60 * breathe).toInt(); p.strokeWidth = 1.2f * dp; cv.drawCircle(cx, cy, r + (6 + 6 * breathe) * dp, p)
        }
        p.alpha = (255 * g1).toInt(); p.strokeWidth = 1.5f * dp; p.color = if (ghost) 0xFFCFEAFF.toInt() else 0xFF3A4148.toInt(); cv.drawCircle(cx, cy, r, p)
        if (flash > 0) { p.style = Paint.Style.FILL; p.color = INK; p.alpha = (255 * flash).toInt(); cv.drawCircle(cx, cy, r * (0.6f + 0.4f * flash), p); p.alpha = 255; p.style = Paint.Style.STROKE }
        p.color = if (flash > .5f) BG1 else INK; p.alpha = if (flash > 0) 255 else (255 * g1).toInt(); p.strokeWidth = 1.6f * dp; p.strokeCap = Paint.Cap.ROUND
        for (i in 0..3) { val rr = (5 + i * 4.5f) * dp; val o = RectF(cx - rr, cy - rr, cx + rr, cy + rr); cv.drawArc(o, 200f - i * 6, 140f + i * 12, false, p); if (i > 0) cv.drawArc(o, 20f + i * 4, 70f - i * 6, false, p) }
        p.alpha = 255
        txt.color = MUTE; txt.textSize = 13.5f * dp
        cv.drawText(msg, cx, cy + r + 30 * dp, txt)
    }
}
