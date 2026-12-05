/* Control & Safety Toolkit — home themes.
   'elec'  : Electronic (default) — glowing circuit board, IC chips, sparkling dust
   'petro' : Petrochemical — night plant scene with flare, pipe racks, prilling tower, sparkles
   'hud'   : JARVIS HUD (t4.js)
   'classic': OT calendar first
   OT is just one module (chip) on the home screen. */
(() => {
const AN = window.Android || null;
const T = window.otTools, X = window.otT3; if (!T || !X) return;
const O = () => window.OT || {}, S = () => O().S || {};
const $q = (s, r = document) => r.querySelector(s);
const h = T.h, en = () => S().lang !== 'ml', pad = n => String(n).padStart(2, '0');
const save = () => { try { O().saveLocal() } catch (e) {} };
const toast = m => { try { O().toast(m) } catch (e) {} };
try {

const MODS = [
 {k: 'oncall', ic: '📞', ml: 'പുതിയ കോൾ', en: 'New call', pn: 'CALL-01', tag: 'XA-101', a: '#ffb347'},
 {k: 'diary', ic: '🎙️', ml: 'ഡയറി', en: 'Diary', pn: 'MEM-02', tag: 'MEM-102', a: '#3cf2ff'},
 {k: 'ot', ic: '⏱', ml: 'OT ലോഗ്', en: 'OT log', pn: 'OT-03', tag: 'OT-103', a: '#5df2a0'},
 {k: 'plant', ic: '🏭', ml: 'പ്ലാന്റ് പ്രോസസ്', en: 'Plant process', pn: 'PLT-04', tag: 'PFD-104', a: '#ff9ef0'},
 {k: 'procs', ic: '🪜', ml: 'പ്രൊസീജർ', en: 'Procedures', pn: 'PRC-05', tag: 'SOP-105', a: '#3cf2ff'},
 {k: 'docs', ic: '📄', ml: 'മാനുവലുകൾ', en: 'Manuals', pn: 'DOC-06', tag: 'DOC-106', a: '#9fb8ff'},
 {k: 'logic', ic: '≥1', ml: 'ലോജിക്', en: 'Logic', pn: 'LGC-07', tag: 'ESD-107', a: '#ff4fd8'},
 {k: 'hb', ic: '📘', ml: 'ഹാൻഡ്ബുക്ക്', en: 'Handbook', pn: 'HB-08', tag: 'HB-108', a: '#ffd166'},
 {k: 'cases', ic: '🗂', ml: 'കേസുകൾ', en: 'Cases', pn: 'CAS-09', tag: 'CAS-109', a: '#5df2a0'},
 {k: 'more', ic: '⊞', ml: 'കൂടുതൽ', en: 'More', pn: 'SYS-10', tag: 'SYS-110', a: '#8fa3c6'},
 {k: 'set', ic: '⚙', ml: 'സെറ്റിംഗ്സ്', en: 'Settings', pn: 'CFG-11', tag: 'CFG-111', a: '#8fa3c6'},
 {k: 'test', ic: '✓', ml: 'ടെസ്റ്റ്', en: 'Test mode', pn: 'TST-12', tag: 'TST-112', a: '#8fa3c6'}];

const css = document.createElement('style');
css.textContent = `
#h5{position:fixed;inset:0;z-index:64;background:#01040b;color:#e6eefb;font:15px/1.35 system-ui,sans-serif;overflow:hidden}
#h5 canvas{position:absolute;inset:0;width:100%;height:100%}
#h5 .w{position:relative;height:100%;display:flex;flex-direction:column;padding:calc(10px + var(--sat,env(safe-area-inset-top))) 12px calc(12px + var(--sab,env(safe-area-inset-bottom)));overflow-y:auto}
#h5 .top{display:flex;align-items:center;gap:8px}
#h5 .clk{font-size:12px;color:#8fa3c6;line-height:1.2}#h5 .clk b{font-size:22px;color:#e6eefb;font-weight:600}
#h5 .sp{flex:1}
#h5 .ib{background:rgba(10,30,60,.7);border:1px solid #1d4c66;color:#e6eefb;border-radius:999px;width:40px;height:40px;font-size:17px}
#h5 .ttl{text-align:center;margin:8px 0 6px}
#h5 .ttl b{display:block;letter-spacing:.24em;font-size:17px;text-shadow:0 0 14px rgba(60,242,255,.7)}
#h5 .ttl i{font-family:Georgia,serif;color:#3cf2ff;font-size:12.5px}
#h5 .st{display:flex;gap:6px;justify-content:center;flex-wrap:wrap;margin-bottom:8px}
#h5 .st span{font-size:11.5px;padding:4px 9px;border-radius:999px;background:rgba(8,24,46,.8);border:1px solid #1d4c66;color:#cfe0ff}
#h5 .st span.w{border-color:#ffb347;color:#ffd9a8}
#h5 .cpuw{display:flex;justify-content:center;margin:6px 0 10px}
#h5 .cpu{position:relative;width:132px;height:132px;border-radius:10px;border:1.5px solid #3cf2ff;background:linear-gradient(145deg,#0d1b30,#050b16);box-shadow:0 0 26px rgba(60,242,255,.45),inset 0 0 18px rgba(60,242,255,.25);color:#e8fdff;display:grid;place-items:center;-webkit-tap-highlight-color:transparent}
#h5 .cpu::before,#h5 .cpu::after{content:'';position:absolute;top:14px;bottom:14px;width:7px;background:repeating-linear-gradient(#a8bfd0 0 3px,transparent 3px 9px)}
#h5 .cpu::before{left:-8px}#h5 .cpu::after{right:-8px}
#h5 .cpu .pt,#h5 .cpu .pb{position:absolute;left:14px;right:14px;height:7px;background:repeating-linear-gradient(90deg,#a8bfd0 0 3px,transparent 3px 9px)}
#h5 .cpu .pt{top:-8px}#h5 .cpu .pb{bottom:-8px}
#h5 .cpu small{position:absolute;top:8px;left:10px;font:9px monospace;color:#6fd6e8}
#h5 .cpu em{font-style:normal;font:700 13px/1.2 system-ui;letter-spacing:.18em}
#h5 .cpu .mic{font-size:28px;filter:drop-shadow(0 0 6px #3cf2ff)}
#h5 .cpu.on{border-color:#ff4fd8;box-shadow:0 0 42px rgba(255,79,216,.75),inset 0 0 22px rgba(255,79,216,.4);animation:h5p 1.1s infinite}
@keyframes h5p{50%{transform:scale(1.04)}}
#h5 .say{min-height:20px;text-align:center;font-size:13px;color:#cfe9ff;margin:0 4px 10px}
#h5 .g{display:grid;grid-template-columns:repeat(3,1fr);gap:14px 18px;padding:0 9px}
#h5 .ch{position:relative;min-height:74px;border-radius:6px;border:1px solid color-mix(in srgb,var(--a) 55%,transparent);background:linear-gradient(160deg,#0b1526,#050a14);box-shadow:0 0 12px color-mix(in srgb,var(--a) 28%,transparent),inset 0 0 10px color-mix(in srgb,var(--a) 14%,transparent);color:#e6eefb;padding:16px 4px 6px;text-align:center;-webkit-tap-highlight-color:transparent}
#h5 .ch::before,#h5 .ch::after{content:'';position:absolute;top:10px;bottom:10px;width:6px;background:repeating-linear-gradient(#97adbd 0 2px,transparent 2px 7px)}
#h5 .ch::before{left:-7px}#h5 .ch::after{right:-7px}
#h5 .ch .nt{position:absolute;top:5px;left:6px;width:6px;height:6px;border-radius:50%;background:#1d2d44;box-shadow:inset 0 0 2px #000}
#h5 .ch .pn{position:absolute;top:3px;right:6px;font:8.5px monospace;color:color-mix(in srgb,var(--a) 80%,#fff)}
#h5 .ch .ic{display:block;font-size:20px;line-height:1.1;margin-bottom:3px;color:var(--a);font-weight:700}
#h5 .ch b{font-size:12.5px;font-weight:600}
#h5 .ch:active{transform:scale(.96);box-shadow:0 0 22px var(--a)}
#h5 .ch .led{display:none}
/* petrochemical */
#h5.petro .ttl b{text-shadow:0 0 14px rgba(255,154,60,.75)}#h5.petro .ttl i{color:#ffb347}
#h5.petro .scene{flex:0 0 auto;height:38vh;min-height:220px;position:relative}
#h5.petro .cpuw{position:absolute;left:50%;bottom:6px;transform:translateX(-50%);margin:0}
#h5.petro .cpu{width:78px;height:78px;border-radius:50%;border-color:#ffb347;box-shadow:0 0 26px rgba(255,154,60,.6),inset 0 0 16px rgba(255,154,60,.3);background:radial-gradient(circle,#3a1f0a,#0b0603 75%)}
#h5.petro .cpu::before,#h5.petro .cpu::after,#h5.petro .cpu .pt,#h5.petro .cpu .pb,#h5.petro .cpu small{display:none}
#h5.petro .cpu em{font-size:9px;letter-spacing:.12em}#h5.petro .cpu .mic{font-size:22px;filter:drop-shadow(0 0 6px #ffb347)}
#h5.petro .g{gap:8px;padding:0}
#h5.petro .ch{border-radius:8px;border-color:rgba(255,154,60,.35);background:linear-gradient(180deg,rgba(26,18,12,.92),rgba(10,8,8,.92));box-shadow:0 0 10px rgba(255,154,60,.15);padding:18px 4px 7px}
#h5.petro .ch::before,#h5.petro .ch::after,#h5.petro .ch .nt{display:none}
#h5.petro .ch .pn{left:8px;right:auto;color:#ffb347;font-size:9px}
#h5.petro .ch .led{display:block;position:absolute;top:6px;right:8px;width:7px;height:7px;border-radius:50%;background:#5df2a0;box-shadow:0 0 6px #5df2a0}
#h5:not(.petro) .scene{display:contents}
body.h5-on .tfab,body.h5-on #hHome{display:none!important}`;
document.head.appendChild(css);

const home = document.createElement('div'); home.id = 'h5'; home.hidden = true;
home.innerHTML = `<canvas></canvas><div class="w">
 <div class="top"><div class="clk" id="h5c"></div><div class="sp"></div><button class="ib" id="h5m" aria-label="Assistant voice"></button><button class="ib" id="h5t" aria-label="Theme">🎨</button></div>
 <div class="ttl"><b>INTERLOCK HOLMES</b><i>Instrumentation · Control · Safety</i></div>
 <div class="st" id="h5s"></div>
 <div class="scene"><div class="cpuw"><button class="cpu" id="h5cpu" aria-label="Talk to Assistant"><span class="pt"></span><span class="pb"></span><small>IH-5000</small><div style="text-align:center"><div class="mic">🎙</div><em>HOLMES</em></div></button></div></div>
 <div class="say" id="h5say"></div>
 <div class="g" id="h5g"></div></div>`;
document.body.appendChild(home);

function chips() {
  $q('#h5g', home).innerHTML = MODS.map(m => `<button class="ch" data-k="${m.k}" style="--a:${m.a}"><span class="nt"></span><span class="pn">${petro() ? m.tag : m.pn}</span><span class="led"></span><span class="ic">${m.ic}</span><b>${h(en() ? m.en : m.ml)}</b></button>`).join('');
}
const style = () => S().homeStyle || 'p';
const AB = () => style() === 'a' || style() === 'b' || style() === 'p';
const petro = () => style() === 'petro';
function status() {
  try { return window.otHolmesStatus() } catch (e) { return {open: [], onc: false, ring: '—', work: false, ot: 0} }
}
function refresh() {
  const d = new Date(), E = en(), st = status();
  $q('#h5c', home).innerHTML = `<b>${pad(d.getHours())}:${pad(d.getMinutes())}</b><br>${d.toLocaleDateString('en-GB', {weekday: 'short', day: 'numeric', month: 'short'})}`;
  const ring = ({silent: E ? 'Silent' : 'സൈലന്റ്', vibrate: E ? 'Vibrate' : 'വൈബ്രേറ്റ്', normal: E ? 'Ringing' : 'റിങ്'})[st.ring] || '—';
  $q('#h5s', home).innerHTML = `<span class="${st.onc ? 'w' : ''}">📞 ${st.onc ? (E ? 'On-call tonight' : 'ഇന്ന് On-call') : (E ? 'No on-call' : 'On-call ഇല്ല')}</span><span class="${st.open.length ? 'w' : ''}">📌 ${st.open.length} ${E ? 'tasks' : 'ജോലികൾ'}</span><span>⏱ OT ${st.ot} h</span><span>📳 ${ring}${st.work ? (E ? ' · duty' : ' · ഡ്യൂട്ടി') : ''}</span>`;
  $q('#h5m', home).textContent = S().holmesVoice !== false ? '🔊' : '🔇';
  if (!sayEl.dataset.busy) sayEl.textContent = (() => { try { return window.otHolmesGreeting(st) } catch (e) { return '' } })();
}
const sayEl = $q('#h5say', home);
window.otHolmesSayHook = t => { sayEl.dataset.busy = '1'; sayEl.textContent = t; clearTimeout(sayEl._t); sayEl._t = setTimeout(() => { delete sayEl.dataset.busy; if (!home.hidden) refresh() }, 12000) };
window.otHolmesListening = on => $q('#h5cpu', home).classList.toggle('on', on);

/* ---------------- canvas ---------------- */
const cv = home.querySelector('canvas'), g = cv.getContext('2d');
let W = 0, H = 0, dpr = 1, raf = 0, last = 0, dust = [], traces = [], pulses = [], bgc = null, scene = null, embers = [], steam = [], lights = [];
const rnd = (a, b) => a + Math.random() * (b - a);
const dot = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); const gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.25, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32); return c })();
const tint = {}; function tinted(col) { if (tint[col]) return tint[col]; const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); x.drawImage(dot, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, 32, 32); x.globalCompositeOperation = 'lighter'; x.globalAlpha = .6; x.drawImage(dot, 8, 8, 16, 16); return tint[col] = c }

