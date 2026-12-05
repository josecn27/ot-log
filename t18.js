/* Control & Safety Toolkit — detailed inside views 2: machine-specific compressor trains, steam turbines,
   gas turbine, drum internals, deaerator, condenser, dampers; simulators (surge map, steam turbine, GT,
   drum shrink/swell, attemperator, HRSG train with diverter damper); new HRSG / turbine equipment. ⚠ typical. */
(() => {
const D = window.otDraw, SIM = window.otEqSim, ADD = window.otPlantAdd, DB = window.otPlantDB, T = window.otTools; if (!D || !SIM || !ADD || !DB || !T) return;
const h = T.h, $q = (s, r = document) => r.querySelector(s), toast = m => { try { OT.toast(m) } catch (e) {} };
const vib = ms => { try { if (!(OT.S && OT.S.haptic === false)) navigator.vibrate(ms) } catch (e) {} };
try {
const C = {steel: '#8a96a3', dark: '#0d1218', liq: '#3a8fd6', gas: '#7fd3ff', hot: '#ff8c2a', oil: '#e0b23a', steam: '#cfe3f5', glow: '#3ce6ff', red: '#ff4f6b', grn: '#5df2a0'};
const P = (id, inner) => `<g class="pl-part" data-pt="${id}">${inner}</g>`;
const lbl = (x, y, t, a = 'middle', c = '#cfd4d9', s = 10) => `<text x="${x}" y="${y}" fill="${c}" font-size="${s}" text-anchor="${a}">${t}</text>`;
const flow = (d, col, w = 2, sp = '') => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w + 2}" opacity=".3"/><path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" class="pl-flow gl ${sp}" style="color:${col}"/>`;
const mix = (a, b, t) => { const p = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)); const A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('') };
const impeller = (cx, cy, r, d) => `<g class="pl-spin f" style="transform-origin:${cx}px ${cy}px;transform-box:view-box;animation-delay:-${d}s"><circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${C.steel}" stroke-width="1.5"/>${[0, 60, 120, 180, 240, 300].map(a => `<line x1="${cx}" y1="${cy}" x2="${cx + r * Math.cos(a * Math.PI / 180)}" y2="${cy + r * Math.sin(a * Math.PI / 180)}" stroke="${C.glow}" stroke-width="1.6"/>`).join('')}</g>`;

/* ================= parametric compressor train ================= */
D.mach = e => {
  const m = e.mach, cas = m.cas, Y = 150; let x = 14, svg = '', parts = {};
  const totalSt = cas.reduce((a, c) => a + c.st, 0); let stI = 0;
  // KO drum
  svg += P('ko', `<rect x="${x}" y="20" width="26" height="60" rx="11" fill="${C.dark}" stroke="${C.steel}" stroke-width="2"/><rect x="${x + 2}" y="62" width="22" height="16" rx="6" fill="${C.liq}" opacity=".5"/>`) + lbl(x + 13, 14, 'KO drum');
  parts.ko = ['Suction KO drum', 'Removes liquid before the first stage. Level high-high (often 2oo3) trips the machine — liquid would break impellers.'];
  let prevOut = [x + 13, 20]; x += 40;
  const cx0 = [];
  cas.forEach((c, ci) => {
    const w = 34 + c.st * 15; cx0.push([x, w]);
    // casing
    svg += P('cas' + ci, `<rect x="${x}" y="${Y - 34}" width="${w}" height="68" rx="14" fill="${C.dark}" stroke="${C.steel}" stroke-width="2.4"/>`);
    // stage impellers with temperature colour
    for (let s = 0; s < c.st; s++) { const ix = x + 22 + s * 15, t = (stI + s) / Math.max(1, totalSt - 1); svg += `<rect x="${ix - 6}" y="${Y - 26}" width="12" height="52" fill="${mix('#2a7fd6', '#ff6a2a', t)}" opacity=".18"/>` + impeller(ix, Y, 9 + (c.st - s) * .25, s * .1) }
    if (c.rec) { const ix = x + 22 + (c.st - 1) * 15; svg += `<rect x="${ix - 8}" y="${Y - 30}" width="16" height="60" fill="none" stroke="${C.oil}" stroke-dasharray="3 2"/>`; parts['rec' + ci] = ['Recycle wheel', 'The last wheel circulates the synthesis loop gas back to the converter.'] }
    stI += c.st;
    // nozzles + flow
    const sx = x + 14, dx = x + w - 14;
    svg += flow(`M${prevOut[0]} ${prevOut[1]} V8 H${sx} V${Y - 34}`, mix('#2a7fd6', '#ff6a2a', (stI - c.st) / totalSt), 2);
    svg += lbl(x + w / 2, Y + 50, c.n + ' casing · ' + c.st + ' stages');
    parts['cas' + ci] = [c.n + ' casing (' + c.st + ' stages)', `Each stage is an impeller (spinning) followed by a diffuser that turns speed into pressure. Gas gets hotter at each stage (colour). ${c.note || ''}`];
    // side streams
    (c.side || []).forEach((sd, k) => { const ix = x + 22 + sd.at * 15; svg += flow(`M${ix} ${Y - 70} V${Y - 34}`, C.gas, 1.6, 's') + lbl(ix, Y - 74, sd.n, 'middle', '#9fd8ff', 9); parts['side' + ci + k] = ['Side stream: ' + sd.n, 'Refrigerant vapour from a chiller enters between stages at its own pressure.'] ; svg += P('side' + ci + k, `<circle cx="${ix}" cy="${Y - 52}" r="5" fill="none" stroke="${C.gas}"/>`) });
    // bearings + probes + seals
    [x - 6, x + w].forEach((bx, k) => { svg += P('brg', `<rect x="${bx}" y="${Y - 9}" width="6" height="18" fill="#26303b" stroke="${C.steel}"/>`) + P('prb', `<path d="M${bx + 3} ${Y - 9} v-10 M${bx + 3} ${Y + 9} v10" stroke="#c9c2ff" stroke-width="1.6"/>`) });
    svg += P('dgs', `<rect x="${x + 2}" y="${Y - 6}" width="5" height="12" fill="${C.grn}" opacity=".6"/><rect x="${x + w - 7}" y="${Y - 6}" width="5" height="12" fill="${C.grn}" opacity=".6"/>`);
    // intercooler to next casing
    if (ci < cas.length - 1 && m.ic !== false) { const icx = x + w + 6; svg += P('ic', `<rect x="${icx}" y="34" width="34" height="22" rx="4" fill="${C.dark}" stroke="${C.liq}"/><path d="M${icx + 4} 40h26M${icx + 4} 46h26M${icx + 4} 52h26" stroke="${C.liq}"/>`) + flow(`M${dx} ${Y - 34} V45 H${icx}`, '#ff8a3a', 2) + lbl(icx + 17, 28, m.icName || 'intercooler', 'middle', '#cfd4d9', 9); prevOut = [icx + 34, 45]; parts.ic = [m.icName || 'Intercooler', 'Cools the gas between casings with cooling water so the next casing needs less power. Condensate is drained; high liquid level alarms.'] }
    else prevOut = [dx, Y - 34];
    x += w + (ci < cas.length - 1 ? 50 : 14);
  });
  // discharge + anti-surge recycle
  const [lx, lw] = cx0[cx0.length - 1], dX = lx + lw - 14, firstS = cx0[0][0] + 14;
  svg += flow(`M${dX} ${Y - 34} V${Y - 52} H${Math.min(352, dX + 40)}`, '#ff6a2a', 2) + lbl(Math.min(352, dX + 40), Y - 58, 'discharge', 'end');
  svg += `<path id="asvLine" d="M${dX} ${Y + 34} V${Y + 70} H${firstS} V${Y + 34}" fill="none" stroke="#ffd166" stroke-width="1.6" stroke-dasharray="4 3"/>` + P('asv', `<g transform="translate(${(dX + firstS) / 2},${Y + 70})"><path d="M-8 -6 l8 6 l-8 6z M8 -6 l-8 6 l8 6z" fill="#ffd166" id="asvBody"/></g>`) + lbl((dX + firstS) / 2, Y + 88, 'anti-surge valve (recycle)', 'middle', '#ffd166', 9);
  parts.asv = ['Anti-surge valve', 'Recycles discharge gas back to suction so enough flow always passes through the machine. Opens fast, closes slowly; fully open on trip.'];
  parts.brg = ['Journal bearings', 'Oil-film bearings at each casing end; metal temperature RTDs alarm / trip.'];
  parts.prb = ['Bently proximity probes', 'X / Y radial vibration at every bearing, axial probes at the thrust bearing, keyphasor for phase.'];
  parts.dgs = ['Dry gas seals', 'Keep process gas inside at the shaft ends; primary vent flow is monitored.'];
  // driver
  const drvX = Math.min(x + 6, 286);
  svg += `<line x1="20" y1="${Y}" x2="${drvX + 60}" y2="${Y}" stroke="${C.steel}" stroke-width="4" opacity=".7"/>`;
  if (m.drv === 'motor') { svg += P('drv', `<rect x="${drvX}" y="${Y - 26}" width="20" height="52" fill="#26303b" stroke="${C.steel}"/><rect x="${drvX + 24}" y="${Y - 30}" width="46" height="60" rx="6" fill="#26303b" stroke="${C.steel}" stroke-width="2"/>`) + lbl(drvX + 10, Y + 42, 'gearbox') + lbl(drvX + 47, Y + 42, 'MV motor'); parts.drv = ['Driver: electric motor + gearbox', 'MV induction motor; gearbox raises the speed. Motor protection relay, winding RTDs, vibration.'] }
  else { const st = m.st || 'cond';
    svg += P('drv', `<path d="M${drvX} ${Y - 22} L${drvX + 62} ${Y - 38} V${Y + 38} L${drvX} ${Y + 22} Z" fill="${C.dark}" stroke="${C.steel}" stroke-width="2.4"/>${[0, 1, 2, 3].map(i => `<line x1="${drvX + 10 + i * 14}" y1="${Y - 22 - i * 3}" x2="${drvX + 10 + i * 14}" y2="${Y + 22 + i * 3}" stroke="${C.glow}" stroke-width="2.2" class="gl"/>`).join('')}`);
    svg += P('ttv', `<rect x="${drvX - 2}" y="${Y - 62}" width="20" height="14" fill="#26303b" stroke="${C.red}" stroke-width="1.6"/>`) + flow(`M${drvX + 8} 8 V${Y - 62}`, C.steam, 2) + flow(`M${drvX + 8} ${Y - 48} V${Y - 22}`, C.steam, 2) + lbl(drvX + 28, 14, 'HP steam', 'start', C.steam, 9);
    if (st === 'cond' || st === 'ext') svg += flow(`M${drvX + 50} ${Y + 36} V${Y + 92}`, C.steam, 2, 's') + P('cond', `<rect x="${drvX + 30}" y="${Y + 92}" width="44" height="20" rx="5" fill="${C.dark}" stroke="${C.liq}"/>`) + lbl(drvX + 52, Y + 124, 'condenser', 'middle', '#cfd4d9', 9);
    if (st === 'bp') svg += flow(`M${drvX + 50} ${Y + 36} V${Y + 90}`, C.steam, 2, 's') + lbl(drvX + 50, Y + 102, 'to LP / MP header', 'middle', C.steam, 9);
    if (st === 'ext') svg += flow(`M${drvX + 30} ${Y - 28} V${Y - 76} H${drvX + 70}`, C.steam, 1.6, 's') + lbl(drvX + 70, Y - 80, 'MP extraction', 'end', C.steam, 9);
    parts.drv = ['Driver: steam turbine (' + ({cond: 'condensing', bp: 'back-pressure', ext: 'extraction / condensing'})[st] + ')', 'Steam expands through blade rows and turns the shaft. Speed controlled by the governor valves; overspeed protection 2oo3 trips the trip & throttle valve.'];
    parts.ttv = ['Trip & throttle valve + governor valves', 'Trip valve (red) closes instantly when trip oil is dumped. Governor valves set the steam flow and so the speed.'];
    parts.cond = ['Surface condenser', 'Exhaust steam condenses under vacuum; low vacuum trips the turbine.'];
  }
  svg += P('cpl', `<rect x="${drvX - 10}" y="${Y - 6}" width="8" height="12" fill="#3a4148" stroke="${C.steel}"/>`); parts.cpl = ['Coupling', 'Flexible coupling between driver and compressor.'];
  const A = {level: [27, 52], suction: [firstS, Y - 44], discharge: [Math.min(340, dX + 30), Y - 52], flow: [firstS + 18, 12], temp: [Math.min(330, dX + 14), Y - 70], brg: [cx0[0][0] - 3, Y - 22], thrust: [lx + lw + 3, Y + 22], speed: [drvX - 6, Y + 20], motor: [drvX + 40, Y - 30], pos: [(dX + firstS) / 2, Y + 70], dp: [cx0.length > 1 ? cx0[0][0] + cx0[0][1] + 23 : firstS, 34], vac: [drvX + 52, Y + 100], seal: [cx0[0][0] + 4, Y + 10], outlet: [Math.min(340, dX + 30), Y - 52], inlet: [27, 20]};
  return {H: 300, svg, parts, A};
};

/* ================= screw compressor (instrument air) ================= */
D.screw = e => ({H: 210, svg: `${flow('M10 60 H80', C.gas)}${flow('M270 60 H350', '#ff8a3a')}
  ${P('rot', `<rect x="80" y="40" width="190" height="90" rx="16" fill="${C.dark}" stroke="${C.steel}" stroke-width="2.4"/>${[0, 1].map(k => `<g>${[...Array(9)].map((_, i) => `<ellipse cx="${100 + i * 19}" cy="${70 + k * 30}" rx="7" ry="12" fill="none" stroke="${k ? C.oil : C.glow}" stroke-width="2"><animate attributeName="cx" values="${100 + i * 19};${119 + i * 19}" dur="${k ? .5 : .4}s" repeatCount="indefinite"/></ellipse>`).join('')}</g>`).join('')}`)}
  ${P('mot', `<rect x="280" y="140" width="70" height="46" rx="6" fill="#26303b" stroke="${C.steel}" stroke-width="2"/>`)}${P('ac', `<rect x="300" y="20" width="40" height="22" fill="${C.dark}" stroke="${C.liq}"/>`)}
  ${lbl(40, 52, 'filtered air in')}${lbl(175, 150, 'male + female rotors (oil-free)')}${lbl(315, 200, 'motor')}${lbl(320, 14, 'after-cooler')}${lbl(175, 205, e.tag || '')}`,
  parts: {rot: ['Screw rotors', 'Two meshing rotors trap air and squeeze it as it moves along — no valves, smooth flow. Oil-free type: timing gears keep the rotors from touching.'], mot: ['Motor', 'Load / unload or VFD control keeps header pressure.'], ac: ['After-cooler', 'Cools the air and condenses water, drained by an auto-drain.']}});

/* ================= steam turbine (generator or mechanical drive) ================= */
D.stg = e => { const g = e.stg || {}; const cond = g.type !== 'bp';
  return {H: 290, svg: `${flow('M20 12 H70 V40', C.steam)}${P('ttv', `<rect x="58" y="40" width="26" height="18" fill="#26303b" stroke="${C.red}" stroke-width="2"/>`)}${P('gv', `<rect x="90" y="40" width="40" height="18" fill="#26303b" stroke="${C.oil}" stroke-width="2"/>`)}
  ${flow('M84 49 H90', C.steam)}${flow('M130 49 H150 V78', C.steam)}
  ${P('hp', `<path d="M110 80 L200 66 V174 L110 160 Z" fill="${C.dark}" stroke="${C.steel}" stroke-width="2.4"/>`)}
  ${P('lp', `<path d="M200 60 L270 40 V200 L200 180 Z" fill="${C.dark}" stroke="${C.steel}" stroke-width="2.4"/>`)}
  <g class="pl-spin f" style="transform-origin:190px 120px;transform-box:view-box">${''}</g>
  ${[...Array(5)].map((_, i) => `<line x1="${122 + i * 16}" y1="${84 - i * 3}" x2="${122 + i * 16}" y2="${156 + i * 3}" stroke="${C.glow}" stroke-width="2.4" class="gl stgb"/>`).join('')}
  ${[...Array(3)].map((_, i) => `<line x1="${214 + i * 20}" y1="${62 - i * 7}" x2="${214 + i * 20}" y2="${178 + i * 7}" stroke="${C.glow}" stroke-width="3" class="gl stgb"/>`).join('')}
  ${P('shaft', `<line x1="80" y1="120" x2="350" y2="120" stroke="${C.steel}" stroke-width="6"/>`)}
  ${P('gland', `<rect x="100" y="112" width="8" height="16" fill="${C.grn}" opacity=".7"/><rect x="272" y="112" width="8" height="16" fill="${C.grn}" opacity=".7"/>`)}
  ${P('brg', `<rect x="88" y="110" width="8" height="20" fill="#26303b" stroke="${C.steel}"/><rect x="282" y="110" width="8" height="20" fill="#26303b" stroke="${C.steel}"/>`)}
  ${P('spd', `<circle cx="70" cy="120" r="9" fill="#26303b" stroke="#c9c2ff"/>`)}
  ${g.gen !== false ? P('gen', `<rect x="296" y="88" width="56" height="64" rx="8" fill="#22302a" stroke="${C.grn}" stroke-width="2"/><path d="M304 120 q6 -10 12 0 t12 0 t12 0" stroke="${C.grn}" fill="none"/>`) + lbl(324, 168, g.drive || 'generator') : P('gen', `<rect x="296" y="96" width="56" height="48" rx="8" fill="#26303b" stroke="${C.steel}"/>`) + lbl(324, 160, g.drive || 'compressor')}
  ${cond ? flow('M235 200 V230', C.steam, 2, 's') + P('cond', `<rect x="190" y="230" width="90" height="34" rx="6" fill="${C.dark}" stroke="${C.liq}" stroke-width="2"/><path d="M196 240h78M196 248h78M196 256h78" stroke="${C.liq}" opacity=".7"/>`) + lbl(235, 280, 'condenser (vacuum)') : flow('M235 200 V250 H340', C.steam, 2, 's') + lbl(300, 266, 'exhaust to LP header')}
  ${g.ext ? flow('M200 66 V24 H340', C.steam, 1.6, 's') + lbl(338, 18, 'extraction', 'end', C.steam, 9) : ''}
  ${P('tg', `<circle cx="300" cy="200" r="10" fill="#26303b" stroke="${C.steel}"/>`)}
  ${lbl(35, 8, 'HP steam', 'start', C.steam)}${lbl(71, 72, 'trip valve', 'middle', '#ff9aa8', 9)}${lbl(110, 72, 'governor valves', 'middle', C.oil, 9)}${lbl(155, 190, 'HP blades')}${lbl(235, 220, 'LP blades')}${lbl(70, 145, 'speed', 'middle', '#c9c2ff', 9)}${lbl(300, 222, 'turning gear', 'middle', '#cfd4d9', 9)}`,
  parts: {ttv: ['Trip & throttle (stop) valve', 'Closes in a fraction of a second when the trip oil pressure is dumped by the trip solenoids (overspeed, vibration, vacuum…).'], gv: ['Governor (control) valves', 'Open in sequence to let more steam in; positioned by the governor (Woodward / Triconex / Mark VIe).'], hp: ['HP section', 'Small, strong blades for high-pressure steam. Steam expands and its pressure and temperature drop.'], lp: ['LP section', 'Long blades for low-pressure, large-volume steam. Wet steam here erodes blades — that is why low steam temperature trips.'], shaft: ['Rotor shaft', 'Bently probes at each bearing (vibration X/Y), axial position at the thrust bearing, eccentricity during slow roll.'], gland: ['Gland seals', 'Labyrinth seals with gland steam keep air out (vacuum) and steam in; a gland steam condenser collects the leak-off.'], brg: ['Bearings', 'Journal + thrust bearings with lube oil; metal temperatures alarm / trip.'], spd: ['Speed pick-ups', 'Several probes: governor control and a separate 2oo3 overspeed protection.'], gen: [g.gen !== false ? 'Generator' : 'Driven machine', g.gen !== false ? 'Converts rotation to electricity at 3000 rpm (50 Hz). Synchronised to the grid; generator protection (differential, reverse power, loss of field) trips the turbine through the breaker.' : 'The compressor this turbine drives.'], cond: ['Surface condenser', 'Exhaust steam condenses on cooling-water tubes. The vacuum (~0.1 bar abs ⚠) gives the turbine more energy; ejectors / vacuum pumps remove air.'], tg: ['Turning gear', 'Slowly rotates the shaft when stopped hot so it does not bend (rotor bow). Must be engaged after shutdown.']}};
};

/* ================= gas turbine ================= */
D.gt = e => ({H: 250, svg: `${P('inl', `<rect x="6" y="70" width="34" height="100" fill="${C.dark}" stroke="${C.steel}"/><path d="M10 80h26M10 90h26M10 100h26M10 110h26M10 120h26M10 130h26M10 140h26M10 150h26M10 160h26" stroke="#4a5868"/>`)}
  ${P('igv', `<path d="M44 82 l6 -4 M44 158 l6 4" stroke="${C.oil}" stroke-width="3"/>`)}
  ${P('cmp', `<path d="M48 80 L150 98 V142 L48 160 Z" fill="${C.dark}" stroke="${C.steel}" stroke-width="2.4"/>${[...Array(10)].map((_, i) => `<line x1="${56 + i * 9.5}" y1="${82 + i * 1.6}" x2="${56 + i * 9.5}" y2="${158 - i * 1.6}" stroke="${mix('#2a7fd6', '#ffb347', i / 9)}" stroke-width="2" class="gl stgb"/>`).join('')}`)}
  ${P('comb', `<rect x="150" y="86" width="44" height="68" rx="8" fill="#1a1210" stroke="${C.hot}" stroke-width="2"/>${[0, 1, 2].map(i => `<path d="M${160 + i * 12} 140 q-5 -16 0 -34 q5 16 0 34" fill="${C.hot}" class="pl-fl gl" style="color:${C.hot};animation-delay:${i * .12}s"/>`).join('')}`)}
  ${P('trb', `<path d="M194 98 L262 80 V160 L194 142 Z" fill="${C.dark}" stroke="${C.steel}" stroke-width="2.4"/>${[0, 1, 2].map(i => `<line x1="${206 + i * 20}" y1="${96 - i * 5}" x2="${206 + i * 20}" y2="${144 + i * 5}" stroke="${C.hot}" stroke-width="3" class="gl stgb" style="color:${C.hot}"/>`).join('')}`)}
  ${P('exh', `<path d="M262 80 L300 64 V176 L262 160 Z" fill="#1a1210" stroke="${C.steel}"/>`)}${flow('M300 120 H352', C.hot, 3)}
  <line x1="0" y1="120" x2="270" y2="120" stroke="${C.steel}" stroke-width="5" opacity=".8"/>
  ${P('gen', `<rect x="4" y="190" width="70" height="44" rx="6" fill="#22302a" stroke="${C.grn}" stroke-width="2"/>`)}<path d="M40 170 V190" stroke="${C.steel}" stroke-width="4"/>
  ${P('fuel', `<rect x="150" y="190" width="70" height="30" rx="4" fill="#26303b" stroke="${C.oil}"/>`)}${flow('M185 190 V154', C.oil, 1.6)}
  ${P('fd', `<circle cx="172" cy="78" r="6" fill="none" stroke="#c9c2ff"/>`)}${P('ttx', `<g fill="none" stroke="${C.oil}">${[0, 1, 2].map(i => `<circle cx="${284}" cy="${86 + i * 34}" r="4"/>`).join('')}</g>`)}
  ${lbl(23, 64, 'air filter')}${lbl(99, 176, 'axial compressor')}${lbl(172, 70, 'flame det.', 'middle', '#c9c2ff', 9)}${lbl(228, 176, 'turbine')}${lbl(330, 112, 'exhaust → HRSG')}${lbl(39, 246, 'generator')}${lbl(185, 232, 'fuel gas skid')}`,
  parts: {inl: ['Air inlet filter house', 'Filters clean the air; high DP alarms (filters blocked → power drops).'], igv: ['Inlet guide vanes (IGV)', 'Adjust the air flow to keep the exhaust temperature high at part load (good for the HRSG).'], cmp: ['Axial compressor (~17 stages ⚠)', 'Squeezes air to ~15–20 bar ⚠ before combustion. Compressor washing keeps it efficient; surge protected by bleed valves at start-up.'], comb: ['Combustors', 'Fuel burns with the compressed air (~1300 °C+ ⚠). Flame detectors (2oo3 / 2oo4) trip the fuel on flame loss.'], trb: ['Turbine (3 stages ⚠)', 'Hot gas expands and drives both the compressor and the generator. Blades are air-cooled.'], exh: ['Exhaust diffuser', 'Exhaust thermocouples (many, around the ring) — temperature spread shows a combustion problem.'], gen: ['Generator', 'Driven through the load gear (or directly). Synchronised to the grid.'], fuel: ['Fuel gas skid', 'Filters, heater, stop/speed-ratio valve and gas control valves. Stop valve closes on any trip.'], fd: ['Flame detectors', 'UV / IR; voted — loss of flame trips the GT.'], ttx: ['Exhaust thermocouples', 'Control the firing temperature and protect against hot spots.']}});

/* ================= drum internals, deaerator, condenser, dampers, stack ================= */
D.drum2 = e => ({H: 230, svg: `${flow('M20 120 H70', C.liq)}${flow('M180 30 V10 H340', C.steam)}${flow('M120 190 V222', C.liq, 2, 's')}${flow('M250 222 V190', '#9fd8ff', 2)}
  ${P('shell', `<rect x="60" y="34" width="250" height="156" rx="74" fill="${C.dark}" stroke="${C.steel}" stroke-width="3"/>`)}
  ${P('water', `<g class="pl-slosh" id="d2w"><path d="M64 118 H306 V150 Q306 186 250 186 H120 Q64 186 64 150 Z" fill="${C.liq}" opacity=".5"/></g>`)}
  ${P('cyc', `<g stroke="${C.steel}" fill="none">${[0, 1, 2, 3].map(i => `<rect x="${150 + i * 26}" y="86" width="14" height="40" rx="5"/>`).join('')}</g>`)}
  ${P('dem', `<rect x="120" y="46" width="130" height="10" fill="url(#hh2)" stroke="${C.steel}"/><defs><pattern id="hh2" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 6L6 0" stroke="${C.steel}"/></pattern></defs>`)}
  ${P('fw', `<line x1="70" y1="130" x2="146" y2="130" stroke="${C.liq}" stroke-width="3"/>`)}${P('cbd', `<line x1="240" y1="160" x2="300" y2="160" stroke="#c9973b" stroke-width="2" stroke-dasharray="3 2"/>`)}
  ${P('lt', `<g fill="none" stroke="${C.oil}">${[0, 1, 2].map(i => `<circle cx="${330}" cy="${80 + i * 30}" r="8"/>`).join('')}<line x1="310" y1="80" x2="322" y2="80"/><line x1="310" y1="140" x2="322" y2="140"/></g>`)}
  ${[0, 1, 2, 3].map(i => `<circle cx="${160 + i * 26}" cy="120" r="2.5" fill="#fff" class="pl-bub" style="animation-delay:${i * .4}s"/>`).join('')}
  ${lbl(40, 112, 'feed water')}${lbl(260, 8, 'saturated steam → SH')}${lbl(120, 214, 'downcomers', 'end')}${lbl(258, 214, 'risers (steam + water)', 'start')}${lbl(340, 175, 'LT A/B/C', 'middle', C.oil, 9)}`,
  parts: {shell: ['Steam drum', 'Thick-walled drum holding water and steam at boiling point. Heating / cooling rate is limited to protect it from stress.'], water: ['Water level', 'Normal around the centre line. Low → tubes overheat; high → water carried into the superheater and turbine.'], cyc: ['Cyclone separators', 'The steam-water mixture from the risers spins in cyclones: water is thrown out, steam goes up.'], dem: ['Demister / scrubber', 'Removes the last droplets so the steam is dry.'], fw: ['Feed water distributor', 'Spreads incoming water along the drum.'], cbd: ['Continuous blowdown', 'Takes water near the surface where salts concentrate; controlled by conductivity.'], lt: ['Level transmitters (3)', 'DP type with a condensate reference leg; density-compensated for pressure. 2oo3 voting for the LL / HH trips; a separate gauge / remote level for checks.']}});
D.dea = e => ({H: 220, svg: `${flow('M20 40 H100', C.liq)}${flow('M20 90 H90', C.steam, 2, 's')}${flow('M180 200 V218 H340', C.liq)}${flow('M250 20 V6 H340', '#9fb0c0', 1.4, 's')}
  ${P('head', `<rect x="100" y="20" width="60" height="70" rx="14" fill="${C.dark}" stroke="${C.steel}" stroke-width="2"/>${[0, 1, 2, 3].map(i => `<circle cx="${112 + i * 12}" cy="34" r="2" fill="${C.liq}" class="pl-drop" style="animation-delay:${i * .35}s;animation-duration:1.6s"/>`).join('')}`)}
  ${P('stor', `<rect x="60" y="100" width="240" height="96" rx="44" fill="${C.dark}" stroke="${C.steel}" stroke-width="2.4"/><rect x="64" y="140" width="232" height="52" rx="22" fill="${C.liq}" opacity=".45"/>`)}
  ${P('vent', `<line x1="130" y1="20" x2="130" y2="8" stroke="#9fb0c0" stroke-width="2"/><line x1="130" y1="8" x2="250" y2="8" stroke="#9fb0c0"/>`)}
  ${lbl(55, 32, 'condensate + make-up')}${lbl(50, 82, 'LP steam')}${lbl(300, 0, 'vent (O₂, CO₂)', 'end')}${lbl(300, 212, 'to BFW pumps', 'end')}${lbl(180, 172, e.tag || '')}`,
  parts: {head: ['Deaerating head', 'Water is sprayed into rising LP steam; heated to boiling, dissolved O₂ and CO₂ come out and are vented.'], stor: ['Storage section', 'Holds hot deaerated water; level control (make-up) and low-low level trip of the BFW pumps.'], vent: ['Vent', 'A small continuous vent carries the gases away with a little steam.']}});
D.condenser = e => ({H: 230, svg: `${flow('M180 8 V40', C.steam, 3, 's')}${flow('M10 110 H60', C.liq)}${flow('M300 140 H350', '#ff8a3a', 2, 's')}${flow('M180 196 V222 H340', C.liq)}
  ${P('shell', `<rect x="60" y="40" width="240" height="140" rx="16" fill="${C.dark}" stroke="${C.steel}" stroke-width="2.4"/>`)}
  ${P('tubes', `<g stroke="${C.liq}" opacity=".85">${[0, 1, 2, 3, 4, 5].map(i => `<line x1="66" y1="${80 + i * 12}" x2="294" y2="${80 + i * 12}" class="pl-flow s"/>`).join('')}</g>`)}
  ${[0, 1, 2, 3, 4].map(i => `<circle cx="${110 + i * 35}" cy="62" r="2.5" fill="#fff" class="pl-drop" style="animation-delay:${i * .3}s;animation-duration:1.8s"/>`).join('')}
  ${P('hw', `<rect x="140" y="180" width="80" height="18" fill="${C.liq}" opacity=".6" stroke="${C.steel}"/>`)}
  ${P('air', `<circle cx="300" cy="60" r="10" fill="#26303b" stroke="#9fb0c0"/>`)}
  ${lbl(195, 20, 'turbine exhaust steam', 'start', C.steam)}${lbl(30, 102, 'CW in')}${lbl(325, 132, 'CW out')}${lbl(180, 214, 'hotwell → condensate pumps')}${lbl(310, 84, 'air removal', 'start', '#9fb0c0', 9)}`,
  parts: {shell: ['Condenser shell', 'Steam condenses on the cold tubes; the volume collapses, creating vacuum.'], tubes: ['Cooling-water tubes', 'Fouled tubes or low CW flow → vacuum drops → turbine trips on low vacuum. A tube leak contaminates the condensate (conductivity alarm).'], hw: ['Hotwell', 'Collects condensate; level controlled by recirculation / make-up.'], air: ['Air removal (ejectors / vacuum pumps)', 'Remove air leaking in through glands and flanges. Without them vacuum is lost.']}});
D.damper = e => { const st = e.stack; return {H: 220, svg: `${flow(st ? 'M10 180 H140' : 'M10 120 H120', C.hot, 3)}
  ${st ? P('duct', `<rect x="140" y="40" width="80" height="170" fill="#1a1210" stroke="${C.steel}" stroke-width="2"/>`) + flow('M180 200 V10', '#9fb0c0', 3, 's') : P('duct', `<path d="M120 90 H200 V10 H250 V90 H340 V150 H120 Z" fill="#1a1210" stroke="${C.steel}" stroke-width="2"/>`) + flow('M220 110 V16', '#ffb347', 2, 's') + flow('M220 120 H340', C.hot, 2)}
  ${P('blade', st ? `<g class="dmpB" style="transform-origin:180px 110px;transform-box:view-box"><rect x="146" y="106" width="68" height="8" fill="${C.oil}"/></g>` : `<g class="dmpB" style="transform-origin:200px 120px;transform-box:view-box"><rect x="196" y="88" width="8" height="60" fill="${C.oil}"/></g>`)}
  ${P('act', `<rect x="${st ? 226 : 260}" y="${st ? 98 : 160}" width="40" height="24" rx="4" fill="#26303b" stroke="${C.steel}"/>`)}
  ${P('zs', `<circle cx="${st ? 280 : 316}" cy="${st ? 110 : 172}" r="7" fill="none" stroke="${C.grn}"/>`)}
  ${P('seal', `<rect x="${st ? 100 : 130}" y="${st ? 60 : 160}" width="30" height="20" rx="4" fill="#26303b" stroke="#9fb0c0"/>`)}
  ${st ? lbl(60, 172, 'from HRSG') + lbl(200, 8, 'to atmosphere', 'start') : lbl(60, 112, 'GT exhaust') + lbl(225, 8, 'bypass stack', 'start') + lbl(320, 112, 'to HRSG', 'end')}
  ${lbl(st ? 246 : 280, st ? 136 : 198, 'actuator')}${lbl(st ? 292 : 316, st ? 98 : 160, 'ZSO/ZSC', 'start', C.grn, 9)}${lbl(st ? 115 : 145, st ? 54 : 192, 'seal air', 'middle', '#9fb0c0', 9)}`,
  parts: {duct: [st ? 'HRSG outlet duct' : 'Diverter box', st ? 'Leads to the main stack.' : 'One blade sends the GT exhaust either up the bypass stack or into the HRSG.'], blade: ['Damper blade', st ? 'Open when the GT runs. Closed only when the GT is stopped (keeps the HRSG warm).' : 'Moves slowly to the HRSG side (warm-up) and fast to the bypass side on an HRSG trip.'], act: ['Actuator', 'Hydraulic (fast close) or electric. Position transmitter ZT for the DCS.'], zs: ['Limit switches', 'ZSO / ZSC prove the position. Permissives (e.g. duct burner) need the proven position; disagreement raises "damper fault".'], seal: ['Seal air fans', 'Blow air into the blade seals so hot gas cannot leak to the closed side (people may work there).']}} };
D.stack = e => ({H: 230, svg: `${flow('M40 200 H150', '#ff8a3a', 3, 's')}${P('st', `<path d="M150 210 V20 H200 V210 Z" fill="${C.dark}" stroke="${C.steel}" stroke-width="2"/>`)}${flow('M175 200 V8', '#9fb0c0', 3, 's')}
  ${P('cems', `<rect x="210" y="90" width="46" height="30" rx="4" fill="#26303b" stroke="${C.oil}"/><line x1="200" y1="105" x2="210" y2="105" stroke="${C.oil}"/>`)}${P('tt', `<circle cx="140" cy="140" r="7" fill="none" stroke="${C.oil}"/>`)}
  ${lbl(90, 192, 'flue gas from HRSG')}${lbl(233, 136, 'CEMS (NOx, CO, O₂)')}${lbl(120, 144, 'TT', 'end', C.oil, 9)}`, parts: {st: ['Stack', 'Releases cooled flue gas high above the plant.'], cems: ['CEMS analysers', 'Continuous emission monitoring: NOx, CO, O₂ — reported to the environment authority.'], tt: ['Stack temperature', 'Shows how much heat the HRSG recovered (~100–150 °C ⚠).']}});

/* ================= simulators ================= */
const simUI = (B, html) => { B.innerHTML = `<div class="pl-sec">${html}</div>`; return B.firstChild };
const kv = (id, l) => `<div><small>${l}</small><b id="${id}">—</b></div>`;
const loop = (B, fn, ms = 200) => { const iv = setInterval(() => { if (!document.body.contains(B)) return clearInterval(iv); fn() }, ms); B._stop = () => clearInterval(iv) };

/* compressor map with anti-surge control */
SIM.surge = (B, e) => {
  const W = 300, H = 170, X0 = 34, Y0 = 10, fx = f => X0 + f / 130 * W, hy = hd => Y0 + H - hd / 130 * H;
  const surgeF = hd => 22 + hd * .5;               // surge line: min flow for a head
  const head = (sp, f) => Math.max(0, sp * sp / 100 * (1.15 - .0035 * f * 100 / Math.max(30, sp)));
  const st = {sp: 90, dem: 70, asv: 0, man: false, manAsv: 0, trip: false, surge: 0, osc: 0, cnt: 0, lo: false};
  const box = simUI(B, `<h4>Compressor map & anti-surge</h4><p class="tsmall">Move the process demand down and watch the anti-surge controller open the recycle valve to keep the machine right of the surge line. Switch the valve to manual and close it to see surge.</p>
   <svg viewBox="0 0 340 200" style="width:100%;background:#11161c;border-radius:12px" id="smap"></svg>
   <div class="cs-kv" style="margin-top:8px">${kv('sSp', 'Speed')}${kv('sFl', 'Flow through machine')}${kv('sHd', 'Head')}${kv('sAsv', 'Anti-surge valve')}${kv('sMg', 'Surge margin')}${kv('sSt', 'State')}</div>
   <label class="tsmall">Speed (governor) <input type="range" id="iSp" min="60" max="115" value="90" style="width:100%"></label>
   <label class="tsmall">Process demand (flow to users) <input type="range" id="iDm" min="0" max="110" value="70" style="width:100%"></label>
   <div class="cs-chips"><button class="tbtn" id="bMan">Anti-surge: AUTO</button><button class="tbtn" id="bClose">Close valve (manual)</button><button class="tbtn" id="bLo">Lube oil low-low</button><button class="tbtn pri" id="bRst">Reset & restart</button>${e.cut ? '<button class="tbtn" id="bFull">Full protection simulator</button>' : ''}</div>
   <p class="pl-warn">⚠ Typical map shape for learning. Overspeed trips at 110 % (2oo3) and is never bypassed.</p>`);
  const g = id => $q('#' + id, box);
  g('iSp').oninput = ev => st.sp = +ev.target.value; g('iDm').oninput = ev => st.dem = +ev.target.value;
  g('bMan').onclick = () => { st.man = !st.man; st.manAsv = st.asv; g('bMan').textContent = 'Anti-surge: ' + (st.man ? 'MANUAL' : 'AUTO') };
  g('bClose').onclick = () => { st.man = true; st.manAsv = 0; g('bMan').textContent = 'Anti-surge: MANUAL' };
  g('bLo').onclick = () => { st.lo = true };
  g('bRst').onclick = () => { Object.assign(st, {sp: 90, dem: 70, trip: false, surge: 0, cnt: 0, lo: false, man: false}); g('iSp').value = 90; g('iDm').value = 70; g('bMan').textContent = 'Anti-surge: AUTO' };
  const fb = g('bFull'); if (fb) fb.onclick = () => { otCut(e.cut); setTimeout(() => { const t = document.querySelector('#cTabs [data-t=sim]'); t && t.click() }, 150) };
  let why = '';
  loop(B, () => {
    if (!st.trip && (st.sp > 110 || st.lo || st.cnt >= 3)) { st.trip = true; why = st.sp > 110 ? 'Overspeed (2oo3)' : st.lo ? 'Lube oil pressure low-low' : 'Repeated surge'; vib([300, 100, 300]) }
    if (st.trip) { st.sp = Math.max(0, st.sp - 1.5); g('iSp').value = st.sp }
    const hd = head(st.sp, st.dem); const ctl = surgeF(hd) * 1.1;
    let asv = st.trip ? 100 : st.man ? st.manAsv : Math.max(0, Math.min(100, (ctl - st.dem) * 2.2));
    st.asv += (asv - st.asv) * (asv > st.asv ? .5 : .08);       // fast open, slow close
    let f = st.dem + st.asv * .55; const hdr = head(st.sp, f);
    const inSurge = !st.trip && st.sp > 30 && f < surgeF(hdr);
    if (inSurge) { st.osc += .9; f = f + Math.sin(st.osc * 3) * 18; if (Math.sin(st.osc * 3) > .95) { st.cnt++; vib(120) } } else st.osc = 0;
    const mg = (f - surgeF(hdr)) / surgeF(hdr) * 100;
    // draw map
    let s = `<g stroke="#2f353b">${[0, 25, 50, 75, 100, 125].map(v => `<line x1="${fx(v)}" y1="${Y0}" x2="${fx(v)}" y2="${Y0 + H}"/><text x="${fx(v)}" y="${Y0 + H + 12}" fill="#98a1aa" font-size="8" text-anchor="middle">${v}%</text>`).join('')}</g>`;
    [70, 80, 90, 100, 105].forEach(sp => { const pts = []; for (let q = 10; q <= 125; q += 5) { const hh = head(sp, q); if (q >= surgeF(hh) * .95) pts.push(fx(q) + ',' + hy(hh)) } s += `<polyline points="${pts.join(' ')}" fill="none" stroke="#3a4a5c"/><text x="${fx(125)}" y="${hy(head(sp, 125)) - 2}" fill="#6b7a8c" font-size="8" text-anchor="end">${sp}%</text>` });
    const sl = [], cl = []; for (let hh = 10; hh <= 125; hh += 5) { sl.push(fx(surgeF(hh)) + ',' + hy(hh)); cl.push(fx(surgeF(hh) * 1.1) + ',' + hy(hh)) }
    s += `<polyline points="${sl.join(' ')}" fill="none" stroke="${C.red}" stroke-width="2"/><polyline points="${cl.join(' ')}" fill="none" stroke="#ffd166" stroke-dasharray="4 3"/>`;
    s += `<text x="${fx(surgeF(110)) - 4}" y="${hy(110)}" fill="${C.red}" font-size="9" text-anchor="end">surge line</text><text x="${fx(surgeF(110) * 1.1) + 4}" y="${hy(110)}" fill="#ffd166" font-size="9">control line</text>`;
    s += `<circle cx="${fx(Math.max(0, f))}" cy="${hy(hdr)}" r="6" fill="${inSurge ? C.red : st.trip ? '#98a1aa' : C.grn}" class="gl" style="color:${inSurge ? C.red : C.grn}"/><text x="${X0 + W / 2}" y="${Y0 + H + 26}" fill="#98a1aa" font-size="9" text-anchor="middle">flow →   (head ↑)</text>`;
    g('smap').innerHTML = s;
    g('sSp').textContent = st.sp.toFixed(0) + ' %'; g('sFl').textContent = Math.max(0, f).toFixed(0) + ' %'; g('sHd').textContent = hdr.toFixed(0) + ' %'; g('sAsv').textContent = st.asv.toFixed(0) + ' % open'; g('sMg').textContent = mg.toFixed(0) + ' %';
    const S2 = g('sSt'); S2.textContent = st.trip ? 'TRIPPED — ' + why : inSurge ? 'SURGE! (' + st.cnt + ')' : st.asv > 5 ? 'Recycling' : 'Normal'; S2.style.color = st.trip || inSurge ? C.red : st.asv > 5 ? '#ffd166' : C.grn;
    // animate the drawing's anti-surge valve if visible elsewhere on page
  }, 150);
};

/* steam turbine: generator (sync / load) or mechanical drive */
SIM.stg = (B, e) => {
  const gen = (e.stg || {}).gen !== false, cond = (e.stg || {}).type !== 'bp';
  const st = {gv: 0, cw: 100, spd: 0, mw: 0, vac: cond ? .1 : 0, exh: 45, brk: false, trip: false, lo: false, why: '', warm: 0, run: false};
  const box = simUI(B, `<h4>${gen ? 'Steam turbine generator' : 'Steam turbine (compressor driver)'}</h4><p class="tsmall">${gen ? 'Start → warm up → roll to 3000 rpm → synchronise → load. Try a load rejection (breaker opens at full load) or lose cooling water to see the protections.' : 'Open the governor valve to run up. Lose cooling water / lube oil, or overspeed, to see the trips.'}</p>
   <svg viewBox="0 0 340 120" style="width:100%;background:#11161c;border-radius:12px" id="tv"><g id="tvR" style="transform-origin:170px 60px;transform-box:view-box"><rect x="60" y="56" width="220" height="8" fill="${C.steel}"/>${[0, 1, 2, 3, 4, 5, 6].map(i => `<rect x="${90 + i * 22}" y="${30 - i}" width="4" height="${60 + 2 * i}" fill="${C.glow}"/>`).join('')}</g><text x="170" y="112" fill="#98a1aa" font-size="9" text-anchor="middle" id="tvT"></text></svg>
   <div class="cs-kv" style="margin-top:8px">${kv('tSp', 'Speed')}${gen ? kv('tMw', 'Load') : kv('tMw', 'Power')}${cond ? kv('tVac', 'Condenser pressure') : kv('tVac', 'Exhaust')}${kv('tEx', 'Exhaust temp.')}${kv('tGv', 'Governor valve')}${kv('tSt', 'State')}</div>
   <label class="tsmall">Governor valve / load demand <input type="range" id="iGv" min="0" max="100" value="0" style="width:100%"></label>
   ${cond ? '<label class="tsmall">Cooling water to condenser <input type="range" id="iCw" min="0" max="100" value="100" style="width:100%"></label>' : ''}
   <div class="cs-chips"><button class="tbtn pri" id="bSt">Start (warm-up)</button>${gen ? '<button class="tbtn" id="bSync">Synchronise</button><button class="tbtn" id="bRej">Load rejection</button>' : ''}<button class="tbtn" id="bLo">Lube oil low-low</button><button class="tbtn" id="bRs">Reset</button></div>
   <p class="pl-warn">⚠ Typical values. Trips: overspeed 110 % (2oo3) · vacuum low · lube oil low-low · exhaust temp high · vibration · axial.</p>`);
  const g = id => $q('#' + id, box);
  g('iGv').oninput = ev => st.gv = +ev.target.value; const cw = g('iCw'); if (cw) cw.oninput = ev => st.cw = +ev.target.value;
  g('bSt').onclick = () => { if (st.trip) return toast('Reset the trip first'); st.run = true; st.warm = 0 };
  const sy = g('bSync'); if (sy) sy.onclick = () => { if (Math.abs(st.spd - 3000) > 30) return toast('Speed must be ~3000 rpm to synchronise'); st.brk = true; toast('Breaker closed — generator on the grid') };
  const rj = g('bRej'); if (rj) rj.onclick = () => { if (!st.brk) return toast('Synchronise and load first'); st.brk = false; toast('Breaker opened at load!') };
  g('bLo').onclick = () => st.lo = true;
  g('bRs').onclick = () => { if (st.spd > 50) return toast('Wait until the turbine has stopped'); Object.assign(st, {trip: false, lo: false, why: '', gv: 0, run: false}); g('iGv').value = 0 };
  let ang = 0;
  loop(B, () => {
    const rated = gen ? 3000 : 10000;
    if (st.run && st.warm < 100) st.warm += 2;                      // warm-up holds
    const steam = st.trip || !st.run ? 0 : st.gv * (st.warm >= 100 ? 1 : .15);
    if (cond) { const target = .08 + (100 - st.cw) / 100 * .5 + steam / 100 * .03; st.vac += (target - st.vac) * .05 }
    if (gen && st.brk) { st.spd += (3000 - st.spd) * .3; st.mw += (steam * .3 - st.mw) * .08 }
    else { const acc = steam * (rated / 100) * .9 - st.spd * .7; st.spd = Math.max(0, st.spd + acc * .02 * (gen ? 1 : .5)); st.mw = 0 }
    st.exh += ((cond ? 40 + st.vac * 200 : 160) + (steam < 10 && st.spd > 500 ? 60 : 0) - st.exh) * .05;
    if (!st.trip) { const w = st.spd > rated * 1.1 ? 'Overspeed (2oo3)' : cond && st.spd > 300 && st.vac > .3 ? 'Condenser vacuum low' : st.lo ? 'Lube oil pressure low-low' : st.exh > 120 && cond ? 'Exhaust temperature high' : '';
      if (w) { st.trip = true; st.why = w; st.brk = false; vib([300, 100, 300]) } }
    ang = (ang + st.spd / rated * 40) % 360; g('tvR').style.transform = `rotate(${0}deg)`; g('tvR').querySelectorAll('rect').forEach((r, i) => { if (i) r.setAttribute('x', 90 + (i - 1) * 22 + Math.sin(ang / 57 + i) * 2) });
    g('tvT').textContent = st.trip ? 'Trip valve CLOSED' : st.run ? (st.warm < 100 ? 'Warming up (low steam hold)…' : 'Running') : 'Stopped — turning gear';
    g('tSp').textContent = st.spd.toFixed(0) + ' rpm'; g('tMw').textContent = gen ? st.mw.toFixed(1) + ' MW' : (steam * .2).toFixed(1) + ' MW'; if (cond) g('tVac').textContent = st.vac.toFixed(2) + ' bar a'; else g('tVac').textContent = 'to LP header';
    g('tEx').textContent = st.exh.toFixed(0) + ' °C'; g('tGv').textContent = steam.toFixed(0) + ' %';
    const S2 = g('tSt'); S2.textContent = st.trip ? 'TRIP: ' + st.why : st.brk ? 'On grid' : st.spd > 50 ? 'Rolling' : 'Stopped'; S2.style.color = st.trip ? C.red : st.brk ? C.grn : '#ffd166';
  });
};

/* gas turbine start sequence and trips */
SIM.gt = (B, e) => {
  const SEQ = ['Off', 'Cranking', 'Purge', 'Ignition', 'Accelerating', 'Full speed no load', 'Synchronised'];
  const st = {i: 0, t: 0, ld: 0, exh: 30, spd: 0, flame: false, trip: '', want: 0};
  const box = simUI(B, `<h4>Gas turbine — start sequence & protections</h4>
   <div class="cs-kv">${kv('gSq', 'Sequence')}${kv('gSp', 'Speed')}${kv('gLd', 'Load')}${kv('gEx', 'Exhaust temp.')}${kv('gFl', 'Flame (2oo3)')}${kv('gSt', 'State')}</div>
   <label class="tsmall">Load setpoint <input type="range" id="iLd" min="0" max="100" value="0" style="width:100%"></label>
   <div class="cs-chips"><button class="tbtn pri" id="bS">Start</button><button class="tbtn" id="bF">Flame loss</button><button class="tbtn" id="bG">Gas leak in enclosure</button><button class="tbtn" id="bT">Normal stop</button><button class="tbtn" id="bR">Reset</button></div>
   <p class="tsmall">The GT exhaust heats the HRSG: at higher load the exhaust gets hotter and more steam is made. A GT trip trips the duct burner and the HRSG steam drops quickly.</p>`);
  const g = id => $q('#' + id, box);
  g('iLd').oninput = ev => st.want = +ev.target.value;
  g('bS').onclick = () => { if (st.trip) return toast('Reset first'); if (st.i === 0) { st.i = 1; st.t = 0 } };
  g('bF').onclick = () => { if (st.flame) st.trip = 'Loss of flame' }; g('bG').onclick = () => { st.trip = 'Gas detected 2oo3 — fuel cut, CO₂ release' };
  g('bT').onclick = () => { st.i = 0; st.flame = false }; g('bR').onclick = () => { if (st.spd > 100) return toast('Wait until stopped'); st.trip = ''; st.i = 0 };
  loop(B, () => {
    st.t++;
    if (st.trip) { st.i = 0; st.flame = false }
    if (st.i === 1 && st.t > 10) { st.i = 2; st.t = 0 } if (st.i === 2 && st.t > 20) { st.i = 3; st.t = 0 } if (st.i === 3 && st.t > 5) { st.flame = true; st.i = 4; st.t = 0 }
    if (st.i === 4 && st.spd > 2950) { st.i = 5; st.t = 0 } if (st.i === 5 && st.t > 10) st.i = 6;
    const tgt = st.i === 0 ? 0 : st.i <= 2 ? 700 : 3000; st.spd += (tgt - st.spd) * (st.i === 0 ? .03 : .06);
    st.ld += ((st.i === 6 ? st.want : 0) - st.ld) * .05;
    st.exh += ((st.flame ? 380 + st.ld * 1.8 : 30 + st.spd / 3000 * 40) - st.exh) * .06;
    g('gSq').textContent = SEQ[st.i]; g('gSp').textContent = st.spd.toFixed(0) + ' rpm'; g('gLd').textContent = (st.ld * 1.3).toFixed(0) + ' MW ⚠';
    g('gEx').textContent = st.exh.toFixed(0) + ' °C'; g('gFl').textContent = st.flame ? 'YES' : 'no';
    const S2 = g('gSt'); S2.textContent = st.trip ? 'TRIP: ' + st.trip : st.i === 6 ? 'On grid' : st.i ? 'Starting' : 'Stopped'; S2.style.color = st.trip ? C.red : st.i === 6 ? C.grn : '#ffd166';
  });
};

/* drum shrink & swell with single vs 3-element control */
SIM.drum = (B, e) => {
  const st = {lvl: 50, steam: 60, fw: 60, p: 100, mode: 3, trip: false, swell: 0, hist: []};
  const box = simUI(B, `<h4>Drum level: shrink & swell</h4><p class="tsmall">Increase the steam demand suddenly. Pressure falls, bubbles grow and the level first <b>rises</b> (swell) — then falls. Single-element control is fooled and cuts the feed water; 3-element control uses steam flow to act correctly.</p>
   <svg viewBox="0 0 340 140" style="width:100%;background:#11161c;border-radius:12px" id="dl"></svg>
   <div class="cs-kv" style="margin-top:8px">${kv('dLv', 'Drum level')}${kv('dSf', 'Steam flow')}${kv('dFw', 'Feed water')}${kv('dSt', 'State')}</div>
   <label class="tsmall">Steam demand <input type="range" id="iSf" min="20" max="100" value="60" style="width:100%"></label>
   <div class="cs-chips"><span class="tchip on" data-m="3">3-element</span><span class="tchip" data-m="1">Single element</span><button class="tbtn" id="bBfw">BFW pump trip</button><button class="tbtn" id="bR">Reset</button></div>
   <p class="pl-warn">⚠ Trips: level low-low and high-high, 2oo3 → duct burner trip, diverter damper to bypass (GT keeps running).</p>`);
  const g = id => $q('#' + id, box); let bfw = true;
  g('iSf').oninput = ev => st.steam = +ev.target.value;
  box.addEventListener('click', ev => { const c = ev.target.closest('[data-m]'); if (c) { st.mode = +c.dataset.m; box.querySelectorAll('[data-m]').forEach(x => x.classList.toggle('on', x === c)) } });
  g('bBfw').onclick = () => { bfw = false; toast('Running BFW pump tripped — standby fails to start') };
  g('bR').onclick = () => { Object.assign(st, {lvl: 50, trip: false, swell: 0, fw: st.steam}); bfw = true };
  let lastS = st.steam;
  loop(B, () => {
    const dS = st.steam - lastS; lastS = st.steam; st.swell += dS * .9; st.swell *= .94;   // swell appears on load increase, decays
    const shown = st.lvl + st.swell;
    let want = st.mode === 3 ? st.steam + (50 - shown) * .8 : st.fw + (50 - shown) * .12;
    if (!bfw || st.trip) want = 0; st.fw += (Math.max(0, Math.min(130, want)) - st.fw) * .15;
    st.lvl += (st.fw - (st.trip ? 0 : st.steam)) * .02;
    if (!st.trip && (shown < 15 || shown > 85)) { st.trip = true; vib([300, 100, 300]); st.tw = shown < 15 ? 'LEVEL LOW-LOW' : 'LEVEL HIGH-HIGH' }
    st.hist.push(shown); if (st.hist.length > 150) st.hist.shift();
    let s = `<rect x="20" y="10" width="300" height="120" fill="none" stroke="#2f353b"/><line x1="20" y1="${130 - 15 * 1.2}" x2="320" y2="${130 - 15 * 1.2}" stroke="${C.red}" stroke-dasharray="4 3"/><line x1="20" y1="${130 - 85 * 1.2}" x2="320" y2="${130 - 85 * 1.2}" stroke="${C.red}" stroke-dasharray="4 3"/><line x1="20" y1="70" x2="320" y2="70" stroke="#3a4148"/>`;
    s += `<polyline points="${st.hist.map((v, i) => (20 + i * 2) + ',' + (130 - Math.max(0, Math.min(100, v)) * 1.2)).join(' ')}" fill="none" stroke="${C.liq}" stroke-width="2"/><text x="24" y="22" fill="#98a1aa" font-size="9">HH 85 %</text><text x="24" y="${130 - 15 * 1.2 - 4}" fill="#98a1aa" font-size="9">LL 15 %</text>`;
    g('dl').innerHTML = s;
    g('dLv').textContent = shown.toFixed(1) + ' %'; g('dSf').textContent = st.steam.toFixed(0) + ' %'; g('dFw').textContent = st.fw.toFixed(0) + ' %';
    const S2 = g('dSt'); S2.textContent = st.trip ? 'TRIP — ' + st.tw : Math.abs(st.swell) > 3 ? (st.swell > 0 ? 'Swell' : 'Shrink') : 'Normal'; S2.style.color = st.trip ? C.red : Math.abs(st.swell) > 3 ? '#ffd166' : C.grn;
  });
};

/* superheater attemperator */
SIM.attemp = (B, e) => {
  const st = {ld: 60, sp: 485, spray: 20, t: 480, fail: false, auto: true};
  const box = simUI(B, `<h4>Superheater outlet temperature (attemperator)</h4><div class="cs-kv">${kv('aT', 'Steam temperature')}${kv('aS', 'Spray valve')}${kv('aG', 'Gas / firing')}${kv('aSt', 'State')}</div>
   <label class="tsmall">Duct burner firing / GT load <input type="range" id="iL" min="20" max="100" value="60" style="width:100%"></label>
   <div class="cs-chips"><button class="tbtn" id="bF">Spray valve fails closed</button><button class="tbtn" id="bR">Repair</button></div><p class="tsmall">More firing → hotter steam → the controller opens the spray (boiler feed water injected between superheater stages). If the spray fails, temperature rises to the alarm and trip limits (turbine and superheater protection).</p>`);
  const g = id => $q('#' + id, box); g('iL').oninput = ev => st.ld = +ev.target.value; g('bF').onclick = () => st.fail = true; g('bR').onclick = () => st.fail = false;
  loop(B, () => { const want = st.fail ? 0 : Math.max(0, Math.min(100, st.spray + (st.t - st.sp) * .4)); st.spray += (want - st.spray) * .2;
    st.t += (420 + st.ld * 1.6 - st.spray * 1.1 - st.t) * .06;
    g('aT').textContent = st.t.toFixed(0) + ' °C'; g('aS').textContent = st.spray.toFixed(0) + ' %'; g('aG').textContent = st.ld + ' %';
    const S2 = g('aSt'); S2.textContent = st.t > 540 ? 'HIGH-HIGH — duct burner trip ⚠' : st.t > 510 ? 'High alarm' : 'Normal'; S2.style.color = st.t > 510 ? C.red : C.grn; });
};

/* ================= whole HRSG train with diverter damper ================= */
function trainSvg() {
  return `<svg viewBox="0 0 360 330" style="width:100%;display:block" id="hT">
  <defs><linearGradient id="gasG" x1="0" x2="1"><stop offset="0" stop-color="#ff4a2a"/><stop offset=".55" stop-color="#ffb347"/><stop offset="1" stop-color="#e8d27a"/></linearGradient></defs>
  ${P('gt', `<path d="M6 92 L52 100 V136 L6 144 Z" fill="${C.dark}" stroke="${C.steel}" stroke-width="2"/>`)}<text x="28" y="160" fill="#cfd4d9" font-size="9" text-anchor="middle">GT</text>
  ${P('dmp', `<rect x="52" y="96" width="30" height="44" fill="#1a1210" stroke="${C.steel}"/><g id="hBl" style="transform-origin:67px 118px;transform-box:view-box"><rect x="64" y="98" width="6" height="40" fill="${C.oil}"/></g>`)}
  ${P('byp', `<rect x="56" y="10" width="22" height="86" fill="#1a1210" stroke="${C.steel}"/>`)}<path id="hBy" d="M67 100 V12" stroke="#ffb347" stroke-width="3" fill="none" class="pl-flow" opacity="0"/>
  ${P('hrsg', `<rect x="82" y="96" width="200" height="44" fill="#1a1210" stroke="${C.steel}" stroke-width="2"/>`)}<rect x="84" y="98" width="196" height="40" fill="url(#gasG)" opacity="0" id="hGas"/>
  ${P('duct', `<g>${[0, 1, 2].map(i => `<path d="M${92 + i * 0} ${104 + i * 11} q4 4 8 0" stroke="${C.hot}" stroke-width="2" fill="none" class="hDB" opacity="0"/>`).join('')}</g>`)}
  ${P('sh', `<g stroke="${C.steel}" stroke-width="3">${[0, 1, 2].map(i => `<line x1="${118 + i * 7}" y1="98" x2="${118 + i * 7}" y2="138"/>`).join('')}</g>`)}
  ${P('ev', `<g stroke="${C.steel}" stroke-width="3">${[0, 1, 2, 3, 4].map(i => `<line x1="${160 + i * 8}" y1="98" x2="${160 + i * 8}" y2="138"/>`).join('')}</g>`)}
  ${P('eco', `<g stroke="${C.steel}" stroke-width="3">${[0, 1, 2].map(i => `<line x1="${230 + i * 8}" y1="98" x2="${230 + i * 8}" y2="138"/>`).join('')}</g>`)}
  ${P('sdmp', `<rect x="282" y="104" width="16" height="28" fill="#1a1210" stroke="${C.steel}"/><rect x="284" y="116" width="12" height="4" fill="${C.oil}" id="hSd"/>`)}
  ${P('stk', `<rect x="298" y="10" width="22" height="130" fill="#1a1210" stroke="${C.steel}"/>`)}<path id="hSk" d="M309 132 V12" stroke="#9fb0c0" stroke-width="3" fill="none" class="pl-flow s" opacity="0"/>
  ${P('drum', `<rect x="140" y="40" width="80" height="26" rx="13" fill="${C.dark}" stroke="${C.steel}" stroke-width="2"/><rect x="142" y="${53}" width="76" height="11" rx="5" fill="${C.liq}" opacity=".55" id="hDl"/>`)}
  <path d="M168 66 V96 M196 96 V66" stroke="${C.liq}" stroke-width="2" class="pl-flow s" id="hCirc" opacity=".2"/>
  <path d="M200 40 V28 H124 V96" stroke="${C.steam}" stroke-width="2" fill="none" class="pl-flow" id="hSt1" opacity=".15"/>
  ${P('dea', `<rect x="232" y="190" width="70" height="24" rx="11" fill="${C.dark}" stroke="${C.steel}"/>`)}${P('bfw', `<circle cx="250" cy="160" r="9" fill="#26303b" stroke="${C.steel}"/>`)}
  <path d="M250 190 V169 M250 151 V146 H240 V140" stroke="${C.liq}" stroke-width="2" fill="none" class="pl-flow s" id="hFw"/><path d="M240 96 V80 H218 V66" stroke="${C.liq}" stroke-width="2" fill="none" class="pl-flow s" id="hFw2"/>
  <path d="M118 96 V80 H100 V220 H60" stroke="${C.steam}" stroke-width="2.4" fill="none" class="pl-flow" id="hSt2" opacity=".15"/>
  ${P('stg', `<path d="M14 210 L60 202 V250 L14 242 Z" fill="${C.dark}" stroke="${C.steel}" stroke-width="2"/><g id="hTb">${[0, 1, 2].map(i => `<line x1="${24 + i * 12}" y1="${210 - i}" x2="${24 + i * 12}" y2="${242 + i}" stroke="${C.glow}" stroke-width="2"/>`).join('')}</g>`)}
  ${P('gen', `<rect x="60" y="212" width="36" height="28" rx="5" fill="#22302a" stroke="${C.grn}"/>`)}
  ${P('cond', `<rect x="10" y="270" width="90" height="26" rx="6" fill="${C.dark}" stroke="${C.liq}"/>`)}<path d="M36 250 V270" stroke="${C.steam}" stroke-width="2" class="pl-flow s" id="hEx" opacity=".15"/>
  ${P('cep', `<circle cx="140" cy="283" r="9" fill="#26303b" stroke="${C.steel}"/>`)}<path d="M100 283 H131 M149 283 H267 V214" stroke="${C.liq}" stroke-width="2" fill="none" class="pl-flow s" id="hCd" opacity=".2"/>
  <text x="67" y="8" fill="#cfd4d9" font-size="9" text-anchor="middle">bypass</text><text x="309" y="8" fill="#cfd4d9" font-size="9" text-anchor="middle">stack</text>
  <text x="128" y="152" fill="#98a1aa" font-size="8">SH</text><text x="175" y="152" fill="#98a1aa" font-size="8">EVAP</text><text x="236" y="152" fill="#98a1aa" font-size="8">ECO</text><text x="98" y="152" fill="#98a1aa" font-size="8">DB</text>
  <text x="180" y="36" fill="#cfd4d9" font-size="9" text-anchor="middle">steam drum</text><text x="267" y="226" fill="#cfd4d9" font-size="9" text-anchor="middle">deaerator</text><text x="268" y="163" fill="#cfd4d9" font-size="8">BFW</text>
  <text x="37" y="262" fill="#cfd4d9" font-size="9" text-anchor="middle">steam turbine</text><text x="78" y="254" fill="#cfd4d9" font-size="8" text-anchor="middle">gen</text><text x="55" y="310" fill="#cfd4d9" font-size="9" text-anchor="middle">condenser</text><text x="140" y="304" fill="#cfd4d9" font-size="8" text-anchor="middle">CEP</text>
  <g class="isa" data-li="vLT"><circle class="b" cx="236" cy="48" r="10" stroke="#ff4f6b"/><line x1="226" y1="48" x2="246" y2="48" stroke="#ff4f6b" stroke-width=".7"/><text x="236" y="46" text-anchor="middle">LT</text><text x="236" y="55" text-anchor="middle" style="font-size:5.5px;fill:#98a1aa">4024</text></g><text class="isa-v" id="vLT" x="248" y="51"></text><g class="isa" data-li="vZT"><circle class="b" cx="92" cy="160" r="10" stroke="#3ce6ff"/><line x1="82" y1="160" x2="102" y2="160" stroke="#3ce6ff" stroke-width=".7"/><text x="92" y="158" text-anchor="middle">ZT</text><text x="92" y="167" text-anchor="middle" style="font-size:5.5px;fill:#98a1aa">4060</text></g><text class="isa-v" id="vZT" x="104" y="172"></text><g class="isa" data-li="vFT"><circle class="b" cx="132" cy="70" r="10" stroke="#3ce6ff"/><line x1="122" y1="70" x2="142" y2="70" stroke="#3ce6ff" stroke-width=".7"/><text x="132" y="68" text-anchor="middle">FT</text><text x="132" y="77" text-anchor="middle" style="font-size:5.5px;fill:#98a1aa">4030</text></g><text class="isa-v" id="vFT" x="144" y="73"></text><g class="isa" data-li="vSE"><circle class="b" cx="110" cy="226" r="10" stroke="#ffb347"/><line x1="100" y1="226" x2="120" y2="226" stroke="#ffb347" stroke-width=".7"/><text x="110" y="224" text-anchor="middle">SE</text><text x="110" y="233" text-anchor="middle" style="font-size:5.5px;fill:#98a1aa">4040</text></g><text class="isa-v" id="vSE" x="96" y="214"></text><g class="isa" data-li="vTT"><circle class="b" cx="330" cy="150" r="10" stroke="#3ce6ff"/><line x1="320" y1="150" x2="340" y2="150" stroke="#3ce6ff" stroke-width=".7"/><text x="330" y="148" text-anchor="middle">TT</text><text x="330" y="157" text-anchor="middle" style="font-size:5.5px;fill:#98a1aa">4071</text></g><text class="isa-v" id="vTT" x="300" y="166"></text><g class="isa" data-li="vPT"><circle class="b" cx="268" cy="176" r="10" stroke="#3ce6ff"/><line x1="258" y1="176" x2="278" y2="176" stroke="#3ce6ff" stroke-width=".7"/><text x="268" y="174" text-anchor="middle">PT</text><text x="268" y="183" text-anchor="middle" style="font-size:5.5px;fill:#98a1aa">4031</text></g><text class="isa-v" id="vPT" x="280" y="182"></text>
  <text x="180" y="326" fill="#98a1aa" font-size="9" text-anchor="middle" id="hMsg"></text></svg>`;
}
const TRAIN_PARTS = {gt: 'gt', dmp: 'dmp', byp: 'dmp', hrsg: 'evap2', duct: 'duct', sh: 'sh', ev: 'evap2', eco: 'eco', sdmp: 'sdmp', stk: 'stack', drum: 'drum', dea: 'dea', bfw: 'bfw', stg: 'stg', gen: 'stg', cond: 'cond', cep: 'cep'};
function trainSim(B, full) {
  const st = {gt: 0, dmp: 0, dmpT: 0, db: false, purge: 0, sd: 100, lvl: 50, steam: 0, mw: 0, stgOn: false, bfw: true, stuck: false, trip: '', ev: []};
  B.innerHTML = `<div class="pl-sec"><h4>Whole HRSG — gas, water and steam${full ? '' : ' (live)'}</h4><div class="pl-hero" style="margin:6px 0">${trainSvg()}</div><div class="pl-info" id="tI"></div>
   <div class="cs-kv">${kv('hG', 'GT')}${kv('hD', 'Diverter damper')}${kv('hL', 'Drum level')}${kv('hS', 'Steam')}${kv('hM', 'Steam turbine')}${kv('hX', 'State')}</div>
   <div class="cs-chips" style="margin-top:8px"><button class="tbtn pri" data-a="gt">Start GT</button><button class="tbtn" data-a="hrsg">Damper → HRSG</button><button class="tbtn" data-a="byp">Damper → bypass</button><button class="tbtn" data-a="db">Duct burner on/off</button><button class="tbtn" data-a="stg">Steam turbine on/off</button></div>
   <div class="cs-chips"><button class="tbtn" data-a="bfw">BFW pump trip</button><button class="tbtn" data-a="sd">Close stack damper</button><button class="tbtn" data-a="stuck">Damper stuck</button><button class="tbtn" data-a="gtt">GT trip</button><button class="tbtn" data-a="rst">Reset</button></div></div>
   <div class="pl-sec"><h4>Cause &amp; effect (live)</h4><div style="overflow-x:auto"><table class="pl-tbl pl-ce" id="hCE"></table></div></div>
   <div class="pl-sec"><h4>Event log</h4><div id="hLog" class="tsmall" style="white-space:pre-line;max-height:150px;overflow:auto"></div></div>
   <p class="tsmall">Bubbles = instruments at their mounting points with live values (yellow = alarm, red = trip). Tap any equipment for its page and full instrument list.</p><p class="pl-warn">⚠ General design (bypass stack + diverter, condensing turbine). Your plant may differ.</p>`;
  const g = id => $q('#' + id, B), L = m => { st.ev.unshift(new Date().toLocaleTimeString() + '  ' + m); g('hLog').textContent = st.ev.slice(0, 30).join('\n') };
  const CE = [['Drum level low-low (2oo3)', [1, 1, 0, 1]], ['Drum level high-high (2oo3)', [1, 1, 0, 1]], ['GT trip', [1, 0, 1, 1]], ['Damper position not proven', [1, 0, 0, 1]], ['Stack damper closed with GT running', [0, 0, 1, 1]]];
  const CEH = ['Duct burner trip', 'Damper → bypass', 'GT trip', 'Alarm'];
  let active = new Set();
  B.addEventListener('click', ev => {
    const pt = ev.target.closest('[data-pt]'); if (pt && TRAIN_PARTS[pt.dataset.pt]) { const q = DB.eq(TRAIN_PARTS[pt.dataset.pt]); if (q) g('tI').innerHTML = `<b>${h(q.n)}</b><br>${h(q.p)}<br><button class="tbtn" data-open="${q.id}" style="margin-top:6px">Open ${h(q.n)} ›</button>` }
    const op = ev.target.closest('[data-open]'); if (op) return otEquip(op.dataset.open, 'how');
    const b = ev.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
    if (a === 'gt') { if (st.trip) return toast('Reset first'); if (st.gt) return; if (st.sd < 100) return toast('Start blocked: stack damper not open'); st.gt = 1; st.dmpT = 0; L('GT start — exhaust to bypass stack') }
    if (a === 'hrsg') { if (!st.gt) return toast('Start the GT first'); if (st.trip) return toast('Trip active — reset'); st.dmpT = 100; L('Damper moving slowly to HRSG (warm-up)') }
    if (a === 'byp') { st.dmpT = 0; L('Damper to bypass') }
    if (a === 'db') { if (st.db) { st.db = false; L('Duct burner off'); return } if (!(st.gt && st.dmp > 95 && !st.stuck)) return toast('Permissive missing: GT running and damper proven on HRSG side'); st.db = true; L('Duct burner purge + ignition — firing') }
    if (a === 'stg') { if (st.stgOn) { st.stgOn = false; L('Steam turbine stopped'); return } if (st.steam < 30) return toast('Not enough steam (needs HRSG in service)'); st.stgOn = true; L('Steam turbine rolling → synchronised') }
    if (a === 'bfw') { st.bfw = false; L('BFW pump trip — standby did not start') }
    if (a === 'sd') { if (st.gt) { L('Stack damper close command BLOCKED — GT running (interlock)'); toast('Blocked by interlock'); return } st.sd = 0; L('Stack damper closed (GT stopped — keeps HRSG warm)') }
    if (a === 'stuck') { st.stuck = !st.stuck; L(st.stuck ? 'Damper actuator stuck (simulated)' : 'Damper repaired') }
    if (a === 'gtt') { st.trip = 'GT trip'; L('GT TRIP (fuel cut)'); vib([300, 100, 300]) }
    if (a === 'rst') { if (st.lvl < 15 || st.lvl > 85) return toast('Level still outside limits'); st.trip = ''; st.bfw = true; st.lvl = 50; st.sd = 100; active.clear(); L('Reset') }
  });
  loop(B, () => {
    if (st.trip === 'GT trip') { st.gt = 0; st.db = false }
    // damper motion: slow to HRSG, fast to bypass
    const sp = st.stuck ? 0 : st.dmpT > st.dmp ? 1.5 : 8; st.dmp += Math.max(-sp, Math.min(sp, st.dmpT - st.dmp));
    // heat into HRSG and steam
    const heat = st.gt * st.dmp / 100 * (st.db ? 1.4 : 1); st.steam += (heat * 100 - st.steam) * .06;
    const fw = st.bfw ? st.steam + (50 - st.lvl) * .9 : 0; st.lvl += (fw - st.steam) * .04;
    st.mw += ((st.stgOn ? st.steam * .3 : 0) - st.mw) * .05; if (st.stgOn && st.steam < 15) { st.stgOn = false; L('Steam turbine tripped — low steam') }
    // trips (C&E)
    const now = new Set();
    if (st.lvl < 15) now.add(0); if (st.lvl > 85) now.add(1); if (st.trip === 'GT trip') now.add(2); if (st.stuck && Math.abs(st.dmpT - st.dmp) > 5) now.add(3);
    now.forEach(i => { if (!active.has(i)) { active.add(i); L('CAUSE: ' + CE[i][0]); vib(200); if (CE[i][1][0]) st.db = false; if (CE[i][1][1]) st.dmpT = 0 } });
    // drawing
    const bl = g('hBl'); if (bl) bl.style.transform = `rotate(${-90 + st.dmp * .9}deg)`;
    g('hBy').setAttribute('opacity', st.gt ? (1 - st.dmp / 100) : 0); g('hGas').setAttribute('opacity', st.gt ? st.dmp / 100 * .55 : 0); g('hSk').setAttribute('opacity', st.gt ? st.dmp / 100 : 0);
    B.querySelectorAll('.hDB').forEach(x => x.setAttribute('opacity', st.db ? 1 : 0));
    g('hDl').setAttribute('y', 66 - 24 * st.lvl / 100); g('hDl').setAttribute('height', Math.max(1, 24 * st.lvl / 100));
    ['hSt1', 'hSt2', 'hCirc'].forEach(id => g(id).setAttribute('opacity', .15 + st.steam / 120)); g('hEx').setAttribute('opacity', st.stgOn ? .9 : .15); g('hCd').setAttribute('opacity', st.stgOn ? .9 : .2);
    ['hFw', 'hFw2'].forEach(id => g(id).setAttribute('opacity', st.bfw ? .9 : .1)); g('hSd').setAttribute('transform', st.sd ? '' : 'rotate(90 290 118)');
    g('hTb').setAttribute('opacity', st.stgOn ? 1 : .3);
    const sv = (id, t, cls) => { const e2 = g(id); if (e2) e2.textContent = t; const b2 = B.querySelector(`[data-li=${id}]`); if (b2) { b2.classList.toggle('tr', cls === 'tr'); b2.classList.toggle('al', cls === 'al') } };
    sv('vLT', st.lvl.toFixed(0) + '%', st.lvl < 15 || st.lvl > 85 ? 'tr' : st.lvl < 25 || st.lvl > 75 ? 'al' : ''); sv('vZT', st.dmp.toFixed(0) + '%', st.stuck ? 'al' : ''); sv('vFT', st.steam.toFixed(0) + '%'); sv('vSE', st.stgOn ? '3000 rpm' : '0 rpm'); sv('vTT', (st.gt ? 110 + st.dmp * .3 : 40).toFixed(0) + '°C'); sv('vPT', st.bfw ? 'OK' : 'LOW', st.bfw ? '' : 'tr');
    g('hMsg').textContent = st.trip ? 'TRIP: ' + st.trip : st.stuck ? 'Damper fault' : st.gt ? (st.dmp < 5 ? 'GT on bypass — HRSG cold' : st.dmp < 95 ? 'Damper moving — warming HRSG' : 'Combined cycle') : 'GT stopped';
    g('hG').textContent = st.trip ? 'TRIPPED' : st.gt ? 'Running' : 'Stopped'; g('hD').textContent = st.dmp.toFixed(0) + ' % to HRSG'; g('hL').textContent = st.lvl.toFixed(0) + ' %'; g('hS').textContent = st.steam.toFixed(0) + ' %';
    g('hM').textContent = st.stgOn ? st.mw.toFixed(1) + ' MW' : 'Stopped'; const x = g('hX'); x.textContent = active.size ? 'Trip active' : st.db ? 'Firing' : 'Normal'; x.style.color = active.size ? C.red : C.grn;
    g('hCE').innerHTML = `<tr><th>Cause</th>${CEH.map(c => `<th>${c}</th>`).join('')}</tr>` + CE.map((c, i) => `<tr style="${active.has(i) ? 'background:rgba(255,79,107,.15)' : ''}"><td>${c[0]}</td>${c[1].map(v => `<td class="x" style="${active.has(i) && v ? 'background:#ff4f6b;color:#fff' : ''}">${v ? 'X' : ''}</td>`).join('')}</tr>`).join('');
  }, 200);
}
SIM.damper = B => trainSim(B, false);
window.otHrsgTrain = () => { const p = T.page('Whole HRSG — inside view', `<div class="cs-crumb">Plant › GT + HRSG › Inside view</div><div id="htB"></div>`); trainSim($q('#htB', p), true) };

/* ================= data: new equipment and upgrades ================= */
const LT = 'LT', GT = 'GT', DI = 'DI', DIn = 'DIn';
const up = (id, o) => { const e = DB.eq(id); if (e) Object.assign(e, o) };
const machCfg = {
  ngc: {cas: [{n: 'Single', st: 6}], drv: 'motor'},
  pac: {cas: [{n: 'LP', st: 4}, {n: 'HP', st: 4}], drv: 'st', st: 'cond'},
  sgc: {cas: [{n: 'LP', st: 5}, {n: 'HP', st: 6, rec: 1, note: 'Last wheel = recycle stage.'}], drv: 'st', st: 'ext', icName: 'intercooler + chiller'},
  rcomp: {cas: [{n: 'LP', st: 3, side: [{at: 1, n: '−7 °C'}, {at: 2, n: '+12 °C'}]}, {n: 'HP', st: 3, side: [{at: 1, n: '+25 °C'}]}], drv: 'st', st: 'cond', ic: false},
  co2c: {cas: [{n: 'LP', st: 2}, {n: 'HP', st: 2}], drv: 'st', st: 'ext'}};
Object.entries(machCfg).forEach(([id, m]) => up(id, {type: 'mach', mach: m, sim: 'surge'}));
up('iac', {type: 'screw', cut: null, sim: null});
up('gt', {type: 'gt', sim: 'gt', parts: [['Inlet filters', 'Clean the air.'], ['Axial compressor + IGV', 'Compresses air; IGVs control air flow.'], ['Combustors', 'Burn the fuel; flame detectors protect.'], ['Turbine', 'Drives compressor and generator.'], ['Exhaust', 'To the diverter damper / HRSG.']]});
up('drum', {type: 'drum2', cut: null, sim: 'drum'});
up('dea', {type: 'dea'});
up('sh', {sim: 'attemp'});
up('evap2', {sim: 'damper'}); up('eco', {sim: 'damper'}); up('duct', {sim: 'damper'});
const stTrips = (tag, gen) => ({sys: 'TRI', c: [[tag + '-SE', 'Overspeed', GT, 110, '%', '2oo3'], [tag + '-VT', 'Vibration high-high', GT, 90, 'µm', '2oo2'], [tag + '-ZT', 'Axial position high-high', GT, 0.7, 'mm', '2oo2'], [tag + '-PT', 'Lube oil pressure low-low', LT, 0.8, 'bar', '2oo3'], [tag + '-PV', 'Condenser pressure high (vacuum low)', GT, 0.3, 'bar a', '2oo3', 2], [tag + '-TX', 'Exhaust hood temperature high', GT, 120, '°C', '2oo3', 5], ...(gen ? [[tag + '-87G', 'Generator protection (electrical)', DI, 0, '', '1oo1']] : [])], o: [[tag + '-TTV', 'Trip & throttle valve close'], [tag + '-GV', 'Governor valves close'], ...(gen ? [[tag + '-52G', 'Generator breaker open']] : []), [tag + '-NRV', 'Extraction non-return valves close']], act: gen ? 'Stop and control valves close, generator breaker opens, extraction NRVs close; turning gear after run-down.' : 'Trip valve closes; the driven compressor trips (anti-surge valves open).', perm: 'Lube oil pressure OK, turning gear disengaged, vacuum established, steam temperature above the minimum superheat, trips reset.'});
const stOps = gen => ['Lube oil and turning gear on → gland steam → vacuum (ejectors) → drains open → warm-up at low speed (hold points) → roll through critical speeds quickly → 3000 rpm' + (gen ? ' → synchronise → load slowly (thermal stress).' : ' → hand speed control to the process controller.'), 'Vibration, axial position, bearing temperatures, vacuum, exhaust temperature, differential expansion, steam temperature (superheat).', 'Unload, trip (test the trip valve), check run-down time, turning gear ON when stopped, break vacuum.'];
const stFaults = [['Speed probe channel fails', 'Gap / cable / MPU; 2oo3 keeps running on two — repair quickly.'], ['Vacuum falling slowly', 'CW flow, ejector steam, air leak (gland steam), condenser fouling.'], ['High vibration at start-up', 'Rotor bow (turning gear time too short), passing through critical speed too slowly.'], ['Trip valve does not close in test', 'Trip oil solenoid, dump valve, sticking stem — do not run without it.']];
ADD(null, [
 {id: 'stg', u: 'hrsg', sec: 'Steam turbine', type: 'stg', stg: {type: 'cond', gen: true}, sim: 'stg', lube: true, n: 'Steam turbine generator', tag: 'STG-4040', p: 'Turns HRSG steam into extra electricity (combined cycle).', why: 'The GT exhaust heat makes steam; the steam turbine turns that heat into power — far more power from the same gas.', how: ['HP steam from the HRSG enters through the stop (trip & throttle) valve and governor valves, expands through the HP and LP blade rows and spins the rotor at 3000 rpm (50 Hz).', 'The exhaust goes to a surface condenser under vacuum; condensate is pumped back to the deaerator, so the water is reused in a closed cycle.'],
  aux: [['Lube & control oil', 'Bearings, governor / trip oil; aux and DC emergency pumps.'], ['Gland steam system', 'Seals the shaft; gland steam condenser.'], ['Vacuum system', 'Ejectors or vacuum pumps keep the condenser vacuum.'], ['Turning gear', 'Rotates the hot rotor slowly after shutdown.'], ['Drains', 'Remove condensate during warm-up — water in a turbine is very dangerous.']],
  ins: [['SE-4040A/B/C', 'Speed', 'CCS', 'Governor + 2oo3 overspeed'], ['VT-4041..', 'Shaft vibration X/Y', 'BN', 'Protection'], ['ZT-4042A/B', 'Axial position', 'BN', 'Thrust bearing'], ['PT-4043', 'Condenser pressure (vacuum)', 'CCS', 'Low vacuum trip'], ['TT-4044', 'Steam inlet temperature', 'DCS', 'Superheat'], ['TT-4045', 'Exhaust hood temperature', 'CCS', 'Hood spray / trip'], ['JT-4046', 'Generator MW / MVAr', 'DCS', 'Load']],
  trips: stTrips('STG', true), loops: [['SIC / JIC', 'Speed control before sync; load control (MW) after sync'], ['PIC', 'Inlet pressure control (follows the HRSG)'], ['LIC', 'Hotwell level']], ops: stOps(true), faults: stFaults},
 {id: 'cond', u: 'hrsg', sec: 'Steam turbine', type: 'condenser', n: 'Surface condenser', tag: 'E-4050', p: 'Condenses the turbine exhaust steam under vacuum.', why: 'Vacuum at the exhaust gives the turbine much more power; condensate is reused.', how: 'Exhaust steam meets thousands of cooling-water tubes and condenses; air is removed by ejectors / vacuum pumps; condensate collects in the hotwell.', ins: [['PT-4050', 'Condenser pressure', 'CCS', 'Vacuum trip'], ['LT-4051', 'Hotwell level', 'DCS', 'Condensate pumps'], ['AT-4052', 'Condensate conductivity', 'DCS', 'Tube leak'], ['TT-4053/54', 'CW in / out temperature', 'DCS', 'Performance']], loops: [['LIC-4051', 'Hotwell level (recirculation / make-up)']], noTrip: 'Low vacuum trips the steam turbine.', faults: [['Conductivity rising', 'Tube leak — cooling water entering the condensate: report, isolate half-condenser if possible.']]},
 {id: 'cep', u: 'hrsg', sec: 'Steam turbine', type: 'pump', n: 'Condensate extraction pumps', tag: 'P-4055A/B', p: 'Pump condensate from the hotwell to the deaerator.', why: 'Closes the water-steam cycle.', how: 'Vertical multistage pumps (low NPSH — the hotwell is under vacuum).', ins: [['PT-4055', 'Discharge pressure', 'DCS', 'Standby start'], ['FT-4056', 'Flow', 'DCS', 'Minimum flow recirculation']], trips: {sys: 'SM', c: [['LT-4051', 'Hotwell level low-low', LT, 10, '%', '2oo3', 3]], o: [['P-4055-M', 'Pump stop']], act: 'Pump stops to avoid dry running.'}, loops: [['FIC-4056', 'Minimum flow recirculation']]},
 {id: 'ejec', u: 'hrsg', sec: 'Steam turbine', type: 'hx', n: 'Vacuum ejectors / vacuum pumps', tag: 'J-4057', p: 'Remove air from the condenser to keep the vacuum.', why: 'Air leaks in through glands and flanges; without removal vacuum is lost.', how: 'Steam jet ejectors (with inter / after condensers) or liquid-ring vacuum pumps. A hogging ejector pulls the vacuum at start-up.', ins: [['PT-4057', 'Motive steam pressure', 'DCS', 'Ejector performance']], noTrip: 'Loss shows as falling vacuum → turbine trip.'},
 {id: 'dmp', u: 'hrsg', sec: 'Dampers', type: 'damper', sim: 'damper', n: 'Diverter damper & bypass stack', tag: 'DD-4060', p: 'Sends the GT exhaust either to the HRSG or up the bypass stack.', why: 'Lets the GT run when the HRSG is not available, and protects the HRSG on a trip.', how: ['A large blade in the diverter box swings between "bypass" and "HRSG". It moves slowly to the HRSG side so the boiler warms up gently, and fast to bypass when the HRSG trips.', 'Seal air fans blow air into the blade seals so no hot gas leaks to the closed side.'], ins: [['ZT-4060', 'Damper position', 'DCS', 'Position %'], ['ZSO/ZSC-4060', 'Open / closed limit switches', 'SIS', 'Permissives (duct burner)'], ['PT-4061', 'Seal air pressure', 'DCS', 'Seal health']], trips: {sys: 'SM', c: [['LT-4024', 'Drum level low-low', LT, 15, '%', '2oo3', 5], ['LT-4024H', 'Drum level high-high', GT, 85, '%', '2oo3', 5], ['ZS-4060', 'Damper position disagreement', DI, 0, '', '1oo1', 10]], o: [['DD-4060', 'Damper → bypass (fast)'], ['XV-4013', 'Duct burner fuel trip'], ['XA-4060', 'Alarm', 1]], act: 'Damper moves fast to bypass and the duct burner trips; the GT keeps running on the bypass stack.'}, loops: [['HIC / ZIC-4060', 'Damper position ramp (warm-up rate)']], faults: [['Damper fault alarm', 'Limit switch adjustment, actuator hydraulics, position transmitter calibration.']]},
 {id: 'sdmp', u: 'hrsg', sec: 'Dampers', type: 'damper', stack: true, sim: 'damper', n: 'Stack damper', tag: 'SD-4065', p: 'Closes the HRSG outlet when the GT is stopped to keep the boiler warm.', why: 'Saves start-up time and reduces thermal stress.', how: 'Butterfly / louver damper at the stack. Interlocked: the GT cannot start unless it is proven open, and it cannot be closed while the GT runs.', ins: [['ZSO-4065', 'Open limit switch', 'SIS', 'GT start permissive']], trips: {sys: 'SM', c: [['ZSO-4065', 'Stack damper not open with GT running', DIn, 0, '', '1oo1', 5]], o: [['GT-TRIP', 'GT trip'], ['XA-4065', 'Alarm', 1]], act: 'GT trips if the HRSG outlet is blocked (overpressure of the duct).'}},
 {id: 'stack', u: 'hrsg', sec: 'Dampers', type: 'stack', n: 'Main stack & CEMS', tag: 'ST-4070', p: 'Releases the cooled flue gas and measures emissions.', why: 'Environmental compliance.', how: 'Steel stack with continuous emission monitoring (NOx, CO, O₂, flow) and a stack temperature transmitter.', ins: [['AT-4070', 'NOx / CO / O₂', 'DCS', 'Emission limits'], ['TT-4071', 'Stack temperature', 'DCS', 'Heat recovery']], noTrip: 'Emission alarms only.'},
 {id: 'bdt', u: 'hrsg', sec: 'Feed water', type: 'vessel', n: 'Blowdown tank', tag: 'V-4075', p: 'Receives boiler blowdown water and flashes it safely.', why: 'Hot pressurised blowdown must be cooled / flashed before drain.', how: 'Continuous blowdown (conductivity control) and intermittent blowdown go to a flash tank; flash steam can go to the deaerator, water is cooled and drained.', ins: [['AT-4076', 'Drum water conductivity', 'DCS', 'Blowdown control']], loops: [['AIC-4076', 'Continuous blowdown valve on conductivity']], noTrip: '—'},
 // steam turbines that drive the big compressors
 {id: 'pac-st', u: 'amm', sec: 'Reforming', type: 'stg', stg: {type: 'cond', gen: false, drive: 'air compressor'}, sim: 'stg', lube: true, n: 'Process air compressor turbine', tag: 'KT-1011', p: 'Condensing steam turbine that drives the process air compressor.', why: 'Steam from the plant boilers is the cheapest drive energy for big machines.', how: 'HP steam in, exhaust to its own surface condenser. Speed set by the air flow controller through the governor.', ins: [['SE-1011A/B/C', 'Speed', 'CCS', 'Governor + overspeed']], trips: stTrips('KT1011', false), loops: [['SIC-1011', 'Speed ← air flow (cascade)']], ops: stOps(false), faults: stFaults},
 {id: 'sgc-st', u: 'amm', sec: 'Synthesis', type: 'stg', stg: {type: 'cond', gen: false, ext: true, drive: 'syngas compressor'}, sim: 'stg', lube: true, n: 'Syngas compressor turbine', tag: 'KT-1021', p: 'Extraction / condensing steam turbine that drives the synthesis gas compressor.', why: 'The biggest machine in the ammonia plant; its extraction steam also feeds the process (reformer steam).', how: 'HP steam enters; part is extracted at MP for the process, the rest expands to the condenser. Speed from loop pressure / suction pressure controller.', ins: [['SE-1021A/B/C', 'Speed', 'CCS', 'Overspeed'], ['PT-1029', 'Extraction pressure', 'DCS', 'MP header']], trips: stTrips('KT1021', false), loops: [['SIC-1021', 'Speed'], ['PIC-1029', 'Extraction pressure (decoupled from speed)']], ops: stOps(false), faults: stFaults},
 {id: 'rc-st', u: 'amm', sec: 'Refrigeration', type: 'stg', stg: {type: 'cond', gen: false, drive: 'refrigeration compressor'}, sim: 'stg', lube: true, n: 'Refrigeration compressor turbine', tag: 'KT-1031', p: 'Condensing steam turbine that drives the ammonia refrigeration compressor.', why: 'Variable speed matches the refrigeration duty.', how: 'Speed follows the chiller suction pressure controller.', ins: [['SE-1031A/B/C', 'Speed', 'CCS', 'Overspeed']], trips: stTrips('KT1031', false), loops: [['SIC-1031', 'Speed ← suction pressure']], ops: stOps(false), faults: stFaults},
 {id: 'co2-st', u: 'urea', sec: 'Synthesis', type: 'stg', stg: {type: 'cond', gen: false, ext: true, drive: 'CO₂ compressor'}, sim: 'stg', lube: true, n: 'CO₂ compressor turbine', tag: 'KT-2001', p: 'Steam turbine that drives the CO₂ compressor.', why: 'Large power demand; steam drive integrates with the urea steam system.', how: 'HP steam in, MP extraction to urea users, exhaust to condenser ⚠.', ins: [['SE-2001A/B/C', 'Speed', 'CCS', 'Overspeed']], trips: stTrips('KT2001', false), loops: [['SIC-2001', 'Speed ← CO₂ flow']], ops: stOps(false), faults: stFaults}
]);
// map plant-drawing nodes to equipment pages
const EQFOR = {'hrsg:gt': 'gt', 'hrsg:duct': 'duct', 'hrsg:sh': 'sh', 'hrsg:ev': 'evap2', 'hrsg:eco': 'eco', 'hrsg:stk': 'stack', 'hrsg:drum': 'drum', 'hrsg:bfw': 'bfw', 'hrsg:dea': 'dea', 'hrsg:byp': 'dmp', 'hrsg:stg': 'stg', 'hrsg:cond': 'cond', 'hrsg:cep': 'cep',
  'amm:sgc': 'sgc', 'amm:acomp': 'pac', 'amm:rcomp': 'rcomp', 'amm:st1': 'sgc-st', 'urea:co2c': 'co2c', 'urea:st2': 'co2-st', 'amm:pref': 'pref', 'amm:sref': 'sref', 'amm:conv': 'conv', 'amm:abs': 'abs', 'amm:reg': 'reg', 'amm:meth': 'meth', 'amm:hds': 'hds', 'amm:hts': 'hts', 'amm:lts': 'lts', 'amm:whb': 'whb', 'amm:cwhb': 'lwhb', 'amm:chill': 'chill', 'amm:tank': 'tank', 'amm:purge': 'hrec',
  'urea:nh3p': 'nh3hp', 'urea:strip': 'strip', 'urea:pcc': 'hpcc', 'urea:reac': 'ureac', 'urea:scrub': 'scrub', 'urea:lp': 'lpr', 'urea:lpcc': 'lpcc', 'urea:evap': 'evap', 'urea:prill': 'prill', 'urea:hydro': 'desorb', 'mel:mp': 'mfp', 'mel:mr': 'mreac', 'mel:q': 'mq', 'mel:cr': 'mcr', 'mel:cf': 'mcf', 'mel:dr': 'mdr', 'mel:silo': 'msilo',
  'util:iac': 'iac', 'util:dry': 'iadry', 'util:wrec': 'iarec', 'util:ct': 'ct', 'util:cwp': 'cwp', 'prod:bc1': 'bc1', 'prod:hall': 'hall', 'prod:rec': 'recl', 'prod:sl': 'sl'};
window.otEqFor = k => EQFOR[k] && DB.eq(EQFOR[k]) ? EQFOR[k] : null;
// "inside view of the whole HRSG" button on the unit page
const HU = DB.units().find(u => u.id === 'hrsg'); if (HU) HU.inside = ['Inside view: whole HRSG + dampers', 'otHrsgTrain'];
const st2 = document.createElement('style'); st2.textContent = '.stgb{stroke-dasharray:7 5;animation:plflow .35s linear infinite}'; document.head.appendChild(st2);
} catch (err) { window.otErr && otErr('t18: ' + err.message) }
})();
