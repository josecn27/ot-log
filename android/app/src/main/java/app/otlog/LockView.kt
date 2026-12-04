package app.otlog

import android.animation.ValueAnimator
import android.content.Context
import android.graphics.*
import android.view.View
import android.view.animation.LinearInterpolator
import java.time.LocalDateTime
import java.time.format.DateTimeFormatter
import kotlin.math.*
import kotlin.random.Random

/** Neon circuit-board lock screen: a few ICs with glowing traces, light pulses running along them,
 *  and a neon fingerprint with a scan line. Static board is baked once into a bitmap. */
class LockView(c: Context) : View(c) {
    var msg = "Touch the sensor to unlock"
    private val dp = resources.displayMetrics.density
    private var t = 0f
    private var board: Bitmap? = null
    private var fpGlow: Bitmap? = null
    private val dot: Bitmap = makeDot((22 * dp).toInt())
    private val traces = mutableListOf<FloatArray>()      // polylines x0,y0,x1,y1…
    private val lens = mutableListOf<Float>()
    private class Pulse(var tr: Int, var pos: Float, var speed: Float, var col: Int)
    private val pulses = mutableListOf<Pulse>()
    private var flash = 0f
    private var cx = 0f; private var cy = 0f; private var fr = 0f
    private val p = Paint(Paint.ANTI_ALIAS_FLAG)
    private val txt = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.WHITE; textAlign = Paint.Align.CENTER }
    private val CY = 0xFF3CF2FF.toInt(); private val MG = 0xFFFF4FD8.toInt(); private val GR = 0xFF5DF2A0.toInt()
    private val anim = ValueAnimator.ofFloat(0f, 100000f).apply {
        duration = 100_000_000; interpolator = LinearInterpolator(); repeatCount = ValueAnimator.INFINITE
        addUpdateListener { t = (it.animatedValue as Float) / 1000f * 1000f / 1000f; invalidate() }
    }
    private var last = 0L

    override fun onAttachedToWindow() { super.onAttachedToWindow(); anim.start() }
    override fun onDetachedFromWindow() { anim.cancel(); super.onDetachedFromWindow() }

    fun reset() { flash = 0f; msg = "Touch the sensor to unlock"; invalidate() }
    fun unlock(done: () -> Unit) {
        ValueAnimator.ofFloat(0f, 1f, 0.6f).apply { duration = 520; addUpdateListener { flash = it.animatedValue as Float } ; start() }
        postDelayed(done, 420)
    }

    private fun makeDot(s: Int): Bitmap {
        val b = Bitmap.createBitmap(s, s, Bitmap.Config.ARGB_8888); val c = Canvas(b); val r = s / 2f
        c.drawCircle(r, r, r, Paint(Paint.ANTI_ALIAS_FLAG).apply { shader = RadialGradient(r, r, r, intArrayOf(0xFFFFFFFF.toInt(), 0xCC3CF2FF.toInt(), 0x003CF2FF), floatArrayOf(0f, .25f, 1f), Shader.TileMode.CLAMP) })
        return b
    }

    override fun onSizeChanged(w: Int, h: Int, ow: Int, oh: Int) {
        if (w == 0 || h == 0) return
        cx = w / 2f; cy = h * 0.6f; fr = 54 * dp
        build(w, h)
    }

    /* ---------- bake the board ---------- */
    private fun build(w: Int, h: Int) {
        val rnd = Random(7)
        traces.clear(); lens.clear(); pulses.clear()
        val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888); val c = Canvas(bmp)
        c.drawColor(0xFF02060F.toInt())
        // fine board texture
        val g = Paint().apply { color = 0x10FFFFFF }
        var yy = 0f; while (yy < h) { var xx = 0f; while (xx < w) { c.drawPoint(xx, yy, g); xx += 14 * dp }; yy += 14 * dp }
        // chips: (centre x, centre y, width, height, label)
        data class Chip(val x: Float, val y: Float, val w: Float, val h: Float, val l: String)
        val chips = listOf(
            Chip(w * .20f, h * .40f, 78 * dp, 78 * dp, "SIS"),
            Chip(w * .80f, h * .36f, 64 * dp, 30 * dp, "DCS"),
            Chip(w * .80f, h * .82f, 70 * dp, 70 * dp, "CCS"),
            Chip(w * .18f, h * .86f, 60 * dp, 26 * dp, "IH")
        )
        fun addTrace(pts: List<PointF>) {
            val a = FloatArray(pts.size * 2); var L = 0f
            pts.forEachIndexed { i, q -> a[i * 2] = q.x; a[i * 2 + 1] = q.y; if (i > 0) L += hypot(q.x - pts[i - 1].x, q.y - pts[i - 1].y) }
            traces.add(a); lens.add(L)
        }
        // traces from chip pins
        for (ch in chips) {
            val pins = if (ch.w > 66 * dp) 6 else 4
            for (side in 0..3) {
                val n = if (side % 2 == 0) pins else if (ch.h > 40 * dp) pins else 0
                for (k in 0 until n) {
                    if (rnd.nextFloat() < .25f) continue
                    val f = (k + 1f) / (n + 1f)
                    val sx: Float; val sy: Float; val dx: Float; val dy: Float
                    when (side) {
                        0 -> { sx = ch.x - ch.w / 2 + ch.w * f; sy = ch.y - ch.h / 2; dx = 0f; dy = -1f }
                        1 -> { sx = ch.x + ch.w / 2; sy = ch.y - ch.h / 2 + ch.h * f; dx = 1f; dy = 0f }
                        2 -> { sx = ch.x - ch.w / 2 + ch.w * f; sy = ch.y + ch.h / 2; dx = 0f; dy = 1f }
                        else -> { sx = ch.x - ch.w / 2; sy = ch.y - ch.h / 2 + ch.h * f; dx = -1f; dy = 0f }
                    }
                    val pts = mutableListOf(PointF(sx, sy))
                    val l1 = (14 + rnd.nextInt(40)) * dp
                    var x = sx + dx * l1; var y = sy + dy * l1; pts.add(PointF(x, y))
                    // 45° bend then long run
                    val bend = (if (rnd.nextBoolean()) 1 else -1) * (10 + rnd.nextInt(30)) * dp
                    if (dx != 0f) { x += dx * abs(bend); y += bend } else { x += bend; y += dy * abs(bend) }
                    pts.add(PointF(x, y))
                    val l2 = (40 + rnd.nextInt(160)) * dp
                    x += dx * l2; y += dy * l2
                    // keep traces away from the fingerprint and the clock
                    if (hypot(x - cx, y - cy) < fr + 26 * dp || (abs(x - w / 2f) < 110 * dp && y < h * .27f)) { x -= dx * l2 * .6f; y -= dy * l2 * .6f }
                    pts.add(PointF(x.coerceIn(-10f, w + 10f), y.coerceIn(-10f, h + 10f)))
                    addTrace(pts)
                }
            }
        }
        // a few traces feeding the fingerprint ring
        for (k in 0 until 8) {
            val a = (k / 8f) * 2 * PI.toFloat() + .2f
            val ex = cx + cos(a) * (fr + 8 * dp); val ey = cy + sin(a) * (fr + 8 * dp)
            val mx = cx + cos(a) * (fr + 40 * dp); val my = cy + sin(a) * (fr + 40 * dp)
            val ox = if (cos(a) > 0) w + 10f else -10f
            addTrace(listOf(PointF(ex, ey), PointF(mx, my), PointF(mx + (ox - mx) * .35f, my), PointF(ox, my + (if (sin(a) > 0) 30 else -30) * dp)))
        }
        // draw traces: glow layer + core
        val glow = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE; strokeWidth = 4 * dp; color = 0x553CF2FF; maskFilter = BlurMaskFilter(5 * dp, BlurMaskFilter.Blur.NORMAL); strokeJoin = Paint.Join.ROUND; strokeCap = Paint.Cap.ROUND }
        val core = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE; strokeWidth = 1.4f * dp; color = 0xFF1FA9C4.toInt(); strokeJoin = Paint.Join.ROUND; strokeCap = Paint.Cap.ROUND }
        val via = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE; strokeWidth = 1.5f * dp; color = 0xFF3CF2FF.toInt() }
        val viaG = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = 0x663CF2FF; maskFilter = BlurMaskFilter(4 * dp, BlurMaskFilter.Blur.NORMAL) }
        for (tr in traces) {
            val path = Path(); path.moveTo(tr[0], tr[1]); var i = 2; while (i < tr.size) { path.lineTo(tr[i], tr[i + 1]); i += 2 }
            c.drawPath(path, glow); c.drawPath(path, core)
            val ex = tr[tr.size - 2]; val ey = tr[tr.size - 1]
            if (ex > 0 && ex < w && ey > 0 && ey < h) { c.drawCircle(ex, ey, 4 * dp, viaG); c.drawCircle(ex, ey, 3 * dp, via) }
        }
        // chips
        val body = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = 0xFF0A1222.toInt() }
        val edgeG = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE; strokeWidth = 5 * dp; maskFilter = BlurMaskFilter(7 * dp, BlurMaskFilter.Blur.NORMAL) }
        val edge = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE; strokeWidth = 1.6f * dp }
        val pin = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = 0xFF9FB6CC.toInt() }
        val lab = Paint(Paint.ANTI_ALIAS_FLAG).apply { textAlign = Paint.Align.CENTER; typeface = Typeface.create("monospace", Typeface.BOLD); textSize = 11 * dp }
        chips.forEachIndexed { i, ch ->
            val col = if (i % 2 == 0) MG else CY
            val r = RectF(ch.x - ch.w / 2, ch.y - ch.h / 2, ch.x + ch.w / 2, ch.y + ch.h / 2)
            // pins
            val pins = if (ch.w > 66 * dp) 6 else 4
            for (k in 0 until pins) {
                val f = (k + 1f) / (pins + 1f); val px = r.left + r.width() * f
                c.drawRect(px - 2 * dp, r.top - 6 * dp, px + 2 * dp, r.top, pin); c.drawRect(px - 2 * dp, r.bottom, px + 2 * dp, r.bottom + 6 * dp, pin)
                if (ch.h > 40 * dp) { val py = r.top + r.height() * f; c.drawRect(r.left - 6 * dp, py - 2 * dp, r.left, py + 2 * dp, pin); c.drawRect(r.right, py - 2 * dp, r.right + 6 * dp, py + 2 * dp, pin) }
            }
            edgeG.color = (col and 0x00FFFFFF) or 0x88000000.toInt()
            c.drawRoundRect(r, 6 * dp, 6 * dp, edgeG); c.drawRoundRect(r, 6 * dp, 6 * dp, body)
            edge.color = col; c.drawRoundRect(r, 6 * dp, 6 * dp, edge)
            c.drawCircle(r.left + 8 * dp, r.top + 8 * dp, 2.2f * dp, Paint(Paint.ANTI_ALIAS_FLAG).apply { color = 0x66FFFFFF })
            lab.color = col; c.drawText(ch.l, ch.x, ch.y + 4 * dp, lab)
        }
        board = bmp
        // fingerprint glow bitmap
        val s = (fr * 2.6f).toInt(); val fb = Bitmap.createBitmap(s, s, Bitmap.Config.ARGB_8888); val fc = Canvas(fb)
        val fpG = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE; strokeWidth = 5 * dp; color = 0x993CF2FF.toInt(); strokeCap = Paint.Cap.ROUND; maskFilter = BlurMaskFilter(6 * dp, BlurMaskFilter.Blur.NORMAL) }
        val fpC = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE; strokeWidth = 2.2f * dp; color = 0xFFCFFBFF.toInt(); strokeCap = Paint.Cap.ROUND }
        val path = fingerprint(s / 2f, s / 2f, fr * .78f)
        fc.drawPath(path, fpG); fc.drawPath(path, fpC)
        fpGlow = fb
        // pulses
        val cols = intArrayOf(CY, CY, MG, GR)
        repeat(16) { pulses.add(Pulse(rnd.nextInt(traces.size), rnd.nextFloat(), (.12f + rnd.nextFloat() * .25f), cols[it % cols.size])) }
    }

    private fun fingerprint(x: Float, y: Float, r: Float): Path {
        val p = Path()
        // nested arcs with small gaps — classic fingerprint mark
        for (i in 1..6) {
            val rr = r * i / 6f
            val top = RectF(x - rr * .78f, y - rr, x + rr * .78f, y + rr)
            val gap = 18f + i * 6f
            p.addArc(top, 200f + (i % 2) * 8f, 140f - gap / 3)
            p.addArc(top, 350f, 60f + i * 4)
            if (i > 2) p.addArc(top, 100f + i * 5, 70f)
        }
        p.moveTo(x, y - r * .1f); p.lineTo(x, y + r * .35f)
        return p
    }

    override fun onDraw(cv: Canvas) {
        val w = width.toFloat(); val h = height.toFloat()
        val now = System.nanoTime(); val dt = if (last == 0L) 0.016f else ((now - last) / 1e9f).coerceAtMost(.05f); last = now
        val tt = now / 1e9f
        board?.let { cv.drawBitmap(it, 0f, 0f, null) } ?: cv.drawColor(0xFF02060F.toInt())
        // pulses running along traces
        val dp2 = dot.width / 2f
        for (pu in pulses) {
            val tr = traces.getOrNull(pu.tr) ?: continue; val L = lens[pu.tr]; if (L <= 0) continue
            pu.pos += pu.speed * dt * (180 * dp) / L
            if (pu.pos > 1f) { pu.pos = 0f; pu.tr = Random.nextInt(traces.size) }
            var d = pu.pos * L; var i = 0
            while (i + 3 < tr.size) {
                val sl = hypot(tr[i + 2] - tr[i], tr[i + 3] - tr[i + 1])
                if (d <= sl) {
                    val f = if (sl > 0) d / sl else 0f; val x = tr[i] + (tr[i + 2] - tr[i]) * f; val y = tr[i + 1] + (tr[i + 3] - tr[i + 1]) * f
                    p.colorFilter = PorterDuffColorFilter(pu.col, PorterDuff.Mode.MULTIPLY); p.alpha = 255
                    cv.drawBitmap(dot, x - dp2, y - dp2, p); p.colorFilter = null
                    break
                }
                d -= sl; i += 2
            }
        }
        // flash on unlock
        if (flash > 0f) { p.color = 0xFF3CF2FF.toInt(); p.alpha = (flash * 90).toInt(); cv.drawRect(0f, 0f, w, h, p); p.alpha = 255 }
        // clock
        val nowT = LocalDateTime.now()
        txt.textSize = 64 * dp; txt.typeface = Typeface.create("sans-serif-thin", Typeface.NORMAL); txt.alpha = 255
        txt.setShadowLayer(14 * dp, 0f, 0f, 0xAA3CF2FF.toInt())
        cv.drawText(nowT.format(DateTimeFormatter.ofPattern("HH:mm")), w / 2, h * .17f, txt)
        txt.textSize = 16 * dp; txt.typeface = Typeface.DEFAULT; txt.alpha = 210
        cv.drawText(nowT.format(DateTimeFormatter.ofPattern("EEEE, d MMMM")), w / 2, h * .17f + 28 * dp, txt)
        txt.clearShadowLayer()
        // fingerprint: rings, glow, scan line
        for (i in 0..2) {
            val ph = ((tt * .55f + i / 3f) % 1f)
            p.style = Paint.Style.STROKE; p.strokeWidth = 2 * dp; p.color = CY; p.alpha = ((1 - ph) * 150).toInt()
            cv.drawCircle(cx, cy, fr + ph * 60 * dp, p)
        }
        p.style = Paint.Style.FILL; p.alpha = 255
        p.shader = RadialGradient(cx, cy, fr, 0x6614C8FF, 0x0814C8FF, Shader.TileMode.CLAMP); cv.drawCircle(cx, cy, fr, p); p.shader = null
        p.style = Paint.Style.STROKE; p.strokeWidth = 2 * dp; p.color = CY; p.alpha = 220; cv.drawCircle(cx, cy, fr, p); p.style = Paint.Style.FILL; p.alpha = 255
        fpGlow?.let { b ->
            val breath = .75f + .25f * sin(tt * 2.2f)
            p.alpha = (255 * (breath + flash).coerceAtMost(1f)).toInt()
            cv.drawBitmap(b, cx - b.width / 2f, cy - b.height / 2f, p); p.alpha = 255
            // scan line
            val sy = cy - fr * .8f + ((tt * .7f) % 1f) * fr * 1.6f
            cv.save(); cv.clipPath(Path().apply { addCircle(cx, cy, fr * .92f, Path.Direction.CW) })
            p.shader = LinearGradient(0f, sy - 14 * dp, 0f, sy + 2 * dp, intArrayOf(0x003CF2FF, 0x993CF2FF.toInt(), 0xFFE8FDFF.toInt()), floatArrayOf(0f, .8f, 1f), Shader.TileMode.CLAMP)
            cv.drawRect(cx - fr, sy - 14 * dp, cx + fr, sy + 2 * dp, p); p.shader = null
            cv.restore()
        }
        txt.alpha = 255; txt.textSize = 21 * dp; txt.typeface = Typeface.create("sans-serif-medium", Typeface.NORMAL)
        txt.letterSpacing = 0.18f
        txt.setShadowLayer(10 * dp, 0f, 0f, 0x993CF2FF.toInt())
        cv.drawText("INTERLOCK HOLMES", w / 2, cy + fr + 46 * dp, txt); txt.clearShadowLayer(); txt.letterSpacing = 0f
        txt.textSize = 13 * dp; txt.alpha = 230; txt.typeface = Typeface.create("serif", Typeface.ITALIC); txt.color = 0xFF3CF2FF.toInt()
        cv.drawText("No Trip Today", w / 2, cy + fr + 66 * dp, txt); txt.color = Color.WHITE
        txt.textSize = 15 * dp; txt.alpha = 200; txt.typeface = Typeface.DEFAULT
        cv.drawText(msg, w / 2, cy + fr + 94 * dp, txt)
        txt.textSize = 12 * dp; txt.alpha = 130
        cv.drawText("Encrypted · stays on this phone", w / 2, h - 30 * dp, txt)
    }
}