function layout() {
  dpr = Math.min(1.5, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr;
  const P = petro();
  const cols = P ? ['#ffd166', '#ffb347', '#ffffff', '#ff9a3c'] : ['#3cf2ff', '#ffd166', '#ff4fd8', '#ffffff', '#5df2a0'];
  dust = Array.from({length: P ? 90 : 130}, () => ({x: rnd(0, W), y: rnd(0, H), r: rnd(.6, 2.2), vy: rnd(-.25, -.05), vx: rnd(-.08, .08), ph: rnd(0, 6.3), sp: rnd(.8, 2.5), c: cols[Math.floor(Math.random() * cols.length)], big: Math.random() < .06}));
  if (P) buildScene(); else buildBoard();
}
/* electronic board: background vias + traces from chips to the CPU */
function buildBoard() {
  bgc = document.createElement('canvas'); bgc.width = W * dpr; bgc.height = H * dpr; const b = bgc.getContext('2d'); b.scale(dpr, dpr);
  const gr = b.createRadialGradient(W / 2, H * .35, 20, W / 2, H * .35, H * .9); gr.addColorStop(0, '#071a2c'); gr.addColorStop(1, '#01040b'); b.fillStyle = gr; b.fillRect(0, 0, W, H);
  b.fillStyle = 'rgba(120,200,255,.06)'; for (let y = 8; y < H; y += 18) for (let x = 8; x < W; x += 18) b.fillRect(x, y, 1, 1);
  // random decorative traces
  b.strokeStyle = 'rgba(31,169,196,.16)'; b.lineWidth = 1;
  for (let i = 0; i < 26; i++) { let x = rnd(0, W), y = rnd(0, H); b.beginPath(); b.moveTo(x, y); for (let k = 0; k < 3; k++) { if (k % 2) y += rnd(-60, 60); else x += rnd(-80, 80); b.lineTo(x, y) } b.stroke(); b.beginPath(); b.arc(x, y, 2, 0, 7); b.stroke() }
  // real traces: chip → CPU
  traces = [];
  const cpu = $q('#h5cpu', home).getBoundingClientRect(); const chs = [...home.querySelectorAll('.ch')]; if (!chs.length || !cpu.width) return;
  const gl = chs[0].getBoundingClientRect(), gr2 = chs[1] ? chs[1].getBoundingClientRect() : gl, gr3 = chs[2] ? chs[2].getBoundingClientRect() : gl;
  const gaps = [gl.left - 4, (gl.right + gr2.left) / 2, (gr2.right + gr3.left) / 2, gr3.right + 4];
  const busY = cpu.bottom + 10;
  chs.forEach((c, i) => { const r = c.getBoundingClientRect(), col = i % 3, row = Math.floor(i / 3), side = col === 2 ? 1 : 0; // exit side
    const gx = gaps[col + side] + (side ? 1 : -1) * (row - 1.5) * 2.2, sy = r.top + r.height / 2 + (col === 1 ? -6 : 0);
    const ex = side ? r.right + 7 : r.left - 7, by = busY + 3 + (i % 6) * 3.2, px = cpu.left + 18 + (i / (chs.length - 1)) * (cpu.width - 36);
    traces.push({c: MODS[i].a, pts: [[ex, sy], [gx, sy], [gx, by], [px, by], [px, cpu.bottom + 8]]}) });
  b.lineWidth = 1.3; traces.forEach(t => { b.strokeStyle = t.c + '55'; b.beginPath(); b.moveTo(...t.pts[0]); t.pts.slice(1).forEach(p => b.lineTo(...p)); b.stroke(); b.fillStyle = t.c + '88'; b.beginPath(); b.arc(...t.pts[0], 2.2, 0, 7); b.fill() });
  // traces from cpu top to title
  pulses = traces.map((t, i) => ({t: i, p: Math.random(), s: rnd(.15, .35)}));
  traces.forEach(t => { let L = 0; t.seg = []; for (let i = 1; i < t.pts.length; i++) { const l = Math.hypot(t.pts[i][0] - t.pts[i - 1][0], t.pts[i][1] - t.pts[i - 1][1]); t.seg.push(l); L += l } t.L = L });
}
/* petrochemical night scene, static parts baked */
function buildScene() {
  const sc = home.querySelector('.scene').getBoundingClientRect(); const top = sc.top, bot = sc.bottom, ground = bot - 4;
  bgc = document.createElement('canvas'); bgc.width = W * dpr; bgc.height = H * dpr; const b = bgc.getContext('2d'); b.scale(dpr, dpr);
  let gr = b.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#03040c'); gr.addColorStop(ground / H * .55, '#0b0b22'); gr.addColorStop(ground / H, '#3a1b24'); gr.addColorStop(Math.min(1, ground / H + .02), '#120a0a'); gr.addColorStop(1, '#050304'); b.fillStyle = gr; b.fillRect(0, 0, W, H);
  // flare glow on the horizon
  const fx = W * .1, fy = top + (ground - top) * .2;
  gr = b.createRadialGradient(fx, ground, 10, fx, ground, W * .8); gr.addColorStop(0, 'rgba(255,120,40,.28)'); gr.addColorStop(1, 'rgba(255,120,40,0)'); b.fillStyle = gr; b.fillRect(0, 0, W, H);
  const S1 = '#060812', edge = 'rgba(255,170,90,.35)';
  const rect = (x, y, w, hh) => { b.fillStyle = S1; b.fillRect(x, y, w, hh); b.strokeStyle = edge; b.lineWidth = .8; b.strokeRect(x + .5, y + .5, w - 1, hh - 1) };
  // far skyline
  b.fillStyle = '#0a0b18'; for (let x = 0; x < W; x += rnd(14, 30)) { const hh = rnd(8, 30); b.fillRect(x, ground - hh, rnd(10, 26), hh) }
  const Hs = ground - top;
  lights = []; const L = (x, y, red) => lights.push({x, y, red, ph: rnd(0, 6.3)});
  // flare stack
  rect(fx - 3, fy, 6, ground - fy); L(fx, fy + 10, true);
  // reformer box with stacks
  const rx = W * .18, rw = W * .22, rh = Hs * .28; rect(rx, ground - rh, rw, rh); rect(rx + rw * .2, ground - rh - Hs * .25, 7, Hs * .25); rect(rx + rw * .7, ground - rh - Hs * .3, 8, Hs * .3);
  for (let i = 0; i < 6; i++) L(rx + 6 + i * rw / 6, ground - rh + 6);
  // columns
  [[.44, .55, 12], [.5, .7, 16], [.56, .45, 10], [.62, .6, 13]].forEach(([px, ph, w]) => { const x = W * px, hh = Hs * ph; b.fillStyle = S1; b.beginPath(); b.roundRect ? b.roundRect(x, ground - hh, w, hh, w / 2) : b.rect(x, ground - hh, w, hh); b.fill(); b.strokeStyle = edge; b.stroke(); for (let y = ground - hh + 14; y < ground - 6; y += 16) { b.strokeStyle = 'rgba(255,170,90,.25)'; b.beginPath(); b.moveTo(x - 4, y); b.lineTo(x + w + 4, y); b.stroke(); L(x + w + 3, y - 1) } L(x + w / 2, ground - hh - 2, true) });
  // prilling tower (tallest)
  const px = W * .76, pw = W * .09, ph = Hs * .9; rect(px, ground - ph, pw, ph); rect(px + pw * .2, ground - ph - 10, pw * .6, 10); for (let y = ground - ph + 18; y < ground; y += 22) L(px + pw / 2, y); L(px + pw / 2, ground - ph - 12, true);
  // ammonia spheres & tank
  b.fillStyle = S1; b.strokeStyle = edge; [[.9, 14], [.97, 11]].forEach(([q, r]) => { const x = W * q; b.beginPath(); b.arc(x, ground - r - 8, r, 0, 7); b.fill(); b.stroke(); b.fillRect(x - r * .7, ground - 9, 2, 9); b.fillRect(x + r * .7, ground - 9, 2, 9) });
  rect(W * .66, ground - Hs * .13, W * .08, Hs * .13);
  // pipe rack
  const ry = ground - Hs * .1; b.strokeStyle = 'rgba(255,170,90,.3)'; b.lineWidth = 1.2; for (let k = 0; k < 3; k++) { b.beginPath(); b.moveTo(0, ry + k * 4); b.lineTo(W, ry + k * 4); b.stroke() } for (let x = 6; x < W; x += 34) { b.fillStyle = S1; b.fillRect(x, ry, 3, ground - ry) }
  scene = {fx, fy, ry, ground, top, px, pw, ph};
  embers = Array.from({length: 26}, () => ({x: fx, y: fy, vx: rnd(-.3, .3), vy: rnd(-1.2, -.4), l: rnd(0, 1)}));
  steam = Array.from({length: 22}, () => ({x: px + pw / 2 + rnd(-6, 6), y: ground - ph - 12, r: rnd(4, 9), l: rnd(0, 1)}));
  pulses = Array.from({length: 10}, (_, i) => ({k: i % 3, p: Math.random(), s: rnd(.03, .07), c: ['#ffb347', '#3cf2ff', '#5df2a0'][i % 3]}));
}
function frame(ts) {
  raf = requestAnimationFrame(frame); if (ts - last < 33) return; last = ts; const t = ts / 1000;
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); if (bgc) g.drawImage(bgc, 0, 0, W, H);
  g.globalCompositeOperation = 'lighter';
  if (petro() && scene) {
    const {fx, fy, ry} = scene, fl = 1 + .18 * Math.sin(t * 13) + .1 * Math.sin(t * 7.3);
    // flame
    const gr = g.createRadialGradient(fx, fy - 10, 2, fx, fy - 10, 48 * fl); gr.addColorStop(0, 'rgba(255,240,180,.9)'); gr.addColorStop(.25, 'rgba(255,150,50,.55)'); gr.addColorStop(1, 'rgba(255,90,20,0)'); g.fillStyle = gr; g.beginPath(); g.arc(fx, fy - 10, 48 * fl, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,200,120,.9)'; g.beginPath(); g.moveTo(fx - 5, fy); g.quadraticCurveTo(fx - 9 * fl, fy - 18, fx + 2 * Math.sin(t * 9), fy - 30 * fl); g.quadraticCurveTo(fx + 9 * fl, fy - 16, fx + 5, fy); g.fill();
    embers.forEach(e => { e.l += .02; e.x += e.vx; e.y += e.vy; if (e.l > 1) { e.l = 0; e.x = fx; e.y = fy - 18; e.vx = rnd(-.4, .4); e.vy = rnd(-1.3, -.4) } g.globalAlpha = 1 - e.l; g.drawImage(tinted('#ffb347'), e.x - 3, e.y - 3, 6, 6) }); g.globalAlpha = 1;
    // pipe-rack flow
    pulses.forEach(pu => { pu.p = (pu.p + pu.s / 10) % 1; const x = pu.p * W, y = ry + pu.k * 4; g.drawImage(tinted(pu.c), x - 6, y - 6, 12, 12) });
    // lights
    lights.forEach(l => { const a = l.red ? (Math.sin(t * 3 + l.ph) > .3 ? 1 : .15) : .55 + .45 * Math.sin(t * 1.3 + l.ph); g.globalAlpha = a; g.drawImage(tinted(l.red ? '#ff3b3b' : '#ffd38a'), l.x - (l.red ? 5 : 3.5), l.y - (l.red ? 5 : 3.5), l.red ? 10 : 7, l.red ? 10 : 7) }); g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    steam.forEach(s => { s.l += .006; if (s.l > 1) { s.l = 0; s.y = scene.ground - scene.ph - 12; s.x = scene.px + scene.pw / 2 + rnd(-6, 6) } const y = s.y - s.l * 70, x = s.x + s.l * 26 + Math.sin(t + s.r) * 3; g.fillStyle = `rgba(200,200,215,${.12 * (1 - s.l)})`; g.beginPath(); g.arc(x, y, s.r + s.l * 14, 0, 7); g.fill() });
    g.globalCompositeOperation = 'lighter';
  } else {
    pulses.forEach(pu => { const tr = traces[pu.t]; if (!tr) return; pu.p += pu.s / 30; if (pu.p > 1) pu.p = 0; let d = pu.p * tr.L;
      for (let i = 0; i < tr.seg.length; i++) { if (d <= tr.seg[i]) { const f = d / tr.seg[i], a = tr.pts[i], b2 = tr.pts[i + 1]; const x = a[0] + (b2[0] - a[0]) * f, y = a[1] + (b2[1] - a[1]) * f; g.drawImage(tinted(tr.c), x - 7, y - 7, 14, 14); g.drawImage(dot, x - 3, y - 3, 6, 6); break } d -= tr.seg[i] } });
    // CPU halo
    const c = $q('#h5cpu', home).getBoundingClientRect(), cx = c.left + c.width / 2, cy = c.top + c.height / 2;
    for (let i = 0; i < 2; i++) { const ph = (t * .4 + i / 2) % 1; g.strokeStyle = `rgba(60,242,255,${(1 - ph) * .25})`; g.lineWidth = 1.2; g.beginPath(); g.arc(cx, cy, 80 + ph * 70, 0, 7); g.stroke() }
  }
  // sparkling dust
  dust.forEach(p => { p.x += p.vx; p.y += p.vy; if (p.y < -5) { p.y = H + 5; p.x = rnd(0, W) } if (p.x < -5) p.x = W + 5; if (p.x > W + 5) p.x = -5;
    const tw = .35 + .65 * Math.pow(Math.max(0, Math.sin(t * p.sp + p.ph)), 3), s = p.r * 3.2 * (p.big ? 1.6 : 1);
    g.globalAlpha = tw; g.drawImage(tinted(p.c), p.x - s, p.y - s, s * 2, s * 2);
    if (p.big && tw > .85) { g.strokeStyle = p.c; g.globalAlpha = tw * .7; g.lineWidth = .7; g.beginPath(); g.moveTo(p.x - s * 2.2, p.y); g.lineTo(p.x + s * 2.2, p.y); g.moveTo(p.x, p.y - s * 2.2); g.lineTo(p.x, p.y + s * 2.2); g.stroke() } });
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}
function start() { if (!raf) { requestAnimationFrame(() => { layout(); raf = requestAnimationFrame(frame) }) } }
function stop() { cancelAnimationFrame(raf); raf = 0 }
addEventListener('resize', () => { if (raf) layout() });
let scT = 0; home.querySelector('.w').addEventListener('scroll', () => { clearTimeout(scT); scT = setTimeout(() => { if (raf && !petro()) buildBoard() }, 120) }, {passive: true});
document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else if (!home.hidden) start() });

