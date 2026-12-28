/* Control & Safety Toolkit — Route test: record a walk (steps, turns left/right, stops) and draw it as a graph.
   No location is used. Everything stays on the phone (inside the encrypted data). */
(() => { try {
const T = window.otTools, X = window.otT3; if (!T || !X) return;
const AN = window.Android || null, O = () => window.OT || {}, S = () => O().S || {}, K = () => X.K(), h = T.h, $q = (s, r = document) => r.querySelector(s);
const save = () => { try { O().saveLocal() } catch (e) {} }, toast = m => { try { O().toast(m) } catch (e) {} };
const RS = () => { const s = S(); s.route = Object.assign({stepLen: 0.7, minTurn: 18, swap: false}, s.route || {}); return s.route };
const runs = () => { const k = K(); k.routes = k.routes || []; return k.routes };
const f1 = v => (Math.round(v * 10) / 10).toString();

/* ---- analysis: steps + heading at each step -> points, turns, stops ---- */
function analyze(run, L, minTurn) {
  const P = [{x: 0, y: 0, h: 0}]; let x = 0, y = 0;
  run.steps.forEach(s => { const r = s[1] * Math.PI / 180; x += L * Math.sin(r); y += L * Math.cos(r); P.push({x, y, h: s[1]}) });
  const hs = P.map(p => p.h), n = hs.length, turns = []; let i = 0;
  while (i < n - 1) {
    let j = -1;
    for (let k = i + 1; k < Math.min(n, i + 11); k++) if (Math.abs(hs[k] - hs[i]) >= minTurn) { j = k; break }
    if (j < 0) { i++; continue }
    const sg = Math.sign(hs[j] - hs[i]);
    while (j + 1 < n && (hs[j + 1] - hs[j]) * sg > 0.8) j++;     // follow the turn until the heading settles
    let a = i; while (a < j && Math.abs(hs[a + 1] - hs[a]) < 1.2) a++;       // the turn really starts where the heading begins to move
    turns.push({a, b: j, deg: hs[j] - hs[a]}); i = j;
  }
  const stops = (run.stops || []).map(s => ({i: Math.min(s[0], n - 1), at: s[1], dur: s[2]}));
  return {P, turns, stops};
}
function summary(A) {
  const parts = []; let prev = 0;
  A.turns.forEach(t => { parts.push((t.a - prev) + ' steps'); parts.push((t.deg > 0 ? 'right ' : 'left ') + Math.round(Math.abs(t.deg)) + '°'); prev = t.b });
  parts.push((A.P.length - 1 - prev) + ' steps');
  return parts.join(' → ') + (A.stops.length ? '  ·  stops: ' + A.stops.map(s => 'after step ' + s.i + ' (' + f1(s.dur / 1000) + ' s)').join(', ') : '');
}

/* ---- drawing ---- */
function draw(cv, list, hi) {      // list = [{A, col, w}]
  const W = cv.width, H = cv.height, g = cv.getContext('2d'); g.clearRect(0, 0, W, H);
  g.fillStyle = 'rgba(255,255,255,.04)'; g.fillRect(0, 0, W, H);
  let mnx = 0, mxx = 0, mny = 0, mxy = 0;
  list.forEach(r => r.A.P.forEach(p => { mnx = Math.min(mnx, p.x); mxx = Math.max(mxx, p.x); mny = Math.min(mny, p.y); mxy = Math.max(mxy, p.y) }));
  const pad = 60, sx = (W - 2 * pad) / Math.max(mxx - mnx, 12), sy = (H - 2 * pad) / Math.max(mxy - mny, 12), sc = Math.min(sx, sy);
  const ox = pad + ((W - 2 * pad) - (mxx - mnx) * sc) / 2 - mnx * sc, oy = H - pad - ((H - 2 * pad) - (mxy - mny) * sc) / 2 + mny * sc;
  const X_ = x => ox + x * sc, Y_ = y => oy - y * sc;
  g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 1; g.beginPath(); g.moveTo(X_(0), 0); g.lineTo(X_(0), H); g.moveTo(0, Y_(0)); g.lineTo(W, Y_(0)); g.stroke();
  list.forEach(r => {
    const A = r.A; g.lineWidth = r.w; g.strokeStyle = r.col; g.lineJoin = 'round'; g.lineCap = 'round'; g.beginPath();
    A.P.forEach((p, k) => k ? g.lineTo(X_(p.x), Y_(p.y)) : g.moveTo(X_(p.x), Y_(p.y))); g.stroke();
    if (!r.main) return;
    g.font = '600 25px system-ui'; g.textBaseline = 'middle';
    A.turns.forEach(t => { const p = A.P[Math.round((t.a + t.b) / 2)], right = t.deg > 0; g.fillStyle = '#ffd166'; g.beginPath(); g.arc(X_(p.x), Y_(p.y), 8, 0, 7); g.fill();
      const txt = (right ? 'R ' : 'L ') + Math.round(Math.abs(t.deg)) + '°'; g.fillStyle = '#ffd166'; g.fillText(txt, X_(p.x) + (right ? -g.measureText(txt).width - 14 : 14), Y_(p.y) - 16) });
    A.stops.forEach(s => { const p = A.P[s.i]; g.fillStyle = '#ff5a5f'; g.beginPath(); g.arc(X_(p.x), Y_(p.y), 10, 0, 7); g.fill(); g.fillStyle = '#ff9a9d'; g.fillText(f1(s.dur / 1000) + ' s', X_(p.x) + 14, Y_(p.y) + 22) });
    const e = A.P[A.P.length - 1]; g.fillStyle = '#7CFFB2'; g.beginPath(); g.arc(X_(e.x), Y_(e.y), 10, 0, 7); g.fill();
  });
  /* car at the start */
  const cx = X_(0), cy = Y_(0); g.save(); g.translate(cx, cy); g.scale(1.8, 1.8); g.fillStyle = '#4aa3ff'; g.strokeStyle = '#fff'; g.lineWidth = 1.5;
  g.beginPath(); g.roundRect ? g.roundRect(-8, -13, 16, 26, 5) : g.rect(-8, -13, 16, 26); g.fill(); g.stroke();
  g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(-5, -8, 10, 6); g.fillRect(-5, 3, 10, 5); g.restore();
  g.fillStyle = 'rgba(255,255,255,.6)'; g.font = '22px system-ui'; g.fillText('car / start', cx + 24, cy + 34);
  g.fillText('▲ start direction', 14, 28);
}

/* ---- page ---- */
window.otRoute = () => {
  const R = RS();
  const p = T.page('Route test', `<div class="tcard"><div class="tsmall">Press Start, put the phone in your pocket (upright, upside down — any way) and walk. Come back, press Stop. The graph shows where you walked, each turn (R = right, L = left, with the angle) and where you stood still. No location is used; the distance is only an estimate from your steps.</div>
   <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px"><label class="tsmall">Step length (m)<input class="tin" type="text" inputmode="decimal" id="rtL" value="${R.stepLen}"></label><label class="tsmall">Smallest turn (degrees)<input class="tin" type="text" inputmode="decimal" id="rtM" value="${R.minTurn}"></label></div>
   <label class="tsmall" style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="rtS" ${R.swap ? 'checked' : ''}>Swap left / right (use only if the graph shows the wrong side)</label>
   <div style="display:flex;gap:8px;margin:8px 0"><button class="tbtn" id="rtB" style="flex:1;font-size:18px;padding:12px">Start</button></div>
   <div class="tsmall" id="rtT" style="font-weight:600">Not recording.</div>
   <canvas id="rtC" width="680" height="680" style="width:100%;max-width:420px;border-radius:14px;margin-top:6px;touch-action:none"></canvas>
   <div class="tsmall" id="rtD" style="margin:6px 0"></div>
   <label class="tsmall" style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="rtO">Draw all saved walks on top of each other</label>
   <b style="display:block;margin-top:10px">Saved walks</b><div id="rtL2"></div></div>`);
  let shown = null, iv = null, rec = false; const cv = $q('#rtC', p);
  const cfg = () => { R.stepLen = Math.max(.3, Math.min(1.2, parseFloat(String($q('#rtL', p).value).replace(',', '.')) || .7)); R.minTurn = Math.max(8, Math.min(60, parseFloat(String($q('#rtM', p).value).replace(',', '.')) || 18)); R.swap = $q('#rtS', p).checked; save() };
  const cur = () => { try { return JSON.parse(AN.routeGet()) } catch (e) { return null } };
  const render = () => {
    const sel = runs().find(r => r.id === shown); const list = [];
    if ($q('#rtO', p).checked) runs().forEach(r => { if (r.id !== shown) list.push({A: analyze(r, r.L || R.stepLen, R.minTurn), col: 'rgba(160,190,255,.35)', w: 2}) });
    let main = null; if (rec) { const c = cur(); if (c) main = {run: c, live: true} } else if (sel) main = {run: sel};
    if (main) { const A = analyze(main.run, main.run.L || R.stepLen, R.minTurn); list.push({A, col: '#ffffff', w: 3.5, main: true}); $q('#rtD', p).textContent = (main.live ? 'Now: ' : '') + summary(A) + '  ·  heading now ' + (main.run.h !== undefined ? Math.round(main.run.h) + '°' : '') }
    else $q('#rtD', p).textContent = 'No walk to show yet.';
    if (!list.length) list.push({A: {P: [{x: 0, y: 0}], turns: [], stops: []}, col: '#fff', w: 1}); draw(cv, list);
  };
  const lst = () => { const L = runs().slice().reverse(); $q('#rtL2', p).innerHTML = L.length ? L.map(r => `<div style="display:flex;gap:8px;align-items:center;margin:6px 0"><button class="tbtn" data-r="${r.id}" style="flex:1;text-align:left;${r.id === shown ? 'outline:2px solid #7CFFB2' : ''}">${h(r.when)} · ${r.steps.length} steps · ${(r.stops || []).length} stops</button><button class="tbtn" data-d="${r.id}">Delete</button></div>`).join('') : '<div class="tsmall">Nothing saved yet.</div>';
    p.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { shown = b.dataset.r; lst(); render() });
    p.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { const k = K(); k.routes = runs().filter(r => r.id !== b.dataset.d); if (shown === b.dataset.d) shown = null; save(); lst(); render() }) };
  $q('#rtO', p).onchange = render; ['#rtL', '#rtM', '#rtS'].forEach(i => $q(i, p).onchange = () => { cfg(); render() });
  $q('#rtB', p).onclick = () => {
    if (!AN || !AN.routeStart) { $q('#rtT', p).textContent = 'Only works in the app'; return }
    if (!rec) {
      cfg(); let st = 0.8; try { st = JSON.parse(AN.punchGet()).cfg.stopSec || 0.8 } catch (e) {} const r = AN.routeStart(st, R.swap);
      if (r === 'perm') { $q('#rtT', p).textContent = 'Step counting is not allowed yet. Open Punch settings and press “Allow step counting”.'; try { AN.punchPerm() } catch (e) {} return }
      if (r !== 'ok') { $q('#rtT', p).textContent = r === 'nostep' ? 'This phone has no step sensor.' : r === 'nogyro' ? 'This phone has no gyroscope.' : r; return }
      rec = true; $q('#rtB', p).textContent = 'Stop'; $q('#rtT', p).textContent = 'Recording… put the phone in your pocket and walk. (Keep the app open in the background.)';
      iv = setInterval(() => { const c = cur(); if (c) $q('#rtT', p).textContent = 'Recording… ' + c.steps.length + ' steps, ' + Math.round(c.now / 1000) + ' s'; render() }, 700);
    } else {
      const c = cur(); try { AN.routeStop() } catch (e) {} clearInterval(iv); rec = false; $q('#rtB', p).textContent = 'Start';
      if (c && c.steps.length >= 3) { const d = new Date(), pad = n => String(n).padStart(2, '0'); const run = {id: 'r' + Date.now(), when: d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()), steps: c.steps, stops: c.stops, L: R.stepLen, h: c.h}; const a = runs(); a.push(run); if (a.length > 40) a.shift(); shown = run.id; save(); $q('#rtT', p).textContent = 'Saved. ' + c.steps.length + ' steps.' }
      else $q('#rtT', p).textContent = 'Too few steps — nothing saved.';
      lst(); render();
    }
  };
  p._onClose = () => { clearInterval(iv); if (rec) try { AN.routeStop() } catch (e) {} };
  new MutationObserver((m, ob) => { if (!p.isConnected) { clearInterval(iv); if (rec) try { AN.routeStop() } catch (e) {} ob.disconnect() } }).observe(document.body, {childList: true});
  shown = runs().length ? runs()[runs().length - 1].id : null; lst(); render();
};

/* button in Punch settings */
new MutationObserver(() => {
  const pg = [...document.querySelectorAll('body > .tpage')].pop(); if (!pg || pg._title !== 'Punch settings' || pg.querySelector('#rtOpen')) return; const row = pg.querySelector('#pnWt'); if (!row) return;
  const b = document.createElement('button'); b.className = 'tbtn'; b.id = 'rtOpen'; b.textContent = 'Route test (turns graph)'; b.onclick = () => window.otRoute(); row.parentNode.appendChild(b);
}).observe(document.body, {childList: true, subtree: true});
} catch (e) { console.error('t26', e) } })();
