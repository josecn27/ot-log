/* Control & Safety Toolkit — (1) Gas → Urea story with molecule animations,
   (2) Control-system architecture (Purdue levels, DCS, SIS, CCS/machinery) with animated signal paths,
   (3) Experion block explorer with signal-tracing simulation. General learning model. */
(() => {
const T = window.otTools; if (!T) return;
const h = T.h, $q = (s, r = document) => r.querySelector(s);
const O = () => window.OT || {}, S = () => O().S || {};
const speak = t => (window.otSpeak ? otSpeak(t) : null);
try {
const css = document.createElement('style');
css.textContent = `
.stw{background:radial-gradient(ellipse at 50% 0%,#0d1d3a,#050a16 70%);border:1px solid #1d2d52;border-radius:14px;padding:10px}
.stw canvas{width:100%;height:auto;display:block;border-radius:10px}
.sthd{display:flex;align-items:center;gap:8px;margin-bottom:6px}.sthd b{font-size:16px;flex:1}
.stdots{display:flex;gap:4px;flex-wrap:wrap;margin:8px 0}.stdots i{width:9px;height:9px;border-radius:50%;background:#1d2d52;cursor:pointer}.stdots i.on{background:#3cf2ff;box-shadow:0 0 6px #3cf2ff}
.steq{font:600 15px/1.4 ui-monospace,Menlo,monospace;color:#fff59d;text-align:center;margin:6px 0}
.stx{font-size:14.5px;line-height:1.6}.stx b{color:#e8fdff}
.why{background:#0b1529;border:1px solid #1d2d52;border-radius:12px;padding:10px;margin-top:8px}
.ar{width:100%;height:auto;background:radial-gradient(ellipse at 50% 0%,#0d1d3a,#050a16 70%);border:1px solid #1d2d52;border-radius:14px}
.ar .bx rect{fill:#0c1a33;stroke:#4f6fae;stroke-width:1.3}.ar .bx text{fill:#e6eefb;font:600 9.5px system-ui}.ar .bx .sb{fill:#8fa3c6;font:8px system-ui}
.ar .bx{cursor:pointer}.ar .bx.hl rect{stroke:#ff4fd8;stroke-width:2.2;filter:drop-shadow(0 0 6px rgba(255,79,216,.8))}
.ar .lvl rect{stroke-width:1}.ar .lvl text{font:700 9px system-ui;letter-spacing:.06em}
.ar .wire{fill:none;stroke-width:2}.ar .sig{fill:#fff;filter:drop-shadow(0 0 4px #3cf2ff)}
.blk .bx rect{rx:8}
.bval{font:600 9px ui-monospace,Menlo,monospace;fill:#5df2a0}.bval.bad{fill:#ff4f6b}.bval.warn{fill:#ffb347}`;
document.head.appendChild(css);

/* =============== 1. STORY =============== */
const AT = {C: ['#3a3f4b', 7, '#cfd8ea'], H: ['#f2f2f2', 4.5, '#999'], O: ['#ff4d4d', 7, '#ffb3b3'], N: ['#4d7cff', 7, '#b3c7ff'], S: ['#ffd700', 8, '#fff2a8'], Ar: ['#b388ff', 7, '#e0d0ff']};
const MOL = {
 CH4: [['C', 0, 0], ['H', -10, -9], ['H', 10, -9], ['H', -10, 9], ['H', 10, 9]], H2O: [['O', 0, 0], ['H', -9, 7], ['H', 9, 7]], CO: [['C', -6, 0], ['O', 6, 0]], CO2: [['O', -13, 0], ['C', 0, 0], ['O', 13, 0]],
 H2: [['H', -5, 0], ['H', 5, 0]], N2: [['N', -6, 0], ['N', 6, 0]], O2: [['O', -6, 0], ['O', 6, 0]], NH3: [['N', 0, 2], ['H', -10, 8], ['H', 10, 8], ['H', 0, -9]], H2S: [['S', 0, 0], ['H', -10, 7], ['H', 10, 7]],
 Ar: [['Ar', 0, 0]], UREA: [['C', 0, 0], ['O', 0, -13], ['N', -12, 7], ['N', 12, 7], ['H', -19, 2], ['H', -15, 16], ['H', 19, 2], ['H', 15, 16]],
 CARB: [['C', -6, 0], ['O', -16, -7], ['O', 4, -9], ['N', -6, 13], ['H', -13, 19], ['H', 1, 19], ['N', 18, 2], ['H', 26, -4], ['H', 26, 8], ['H', 12, -5], ['H', 18, 11]],
 MEL: [['C', 0, -13], ['N', 11, -6], ['C', 11, 7], ['N', 0, 13], ['C', -11, 7], ['N', -11, -6], ['N', 0, -25], ['N', 21, 13], ['N', -21, 13]]};
const NAME = {CH4: 'CH₄ methane', H2O: 'H₂O water/steam', CO: 'CO', CO2: 'CO₂', H2: 'H₂', N2: 'N₂', O2: 'O₂', NH3: 'NH₃', H2S: 'H₂S', Ar: 'Ar', UREA: 'Urea', CARB: 'Carbamate', MEL: 'Melamine'};
const STEPS = [
 {t: '1 · Clean the gas', eq: 'H₂S + ZnO → ZnS + H₂O', ins: [['CH4', 2], ['H2S', 1]], outs: [['CH4', 2]], box: 'Desulphuriser', cond: '~370 °C · ZnO bed', heat: 0,
  x: 'Natural gas has a little sulphur in it. Sulphur is <b>poison for every catalyst</b> that comes later, so first we trap it in a bed of zinc oxide. Clean methane (CH₄) goes on; the sulphur stays behind in the bed.'},
 {t: '2 · Steam reforming (primary reformer)', eq: 'CH₄ + H₂O → CO + 3H₂', ins: [['CH4', 1], ['H2O', 1]], outs: [['CO', 1], ['H2', 3]], box: 'Primary reformer', cond: '~800 °C · 35 bar · Ni catalyst', heat: 1,
  x: 'We want <b>hydrogen</b>. Methane has 4 hydrogen atoms, water has 2. In hot tubes full of nickel catalyst, steam and methane break apart and rebuild as carbon monoxide + hydrogen. This needs a lot of heat — that is why the reformer has hundreds of burners.'},
 {t: '3 · Add nitrogen (secondary reformer)', eq: 'Air: O₂ burns, N₂ stays   2H₂ + O₂ → 2H₂O', ins: [['O2', 1], ['N2', 2], ['H2', 2]], outs: [['H2O', 2], ['N2', 2]], box: 'Secondary reformer', cond: '~1000 °C · air added', heat: 1,
  x: 'Ammonia needs <b>nitrogen</b> too. Air is 78 % nitrogen and 21 % oxygen. We blow air in: the oxygen burns with some of the gas (more heat, more reforming), and the nitrogen simply stays in the gas. The air amount is set so we end with H₂ : N₂ = 3 : 1.'},
 {t: '4 · Shift conversion (HTS + LTS)', eq: 'CO + H₂O → CO₂ + H₂', ins: [['CO', 1], ['H2O', 1]], outs: [['CO2', 1], ['H2', 1]], box: 'Shift converters', cond: 'HTS ~370 °C · LTS ~210 °C', heat: 0,
  x: 'Carbon monoxide is useless for ammonia (and a catalyst poison). With more steam, CO is "shifted" into CO₂ — and gives us <b>one more hydrogen</b> for free.'},
 {t: '5 · CO₂ removal', eq: 'CO₂ is absorbed by the solvent', ins: [['CO2', 1], ['H2', 2], ['N2', 1]], outs: [['H2', 2], ['N2', 1]], down: [['CO2', 1]], box: 'Absorber + regenerator', cond: 'solvent (e.g. aMDEA)', heat: 0,
  x: 'Now the gas has a lot of CO₂ (~18 %). A liquid solvent washes it out in the absorber. Heating the solvent in the regenerator releases <b>pure CO₂ — and that goes to the urea plant</b> as raw material. Nothing is wasted.'},
 {t: '6 · Methanation (last cleaning)', eq: 'CO + 3H₂ → CH₄ + H₂O', ins: [['CO', 1], ['H2', 3]], outs: [['CH4', 1], ['H2O', 1]], box: 'Methanator', cond: '~300 °C · Ni catalyst', heat: 0,
  x: 'A few ppm of CO and CO₂ are still left. Even that would poison the ammonia catalyst, so the methanator turns them into harmless methane. Now we have pure <b>syngas: H₂ + N₂ in 3 : 1</b>.'},
 {t: '7 · Compression (syngas compressor)', eq: '28 bar → ~180 bar', ins: [['N2', 1], ['H2', 3]], outs: [['N2', 1], ['H2', 3]], squeeze: 1, box: 'Syngas compressor', cond: 'steam-turbine driven', heat: 0,
  x: 'Why squeeze? In the next reaction <b>4 molecules become 2</b>. High pressure pushes the reaction towards the smaller side — more ammonia. So the syngas compressor raises the pressure about 6–7 times. It is the biggest machine in the plant.'},
 {t: '8 · Ammonia synthesis (converter)', eq: 'N₂ + 3H₂ ⇌ 2NH₃', ins: [['N2', 1], ['H2', 3]], outs: [['NH3', 2]], box: 'NH₃ converter', cond: '~450 °C · 180 bar · iron catalyst', heat: 0,
  x: 'The famous Haber-Bosch reaction. On an iron catalyst, one nitrogen and three hydrogens join into two ammonia molecules. Only about <b>25–30 % reacts in one pass</b>; the unreacted gas is recycled again and again.'},
 {t: '9 · Chill & separate', eq: 'NH₃ (gas) → NH₃ (liquid)', ins: [['NH3', 2], ['H2', 2]], outs: [['NH3', 2]], down: [['H2', 2]], box: 'Chiller + separator', cond: 'refrigeration ~−10 °C', heat: 0, liquid: 1,
  x: 'Ammonia turns liquid when it is cold; hydrogen and nitrogen do not. So we chill the gas with the refrigeration compressor system — liquid ammonia drops out, and the leftover gas goes <b>back to the compressor</b> (recycle).'},
 {t: '10 · Carbamate formation (urea HP loop)', eq: '2NH₃ + CO₂ → NH₂COONH₄', ins: [['NH3', 2], ['CO2', 1]], outs: [['CARB', 1]], box: 'HP carbamate condenser', cond: '~140 bar · fast · gives heat', heat: 0,
  x: 'In the urea plant, ammonia meets the CO₂ from step 5 at high pressure. They grab each other quickly and form <b>ammonium carbamate</b>. This gives off heat, which is used to make steam.'},
 {t: '11 · Urea formation (reactor)', eq: 'NH₂COONH₄ → CO(NH₂)₂ + H₂O', ins: [['CARB', 1]], outs: [['UREA', 1], ['H2O', 1]], box: 'Urea reactor', cond: '~185 °C · 140 bar · slow', heat: 0,
  x: 'Carbamate slowly loses one water molecule and becomes <b>urea</b>. This is slow, so the reactor is big and tall with sieve trays — it gives the liquid time. Only part converts; the rest goes to the stripper.'},
 {t: '12 · Stripping & recycle', eq: 'NH₂COONH₄ → 2NH₃ + CO₂', ins: [['CARB', 1]], outs: [['NH3', 2], ['CO2', 1]], box: 'HP stripper', cond: 'steam-heated · CO₂ gas strips', heat: 1,
  x: 'The unconverted carbamate is broken back into ammonia and CO₂ by heat and by fresh CO₂ gas flowing up the stripper tubes (that is "CO₂ stripping"). They go <b>back to the condenser</b> — nothing is lost.'},
 {t: '13 · Evaporation & prilling', eq: 'urea solution → urea melt → prills', ins: [['UREA', 1], ['H2O', 2]], outs: [['UREA', 1]], down: [['H2O', 2]], box: 'Evaporators + prilling tower', cond: 'vacuum · ~138 °C melt', heat: 1,
  x: 'Water is boiled off under vacuum until urea is a 99.7 % melt. The melt is sprayed at the top of the prilling tower; droplets fall, cool in rising air and become the <b>solid prills</b> you see on the conveyor.'},
 {t: '14 · Melamine', eq: '6 CO(NH₂)₂ → C₃H₆N₆ + 6NH₃ + 3CO₂', ins: [['UREA', 6]], outs: [['MEL', 1], ['NH3', 3], ['CO2', 2]], box: 'Melamine reactor', cond: '~400 °C', heat: 1, small: 1,
  x: 'Urea melt heated to ~400 °C rearranges into <b>melamine</b> (a ring of carbon and nitrogen). Six urea give one melamine, plus ammonia and CO₂ — which go back to the urea plant. (Picture shows fewer NH₃/CO₂ to keep it readable.)'}];
const COMPS = [
 ['Process air compressor', 'Ammonia plant', 'Blows air (~1 → ~35 bar) into the secondary reformer — this is how nitrogen enters. Trip → air valves close; front end must reduce/stop.'],
 ['Syngas compressor', 'Ammonia plant', 'Squeezes pure H₂ + N₂ from ~28 to ~180 bar for the converter, and circulates the recycle gas. Trip → synthesis loop stops, front end vents.'],
 ['Refrigeration (NH₃) compressor', 'Ammonia plant', 'Works like a fridge: keeps the chillers cold so ammonia condenses out of the loop gas. Trip → no liquid ammonia separation; loop pressure rises.'],
 ['CO₂ compressor', 'Urea plant', 'Takes CO₂ from ~1.5 to ~145 bar so it can enter the urea HP loop. Trip → urea synthesis trips.'],
 ['Instrument air compressors', 'Utilities', 'Make dry air (~7 bar) that moves every control and shutdown valve. Loss → valves go to fail-safe → plant trip.']];
function drawMol(g, f, x, y, sc, alpha) { const atoms = MOL[f]; g.globalAlpha = alpha;
  atoms.forEach(([a, dx, dy]) => { if (a === 'H') return; atoms.forEach(([b, ex, ey]) => { const d = Math.hypot(dx - ex, dy - ey); if (d > 0 && d < 16) { g.strokeStyle = 'rgba(200,210,230,.5)'; g.lineWidth = 2 * sc; g.beginPath(); g.moveTo(x + dx * sc, y + dy * sc); g.lineTo(x + ex * sc, y + ey * sc); g.stroke() } }) });
  atoms.forEach(([a, dx, dy]) => { const [c, r, st] = AT[a]; const gr = g.createRadialGradient(x + dx * sc - r * sc * .35, y + dy * sc - r * sc * .35, 1, x + dx * sc, y + dy * sc, r * sc); gr.addColorStop(0, st); gr.addColorStop(1, c); g.fillStyle = gr; g.beginPath(); g.arc(x + dx * sc, y + dy * sc, r * sc, 0, 7); g.fill() });
  g.globalAlpha = 1 }
function story(el) {
  let i = 0, auto = false, t0 = performance.now(), raf = 0;
  el.innerHTML = `<div class="stw"><div class="sthd"><b id="stT"></b><button class="tbtn rd" id="stR">🔊</button></div><canvas id="stC" width="680" height="400"></canvas><div class="steq" id="stE"></div>
   <div class="stdots" id="stD">${STEPS.map((_, k) => `<i data-k="${k}"></i>`).join('')}</div>
   <div class="pctl"><button class="tbtn" id="stP">‹ Prev</button><button class="tbtn pri" id="stN">Next ›</button><button class="tbtn" id="stA">▶ Auto</button></div>
   <p class="stx" id="stX"></p><div class="tsmall">Atoms: <b style="color:#cfd8ea">● C</b> carbon · <b style="color:#fff">● H</b> hydrogen · <b style="color:#ff6b6b">● O</b> oxygen · <b style="color:#7d9cff">● N</b> nitrogen · <b style="color:#ffd700">● S</b> sulphur</div></div>
   <h3 style="margin:16px 2px 6px">Why each compressor?</h3>${COMPS.map(c => `<div class="why"><b>${h(c[0])}</b> <span class="tsmall">· ${h(c[1])}</span><div class="stx" style="font-size:14px;margin-top:4px">${h(c[2])}</div></div>`).join('')}
   <div class="why"><b>What is "syngas"?</b><div class="stx" style="font-size:14px;margin-top:4px">Short for <b>synthesis gas</b> — the gas we build ammonia from. In this plant it means pure hydrogen + nitrogen in a 3 : 1 ratio, made in steps 1–6 from natural gas, steam and air.</div></div>`;
  const cv = $q('#stC', el), g = cv.getContext('2d'), W = 340, H = 200;
  function setStep(k) { i = (k + STEPS.length) % STEPS.length; t0 = performance.now(); const s = STEPS[i]; $q('#stT', el).textContent = s.t; $q('#stE', el).textContent = s.eq; $q('#stX', el).innerHTML = s.x; el.querySelectorAll('#stD i').forEach((d, j) => d.classList.toggle('on', j === i)) }
  function list(arr) { const out = []; arr.forEach(([f, n]) => { for (let k = 0; k < n; k++) out.push(f) }); return out }
  function frame(now) {
    if (!document.body.contains(el)) return; raf = requestAnimationFrame(frame); if (window.otCovered && otCovered(el)) return; const s = STEPS[i], tt = ((now - t0) / 1000) % 5.4, sc = s.small ? .55 : .8;
    g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, W, H);
    const bx = 120, by = 55, bw = 100, bh = 90, glow = tt > 1.6 && tt < 2.6 ? 1 - Math.abs(tt - 2.1) * 2 : 0;
    // box (equipment)
    g.fillStyle = '#0c1a33'; g.strokeStyle = glow > 0 ? `rgba(255,${180 - glow * 80},80,1)` : '#4f6fae'; g.lineWidth = 1.6 + glow * 2; g.beginPath(); g.roundRect ? g.roundRect(bx, by, bw, bh, 12) : g.rect(bx, by, bw, bh); g.fill(); g.stroke();
    if (glow > 0) { const gg = g.createRadialGradient(bx + bw / 2, by + bh / 2, 5, bx + bw / 2, by + bh / 2, 70); gg.addColorStop(0, `rgba(255,200,90,${.45 * glow})`); gg.addColorStop(1, 'rgba(255,200,90,0)'); g.fillStyle = gg; g.fillRect(bx - 30, by - 30, bw + 60, bh + 60) }
    if (s.heat) for (let k = 0; k < 4; k++) { const fx = bx + 18 + k * 21, fl = 6 + 3 * Math.sin(now / 90 + k); g.fillStyle = 'rgba(255,140,40,.85)'; g.beginPath(); g.moveTo(fx - 4, by + bh - 2); g.quadraticCurveTo(fx, by + bh - 2 - fl * 2, fx + 4, by + bh - 2); g.fill() }
    g.fillStyle = '#e6eefb'; g.font = '600 9px system-ui'; g.textAlign = 'center'; g.fillText(s.box, bx + bw / 2, by - 6); g.fillStyle = '#8fa3c6'; g.font = '8px system-ui'; g.fillText(s.cond, bx + bw / 2, by + bh + 14);
    if (s.squeeze) { const k = tt > 1.6 ? Math.min(1, (tt - 1.6)) : 0; g.strokeStyle = '#3cf2ff'; g.lineWidth = 2; g.beginPath(); g.moveTo(bx + 8 + k * 14, by + 10); g.lineTo(bx + 8 + k * 14, by + bh - 10); g.moveTo(bx + bw - 8 - k * 14, by + 10); g.lineTo(bx + bw - 8 - k * 14, by + bh - 10); g.stroke() }
    // molecules
    const ins = list(s.ins), outs = list(s.outs), downs = list(s.down || []);
    const cx = bx + bw / 2, cy = by + bh / 2, ease = v => v < 0 ? 0 : v > 1 ? 1 : v * v * (3 - 2 * v);
    ins.forEach((f, k) => { const sx = 35 + (k % 2) * 34, sy = 30 + Math.floor(k / 2) * (s.small ? 28 : 40) + (ins.length < 3 ? 40 : 0); const p = ease(tt / 1.6); const x = sx + (cx - 18 + (k % 3) * 18 - sx) * p, y = sy + (cy - 12 + Math.floor(k / 3) * 14 - sy) * p; const a = tt < 2.1 ? 1 : Math.max(0, 1 - (tt - 2.1) * 4); if (a > 0) drawMol(g, f, x, y, sc * (1 - .25 * p), a); if (p === 0) { g.fillStyle = '#8fa3c6'; g.font = '7px system-ui'; g.fillText(NAME[f], sx, sy + 20 * sc + 6) } });
    outs.forEach((f, k) => { const ex = 265 + (k % 2) * 40, ey = 30 + Math.floor(k / 2) * (s.small ? 30 : 40) + (outs.length < 3 ? 40 : 0); const p = ease((tt - 2.2) / 1.6); if (tt < 2.1) return; const x = cx + (ex - cx) * p, y = cy + (ey - cy) * p; drawMol(g, f, x, y, sc * (s.liquid ? 1 : (.75 + .25 * p)), Math.min(1, (tt - 2.1) * 4));
      if (s.liquid && p > .9) { g.fillStyle = 'rgba(93,242,160,.25)'; g.beginPath(); g.arc(x, y, 18, 0, 7); g.fill() } if (p === 1) { g.fillStyle = '#8fa3c6'; g.font = '7px system-ui'; g.fillText(NAME[f], x, y + 22 * sc + 4) } });
    downs.forEach((f, k) => { if (tt < 2.1) return; const p = ease((tt - 2.2) / 1.6); const x = cx - 20 + k * 28, y = cy + (H - 18 - cy) * p; drawMol(g, f, x, y, sc * .8, Math.min(1, (tt - 2.1) * 4)) });
    if (downs.length && tt > 3.6) { g.fillStyle = '#ffb347'; g.font = '600 8px system-ui'; g.fillText(i === 4 ? '↓ CO₂ to urea plant' : i === 8 ? '↓ gas recycled' : '↓ water removed', cx, H - 2) }
    if (auto && tt > 5.3) setStep(i + 1);
  }
  $q('#stP', el).onclick = () => setStep(i - 1); $q('#stN', el).onclick = () => setStep(i + 1);
  $q('#stA', el).onclick = e => { auto = !auto; e.target.textContent = auto ? '⏸ Auto' : '▶ Auto' };
  $q('#stD', el).onclick = e => { const d = e.target.closest('[data-k]'); if (d) setStep(+d.dataset.k) };
  $q('#stR', el).onclick = () => speak(STEPS[i].t + '. ' + STEPS[i].eq + '. ' + STEPS[i].x.replace(/<[^>]+>/g, ''));
  setStep(0); raf = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(raf);
}
window.otStory = story;

/* =============== 2. ARCHITECTURE =============== */
// box: [id, x, y, w, h, title, sub, level-colour]
const C = {l0: '#5df2a0', l1: '#3cf2ff', l2: '#9fb8ff', l3: '#ffd166', dmz: '#ff9ef0', l4: '#ffb347'};
const ARCH = {
 purdue: {name: 'Purdue levels', H: 470, levels: [[4, 10, 'LEVEL 4 · ENTERPRISE', C.l4], [3.5, 80, 'LEVEL 3.5 · DMZ', C.dmz], [3, 150, 'LEVEL 3 · SITE OPERATIONS', C.l3], [2, 220, 'LEVEL 2 · SUPERVISORY', C.l2], [1, 300, 'LEVEL 1 · CONTROL', C.l1], [0, 380, 'LEVEL 0 · PROCESS (FIELD)', C.l0]],
  boxes: [['erp', 20, 28, 150, 36, 'SAP / ERP, e-mail', 'business network'], ['mail', 190, 28, 150, 36, 'Corporate IT', 'internet'],
   ['dmz', 20, 98, 150, 36, 'Firewalls + DMZ servers', 'patch / antivirus / historian mirror'], ['jump', 190, 98, 150, 36, 'Remote access (jump host)', 'vendor / IT support'],
   ['phd', 20, 168, 100, 36, 'Historian (PHD)', 'long-term trends'], ['dc', 130, 168, 100, 36, 'Domain controller', 'users, time'], ['ehs', 240, 168, 100, 36, 'Alarm / asset mgmt', 'System 1 etc.'],
   ['srv', 14, 240, 104, 40, 'Experion servers', 'redundant A/B'], ['est', 126, 240, 104, 40, 'Operator stations', 'Console / Flex'], ['eng', 238, 240, 108, 40, 'Engineering', 'CB · Safety Builder · TriStation'],
   ['c300', 10, 318, 80, 42, 'C300 (DCS)', 'Experion'], ['sm', 96, 318, 80, 42, 'Safety Manager', 'SIS'], ['tri', 182, 318, 80, 42, 'Triconex / GE', 'CCS'], ['bn', 268, 318, 82, 42, 'Bently 3500', 'machinery'],
   ['tx', 10, 398, 80, 40, 'Transmitters', 'PT FT LT TT'], ['vlv', 96, 398, 80, 40, 'Valves', 'control · ESD · SOV'], ['mot', 182, 398, 80, 40, 'Motors / MCC', 'pumps, fans'], ['prb', 268, 398, 82, 40, 'Probes', 'vibration, speed']],
  wires: [['erp', 'dmz', C.l4], ['jump', 'dmz', C.dmz], ['dmz', 'phd', C.dmz], ['phd', 'srv', C.l3], ['dc', 'est', C.l3], ['srv', 'c300', C.l2], ['est', 'srv', C.l2], ['eng', 'tri', C.l2], ['srv', 'sm', C.l2], ['c300', 'tx', C.l1], ['sm', 'vlv', C.l1], ['tri', 'mot', C.l1], ['bn', 'prb', C.l1]],
  info: {erp: 'Level 4 — the company business network: SAP, e-mail, internet. It must never talk directly to the control system.', mail: 'Normal office IT and internet.',
   dmz: 'Level 3.5 — the "demilitarized zone" between IT and OT, behind firewalls. Data leaves the plant only through servers here (historian mirror, patch and antivirus servers). Nothing from Level 4 reaches Level 2 directly. This protects the plant from cyber attacks.', jump: 'Remote vendor/IT access goes through a controlled jump host in the DMZ, with approval — never straight into a controller.',
   phd: 'Level 3 — site operations: the historian (e.g. Honeywell PHD) stores years of process data for engineers, reports and investigations.', dc: 'Domain controller: user accounts and passwords for the control network, time synchronisation.', ehs: 'Other site-level tools: alarm management, asset/condition monitoring (e.g. Bently System 1).',
   srv: 'Level 2 — Experion servers (redundant pair): hold the point database, collect alarms and events, short-term history, and serve the displays. Connected to controllers over FTE (Fault Tolerant Ethernet).', est: 'Operator stations: the screens in the control room — graphics, faceplates, alarm summary, trends.', eng: 'Engineering stations: Control Builder (Experion), Safety Builder (Safety Manager), TriStation (Triconex), ToolboxST (GE). Changes here need permits and MOC.',
   c300: 'Level 1 — the DCS controller (C300). Runs control modules (PID loops, logic) every ~50 ms–1 s. Redundant pair.', sm: 'Safety Manager — the SIS logic solver. Runs the shutdown logic (voting, timers, latches). Independent of the DCS: if the DCS dies, SIS still protects the plant.', tri: 'Triconex / GE controllers for compressor control (CCS): speed/performance control, anti-surge, and machine trips. Triple redundant (TMR).', bn: 'Bently Nevada 3500 rack: machinery protection — vibration, axial position, speed. Trips via relay contacts.',
   tx: 'Level 0 — the real world: transmitters measuring pressure, flow, level, temperature. Usually 4–20 mA + HART.', vlv: 'Control valves (positioner, 4–20 mA) and on-off shutdown valves (solenoid valve, de-energise to trip).', mot: 'Motors started/stopped through the MCC; trips by hardwired relay from SIS.', prb: 'Proximity probes (vibration, axial), speed pickups, keyphasor.'}},
 dcs: {name: 'DCS signal path (Experion)', H: 520,
  boxes: [['tx', 20, 452, 120, 46, 'Field transmitter', '4–20 mA + HART · Level 0'], ['jb', 20, 380, 120, 46, 'Field junction box (JB)', 'terminals, multipair cable'], ['mar', 20, 308, 120, 46, 'Marshalling cabinet', 'terminals · fuses · IS barriers'],
   ['iota', 20, 236, 120, 46, 'IOTA + Series C IOM', 'AI-HART / AO module'], ['c3', 20, 164, 120, 46, 'C300 controller', 'redundant · runs the CM'], ['fte', 20, 92, 120, 46, 'FTE network', 'LAN A + LAN B'], ['srv', 20, 20, 120, 46, 'Experion server → Station', 'database · alarms · displays'],
   ['cm', 196, 150, 150, 74, 'Control module (CM)', 'AICHANNEL → DACA → PIDA → AOCHANNEL'], ['ao', 196, 236, 150, 46, 'AO channel → IOTA', '4–20 mA out'], ['pos', 196, 380, 150, 46, 'Valve positioner (I/P)', 'mA → air pressure'], ['cv', 196, 452, 150, 46, 'Control valve', 'moves, changes the flow']],
  wires: [['tx', 'jb', C.l0, 'up'], ['jb', 'mar', C.l0, 'up'], ['mar', 'iota', C.l1, 'up'], ['iota', 'c3', C.l1, 'up'], ['c3', 'fte', C.l2, 'up'], ['fte', 'srv', C.l2, 'up'], ['c3', 'cm', C.l1, 'side'], ['cm', 'ao', C.l1, 'down'], ['ao', 'pos', C.l1, 'down'], ['pos', 'cv', C.l0, 'down']],
  info: {tx: 'Measures the process (pressure, flow, level, temperature) and sends 4–20 mA: 4 mA = 0 %, 20 mA = 100 %. HART digital data rides on the same wires (diagnostics, range). Below ~3.6 mA or above ~21 mA usually means a fault.', jb: 'Field junction box near the equipment: individual transmitter cables land here and join a multipair cable to the control room. Loose terminals, water ingress and corrosion here cause many "value not coming / jumping" calls.',
   mar: 'Marshalling cabinet in the rack room: field cables are cross-wired ("marshalled") to the system I/O. Fuses per loop, and IS barriers/isolators for hazardous-area loops. Check fuses and loop current here.', iota: 'IOTA (I/O Termination Assembly) holds the Series C I/O module. The module converts mA to a digital value. (Older systems use FTAs — Field Termination Assemblies — with separate I/O cards.) Channel diagnostics: open wire, over/under range.',
   c3: 'C300 controller (redundant pair) runs control modules every cycle. It reads the AI channel, runs DACA and PID, writes the AO channel.', fte: 'Fault Tolerant Ethernet: every node has two network paths (A and B, often yellow and green cables). If one path fails, data still flows.', srv: 'Experion server collects the values, alarms and history; the operator station shows them on graphics and faceplates. The operator changes SP/MODE/OP here, which travels back down to the controller.',
   cm: 'Control module: AICHANNEL (hardware channel) → DACA/DATAACQ (range, filter, alarms → PV) → PIDA (PID: PV vs SP → OP) → AOCHANNEL (OP to mA). Open the Block Explorer to see every parameter.', ao: 'AO channel writes 4–20 mA to the valve. Readback diagnostics detect open wire.', pos: 'Positioner turns the mA into air pressure on the actuator and checks the valve really moved (feedback).', cv: 'The valve opens/closes, the flow changes, the transmitter sees it — the loop is closed.'}},
 sis: {name: 'SIS signal path (Safety Manager)', H: 560,
  boxes: [['tx', 14, 494, 122, 46, 'SIS transmitters / switches', 'often 2oo3 · SIL rated'], ['jb', 14, 422, 122, 46, 'SIS junction box', 'separate from DCS'], ['mar', 14, 350, 122, 46, 'SIS marshalling', 'FTA · barriers · fuses'],
   ['sio', 14, 278, 122, 46, 'SM input modules', 'Universal Safety IO / SAI · SDI'], ['qpp', 116, 196, 128, 56, 'SM controller (QPP)', 'redundant · voting · timers · latches'], ['dcs', 116, 24, 128, 46, 'Experion (DCS)', 'alarms · SOE · bypass status · reset'],
   ['eng', 116, 110, 128, 40, 'Safety Station', 'Safety Builder (engineering)'], ['sdo', 224, 278, 122, 46, 'SM output modules', 'line-monitored DO'], ['rel', 224, 350, 122, 46, 'Output marshalling', 'fuses · interposing relays'],
   ['sov', 224, 422, 122, 46, 'SOV on ESD valve', 'de-energise = trip'], ['mcc', 224, 494, 122, 46, 'MCC trip relay', 'pump / motor stop']],
  wires: [['tx', 'jb', C.l0, 'up'], ['jb', 'mar', C.l0, 'up'], ['mar', 'sio', C.l1, 'up'], ['sio', 'qpp', C.l1, 'up'], ['qpp', 'eng', C.l2, 'up'], ['eng', 'dcs', C.l2, 'up'], ['qpp', 'sdo', C.l1, 'down'], ['sdo', 'rel', C.l1, 'down'], ['rel', 'sov', C.l0, 'down'], ['rel', 'mcc', C.l0, 'down']],
  info: {tx: 'SIS has its own transmitters (not shared with DCS), often three for 2oo3 voting. Low-low / high-high switches or analog transmitters with trip points in the logic.', jb: 'Separate SIS junction boxes and cables — kept apart from DCS so one fault cannot disable both.', mar: 'SIS marshalling: field cables to SM I/O via FTAs, IS barriers and fuses.',
   sio: 'Safety Manager input modules (Universal Safety IO in newer systems; SAI/SDI cards in older chassis). Diagnose open wire, short, out-of-range — a faulty channel can be configured to go to the safe state (vote trip).', qpp: 'Quad Processor Pack — the Safety Manager controller (redundant). Runs the application built in Safety Builder: voting (2oo3), timers, flip-flops (latch until reset), bypass/MOS logic. Scans fast and continuously self-tests.',
   eng: 'Safety Station with Safety Builder: view the logic online, diagnostics, forces (only with key-switch + permit). Changes need MOC and SIS engineer approval.', dcs: 'Safety Manager talks to Experion so the operator sees SIS alarms, first-out, SOE and bypass status. Resets and MOS requests from DCS arrive as communication (COM) signals — the trip itself never depends on the DCS.',
   sdo: 'Line-monitored digital outputs: SM keeps them energised in normal operation; on a trip it de-energises them. It also detects open/short circuits in the output wiring.', rel: 'Fuses and interposing relays (e.g. to switch the MCC trip circuit).', sov: 'Solenoid valve on the ESD valve actuator: energised = air to actuator = valve open. De-energised (trip, or power/cable loss) = air vents = valve goes to its safe position. That is "fail-safe".', mcc: 'Hardwired trip contact to the motor starter in the MCC: SIS stops the pump/fan directly.'}},
 ccs: {name: 'CCS / machinery protection', H: 600,
  boxes: [['prb', 10, 528, 104, 50, 'Proximity probes', 'vibration X/Y · axial · keyphasor'], ['prox', 10, 448, 104, 44, 'Proximitor', 'driver → −V signal'], ['bn', 10, 364, 104, 50, 'Bently 3500 rack', 'monitors · Alert/Danger'],
   ['mpu', 128, 528, 104, 50, 'Speed pickups ×3', 'MPU / proximity'], ['osps', 128, 448, 104, 50, 'Overspeed protection', 'OSPS · 2oo3 voting'], ['etd', 128, 364, 104, 44, 'Trip solenoids', 'on trip & throttle valve'],
   ['ftpt', 246, 528, 104, 50, 'FT · PT · TT', 'suction/discharge, flow DP'], ['asc', 246, 448, 104, 50, 'Anti-surge controller', 'CCS (CCC / Triconex / GE)'], ['asv', 246, 364, 104, 44, 'Anti-surge valve', 'I/P positioner · fail open'],
   ['ccs', 104, 250, 152, 56, 'CCS controller', 'speed · anti-surge · trips'], ['gov', 270, 250, 82, 56, 'Governor valve', 'turbine steam'], ['sis', 10, 250, 82, 56, 'SIS', 'process trips'],
   ['dcs', 104, 150, 152, 46, 'Experion (DCS)', 'Modbus / OPC: values, alarms'], ['sys1', 104, 60, 152, 46, 'Condition monitoring', 'System 1 (engineers)']],
  wires: [['prb', 'prox', C.l0, 'up'], ['prox', 'bn', C.l0, 'up'], ['bn', 'sis', C.l1, 'up'], ['bn', 'ccs', C.l1, 'up'], ['mpu', 'osps', C.l0, 'up'], ['osps', 'etd', C.l1, 'down'], ['osps', 'ccs', C.l1, 'up'], ['ftpt', 'asc', C.l0, 'up'], ['asc', 'asv', C.l1, 'down'], ['asc', 'ccs', C.l1, 'up'], ['ccs', 'gov', C.l1, 'side'], ['ccs', 'dcs', C.l2, 'up'], ['dcs', 'sys1', C.l3, 'up'], ['ccs', 'etd', C.l1, 'down']],
  info: {prb: 'Eddy-current proximity probes look at the shaft without touching: two at 90° per bearing (X and Y) for radial vibration (µm pk-pk), two for axial position (thrust), one keyphasor (once-per-turn reference).', prox: 'Proximitor (driver): powers the probe and gives a voltage proportional to the gap (typically ~−7 to −10 V at normal gap). Gap voltage out of range = "Not OK" probe fault.',
   bn: 'Bently Nevada 3500 rack: monitor cards turn probe voltages into vibration/axial values. Alert = alarm; Danger = trip relay (often 2oo2 X & Y or with OK-logic). Relay contacts are hardwired to the SIS/CCS trip logic; values go to DCS via the 3500/92 gateway. Rack reset clears latched alarms after the cause is fixed.',
   mpu: 'Three independent speed pickups (magnetic or proximity) on a toothed wheel.', osps: 'Overspeed protection system (e.g. Jaquet T401/T411, Woodward ProTech, Bently 3701): each channel compares speed with the trip setpoint (~110 %); 2 of 3 channels → trip. Tested with overspeed test procedure under permit.', etd: 'Trip solenoids dump the oil/air that holds the trip & throttle valve open → steam is cut → turbine stops. Any trip source (OSPS, CCS, SIS) can drop them.',
   ftpt: 'Flow element DP, suction and discharge pressure and temperature — the anti-surge controller needs all of them to calculate where the machine is on its map.', asc: 'Anti-surge controller calculates the operating point and its distance to the surge line; if it gets too close it opens the ASV quickly. (Try the surge simulation in Plant → Compressor.)', asv: 'Anti-surge valve: recycles gas from discharge back to suction. Fast-acting, fails open on air or signal loss.',
   ccs: 'Compressor control system: turbine speed / performance control (holds suction or discharge pressure), start-up sequence, machine trip logic (lube oil, KO drum level, Bently Danger, etc.). Often Triconex (TMR) or GE.', gov: 'Governor (steam control) valve on the turbine, positioned by the CCS speed controller.', sis: 'Process trips (e.g. low suction pressure, high KO drum level) can come from the SIS too; machine trips and process trips both end at the trip solenoids.',
   dcs: 'CCS and Bently send values and alarms to the DCS (Modbus/OPC) so the operator sees speed, vibration, surge margin. Control and trips stay in the CCS — not in the DCS.', sys1: 'Condition-monitoring software (e.g. Bently System 1) for engineers: spectra, orbits, trends — diagnose imbalance, misalignment, rubs.'}}};

function archSVG(k) {
  const A = ARCH[k], by = Object.fromEntries(A.boxes.map(b => [b[0], b]));
  const mid = b => [b[1] + b[3] / 2, b[2] + b[4] / 2];
  const wires = A.wires.map(([a, b, c, dir], i) => { const A1 = by[a], B1 = by[b]; let p;
    const [ax, ay] = mid(A1), [bx2, byy] = mid(B1);
    if (dir === 'side') p = `M${A1[1] + A1[3]} ${ay} H${(A1[1] + A1[3] + B1[1]) / 2} V${byy} H${B1[1]}`;
    else { const up = byy < ay, y1 = up ? A1[2] : A1[2] + A1[4], y2 = up ? B1[2] + B1[4] : B1[2]; const my = (y1 + y2) / 2; p = `M${ax} ${y1} V${my} H${bx2} V${y2}` }
    return `<g class="pln" data-s="x"><path d="${p}" class="pb" stroke="${c}"/><path d="${p}" class="pf" stroke="${c}" id="w${k}${i}"/></g>` }).join('');
  const lv = (A.levels || []).map(([n, y, t, c], i, arr) => { const hh = (i < arr.length - 1 ? arr[i + 1][1] : A.H - 6) - y - 4; return `<g class="lvl"><rect x="4" y="${y}" width="352" height="${hh}" rx="8" fill="${c}10" stroke="${c}55"/><text x="12" y="${y + 12}" fill="${c}">${t}</text></g>` }).join('');
  const bx = A.boxes.map(([id, x, y, w, hh, t, s]) => `<g class="bx" data-b="${id}"><rect x="${x}" y="${y}" width="${w}" height="${hh}" rx="8"/><text x="${x + w / 2}" y="${y + hh / 2 - 2}" text-anchor="middle">${h(t)}</text><text class="sb" x="${x + w / 2}" y="${y + hh / 2 + 10}" text-anchor="middle">${h(s)}</text></g>`).join('');
  return `<svg class="ar pfd" viewBox="0 0 360 ${A.H}">${lv}${wires}${bx}</svg>`;
}
function openArch(tab) {
  const p = T.page('Control system architecture', `<div class="ptabs" id="aTabs">${Object.keys(ARCH).map(k => `<span class="tchip" data-a="${k}">${h(ARCH[k].name)}</span>`).join('')}</div><div id="aBody"></div>
   <p class="pdisc">General Honeywell / Triconex / Bently architecture for learning. Your plant's cabinet names, networks and firewalls may differ — check the system architecture drawing.</p>`);
  const show = k => { p.querySelectorAll('#aTabs .tchip').forEach(c => c.classList.toggle('on', c.dataset.a === k));
    $q('#aBody', p).innerHTML = `<div class="tsmall" style="margin-bottom:6px">👆 Tap any box. Moving dashes show the signal direction.</div>${archSVG(k)}<div class="pinfo" id="aInfo" hidden></div>`;
    $q('.ar', p).onclick = e => { const b = e.target.closest('.bx'); if (!b) return; p.querySelectorAll('.bx').forEach(x => x.classList.toggle('hl', x === b)); const box = ARCH[k].boxes.find(x => x[0] === b.dataset.b), txt = ARCH[k].info[b.dataset.b] || ''; const I = $q('#aInfo', p); I.hidden = false;
      I.innerHTML = `<h4>${h(box[5])}</h4><p>${h(txt)}</p><div><button class="tbtn rd" id="aR">🔊 Read</button><button class="tbtn" id="aX">✕</button></div>`; $q('#aR', I).onclick = () => speak(box[5] + '. ' + txt); $q('#aX', I).onclick = () => { I.hidden = true; b.classList.remove('hl') } } };
  $q('#aTabs', p).onclick = e => { const c = e.target.closest('[data-a]'); if (c) show(c.dataset.a) };
  show(tab || 'purdue');
}
window.otArch = openArch;

/* =============== 3. EXPERION BLOCK EXPLORER =============== */
const BP = {
 aich: ['AICHANNEL (AI channel block)', [['PV', 'Value from the hardware channel (in % or EU, depending on configuration).'], ['PVSTS', 'Status: NORMAL / BAD / UNCERTAIN. BAD on open wire, over/under range, module fault.'], ['SENSRTYP', 'Signal type, e.g. 4–20 mA.'], ['PVRAWHI / PVRAWLO', 'Raw signal limits used for conversion.'], ['OPENWIRE / channel diagnostics', 'Detect broken field wiring.'], ['SIMMODE', 'Simulation (only in test environments).']]],
 daca: ['DACA (DATAACQ — data acquisition)', [['P1 / P1STS', 'Input value from AICHANNEL and its status.'], ['PVEUHI / PVEULO', 'Range in engineering units: 100 % and 0 %. Wrong range = wrong value on DCS.'], ['PVCHAR', 'LINEAR or SQRROOT (square root for DP flow).'], ['LOCUTOFF', 'Low cut-off: small values shown as zero.'], ['P1FILTTIME', 'Input filter time. Too large → slow, lazy PV.'], ['PVEXHILM / PVEXLOLM', 'Extended limits: beyond these the PV becomes BAD.'], ['PVHHTP / PVHITP / PVLOTP / PVLLTP', 'Alarm trip points HH, H, L, LL.'], ['PVROCPOSTP / NEGTP', 'Rate-of-change alarms.'], ['PVSOURCE', 'AUTO (from P1) / MAN (operator-entered) / SUB. ⚠ MAN freezes the PV!'], ['PV / PVSTS', 'Output value and status sent to PID and displays.']]],
 pid: ['PIDA (PID — regulatory control)', [['MODE', 'MAN (operator sets OP) / AUTO (PID holds SP) / CAS (SP from another loop).'], ['PV', 'Measured value from DACA.'], ['SP', 'Setpoint — the target.'], ['OP', 'Output to the valve, 0–100 % (OPHILM/OPLOLM limits).'], ['K, T1, T2', 'Gain, integral time (min), derivative time (min).'], ['CTLACTN', 'DIRECT or REVERSE — must match the process and valve action.'], ['CTLEQN', 'PID equation type (A…E: which terms act on PV or error).'], ['BADCTLOPT', 'What to do if PV goes BAD (hold OP, go to a safe OP, etc.).'], ['PVTRACKOPT', 'SP tracks PV in MAN for bumpless transfer.']]],
 aoch: ['AOCHANNEL (AO channel block)', [['OP', 'Output from PID, 0–100 %.'], ['OPFINAL / output mA', '4–20 mA sent to the positioner (4 mA = 0 %, 20 mA = 100 %, or reversed).'], ['Readback / open-wire diagnostics', 'Detect broken output wiring.'], ['OPTDIR', 'Direct or reverse output.']]]};
function openBlocks() {
  const p = T.page('Experion block explorer', `<p class="tsmall">A typical flow-control module (CM) in a C300. Move the field signal and inject faults to see how each block reacts. Tap a block for all its parameters. Names follow Experion R3xx–R5xx; minor differences between releases are possible.</p>
   <svg class="ar blk pfd" viewBox="0 0 360 300" id="bSvg">
    <g class="lvl"><rect x="4" y="4" width="352" height="292" rx="10" fill="#3cf2ff08" stroke="#3cf2ff40"/><text x="12" y="17" fill="#3cf2ff">CM: FIC-1000 (in C300)</text></g>
    <g class="pln"><path d="M90 70 H130" class="pb" stroke="#3cf2ff"/><path d="M90 70 H130" class="pf" stroke="#3cf2ff"/></g><g class="pln"><path d="M230 70 H270" class="pb" stroke="#3cf2ff"/><path d="M230 70 H270" class="pf" stroke="#3cf2ff"/></g>
    <g class="pln"><path d="M300 100 V150 H180 V180" class="pb" stroke="#3cf2ff"/><path d="M300 100 V150 H180 V180" class="pf" stroke="#3cf2ff"/></g>
    <g class="bx" data-b="aich"><rect x="14" y="36" width="76" height="70"/><text x="52" y="52" text-anchor="middle">AICHANNEL</text><text class="sb" x="52" y="63" text-anchor="middle">FI_1000A</text><text class="bval" id="v1" x="52" y="80" text-anchor="middle"></text><text class="bval" id="v1b" x="52" y="94" text-anchor="middle"></text></g>
    <g class="bx" data-b="daca"><rect x="130" y="36" width="100" height="70"/><text x="180" y="52" text-anchor="middle">DACA</text><text class="sb" x="180" y="63" text-anchor="middle">DATAACQ</text><text class="bval" id="v2" x="180" y="80" text-anchor="middle"></text><text class="bval" id="v2b" x="180" y="94" text-anchor="middle"></text></g>
    <g class="bx" data-b="pid"><rect x="270" y="36" width="80" height="64"/><text x="310" y="52" text-anchor="middle">PIDA</text><text class="sb" x="310" y="63" text-anchor="middle">PID</text><text class="bval" id="v3" x="310" y="80" text-anchor="middle"></text><text class="bval" id="v3b" x="310" y="93" text-anchor="middle"></text></g>
    <g class="bx" data-b="aoch"><rect x="130" y="180" width="100" height="60"/><text x="180" y="196" text-anchor="middle">AOCHANNEL</text><text class="sb" x="180" y="207" text-anchor="middle">FV_1000</text><text class="bval" id="v4" x="180" y="224" text-anchor="middle"></text></g>
    <text x="20" y="130" class="sb" style="fill:#8fa3c6;font-size:8px">↑ from field: FT-1000 (4–20 mA)</text><text x="240" y="232" class="sb" style="fill:#8fa3c6;font-size:8px">→ to valve FV-1000</text>
    <rect x="250" y="250" width="90" height="30" rx="6" fill="#0c1a33" stroke="#4f6fae"/><rect id="vPos" x="252" y="252" width="0" height="26" rx="5" fill="#5df2a055"/><text x="295" y="269" text-anchor="middle" class="bval" id="v5"></text>
   </svg>
   <div class="psim"><label class="tsmall">Field signal (process flow) <b id="bmA">12.0 mA</b></label><input type="range" id="bIn" min="0" max="240" value="120">
    <label class="tsmall">Setpoint SP <b id="bSPv">50</b> m³/h</label><input type="range" id="bSP" min="0" max="100" value="50">
    <div class="pctl"><span class="tchip" data-f="ow">Open wire</span><span class="tchip" data-f="rng">Wrong PVEUHI</span><span class="tchip" data-f="man">PVSOURCE = MAN</span><span class="tchip" data-f="pidman">PID in MAN</span><span class="tchip" data-f="loop">Close the loop</span></div>
    <div class="palarm" id="bAlm"></div></div>
   <div class="pinfo" id="bInfo" hidden></div>
   <div class="why"><b>Other Experion blocks you will meet</b><div class="stx" style="font-size:14px">DEVCTL (pumps, motors, on-off valves: command, feedback, interlocks) · AUXCALC / REGCALC (calculations) · FLAG, NUMERIC (stored values) · TIMER · SIGNALSEL / HILOAVG (select or average transmitters) · RATIOCTL · OVRDSEL (override select) · DICHANNEL / DOCHANNEL. In old TPS the same job was done by points: AI, AO, DI, DO, RegCtl (PID), DigComp, Logic. Details in the Handbook.</div></div>`);
  const f = {ow: 0, rng: 0, man: 0, pidman: 0, loop: 0}; let ma = 12, sp = 50, op = 50, I = 0, frozen = null, flow = 50;
  const q = s => $q(s, p), set = (id, t, cls) => { const e = q('#' + id); e.textContent = t; e.setAttribute('class', 'bval' + (cls ? ' ' + cls : '')) };
  q('#bIn').oninput = e => { ma = e.target.value / 10 }; q('#bSP').oninput = e => { sp = +e.target.value; q('#bSPv').textContent = sp };
  p.querySelectorAll('[data-f]').forEach(c => c.onclick = () => { f[c.dataset.f] ^= 1; c.classList.toggle('on', !!f[c.dataset.f]); if (c.dataset.f === 'man') frozen = f.man ? null : null });
  q('#bSvg').onclick = e => { const b = e.target.closest('.bx'); if (!b) return; const d = BP[b.dataset.b]; const box = q('#bInfo'); box.hidden = false; box.innerHTML = `<h4>${h(d[0])}</h4>${d[1].map(([k, v]) => `<p><b>${h(k)}</b> — ${h(v)}</p>`).join('')}<button class="tbtn" id="bX">✕</button>`; q('#bX').onclick = () => box.hidden = true; box.scrollIntoView({behavior: 'smooth', block: 'nearest'}) };
  const iv = setInterval(() => {
    if (f.loop) { flow += ((op / 100) * 100 - flow) * .08; ma = 4 + flow / 100 * 16; q('#bIn').value = ma * 10 }
    const mA = f.ow ? 0 : ma; q('#bmA').textContent = mA.toFixed(1) + ' mA';
    const bad = mA < 3.6 || mA > 21; const pct = (mA - 4) / 16 * 100;
    set('v1', mA.toFixed(1) + ' mA', bad ? 'bad' : ''); set('v1b', bad ? 'PVSTS BAD' : pct.toFixed(1) + ' %', bad ? 'bad' : '');
    const hi = f.rng ? 200 : 100; let pv = Math.max(0, pct) / 100 * hi;
    if (f.man) { if (frozen === null) frozen = pv; pv = frozen } else frozen = null;
    const al = (bad && !f.man) ? '' : pv > 90 ? 'PVHH' : pv > 80 ? 'PVHI' : pv < 10 ? 'PVLL' : pv < 20 ? 'PVLO' : '';
    set('v2', (bad && !f.man) ? 'BAD PV' : pv.toFixed(1) + ' m³/h', bad && !f.man ? 'bad' : f.man ? 'warn' : ''); set('v2b', f.man ? 'PVSOURCE MAN' : al || 'PVSTS NORMAL', f.man ? 'warn' : al ? 'warn' : '');
    if (!f.pidman && !(bad && !f.man)) { const err = sp - pv; I += err * .004; I = Math.max(-60, Math.min(60, I)); op = Math.max(0, Math.min(100, 50 + err * .6 + I * 10)) }
    set('v3', 'PV ' + pv.toFixed(0) + ' SP ' + sp, ''); set('v3b', (f.pidman ? 'MAN ' : (bad && !f.man) ? 'HOLD ' : 'AUTO ') + 'OP ' + op.toFixed(0) + '%', f.pidman || (bad && !f.man) ? 'warn' : '');
    set('v4', (4 + op / 100 * 16).toFixed(1) + ' mA out', ''); q('#vPos').setAttribute('width', 86 * op / 100); set('v5', 'valve ' + op.toFixed(0) + '%', '');
    const a = q('#bAlm'); const msg = f.ow ? '⛔ Open wire: AICHANNEL sees ~0 mA → PVSTS BAD → DACA BAD PV → PID holds/sheds per BADCTLOPT. On DCS: "BAD PV" / question marks. Check JB, marshalling fuse, transmitter power.' : f.man ? '⚠ PVSOURCE = MAN: the PV is frozen at an operator value. Field changes do not show on DCS — a classic "value not changing" call. Ask why it was put in MAN before returning it to AUTO.' : f.rng ? '⚠ PVEUHI wrong (200 instead of 100): the DCS shows double the real flow. Compare transmitter range (HART) with DACA PVEUHI/PVEULO.' : f.pidman ? 'PID in MAN: the operator sets OP directly; the loop does not follow SP.' : f.loop ? '✓ Loop closed: the valve changes the flow, the transmitter sees it, PID holds PV at SP. Move SP and watch.' : '';
    a.className = msg ? (msg[0] === '✓' ? 'palarm ok' : 'palarm on') : 'palarm'; a.textContent = msg;
  }, 120);
  const obs = new MutationObserver(() => { if (!document.body.contains(p)) { clearInterval(iv); obs.disconnect() } }); obs.observe(document.body, {childList: true});
}
window.otBlocks = openBlocks;
} catch (err) { window.otErr && otErr('t8: ' + err.message) }
})();