/* ---------------- show / hide ---------------- */
function media(on) { document.querySelectorAll('.vbg').forEach(v => { try { on ? (v.src && v.play().catch(() => {})) : v.pause() } catch (e) {} }) }
function showHome() {
  const st = style(); document.body.classList.toggle('prem', st === 'p');
  if (st === 'hud') { hideHome(); window.otShowHud && otShowHud(); return }
  if (st === 'classic') { hideHome(); return }
  if (st === 'a' || st === 'b' || st === 'p') { home.hidden = true; stop(); window.otHomeAB && otHomeAB.show(st); document.body.classList.add('h5-on'); media(false); return }
  window.otHomeAB && otHomeAB.hide();
  home.classList.toggle('petro', st === 'petro'); chips(); home.hidden = false; document.body.classList.add('h5-on'); media(false); refresh(); stop(); start();
}
function hideHome() { home.hidden = true; window.otHomeAB && otHomeAB.hide(); document.body.classList.remove('h5-on'); stop() }
function homeBtnVis() { const b = document.getElementById('hHome'); if (b) { b.hidden = style() === 'classic'; b.textContent = '⌂ Home' } }
window.otGoHome = () => { showHome(); window.scrollTo(0, 0) };
window.otGoOT = () => { hideHome(); window.otShowOT ? otShowOT() : null; media(true); homeBtnVis() };
window.otSetHome = st => { S().homeStyle = st; save(); document.body.classList.toggle('prem', st === 'p'); homeBtnVis(); if (st === 'classic') { hideHome(); window.otShowOT && otShowOT(); media(true) } else if (st === 'hud') { hideHome(); window.otShowHud && otShowHud() } else { window.otShowOT && otShowOT(); showHome() } };
window.otHomeStyle = style;
setInterval(() => { if (!home.hidden) refresh() }, 30000);

$q('#h5g', home).onclick = e => { const c = e.target.closest('.ch'); if (!c) return; T.tg(8); const k = c.dataset.k;
  ({oncall: () => X.openOnCall(), diary: X.openDiary, ot: window.otGoOT, plant: () => window.otPlantOps && otPlantOps(), procs: X.openProcs, docs: X.openDocs, logic: T.openLogic, hb: T.openHandbook, cases: X.openCases, more: X.openHub, set: X.openSettings, test: () => window.otTools.openTest()})[k]() };
$q('#h5cpu', home).onclick = () => { T.tg(15); window.otHolmesListen && otHolmesListen() };
$q('#h5m', home).onclick = () => { S().holmesVoice = S().holmesVoice === false; save(); if (S().holmesVoice === false) X.stopSpeak(); refresh(); toast(S().holmesVoice !== false ? (en() ? 'Assistant voice ON (never speaks on its own during duty)' : 'Assistant ശബ്ദം ഓൺ (ഡ്യൂട്ടി സമയത്ത് സ്വയം സംസാരിക്കില്ല)') : (en() ? 'Assistant voice OFF' : 'Assistant ശബ്ദം ഓഫ്')) };
$q('#h5t', home).onclick = () => { const order = ['p', 'a', 'b', 'elec', 'petro', 'hud', 'classic'], nx = order[(order.indexOf(style()) + 1) % 7]; otSetHome(nx); toast({p: 'Premium', a: 'Design A', b: 'Design B', elec: 'Electronic', petro: 'Petrochemical', hud: 'JARVIS HUD', classic: 'Classic (OT)'}[nx]) };

// back: from OT (or after closing a page) return to this home
const prevBack = window.otBack;
window.otBack = () => { if (prevBack && prevBack()) return true; const st = style(); const vis = AB() ? (window.otHomeAB && otHomeAB.visible()) : !home.hidden; if ((st === 'elec' || st === 'petro' || AB()) && !vis) { showHome(); return true } return false };
const prevResume = window.otResume; window.otResume = () => { prevResume && prevResume(); if (!home.hidden) refresh(); window.otHomeAB && otHomeAB.refresh() };
const prevUnl = window.otUnlocked; window.otUnlocked = () => { prevUnl && prevUnl(); if (!home.hidden) refresh() };

/* ---------------- screenshots option (Settings + Test mode) ---------------- */
function shotCard() {
  const cur = AN && AN.shots ? AN.shots() : 'off', E = en();
  return `<div class="tcard" id="shotCard"><b>📸 ${E ? 'Screenshots' : 'സ്ക്രീൻഷോട്ട്'}</b><p class="tsmall">${E ? 'Blocked by default to protect confidential data. When allowed, app content is also visible in Recent apps.' : 'രഹസ്യ വിവരങ്ങൾ സംരക്ഷിക്കാൻ സാധാരണ ബ്ലോക്ക്. അനുവദിച്ചാൽ Recent apps-ലും ആപ്പിലെ ഉള്ളടക്കം കാണാം.'}</p>
   <span class="tchip ${cur === 'off' ? 'on' : ''}" data-sh="off">${E ? 'Blocked' : 'ബ്ലോക്ക്'}</span><span class="tchip ${cur === '5' ? 'on' : ''}" data-sh="5">${E ? 'Allow 5 min' : '5 മിനിറ്റ് അനുവദിക്കുക'}</span><span class="tchip ${cur === 'on' ? 'on' : ''}" data-sh="on">${E ? 'Always allow' : 'എപ്പോഴും അനുവദിക്കുക'}</span>
   ${AN ? '' : `<div class="tsmall">${E ? 'Works in the installed app.' : 'ഇൻസ്റ്റാൾ ചെയ്ത ആപ്പിൽ മാത്രം.'}</div>`}</div>`;
}
document.addEventListener('click', e => { const c = e.target.closest('[data-sh]'); if (!c) return; if (AN && AN.setShots) AN.setShots(c.dataset.sh); c.parentNode.querySelectorAll('[data-sh]').forEach(x => x.classList.toggle('on', x === c)); toast({off: en() ? 'Screenshots blocked' : 'സ്ക്രീൻഷോട്ട് ബ്ലോക്ക് ചെയ്തു', 5: en() ? 'Screenshots allowed for 5 minutes' : '5 മിനിറ്റ് സ്ക്രീൻഷോട്ട് അനുവദിച്ചു', on: en() ? 'Screenshots always allowed' : 'സ്ക്രീൻഷോട്ട് എപ്പോഴും അനുവദിച്ചു'}[c.dataset.sh]) });
const inject = (fn, where) => function () { const r = fn.apply(this, arguments); setTimeout(() => { const pages = document.querySelectorAll('.tpage'); const p = pages[pages.length - 1]; if (p && !p.querySelector('#shotCard')) { const h2 = p.querySelector('h2'); h2.insertAdjacentHTML('afterend', shotCard() + (where === 'set' ? themeCard() : '')) } }, 0); return r };
function themeCard() { return ''; }
function themeCardOld() { const st = style(), E = en(); const c = (k, l) => `<span class="tchip ${st === k ? 'on' : ''}" data-th="${k}">${l}</span>`;
  return `<div class="tcard"><b>🎨 ${E ? 'Home design' : 'ഹോം ഡിസൈൻ'}</b><div>${c('p', E ? 'Premium (default)' : 'പ്രീമിയം')}${c('a', E ? 'A · Electronic glow' : 'A · ഇലക്ട്രോണിക്')}${c('b', E ? 'B · Control room' : 'B · കൺട്രോൾ റൂം')}${c('elec', 'Electronic board ✨')}${c('petro', E ? 'Petrochemical 🏭' : 'പെട്രോകെമിക്കൽ 🏭')}${c('hud', 'JARVIS HUD')}${c('classic', E ? 'Classic (OT first)' : 'ക്ലാസിക് (OT ആദ്യം)')}</div></div>` }
document.addEventListener('click', e => { const c = e.target.closest('[data-th]'); if (!c) return; otSetHome(c.dataset.th); c.parentNode.querySelectorAll('[data-th]').forEach(x => x.classList.toggle('on', x === c)); });
T.openTest = inject(T.openTest, 'test');
X.openSettings = inject(X.openSettings, 'set');

/* ---------------- start ---------------- */
homeBtnVis();
if (style() === 'elec' || style() === 'petro' || AB()) { const hud = document.getElementById('hud'); if (hud) hud.hidden = true; document.body.classList.remove('hud-on'); showHome() }
} catch (err) { const x = document.getElementById('h5'); if (x) x.remove(); document.body.classList.remove('h5-on'); window.otErr && otErr('Home: ' + err.message) }
})();
