/* Control & Safety Toolkit — Plant: units, every equipment (8 tabs), animated drawings by type,
   lube oil / seal systems, interlocks with simulator + C&E, My plant notes + job history, plant quiz.
   Data comes from t16a/b/c via otPlantAdd(). Values are typical (⚠) unless you verify them in My plant. */
(() => {
const T = window.otTools; if (!T) return;
const AN = window.Android, O = () => window.OT || {}, S = () => O().S || {}, h = T.h, $q = (s, r = document) => r.querySelector(s);
const KB = () => { window.KB = window.KB || {}; return window.KB }, saveKB = () => { try { O().saveLocal() } catch (e) {} }, save = saveKB;
const toast = m => { try { O().toast(m) } catch (e) {} };
const speak = t => window.otSpeak && otSpeak(t);
try {
const UNITS = {}, EQ = {}, ORDER = [];
window.otPlantAdd = (unit, list) => { if (unit) { UNITS[unit.id] = Object.assign(UNITS[unit.id] || {eq: []}, unit); if (!ORDER.includes(unit.id)) ORDER.push(unit.id) } (list || []).forEach(e => { EQ[e.id] = e; const U = UNITS[e.u] = UNITS[e.u] || {id: e.u, eq: []}; if (!U.eq.includes(e.id)) U.eq.push(e.id) }) };
/* Which licensor design is shown: S().plants = {ammonia:['Uhde'], urea:['Uhde'], melamine:['General']}. Units without a group are always shown. */
const GROUPS = {ammonia: 'Ammonia', urea: 'Urea', melamine: 'Melamine'};
const chosen = g => { const P = S().plants || {}; if (P[g]) return P[g]; const vs = variants(g); const d = vs.find(v => v.def) || vs.find(v => v.vr === 'Uhde') || vs[0]; return d ? [d.vr] : [] };
const variants = g => ORDER.map(k => UNITS[k]).filter(U => U.grp === g);
const visible = k => { const U = UNITS[k]; return !U || !U.grp || chosen(U.grp).includes(U.vr) };
window.otPlantVariants = {groups: GROUPS, variants, chosen, visible: k => visible(k), set: (g, vr, on) => { const P = S().plants = S().plants || {}; let c = chosen(g).slice(); c = on ? [...new Set([...c, vr])] : c.filter(x => x !== vr); if (!c.length) return false; P[g] = c; save(); return true }};
window.otPlantDB = {list: () => Object.values(EQ).filter(e => visible(e.u)).map(e => ({id: e.id, name: e.n, tag: e.tag, unitName: (UNITS[e.u] || {}).name || e.u, purpose: e.p, tags: (e.ins || []).map(i => i[0]), kw: (e.kw || '') + ' ' + e.type})), get: id => EQ[id] ? {id, name: EQ[id].n} : null, units: () => ORDER.filter(visible).map(k => UNITS[k]), eq: id => EQ[id]};

const css = document.createElement('style');
css.textContent = `
.pl-hero{background:#11161c;border:1px solid #2f353b;border-radius:16px;overflow:hidden;margin-bottom:10px}.pl-hero svg{display:block;width:100%}
.pl-tabs{display:flex;gap:6px;overflow-x:auto;padding:2px 0 8px;margin:0 -2px}.pl-tabs .tchip{flex:0 0 auto}
.pl-sec{background:#262b30;border:1px solid #2f353b;border-radius:14px;padding:12px;margin-bottom:8px}.pl-sec h4{margin:0 0 6px;font:500 15px system-ui}.pl-sec p{margin:6px 0;color:#d5d9dd;font-size:14.5px;line-height:1.5}
.pl-li{display:flex;gap:10px;padding:8px 0;border-top:1px solid #2f353b}.pl-li:first-of-type{border-top:0}.pl-li b{flex:0 0 34%;font-weight:500;color:#e6e8ea;font-size:14px}.pl-li span{flex:1;color:#cfd4d9;font-size:14px}
.pl-tbl{width:100%;border-collapse:collapse;font-size:12.5px}.pl-tbl th,.pl-tbl td{border-bottom:1px solid #2f353b;padding:6px 4px;text-align:left;vertical-align:top}.pl-tbl th{color:#98a1aa;font-weight:500}
.pl-tag{font:600 12px ui-monospace,monospace;color:#9fd8ff;white-space:nowrap}.pl-sys{display:inline-block;font:600 10.5px system-ui;padding:1px 6px;border-radius:6px;background:#2f353b;color:#cfd4d9}
.pl-sys.SIS,.pl-sys.SM,.pl-sys.FSC{background:#5a1f2a;color:#ffc4cc}.pl-sys.CCS,.pl-sys.TRI{background:#4a3410;color:#ffd38a}.pl-sys.DCS{background:#123a4a;color:#a9e8ff}.pl-sys.BN{background:#2d2a52;color:#c9c2ff}.pl-sys.MCC{background:#1f3d29;color:#b7f0c8}
.pl-warn{font-size:12.5px;color:#c9973b;margin:4px 0 8px}.pl-ok{color:#5df2a0}
.pl-eq{display:flex;width:100%;align-items:center;gap:10px;text-align:left;background:#262b30;border:1px solid #2f353b;color:#e6e8ea;padding:10px 12px;border-radius:12px;margin-bottom:6px;font:14.5px system-ui}
.pl-eq .ty{width:34px;height:34px;flex:none;border-radius:10px;background:color-mix(in srgb,var(--c) 15%,transparent);color:var(--c);display:grid;place-items:center;font:600 11px system-ui}
.pl-eq small{display:block;color:#98a1aa;font-size:12px}.pl-eq .ch{margin-left:auto;color:#6b747d}
.pl-ce td.x{text-align:center;color:#ff7b8a;font-weight:700}
.pl-part{cursor:pointer}.pl-part:hover>*,.pl-part.hl>*{stroke:#ffd166!important}
.pl-info{background:#1c2128;border:1px solid #3a4148;border-radius:12px;padding:10px 12px;margin:-4px 0 10px;font-size:14px}.pl-info:empty{display:none}
.qz-o{display:block;width:100%;text-align:left;background:#262b30;border:1px solid #2f353b;color:#e6e8ea;border-radius:12px;padding:12px;margin-bottom:8px;font:15px system-ui}
.qz-o.ok{background:#1f3d29;border-color:#2e8b57}.qz-o.no{background:#3d1f25;border-color:#a33}
.qz-bar{height:8px;background:#23282d;border-radius:4px;overflow:hidden}.qz-bar i{display:block;height:100%;background:#5df2a0}
/* drawing animations */
@keyframes plspin{to{transform:rotate(360deg)}}@keyframes plflow{to{stroke-dashoffset:-24}}@keyframes plbub{0%{transform:translateY(0);opacity:0}20%{opacity:1}100%{transform:translateY(-60px);opacity:0}}
@keyframes plfl{0%,100%{opacity:.6;transform:scaleY(1)}50%{opacity:1;transform:scaleY(1.25)}}@keyframes plslosh{0%,100%{transform:translateX(0)}50%{transform:translateX(3px)}}@keyframes plbelt{to{stroke-dashoffset:-20}}
@keyframes pldrop{0%{transform:translateY(0);opacity:0}15%{opacity:1}100%{transform:translateY(70px);opacity:0}}
.pl-spin{transform-box:fill-box;transform-origin:center;animation:plspin 1.6s linear infinite}.pl-spin.f{animation-duration:.6s}.pl-spin.s{animation-duration:4s}
.pl-flow{stroke-dasharray:6 6;animation:plflow .8s linear infinite}.pl-flow.s{animation-duration:2s}
.pl-bub{animation:plbub 2.4s linear infinite}.pl-drop{animation:pldrop 2.2s linear infinite}.pl-fl{transform-box:fill-box;transform-origin:bottom;animation:plfl .5s ease-in-out infinite}
.pl-slosh{animation:plslosh 2s ease-in-out infinite}.pl-belt{stroke-dasharray:10 10;animation:plbelt .6s linear infinite}
body:not(.ng-cut) .pl-hero .gl{filter:drop-shadow(0 0 4px currentColor)}`;
document.head.appendChild(css);

/* ================= drawings by equipment type ================= */
// each returns {svg, parts:{id:[title, text]}} — parts are tappable
const C = {steel: '#8a96a3', dark: '#0d1218', line: '#5a6878', liq: '#3a8fd6', gas: '#7fd3ff', hot: '#ff8c2a', oil: '#e0b23a', steam: '#cfe3f5', glow: '#3ce6ff'};
const P = (id, inner) => `<g class="pl-part" data-pt="${id}">${inner}</g>`;
const pipe = (d, col, cls = '') => `<path d="${d}" fill="none" stroke="${col}" stroke-width="4" opacity=".35"/><path d="${d}" fill="none" stroke="${col}" stroke-width="2" class="pl-flow gl ${cls}" style="color:${col}"/>`;
const lbl = (x, y, t, a = 'middle') => `<text x="${x}" y="${y}" fill="#cfd4d9" font-size="10" text-anchor="${a}">${t}</text>`;
const DRAW = {
 pump: (e) => ({H: 220, svg: `${pipe('M10 150 H95', C.liq)}${pipe('M150 95 V40 H340', C.liq)}
  ${P('casing', `<circle cx="150" cy="150" r="52" fill="${C.dark}" stroke="${C.steel}" stroke-width="2.5"/>`)}
  ${P('imp', `<g class="pl-spin f" style="color:${C.glow}"><circle cx="150" cy="150" r="10" fill="${C.steel}"/>${[0, 60, 120, 180, 240, 300].map(a => `<path d="M150 150 q${18 * Math.cos(a * Math.PI / 180) + 8} ${18 * Math.sin(a * Math.PI / 180) - 6} ${36 * Math.cos(a * Math.PI / 180)} ${36 * Math.sin(a * Math.PI / 180)}" stroke="${C.glow}" stroke-width="3" fill="none" class="gl"/>`).join('')}</g>`)}
  ${P('seal', `<rect x="202" y="140" width="16" height="20" fill="#2b3440" stroke="${C.oil}" stroke-width="2"/>`)}
  ${P('brg', `<rect x="222" y="136" width="26" height="28" rx="3" fill="#2b3440" stroke="${C.steel}"/>`)}
  ${P('cpl', `<rect x="252" y="142" width="14" height="16" fill="#3a4148" stroke="${C.steel}"/>`)}
  ${P('motor', `<rect x="270" y="122" width="74" height="56" rx="6" fill="#26303b" stroke="${C.steel}" stroke-width="2"/><g stroke="#3a4a5c">${[0, 1, 2, 3, 4].map(i => `<line x1="${280 + i * 12}" y1="126" x2="${280 + i * 12}" y2="174"/>`).join('')}</g>`)}
  <line x1="200" y1="150" x2="270" y2="150" stroke="${C.steel}" stroke-width="5"/>
  ${lbl(50, 142, 'suction')}${lbl(250, 34, 'discharge')}${lbl(150, 214, e.tag || 'pump')}${lbl(307, 196, 'motor / driver')}`,
  parts: {casing: ['Casing (volute)', 'The spiral casing collects the liquid flung out by the impeller and turns speed into pressure.'], imp: ['Impeller', 'Spinning vanes throw the liquid outwards; that gives it energy. Liquid enters at the centre (eye).'], seal: ['Mechanical seal', 'Stops the liquid leaking along the shaft. Often with a flush (API plan) and seal pot; a leak or seal-pot alarm needs attention.'], brg: ['Bearing housing', 'Bearings hold the shaft; oil level / oil mist, temperature and vibration are watched.'], cpl: ['Coupling', 'Connects pump and motor; alignment is important to avoid vibration.'], motor: ['Electric motor', 'Started from the MCC: DCS start/stop, run feedback, SIS trip contact in the starter circuit.']}}),
 recip: (e) => ({H: 220, svg: `${pipe('M10 170 H110', C.liq)}${pipe('M170 60 V30 H340', C.liq)}
  ${P('cyl', `<rect x="110" y="70" width="80" height="120" rx="6" fill="${C.dark}" stroke="${C.steel}" stroke-width="2.5"/>`)}
  ${P('plg', `<rect x="190" y="118" width="70" height="24" fill="${C.steel}"><animate attributeName="x" values="190;160;190" dur="1.2s" repeatCount="indefinite"/></rect>`)}
  ${P('valves', `<path d="M120 175 l10 -8 l10 8 M150 66 l10 -8 l10 8" stroke="${C.oil}" stroke-width="2.5" fill="none"/>`)}
  ${P('crank', `<circle cx="300" cy="130" r="30" fill="#26303b" stroke="${C.steel}" stroke-width="2"/><line x1="300" y1="130" x2="300" y2="104" stroke="${C.glow}" stroke-width="4" class="pl-spin" style="transform-origin:300px 130px;transform-box:view-box"/>`)}
  ${lbl(60, 162, 'suction')}${lbl(255, 24, 'discharge (high pressure)')}${lbl(150, 214, e.tag || '')}`,
  parts: {cyl: ['Pump head / cylinder', 'The plunger pushes a fixed volume each stroke: flow depends on speed, not on pressure. That is why it can reach very high pressure.'], plg: ['Plunger', 'Moves in and out; packing seals it. Packing leaks are a typical maintenance item.'], valves: ['Suction / discharge valves', 'One-way valves: open on suction stroke, close on discharge. Broken valves → low flow, noise.'], crank: ['Crankshaft & gearbox', 'Turns motor rotation into back-and-forth motion. Lube oil pressure is protected.']}}),
 vessel: (e) => ({H: 230, svg: `${pipe('M10 70 H120', C.gas)}${pipe('M180 22 V8 H340', C.gas)}${pipe('M180 212 V222 H340', C.liq)}
  ${P('shell', `<rect x="120" y="22" width="120" height="190" rx="50" fill="${C.dark}" stroke="${C.steel}" stroke-width="2.5"/>`)}
  ${P('liq', `<g class="pl-slosh"><rect x="122" y="140" width="116" height="70" rx="20" fill="${C.liq}" opacity=".55"/></g>`)}
  ${P('demist', `<rect x="132" y="40" width="96" height="10" fill="url(#hatch)" stroke="${C.steel}"/>`)}
  ${P('lt', `<rect x="248" y="70" width="10" height="130" fill="none" stroke="${C.oil}"/><circle cx="270" cy="135" r="9" fill="none" stroke="${C.oil}"/>`)}
  <defs><pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 6 L6 0" stroke="${C.steel}"/></pattern></defs>
  ${[0, 1, 2, 3].map(i => `<circle cx="${150 + i * 18}" cy="200" r="2.5" fill="${C.gas}" class="pl-bub" style="animation-delay:${i * .5}s"/>`).join('')}
  ${lbl(60, 62, 'inlet')}${lbl(270, 18, 'gas out')}${lbl(270, 218, 'liquid out')}${lbl(180, 110, e.tag || '')}${lbl(285, 139, 'LT', 'start')}`,
  parts: {shell: ['Vessel', 'Gives time for gas and liquid to separate (or stores liquid). Designed for pressure; protected by a relief valve.'], liq: ['Liquid level', 'Kept in a band by a level controller. Too high → liquid carry-over (danger for compressors); too low → gas blow-by downstream.'], demist: ['Demister pad', 'A wire mesh that catches small droplets before the gas leaves.'], lt: ['Level transmitter + switches', 'DP or radar level for control; separate LSHH / LSLL (often 2oo3) for the trip.']}}),
 column: (e) => ({H: 260, svg: `${pipe('M10 200 H130', C.gas)}${pipe('M190 22 V8 H340', C.gas)}${pipe('M340 60 H250', C.liq)}${pipe('M190 248 V256 H340', C.liq)}
  ${P('shell', `<rect x="130" y="22" width="120" height="226" rx="22" fill="${C.dark}" stroke="${C.steel}" stroke-width="2.5"/>`)}
  ${P('trays', `<g stroke="${C.steel}" stroke-width="2">${[0, 1, 2, 3, 4, 5].map(i => `<line x1="${i % 2 ? 150 : 132}" y1="${70 + i * 26}" x2="${i % 2 ? 248 : 230}" y2="${70 + i * 26}"/>`).join('')}</g>`)}
  ${[0, 1, 2, 3, 4].map(i => `<circle cx="${160 + i * 15}" cy="215" r="2.5" fill="${C.gas}" class="pl-bub" style="animation-delay:${i * .45}s;animation-duration:3s"/>`).join('')}
  ${[0, 1, 2].map(i => `<circle cx="${200 + i * 12}" cy="70" r="2.5" fill="${C.liq}" class="pl-drop" style="animation-delay:${i * .6}s"/>`).join('')}
  ${P('sump', `<rect x="132" y="215" width="116" height="31" rx="12" fill="${C.liq}" opacity=".5"/>`)}
  ${lbl(70, 192, 'gas in (bottom)')}${lbl(290, 18, 'clean gas out')}${lbl(300, 54, 'solution in (top)')}${lbl(290, 252, 'rich solution out')}${lbl(190, 140, e.tag || '')}`,
  parts: {shell: ['Column', 'Gas rises, liquid falls: they meet on every tray / packing layer, so the liquid absorbs (or strips) a component.'], trays: ['Trays / packing', 'Give a large contact area. Damaged or fouled packing → poor separation, high DP.'], sump: ['Bottom sump', 'Liquid collects here; level control sends it on. Watch DP across the column (flooding / foaming).']}}),
 hx: (e) => ({H: 200, svg: `${pipe('M10 100 H60', C.hot)}${pipe('M300 100 H350', C.hot, 's')}${pipe('M110 40 V20 H10', C.liq, 's')}${pipe('M250 160 V180 H350', C.liq)}
  ${P('shell', `<rect x="60" y="50" width="240" height="100" rx="40" fill="${C.dark}" stroke="${C.steel}" stroke-width="2.5"/>`)}
  ${P('tubes', `<g stroke="${C.hot}" stroke-width="2" opacity=".85">${[0, 1, 2, 3, 4].map(i => `<line x1="72" y1="${70 + i * 15}" x2="288" y2="${70 + i * 15}" class="pl-flow gl" style="color:${C.hot}"/>`).join('')}</g>`)}
  ${P('baff', `<g stroke="${C.steel}" stroke-width="2">${[0, 1, 2, 3].map(i => `<line x1="${110 + i * 45}" y1="${i % 2 ? 150 : 50}" x2="${110 + i * 45}" y2="${i % 2 ? 80 : 120}"/>`).join('')}</g>`)}
  ${lbl(30, 92, 'hot in')}${lbl(325, 92, 'out')}${lbl(40, 14, 'cold out')}${lbl(310, 194, 'cold in')}${lbl(180, 172, e.tag || '')}`,
  parts: {shell: ['Shell', 'One fluid flows around the tubes inside the shell.'], tubes: ['Tube bundle', 'The other fluid flows inside the tubes; heat passes through the tube wall. Tube leaks mix the fluids — found by analysis or pressure changes.'], baff: ['Baffles', 'Force the shell-side fluid to zig-zag for better heat transfer and support the tubes.']}}),
 aircooler: (e) => ({H: 200, svg: `${pipe('M10 70 H70', C.hot)}${pipe('M290 70 H350', C.liq, 's')}
  ${P('bundle', `<rect x="70" y="55" width="220" height="30" fill="${C.dark}" stroke="${C.steel}" stroke-width="2"/><g stroke="${C.hot}">${[0, 1, 2].map(i => `<line x1="74" y1="${62 + i * 8}" x2="286" y2="${62 + i * 8}" class="pl-flow s"/>`).join('')}</g>`)}
  ${P('fan', `<g>${[120, 240].map(x => `<ellipse cx="${x}" cy="135" rx="48" ry="9" fill="none" stroke="${C.steel}"/><g class="pl-spin f" style="transform-origin:${x}px 135px;transform-box:view-box"><path d="M${x - 44} 135 H${x + 44}" stroke="${C.glow}" stroke-width="4"/></g>`).join('')}</g>`)}
  ${P('mot', `<rect x="112" y="150" width="16" height="22" fill="#26303b" stroke="${C.steel}"/><rect x="232" y="150" width="16" height="22" fill="#26303b" stroke="${C.steel}"/>`)}
  ${[0, 1, 2, 3].map(i => `<path d="M${100 + i * 50} 120 v-20" stroke="${C.gas}" stroke-width="2" class="pl-bub" style="animation-delay:${i * .4}s"/>`).join('')}
  ${lbl(40, 62, 'hot in')}${lbl(320, 62, 'cooled')}${lbl(180, 192, e.tag || 'air cooler')}`,
  parts: {bundle: ['Finned tube bundle', 'Process fluid in finned tubes; air blown across cools it.'], fan: ['Fans', 'Speed or pitch (or number of fans running) controls the outlet temperature. Vibration switches protect the fans.'], mot: ['Fan motors', 'Started from MCC; some with VFD for temperature control.']}}),
 reactor: (e) => ({H: 270, svg: `${pipe('M190 8 V24', C.gas)}${pipe('M190 246 V262 H340', C.gas)}
  ${P('shell', `<rect x="120" y="24" width="140" height="222" rx="40" fill="${C.dark}" stroke="${C.steel}" stroke-width="3"/>`)}
  ${P('beds', `<g>${[0, 1, 2].map(i => `<rect x="132" y="${50 + i * 64}" width="116" height="44" fill="url(#cat)" stroke="${C.steel}"/>`).join('')}</g><defs><pattern id="cat" width="8" height="8" patternUnits="userSpaceOnUse"><circle cx="4" cy="4" r="2.2" fill="#6b5a3a"/></pattern></defs>`)}
  ${P('quench', `<g stroke="${C.gas}" stroke-width="2">${[0, 1].map(i => `<line x1="262" y1="${104 + i * 64}" x2="300" y2="${104 + i * 64}"/>`).join('')}</g>`)}
  ${P('tt', `<g fill="none" stroke="${C.oil}">${[0, 1, 2].map(i => `<circle cx="104" cy="${72 + i * 64}" r="8"/><line x1="112" y1="${72 + i * 64}" x2="132" y2="${72 + i * 64}"/>`).join('')}</g>`)}
  ${[0, 1, 2, 3].map(i => `<circle cx="${160 + i * 20}" cy="40" r="2.5" fill="${C.gas}" class="pl-drop" style="animation-delay:${i * .5}s;animation-duration:3.5s"/>`).join('')}
  ${lbl(215, 16, 'feed in', 'start')}${lbl(290, 258, 'product out')}${lbl(85, 140, 'TT', 'middle')}${lbl(318, 100, 'quench / bypass')}${lbl(190, 266, e.tag || '')}`,
  parts: {shell: ['Pressure shell', 'Thick-walled vessel for high pressure and temperature. Shell temperature is watched for hot spots.'], beds: ['Catalyst beds', 'The reaction happens on the catalyst. Bed temperatures show how well it works; too hot damages the catalyst.'], quench: ['Quench / bypass gas', 'Cold gas between beds controls the bed inlet temperatures.'], tt: ['Bed thermocouples', 'Multipoint thermocouples; high temperature alarms and sometimes trips.']}}),
 furnace: (e) => ({H: 260, svg: `${pipe('M10 40 H100', C.gas)}${pipe('M260 220 H350', C.hot)}
  ${P('box', `<rect x="70" y="60" width="220" height="170" fill="#1a1210" stroke="${C.steel}" stroke-width="2.5"/>`)}
  ${P('tubes', `<g stroke="${C.steel}" stroke-width="5">${[0, 1, 2, 3, 4, 5].map(i => `<line x1="${100 + i * 32}" y1="70" x2="${100 + i * 32}" y2="222"/>`).join('')}</g><g stroke="${C.hot}" stroke-width="2" opacity=".8">${[0, 1, 2, 3, 4, 5].map(i => `<line x1="${100 + i * 32}" y1="70" x2="${100 + i * 32}" y2="222" class="pl-flow s gl" style="color:${C.hot}"/>`).join('')}</g>`)}
  ${P('burn', `<g>${[0, 1, 2, 3, 4].map(i => `<path d="M${116 + i * 32} 70 q-6 14 0 26 q6 -12 0 -26" fill="${C.hot}" class="pl-fl gl" style="color:${C.hot};animation-delay:${i * .1}s"/>`).join('')}</g>`)}
  ${P('stack', `<rect x="250" y="10" width="26" height="50" fill="#26303b" stroke="${C.steel}"/>`)}
  ${lbl(45, 32, 'gas + steam in')}${lbl(310, 212, 'reformed gas')}${lbl(180, 252, e.tag || '')}${lbl(263, 8, 'flue gas', 'middle')}`,
  parts: {box: ['Radiant box', 'Burners heat the box to ~1000 °C. Firebox pressure is kept slightly negative by the ID fan.'], tubes: ['Catalyst tubes', 'Hundreds of tubes filled with nickel catalyst; gas + steam inside react to H₂ and CO. Tube skin temperature limits the firing.'], burn: ['Burners', 'Fuel gas burners. BMS (burner management) checks flame, fuel pressure, purge — trips fuel on unsafe conditions.'], stack: ['Convection section & stack', 'Hot flue gas preheats feed, steam and air before leaving through the stack.']}}),
 turbine: (e) => ({H: 210, svg: `${pipe('M10 40 H90', C.steam)}${pipe('M270 170 V200 H350', C.steam, 's')}
  ${P('valve', `<rect x="90" y="28" width="30" height="26" fill="#26303b" stroke="${C.oil}" stroke-width="2"/>`)}
  ${P('rotor', `<path d="M120 60 L270 40 V170 L120 150 Z" fill="${C.dark}" stroke="${C.steel}" stroke-width="2.5"/><g class="pl-spin f" style="color:${C.glow}">${[0, 1, 2, 3, 4].map(i => `<line x1="${140 + i * 28}" y1="${70 - i * 4}" x2="${140 + i * 28}" y2="${140 + i * 4}" stroke="${C.glow}" stroke-width="3" class="gl"/>`).join('')}</g>`)}
  ${P('shaft', `<line x1="60" y1="105" x2="330" y2="105" stroke="${C.steel}" stroke-width="6"/>`)}
  ${P('gov', `<rect x="20" y="90" width="38" height="30" rx="4" fill="#26303b" stroke="${C.steel}"/>`)}
  ${lbl(50, 32, 'steam in')}${lbl(320, 194, 'exhaust')}${lbl(105, 22, 'T&T / governor valve')}${lbl(39, 134, 'speed probes')}${lbl(200, 200, e.tag || '')}`,
  parts: {valve: ['Trip & throttle and governor valves', 'Trip valve closes instantly on any machine trip (trip oil dumped). Governor valves control speed from the speed controller.'], rotor: ['Rotor and blades', 'Steam expands through the blade rows and spins the rotor.'], shaft: ['Shaft', 'Drives the compressor through a coupling. Bently probes measure vibration and axial position.'], gov: ['Speed pick-ups', 'Magnetic / eddy-current speed probes feed the governor (e.g. Woodward) and the overspeed protection (e.g. 2oo3 Jaquet / OSPS).']}}),
 tank: (e) => ({H: 220, svg: `${pipe('M10 60 H100', C.liq)}${pipe('M260 200 H350', C.liq)}${pipe('M180 26 V8 H340', C.gas, 's')}
  ${P('outer', `<path d="M90 200 V70 Q180 20 270 70 V200 Z" fill="${C.dark}" stroke="${C.steel}" stroke-width="2.5"/>`)}
  ${P('inner', `<path d="M104 196 V78 Q180 36 256 78 V196 Z" fill="none" stroke="#5a7bbd" stroke-dasharray="4 3"/>`)}
  ${P('liq', `<g class="pl-slosh"><rect x="106" y="120" width="148" height="74" fill="${C.liq}" opacity=".5"/></g>`)}
  ${P('bog', `<rect x="300" y="20" width="40" height="30" fill="#26303b" stroke="${C.steel}"/>`)}
  ${lbl(45, 52, 'liquid in')}${lbl(305, 214, 'to users')}${lbl(320, 16, 'boil-off gas')}${lbl(180, 214, e.tag || '')}`,
  parts: {outer: ['Outer tank', 'Second containment wall; insulation between the walls.'], inner: ['Inner tank', 'Holds the cold liquid (ammonia at −33 °C, atmospheric pressure).'], liq: ['Level', 'Radar level + independent high-level switches; overfill protection trips the inlet.'], bog: ['Boil-off compressor', 'Heat leaks in and boils some liquid; the gas is compressed and re-liquefied to hold the tank pressure.']}}),
 conveyor: (e) => ({H: 170, svg: `${P('belt', `<path d="M30 110 H330" stroke="#3a4148" stroke-width="10"/><path d="M30 105 H330" stroke="${C.oil}" stroke-width="2" class="pl-belt"/>`)}
  ${P('rolls', `<g fill="#26303b" stroke="${C.steel}"><circle cx="30" cy="115" r="14"/><circle cx="330" cy="115" r="14"/>${[0, 1, 2, 3, 4, 5].map(i => `<circle cx="${80 + i * 40}" cy="122" r="5"/>`).join('')}</g>`)}
  ${[0, 1, 2, 3, 4, 5, 6].map(i => `<circle cx="${40 + i * 40}" cy="99" r="4" fill="#e6e8ea"><animate attributeName="cx" values="${40 + i * 40};${80 + i * 40}" dur="1.2s" repeatCount="indefinite"/></circle>`).join('')}
  ${P('pull', `<line x1="30" y1="70" x2="330" y2="70" stroke="#ffd166" stroke-dasharray="3 4"/>`)}
  ${P('drive', `<rect x="335" y="95" width="20" height="40" fill="#26303b" stroke="${C.steel}"/>`)}
  ${lbl(180, 64, 'pull-cord switches along the belt')}${lbl(180, 160, e.tag || 'conveyor')}`,
  parts: {belt: ['Belt', 'Carries the product. Belt-sway and speed (zero-speed) switches stop it if it runs off or slips.'], rolls: ['Pulleys and idlers', 'Head pulley drives, tail pulley tensions; idlers support the belt.'], pull: ['Pull-cord emergency stops', 'A rope along the belt: pulling it anywhere stops the conveyor. Must be reset locally.'], drive: ['Drive motor & gearbox', 'Started in sequence (downstream first) so product never piles up.']}}),
 ct: (e) => ({H: 220, svg: `${P('cell', `<path d="M80 200 L110 60 H250 L280 200 Z" fill="${C.dark}" stroke="${C.steel}" stroke-width="2.5"/>`)}
  ${P('fan', `<ellipse cx="180" cy="50" rx="60" ry="10" fill="none" stroke="${C.steel}"/><g class="pl-spin" style="transform-origin:180px 50px;transform-box:view-box"><path d="M124 50 H236" stroke="${C.glow}" stroke-width="5"/></g>`)}
  ${P('fill', `<rect x="110" y="110" width="140" height="50" fill="url(#hatch2)" stroke="${C.steel}"/><defs><pattern id="hatch2" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0 8 L8 0" stroke="#4a5868"/></pattern></defs>`)}
  ${[0, 1, 2, 3, 4].map(i => `<circle cx="${130 + i * 25}" cy="95" r="2.5" fill="${C.liq}" class="pl-drop" style="animation-delay:${i * .4}s"/>`).join('')}
  ${P('basin', `<rect x="70" y="200" width="220" height="16" fill="${C.liq}" opacity=".5"/>`)}
  ${lbl(180, 26, 'fan + gearbox')}${lbl(180, 104, 'hot water sprayed')}${lbl(180, 230, e.tag || 'basin → CW pumps')}`,
  parts: {cell: ['Cell', 'Air drawn up meets falling water; a little water evaporates and cools the rest.'], fan: ['Fan', 'Large fan + gearbox; vibration switch and oil level protect it.'], fill: ['Fill', 'Plastic fill spreads the water into a film for contact with air.'], basin: ['Basin', 'Cold water collects here; level, make-up and blowdown, chemical dosing (pH, biocide).']}}),
 fan: (e) => ({H: 200, svg: `${pipe('M10 100 H110', C.gas)}${pipe('M180 40 V10 H340', C.gas)}
  ${P('case', `<circle cx="180" cy="100" r="62" fill="${C.dark}" stroke="${C.steel}" stroke-width="2.5"/>`)}
  ${P('wheel', `<g class="pl-spin f" style="color:${C.glow}">${[0, 45, 90, 135, 180, 225, 270, 315].map(a => `<line x1="180" y1="100" x2="${180 + 46 * Math.cos(a * Math.PI / 180)}" y2="${100 + 46 * Math.sin(a * Math.PI / 180)}" stroke="${C.glow}" stroke-width="3" class="gl"/>`).join('')}</g>`)}
  ${P('damp', `<rect x="90" y="88" width="16" height="24" fill="none" stroke="${C.oil}" stroke-width="2"/>`)}
  ${lbl(50, 92, 'in')}${lbl(260, 30, 'out')}${lbl(180, 190, e.tag || '')}`,
  parts: {case: ['Casing', 'Collects the air / gas from the wheel.'], wheel: ['Wheel', 'Blades move large volumes at low pressure. Vibration protected.'], damp: ['Inlet damper / vanes', 'Controls the flow (e.g. furnace draft).']}}),
 dryer: (e) => ({H: 220, svg: `${pipe('M10 190 H90', C.gas)}${pipe('M270 30 H350', C.gas, 's')}
  ${['A', 'B'].map((k, i) => P('tw' + k, `<rect x="${110 + i * 90}" y="30" width="60" height="160" rx="22" fill="${C.dark}" stroke="${C.steel}" stroke-width="2.5"/><rect x="${116 + i * 90}" y="60" width="48" height="110" fill="url(#cat)" opacity=".8"/><text x="${140 + i * 90}" y="50" fill="#cfd4d9" font-size="11" text-anchor="middle">${k} · ${i ? 'regenerating' : 'drying'}</text>`)).join('')}
  <defs><pattern id="cat" width="8" height="8" patternUnits="userSpaceOnUse"><circle cx="4" cy="4" r="2.2" fill="#6b5a3a"/></pattern></defs>
  ${lbl(45, 182, 'wet air in')}${lbl(310, 22, 'dry air out')}${lbl(180, 212, e.tag || '')}`,
  parts: {twA: ['Tower A — drying', 'Desiccant (activated alumina) adsorbs moisture from the air.'], twB: ['Tower B — regenerating', 'Dry purge air (or heat) removes the moisture; towers switch on a timer or dew-point. Dew-point analyser alarms if wet air gets through.']}}),
 centrifuge: (e) => ({H: 200, svg: `${pipe('M10 40 H140', C.liq)}${pipe('M180 170 V190 H350', C.liq, 's')}
  ${P('bowl', `<rect x="110" y="50" width="140" height="110" rx="14" fill="${C.dark}" stroke="${C.steel}" stroke-width="2.5"/>`)}
  ${P('basket', `<g class="pl-spin f"><ellipse cx="180" cy="105" rx="50" ry="40" fill="none" stroke="${C.glow}" stroke-width="3" stroke-dasharray="8 6" class="gl" style="color:${C.glow}"/></g>`)}
  ${lbl(70, 32, 'slurry in')}${lbl(300, 184, 'mother liquor')}${lbl(290, 100, 'wet crystals →', 'start')}${lbl(180, 196, e.tag || '')}`,
  parts: {bowl: ['Casing', 'Contains the spinning basket; vibration and speed are monitored.'], basket: ['Basket / bowl', 'Spins fast; crystals stay on the screen, liquid passes through.']}}),
 silo: (e) => ({H: 220, svg: `${P('silo', `<path d="M120 20 H240 V150 L190 200 H170 L120 150 Z" fill="${C.dark}" stroke="${C.steel}" stroke-width="2.5"/>`)}
  ${P('prod', `<path d="M122 90 H238 V150 L190 198 H170 L122 150 Z" fill="#c8c2b4" opacity=".5"/>`)}
  ${P('lvl', `<circle cx="260" cy="40" r="8" fill="none" stroke="${C.oil}"/><line x1="240" y1="40" x2="252" y2="40" stroke="${C.oil}"/>`)}
  ${lbl(180, 214, e.tag || '')}${lbl(290, 44, 'level', 'start')}`,
  parts: {silo: ['Silo / hopper', 'Stores the solid product before bagging or loading.'], prod: ['Product', 'Free-flowing powder / granules; caking blocks the outlet.'], lvl: ['Level switches', 'High level stops filling; low level stops the feeder.']}}),
 boiler: (e) => ({H: 220, svg: `${pipe('M10 190 H80', C.hot)}${pipe('M280 40 H350', C.steam)}${pipe('M10 40 H80', C.liq, 's')}
  ${P('duct', `<rect x="80" y="30" width="200" height="170" fill="#1a1210" stroke="${C.steel}" stroke-width="2.5"/>`)}
  ${P('bank', `<g stroke="${C.steel}" stroke-width="4">${[0, 1, 2, 3, 4, 5, 6].map(i => `<line x1="${100 + i * 26}" y1="40" x2="${100 + i * 26}" y2="190"/>`).join('')}</g>`)}
  ${[0, 1, 2, 3].map(i => `<path d="M${110 + i * 45} 180 q10 -40 -4 -80 q-10 -30 4 -60" stroke="${C.hot}" stroke-width="2" fill="none" opacity=".6" class="pl-flow s"/>`).join('')}
  ${lbl(40, 182, 'hot gas')}${lbl(318, 32, 'steam')}${lbl(40, 32, 'water')}${lbl(180, 214, e.tag || '')}`,
  parts: {duct: ['Gas side', 'Hot gas flows across the tube bank and cools down.'], bank: ['Tube bank', 'Water / steam inside the tubes picks up the heat. Tube leaks show as water loss and drum level problems.']}}),
 comp: () => null, generic: (e) => ({H: 160, svg: `<rect x="110" y="30" width="140" height="100" rx="12" fill="${C.dark}" stroke="${C.steel}" stroke-width="2.5"/>${lbl(180, 85, e.n)}`, parts: {}})};

window.otDraw = DRAW; window.otEqSim = window.otEqSim || {};
/* lube oil system drawing (compressors, turbines, big pumps) */
function lubeSvg() {
  return `<svg viewBox="0 0 360 250" style="width:100%;display:block">
  ${pipe('M90 205 H120 V150', C.oil)}${pipe('M150 150 V120 H200', C.oil)}${pipe('M240 120 H270 V60 H330', C.oil)}${pipe('M330 80 V215 H90', C.oil, 's')}
  ${P('res', `<rect x="20" y="170" width="70" height="60" rx="6" fill="${C.dark}" stroke="${C.steel}" stroke-width="2"/><rect x="22" y="195" width="66" height="33" fill="${C.oil}" opacity=".45"/>`)}
  ${P('heat', `<path d="M30 220 h50" stroke="${C.hot}" stroke-width="2" stroke-dasharray="4 3"/>`)}
  ${P('mop', `<circle cx="120" cy="150" r="13" fill="#26303b" stroke="${C.steel}"/><g class="pl-spin f" style="transform-origin:120px 150px;transform-box:view-box"><path d="M110 150h20" stroke="${C.glow}" stroke-width="3"/></g>`)}
  ${P('aop', `<circle cx="150" cy="150" r="13" fill="#26303b" stroke="${C.steel}" stroke-dasharray="3 2"/>`)}
  ${P('cool', `<rect x="160" y="105" width="34" height="30" fill="${C.dark}" stroke="${C.liq}"/><path d="M164 112h26M164 120h26M164 128h26" stroke="${C.liq}"/>`)}
  ${P('filt', `<rect x="200" y="105" width="18" height="30" fill="${C.dark}" stroke="${C.steel}"/><rect x="222" y="105" width="18" height="30" fill="${C.dark}" stroke="${C.steel}" opacity=".6"/>`)}
  ${P('pcv', `<path d="M262 92 l8 6 l-8 6 z M278 92 l-8 6 l8 6 z" fill="#ccc"/>`)}
  ${P('rd', `<rect x="250" y="12" width="40" height="28" rx="5" fill="${C.dark}" stroke="${C.steel}"/>`)}
  ${P('brg', `<rect x="300" y="45" width="50" height="30" rx="4" fill="#26303b" stroke="${C.steel}"/>`)}
  ${P('pt', `<circle cx="300" cy="100" r="9" fill="none" stroke="${C.oil}"/><text x="300" y="103" fill="${C.oil}" font-size="7" text-anchor="middle">PT</text>`)}
  ${lbl(55, 165, 'reservoir')}${lbl(120, 178, 'main')}${lbl(152, 178, 'aux')}${lbl(177, 100, 'coolers')}${lbl(220, 100, 'filters')}${lbl(270, 9, 'rundown tank')}${lbl(325, 40, 'bearings')}${lbl(318, 118, 'header PT', 'start')}</svg>`;
}
const LUBE = {res: ['Oil reservoir', 'Holds the oil. Level (LT, low alarm), temperature (TT) and a heater to warm the oil before start-up (oil too cold = too thick).'], heat: ['Reservoir heater', 'Keeps oil at start-up temperature (~25–40 °C ⚠). Interlocked off at low level.'], mop: ['Main oil pump', 'Shaft-driven or motor-driven. Supplies oil to bearings, seals and the trip / control oil system.'], aop: ['Auxiliary (standby) oil pump', 'Starts automatically on low header pressure (pressure switch, before the trip setpoint) so the machine keeps running. Some machines also have an emergency DC pump for coast-down.'], cool: ['Oil coolers (2, one standby)', 'Cooling water removes the bearing heat. Oil temperature after the cooler is controlled (TCV). Change-over valve allows cleaning without stopping.'], filt: ['Duplex filters', 'One in service, one standby. High DP across the filter (PDT) alarms — change over and clean.'], pcv: ['Pressure control valve', 'Keeps the header pressure constant by spilling excess oil back to the reservoir.'], rd: ['Rundown tank', 'Elevated tank that feeds the bearings by gravity during coast-down if all pumps stop.'], brg: ['Bearings', 'Journal and thrust bearings, each with oil supply and a drain; bearing metal temperatures (RTD / TC) alarm and trip.'], pt: ['Header pressure', 'PT for alarm + auto-start of the aux pump; independent 2oo3 PT/PSLL for the low-low trip (SIS / CCS).']};
function sealSvg() {
  return `<svg viewBox="0 0 360 170" style="width:100%;display:block">${pipe('M10 40 H100', C.gas)}${pipe('M100 40 V80 H160', C.gas)}${pipe('M200 80 H260 V30 H350', C.gas, 's')}${pipe('M200 110 H350', '#9fe89f', 's')}
  ${P('filt', `<rect x="60" y="24" width="30" height="32" fill="${C.dark}" stroke="${C.steel}"/>`)}
  ${P('seal', `<rect x="160" y="60" width="40" height="70" fill="${C.dark}" stroke="${C.steel}" stroke-width="2"/><line x1="160" y1="80" x2="200" y2="80" stroke="${C.glow}"/><line x1="160" y1="110" x2="200" y2="110" stroke="${C.glow}"/>`)}
  ${P('pdic', `<circle cx="130" cy="120" r="10" fill="none" stroke="${C.oil}"/><text x="130" y="123" fill="${C.oil}" font-size="7" text-anchor="middle">PDIC</text>`)}
  ${P('vent', `<circle cx="290" cy="30" r="10" fill="none" stroke="${C.oil}"/><text x="290" y="33" fill="${C.oil}" font-size="7" text-anchor="middle">FT</text>`)}
  ${P('n2', `<circle cx="290" cy="110" r="10" fill="none" stroke="#9fe89f"/><text x="290" y="113" fill="#9fe89f" font-size="7" text-anchor="middle">N₂</text>`)}
  ${lbl(55, 18, 'seal gas (filtered process gas)')}${lbl(300, 22, 'primary vent → flare')}${lbl(300, 130, 'separation gas (N₂)')}${lbl(180, 150, 'dry gas seal cartridge')}</svg>`;
}
const SEAL = {filt: ['Seal gas filters', 'Duplex filters clean the gas going to the seal; high DP alarms.'], seal: ['Dry gas seal', 'Two rotating faces ride on a thin gas film; a little gas leaks to the primary vent. No oil touches the process gas.'], pdic: ['Seal gas DP control', 'Keeps seal gas pressure above the process side so dirty gas never reaches the seal faces.'], vent: ['Primary vent flow', 'High vent flow = primary seal failing → alarm, high-high often trips the machine (⚠ check C&E).'], n2: ['Separation gas', 'Nitrogen between the seal and the bearing keeps oil away from the seal and gas away from the oil. Must be on before the lube oil starts.']};

/* ================= pages ================= */
const TYC = {pump: '#3a8fd6', recip: '#3a8fd6', vessel: '#7fd3ff', column: '#5df2a0', hx: '#ff8c2a', aircooler: '#ff8c2a', reactor: '#ff7ad9', furnace: '#ff6b3d', turbine: '#ffd166', comp: '#ffb347', tank: '#9fb8ff', conveyor: '#c9973b', ct: '#3ce6ff', fan: '#9fb0c0', dryer: '#9fb0c0', centrifuge: '#ff7ad9', silo: '#c9973b', boiler: '#ff8c2a', generic: '#9fb0c0'};
const TYL = {pump: 'P', recip: 'RP', vessel: 'V', column: 'C', hx: 'E', aircooler: 'EA', reactor: 'R', furnace: 'H', turbine: 'ST', comp: 'K', tank: 'TK', conveyor: 'BC', ct: 'CT', fan: 'F', dryer: 'D', centrifuge: 'CF', silo: 'S', boiler: 'B', generic: '·'};
const eqBtn = id => { const e = EQ[id]; if (!e) return ''; const m = mine(id); return `<button class="pl-eq" data-eq="${id}" style="--c:${TYC[e.type] || '#9fb0c0'}"><span class="ty">${TYL[e.type] || '·'}</span><span><b style="font-weight:500">${h(e.n)}</b>${e.tag ? ` <span class="pl-tag">${h(e.tag)}</span>` : ''}<small>${h(e.p)}</small></span>${m && (m.text || (m.tags || []).length || (m.jobs || []).length) ? '<span class="pl-ok" title="Your notes">✓</span>' : ''}<span class="ch">›</span></button>` };
function openUnits() {
  const p = T.page('Units', `<div class="cs-crumb">Plant › Units</div>${ORDER.filter(visible).map(k => { const U = UNITS[k]; return `<button class="cs-row" data-un="${k}" style="--c:${U.color || '#ff7ad9'}"><span class="ri"><b style="font:600 12px system-ui">${h(U.short || k.toUpperCase())}</b></span><span><b>${h(U.name)}</b><small>${h(U.sub || '')} · ${U.eq.length} equipment</small></span><span class="ch">›</span></button>` }).join('')}`);
  p.addEventListener('click', e => { const b = e.target.closest('[data-un]'); if (b) window.otUnit(b.dataset.un) });
}
function openUnit(k) {
  const U = UNITS[k]; if (!U) return;
  const secs = {}; U.eq.forEach(id => { const s = EQ[id].sec || 'Equipment'; (secs[s] = secs[s] || []).push(id) });
  const p = T.page(U.name, `<div class="cs-crumb">Plant › Units › ${h(U.short || U.name)}</div>
   <div class="pl-tabs" id="unT"><span class="tchip on" data-t="ov">Overview</span><span class="tchip" data-t="steps">Step by step</span><span class="tchip" data-t="eq">Equipment (${U.eq.length})</span><span class="tchip" data-t="haz">Hazards & trips</span></div><div id="unB"></div>`);
  const tab = t => { p.querySelectorAll('#unT .tchip').forEach(c => c.classList.toggle('on', c.dataset.t === t)); const B = $q('#unB', p);
    if (t === 'ov') B.innerHTML = `<div class="pl-sec"><h4>What this unit does</h4>${(U.intro || []).map(x => `<p>${h(x)}</p>`).join('')}</div>${U.io ? `<div class="pl-sec"><h4>In → out</h4>${U.io.map(([a, b]) => `<div class="pl-li"><b>${h(a)}</b><span>${h(b)}</span></div>`).join('')}</div>` : ''}<div class="cs-chips">${U.inside ? `<button class="tbtn pri" id="unIn">${h(U.inside[0])}</button>` : ''}${U.t6 ? '<button class="tbtn' + (U.inside ? '' : ' pri') + '" id="unDraw">Open the unit drawing</button>' : ''}<button class="tbtn" id="unQz">Quiz on this unit</button><button class="tbtn rd" id="unRd">🔊 Read</button></div><p class="pl-warn">⚠ General design for learning — check your plant's PFD / P&ID.</p>`;
    if (t === 'steps') B.innerHTML = (U.steps || []).map(([a, b], i) => `<div class="pl-sec"><h4>${i + 1}. ${h(a)}</h4><p>${h(b)}</p></div>`).join('');
    if (t === 'eq') B.innerHTML = Object.entries(secs).map(([s, ids]) => `<h4 style="margin:12px 2px 6px;color:#98a1aa;font-weight:500">${h(s)}</h4>${ids.map(eqBtn).join('')}`).join('');
    if (t === 'haz') B.innerHTML = `<div class="pl-sec"><h4>Main hazards</h4>${(U.hazards || []).map(x => `<p>• ${h(x)}</p>`).join('')}</div><div class="pl-sec"><h4>Trips in this unit</h4><table class="pl-tbl"><tr><th>Equipment</th><th>Cause</th><th>Action</th></tr>${U.eq.flatMap(id => (EQ[id].trips ? EQ[id].trips.c.map(c => `<tr><td>${h(EQ[id].n)}</td><td>${h(c[1])}</td><td>${h(EQ[id].trips.act || '')}</td></tr>`) : [])).join('')}</table></div>`;
    const d = $q('#unDraw', p); if (d) d.onclick = () => window.otPlantOps && otPlantOps(U.t6);
    const q = $q('#unQz', p); if (q) q.onclick = () => window.otQuiz(k);
    const ui = $q('#unIn', p); if (ui) ui.onclick = () => window[U.inside[1]] && window[U.inside[1]]();
    const r = $q('#unRd', p); if (r) r.onclick = () => speak(U.name + '. ' + (U.intro || []).join(' ')) };
  p.addEventListener('click', e => { const t = e.target.closest('#unT [data-t]'); if (t) return tab(t.dataset.t); const b = e.target.closest('[data-eq]'); if (b) window.otEquip(b.dataset.eq) });
  tab('ov');
}
function openEquipList() {
  const all = Object.values(EQ).sort((a, b) => a.n.localeCompare(b.n));
  const p = T.page('All equipment', `<div class="cs-crumb">Plant › All equipment</div><input class="cs-in2" id="eqQ" placeholder="Filter: name, tag, unit, type…"><div id="eqL" style="margin-top:8px"></div>`);
  const draw = () => { const q = $q('#eqQ', p).value.toLowerCase(); $q('#eqL', p).innerHTML = all.filter(e => !q || (e.n + ' ' + (e.tag || '') + ' ' + ((UNITS[e.u] || {}).name || '') + ' ' + e.type + ' ' + e.p).toLowerCase().includes(q)).map(e => eqBtn(e.id)).join('') };
  $q('#eqQ', p).oninput = draw; p.addEventListener('click', e => { const b = e.target.closest('[data-eq]'); if (b) window.otEquip(b.dataset.eq) }); draw();
}

const mine = id => (KB().myplant || {})[id];
const sysB = s => `<span class="pl-sys ${h(s)}">${h(s)}</span>`;
function trip2logic(e) {
  const tp = e.trips; const sys = tp.sys === 'TRI' ? 'TRI' : tp.sys === 'FSC' ? 'FSC' : 'SM';
  const causes = tp.c.map(c => ({tag: c[0], svc: c[1], kind: c[2], k: c[3], unit: c[4] || '', vote: c[5] || '1oo1', delay: c[6] || 0, normal: c[7] !== undefined ? c[7] : (c[2] === 'LT' ? c[3] * 1.6 || 50 : c[3] * .7 || 50), label: c[1] + (c[2] === 'LT' ? ' < ' + c[3] : c[2] === 'GT' ? ' > ' + c[3] : '')}));
  const outs = tp.o.map(o => ({tag: o[0], svc: o[1], alarm: !!o[2]}));
  return window.otTripLogic(sys, e.n + ' — trip logic', (tp.act || '') + ' ⚠ Typical logic for learning — check your C&E.', causes, outs);
}
function openEq(id, startTab) {
  const e = EQ[id]; if (!e) return toast('Not found');
  const U = UNITS[e.u] || {};
  const tabs = [['purpose', 'Purpose'], ['how', 'How it works'], ...(e.sim ? [['sim', 'Simulator']] : []), ['aux', 'Auxiliaries'], ['ins', 'Instruments'], ['trips', 'Safety interlocks'], ['ctl', 'Control'], ['ops', 'Operation'], ['faults', 'Faults'], ['mine', 'My plant']];
  const p = T.page(e.n, `<div class="cs-crumb">Plant › ${h(U.short || U.name || '')} › ${h(e.n)}</div><div class="pl-tabs" id="eqT">${tabs.map(([k, l]) => `<span class="tchip" data-t="${k}">${l}</span>`).join('')}</div><div id="eqB"></div>`);
  const B = $q('#eqB', p);
  const hero = () => { const cutBtn = e.cut && window.otCut ? `<div class="pl-sec"><h4>Full machine simulator</h4><p>Animated cutaway with live trips, bypass procedure and damage simulation.</p><button class="tbtn pri" id="eqCut">Open full simulator</button></div>` : '';
    const d = (DRAW[e.type] || DRAW.generic)(e); if (!d) return cutBtn; p._parts = d.parts; p._anch = d.A || null; p._H = d.H; return `<div class="pl-hero"><svg viewBox="0 0 360 ${d.H}">${d.svg}</svg></div><div class="cs-chips" style="margin:-2px 0 6px"><button class="tbtn" id="isaTog">Instruments: ON</button><button class="tbtn" id="isaList">Instrument list</button></div><div id="isaL"></div><div class="tsmall" style="margin:-4px 2px 6px">Tap a part of the drawing.${e.sim ? ' Try the <b>Simulator</b> tab.' : ''}</div><div class="pl-info" id="eqI"></div>` + cutBtn };
  const list = arr => (arr || []).map(([a, b]) => `<div class="pl-li"><b>${h(a)}</b><span>${h(b)}</span></div>`).join('');
  const tab = t => {
    if (p._nav && p._nav.fn === 'otEquip') p._nav.args = [id, t];
    p.querySelectorAll('#eqT .tchip').forEach(c => c.classList.toggle('on', c.dataset.t === t)); p._parts = null; if (B._stop) { B._stop(); B._stop = null }
    if (t === 'purpose') B.innerHTML = `<div class="pl-sec"><h4>Why it is here</h4><p>${h(e.p)}</p>${e.why ? `<p>${h(e.why)}</p>` : ''}</div>${e.io ? `<div class="pl-sec"><h4>Where it sits</h4>${list(e.io)}</div>` : ''}<div class="pl-sec"><h4>Key facts</h4>${list([['Unit', U.name || e.u], ['Section', e.sec || '—'], ['Typical tag', (e.tag || '—') + ' ⚠'], ['Type', e.type]].concat(e.facts || []))}</div><div class="cs-chips"><button class="tbtn rd" id="eqRd">🔊 Read</button>${U.t6 ? '<button class="tbtn" id="eqDraw">Show on unit drawing</button>' : ''}</div>`;
    if (t === 'how') B.innerHTML = hero() + `<div class="pl-sec"><h4>How it works</h4>${(Array.isArray(e.how) ? e.how : [e.how || '']).map(x => `<p>${h(x)}</p>`).join('')}</div>${e.parts ? `<div class="pl-sec"><h4>Main parts</h4>${list(e.parts)}</div>` : ''}`;
    if (t === 'aux') B.innerHTML = (e.lube ? `<div class="pl-sec"><h4>Lube oil system</h4><div class="pl-hero" style="margin:6px 0">${lubeSvg()}</div><div class="tsmall">Tap a part.</div><div class="pl-info" id="eqI"></div>${list(Object.values(LUBE).slice(0, 0))}<p>Order at start-up: separation gas (if dry gas seals) → oil heater / temperature OK → aux pump on → header pressure OK → permissive for the machine. Lube oil low-low pressure is a machine trip; the aux pump auto-starts before it.</p></div>` : '')
      + (e.seal === 'dgs' ? `<div class="pl-sec"><h4>Dry gas seal system</h4><div class="pl-hero" style="margin:6px 0">${sealSvg()}</div><div class="pl-info" id="eqI2"></div></div>` : '')
      + `<div class="pl-sec"><h4>Supporting systems</h4>${list(e.aux) || '<p>None besides utilities (power, instrument air, cooling water).</p>'}</div>`;
    if (t === 'ins') B.innerHTML = `<div class="pl-sec"><h4>Instruments</h4><p class="pl-warn">⚠ Typical tags and positions</p><table class="pl-tbl"><tr><th>Tag</th><th>Measures</th><th>System</th><th>Why</th></tr>${(e.ins || []).map(i => `<tr><td class="pl-tag">${h(i[0])}</td><td>${h(i[1])}</td><td>${sysB(i[2])}</td><td>${h(i[3])}</td></tr>`).join('')}</table></div><div class="pl-sec"><h4>Signal path</h4><p>Field transmitter → junction box → multicore → marshalling cabinet → IO card (DCS / SIS / CCS) → controller → server → operator station. Trip signals have their own transmitters wired to the SIS, separate from the control transmitters.</p></div><div style="margin-top:28px"><button class="tbtn" id="eqArch">See the control architecture</button></div>`;
    if (t === 'trips') { const tp = e.trips;
      B.innerHTML = tp ? `<div class="pl-sec"><h4>Interlocks (Safety Builder style)</h4><p class="pl-warn">⚠ Typical causes, voting and setpoints — your plant's C&E is the reference.</p><table class="pl-tbl"><tr><th>Cause</th><th>Tag</th><th>Vote</th><th>Setpoint</th><th>Delay</th></tr>${tp.c.map(c => `<tr><td>${h(c[1])}</td><td class="pl-tag">${h(c[0])}</td><td>${h(c[5] || '1oo1')}</td><td>${c[2] === 'LT' ? '&lt; ' + c[3] : c[2] === 'GT' ? '&gt; ' + c[3] : c[2] === 'DIn' ? 'contact open' : 'active'} ${h(c[4] || '')}</td><td>${c[6] ? c[6] + ' s' : '—'}</td></tr>`).join('')}</table>
        <p><b>Action:</b> ${h(tp.act || '')}</p><p><b>System:</b> ${sysB(tp.sys)} · <b>Reset:</b> ${h(tp.reset || 'Latched — reset from DCS after all causes are healthy')} · <b>MOS:</b> ${h(tp.mos || 'Allowed for maintenance with permit and approval (not for overspeed / ESD buttons)')}</p>
        ${tp.perm ? `<p><b>Start permissives:</b> ${h(tp.perm)}</p>` : ''}</div>
        <div class="pl-sec"><h4>Cause &amp; effect</h4><div style="overflow-x:auto"><table class="pl-tbl pl-ce"><tr><th>Cause</th>${tp.o.map(o => `<th>${h(o[1])}</th>`).join('')}</tr>${tp.c.map(c => `<tr><td>${h(c[1])}</td>${tp.o.map(o => `<td class="x">${o[3] && !o[3].includes(c[0]) ? '' : 'X'}</td>`).join('')}</tr>`).join('')}</table></div></div>
        <div class="cs-chips"><button class="tbtn pri" id="eqSim">Open trip logic in simulator</button><button class="tbtn" id="eqSimF">Open as FSC</button></div>`
        : `<div class="pl-sec"><h4>Interlocks</h4><p>${h(e.noTrip || 'No dedicated SIS trip on this equipment; it is protected by the unit trips, relief valves and DCS alarms.')}</p></div>` }
    if (t === 'ctl') B.innerHTML = `<div class="pl-sec"><h4>Control loops (DCS)</h4>${list(e.loops) || '<p>No local control loop.</p>'}</div>${e.ctlNote ? `<div class="pl-sec"><p>${h(e.ctlNote)}</p></div>` : ''}<div class="cs-chips">${window.otCtl && e.cut && window.otCtlData && otCtlData[e.cut] ? '<button class="tbtn" id="eqCtl">Open DCS loop and C&E views</button>' : ''}<button class="tbtn" id="eqBlk">Experion blocks explained</button></div>`;
    if (t === 'ops') B.innerHTML = e.ops ? [['Start-up', e.ops[0]], ['Normal running — what to watch', e.ops[1]], ['Shutdown', e.ops[2]]].map(([a, b]) => b ? `<div class="pl-sec"><h4>${a}</h4><p>${h(b)}</p></div>` : '').join('') : '<div class="pl-sec"><p>Follows the unit start-up / shutdown.</p></div>';
    if (t === 'faults') B.innerHTML = `<div class="pl-sec"><h4>Common problems — what an I&C technician checks</h4>${list(e.faults) || '<p>—</p>'}</div><button class="tbtn" id="eqWiz">Troubleshooting wizards</button>`;
    if (t === 'how' && window.otIsa) otIsa(p, e);
    B.dataset.fresh = Date.now();
    if (t === 'mine') drawMine();
    if (t === 'sim') { B.innerHTML = ''; try { window.otEqSim[e.sim](B, e) } catch (er) { B.innerHTML = '<div class="pl-sec"><p>Simulator not available: ' + h(er.message) + '</p></div>' } }
    // wire tab-specific buttons
    const on = (s, f) => { const b = $q(s, B); if (b) b.onclick = f };
    on('#eqCut', () => otCut(e.cut)); on('#eqRd', () => speak(e.n + '. ' + e.p + ' ' + (e.why || ''))); on('#eqDraw', () => otPlantOps(U.t6)); on('#eqArch', () => otArch());
    on('#eqSim', () => otSimOpen(e.trips.sys === 'TRI' ? 'TRI' : 'SM', trip2logic(e))); on('#eqSimF', () => { const L = trip2logic(e); otSimOpen('FSC', L) });
    on('#eqCtl', () => otCtl(null, e.cut)); on('#eqBlk', () => otBlocks()); on('#eqWiz', () => otWiz());
  };
  const drawMine = () => {
    const M = (KB().myplant = KB().myplant || {}), m = M[id] = M[id] || {text: '', tags: [], jobs: []};
    const reps = (() => { try { const keys = [e.n.toLowerCase(), ...(m.tags || []).map(t => t.tag.toLowerCase()), (e.tag || '').toLowerCase()].filter(x => x.length > 2); return (window.otT3.K().reports || []).filter(r => keys.some(k => (r.txt || '').toLowerCase().includes(k))).slice(0, 10) } catch (er) { return [] } })();
    B.innerHTML = `<div class="pl-sec"><h4>My notes</h4><p class="tsmall">What you have learned about this equipment on your plant. Stored encrypted on this phone.</p><textarea class="cs-in2" id="mT" rows="5" placeholder="e.g. Aux pump auto-starts at 1.4 bar; FT-xxxx drifts in summer…">${h(m.text || '')}</textarea><button class="tbtn pri" id="mS" style="margin-top:6px">Save notes</button></div>
     <div class="pl-sec"><h4>Verified tags & values ✓</h4><table class="pl-tbl"><tr><th>Tag</th><th>What</th><th>Value / setpoint</th><th></th></tr>${(m.tags || []).map((t, i) => `<tr><td class="pl-tag">${h(t.tag)}</td><td>${h(t.desc)}</td><td>${h(t.val)}</td><td><button class="tbtn" data-dt="${i}">✕</button></td></tr>`).join('')}</table>
      <div class="cl-g" style="margin-top:8px;display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px"><input class="cs-in2" id="mTg" placeholder="Tag"><input class="cs-in2" id="mTd" placeholder="What"><input class="cs-in2" id="mTv" placeholder="Value"></div><button class="tbtn" id="mTa" style="margin-top:6px">+ Add verified tag</button></div>
     <div class="pl-sec"><h4>Job history</h4>${(m.jobs || []).slice().reverse().map((j, i) => `<div class="pl-li"><b>${h(j.d)}</b><span><b style="font-weight:500">${h(j.p)}</b><br>${h(j.a)}${j.r ? '<br><span class="tsmall">Result: ' + h(j.r) + '</span>' : ''}</span></div>`).join('') || '<p class="tsmall">No jobs yet.</p>'}
      <input class="cs-in2" id="mJp" placeholder="Problem (e.g. aux pump would not auto-start)"><input class="cs-in2" id="mJa" placeholder="What you did"><input class="cs-in2" id="mJr" placeholder="Result"><button class="tbtn" id="mJ" style="margin-top:6px">+ Add job</button></div>
     ${reps.length ? `<div class="pl-sec"><h4>Daily reports mentioning it</h4>${reps.map(r => `<div class="pl-li"><b>${new Date(r.at || r.t || Date.now()).toLocaleDateString('en-GB')}</b><span>${h((r.txt || '').slice(0, 220))}</span></div>`).join('')}</div>` : ''}`;
    $q('#mS', B).onclick = () => { m.text = $q('#mT', B).value; save(); toast('Saved') };
    $q('#mTa', B).onclick = () => { const tg = $q('#mTg', B).value.trim(); if (!tg) return toast('Enter the tag'); m.tags.push({tag: tg, desc: $q('#mTd', B).value.trim(), val: $q('#mTv', B).value.trim()}); save(); drawMine() };
    $q('#mJ', B).onclick = () => { const pr = $q('#mJp', B).value.trim(); if (!pr) return toast('Describe the problem'); m.jobs.push({d: new Date().toLocaleDateString('en-GB'), p: pr, a: $q('#mJa', B).value.trim(), r: $q('#mJr', B).value.trim()}); save(); drawMine() };
    B.querySelectorAll('[data-dt]').forEach(b => b.onclick = () => { m.tags.splice(+b.dataset.dt, 1); save(); drawMine() });
  };
  p.addEventListener('click', ev => {
    const t = ev.target.closest('#eqT [data-t]'); if (t) return tab(t.dataset.t);
    const pt = ev.target.closest('[data-pt]'); if (pt) { const k = pt.dataset.pt, inLube = pt.closest('svg') && LUBE[k] && pt.closest('.pl-sec'), inSeal = SEAL[k] && pt.closest('.pl-sec') && !LUBE[k];
      const info = inSeal ? SEAL[k] : inLube ? LUBE[k] : (p._parts || {})[k]; const box = inSeal ? $q('#eqI2', p) : $q('#eqI', p);
      if (info && box) { p.querySelectorAll('.pl-part.hl').forEach(x => x.classList.remove('hl')); pt.classList.add('hl'); box.innerHTML = `<b>${h(info[0])}</b><br>${h(info[1])}` } }
  });
  tab(startTab || 'purpose');
}
window.otUnits = openUnits; window.otUnit = openUnit; window.otEquip = openEq; window.otEquipList = openEquipList;

/* ================= quiz ================= */
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]] } return a };
function makeQs(uk) {
  const Q = []; const units = uk ? [uk] : ORDER.filter(visible);
  units.forEach(k => { const U = UNITS[k]; if (!U) return;
    (U.quiz || []).forEach((q, i) => Q.push({id: k + ':m' + i, u: k, q: q[0], o: q[1], a: q[2], x: q[3]}));
    const ids = U.eq.filter(id => EQ[id].p); const pool = Object.values(EQ).filter(e => e.p);
    ids.forEach(id => { const e = EQ[id];
      const wrong = shuffle(pool.filter(x => x.id !== id && x.type !== e.type)).slice(0, 3);
      if (wrong.length === 3) { const o = shuffle([e, ...wrong]); Q.push({id: id + ':p', u: k, q: 'Which equipment does this? “' + e.p + '”', o: o.map(x => x.n), a: o.indexOf(e), x: e.n + ' — ' + (e.why || e.p)}) }
      if (e.trips && e.trips.c.length) { const c = e.trips.c[Math.random() * e.trips.c.length | 0]; const votes = ['1oo1', '1oo2', '2oo2', '2oo3']; const v = c[5] || '1oo1';
        Q.push({id: id + ':v:' + c[0], u: k, q: `${e.n}: typical voting for “${c[1]}”?`, o: votes, a: votes.indexOf(v), x: `${v} is typical here ⚠. 2oo3 = safe and tolerant to one faulty sensor; 2oo2 = fewer spurious trips; 1oo2 = safest but more spurious trips.`});
        const acts = shuffle(Object.values(EQ).filter(x => x.trips && x.trips.act && x.id !== id).map(x => x.trips.act)).slice(0, 3);
        if (acts.length === 3) { const o = shuffle([e.trips.act, ...acts]); Q.push({id: id + ':a', u: k, q: `What happens when the ${e.n} trips?`, o, a: o.indexOf(e.trips.act), x: e.trips.act}) } }
    });
  });
  return Q;
}
const QS = () => { S().quiz = S().quiz || {}; return S().quiz };
function openQuiz(uk) {
  if (uk === 'progress') return openProgress();
  if (!uk) { const p = T.page('Plant quiz', `<div class="cs-crumb">Learn › Plant quiz</div><button class="cs-row" data-qu="" style="--c:#5df2a0"><span><b>Whole plant (mixed)</b><small>Questions from every unit</small></span><span class="ch">›</span></button>${ORDER.map(k => { const s = QS()[k] || {}; return `<button class="cs-row" data-qu="${k}" style="--c:${UNITS[k].color || '#5df2a0'}"><span><b>${h(UNITS[k].name)}</b><small>${s.n ? Math.round(100 * s.ok / s.n) + ' % correct · ' + s.n + ' answered' : 'Not started'}</small></span><span class="ch">›</span></button>` }).join('')}<button class="tbtn" id="qzP" style="margin-top:8px">My progress</button>`);
    p.addEventListener('click', e => { const b = e.target.closest('[data-qu]'); if (b) window.otQuizRun(b.dataset.qu || null); if (e.target.id === 'qzP') window.otQuiz('progress') }); return }
  runQuiz(uk);
}
function runQuiz(uk) {
  const all = makeQs(uk); if (!all.length) return toast('No questions yet');
  const st = QS(); const wrongs = new Set(Object.values(st).flatMap(s => s.wrong || []));
  // wrong answers first, then unseen, then the rest — 10 questions per round
  const seen = new Set(Object.values(st).flatMap(s => s.seen || []));
  const ordered = [...shuffle(all.filter(q => wrongs.has(q.id))), ...shuffle(all.filter(q => !wrongs.has(q.id) && !seen.has(q.id))), ...shuffle(all.filter(q => !wrongs.has(q.id) && seen.has(q.id)))].slice(0, 10);
  let i = 0, score = 0;
  const p = T.page(uk ? 'Quiz — ' + UNITS[uk].name : 'Quiz — whole plant', `<div id="qzB"></div>`);
  const draw = () => { const B = $q('#qzB', p);
    if (i >= ordered.length) { B.innerHTML = `<div class="pl-sec" style="text-align:center"><h4>Score ${score} / ${ordered.length}</h4><div class="qz-bar"><i style="width:${100 * score / ordered.length}%"></i></div><p>${score === ordered.length ? 'Excellent!' : 'Questions you got wrong come back first next time.'}</p></div><div class="cs-chips"><button class="tbtn pri" id="qzA">Another round</button><button class="tbtn" id="qzP">My progress</button></div>`; $q('#qzA', B).onclick = () => { p.querySelector('.tback').click(); runQuiz(uk) }; $q('#qzP', B).onclick = openProgress; return }
    const q = ordered[i]; B.innerHTML = `<div class="tsmall">Question ${i + 1} of ${ordered.length} · ${h((UNITS[q.u] || {}).short || '')}</div><div class="qz-bar" style="margin:6px 0 12px"><i style="width:${100 * i / ordered.length}%"></i></div><div class="wz-q" style="font-size:16.5px;font-weight:500;margin-bottom:12px">${h(q.q)}</div>${q.o.map((o, k) => `<button class="qz-o" data-o="${k}">${h(o)}</button>`).join('')}<div id="qzX"></div>`;
  };
  p.addEventListener('click', e => { const b = e.target.closest('[data-o]'); if (!b || p._ans) return; const q = ordered[i], k = +b.dataset.o, ok = k === q.a; p._ans = 1;
    p.querySelectorAll('[data-o]').forEach(x => { const kk = +x.dataset.o; if (kk === q.a) x.classList.add('ok'); else if (kk === k) x.classList.add('no') });
    const s = st[q.u] = st[q.u] || {n: 0, ok: 0, wrong: [], seen: []}; s.n++; if (ok) { s.ok++; score++; s.wrong = s.wrong.filter(x => x !== q.id) } else if (!s.wrong.includes(q.id)) s.wrong.push(q.id); if (!s.seen.includes(q.id)) s.seen.push(q.id); s.last = Date.now(); save();
    $q('#qzX', p).innerHTML = `<div class="pl-sec" style="margin-top:6px"><b>${ok ? '✓ Correct' : '✗ Not quite'}</b><p>${h(q.x || '')}</p></div><button class="tbtn pri" id="qzN">Next</button>`;
    $q('#qzN', p).onclick = () => { p._ans = 0; i++; draw() }; T.tg && T.tg(ok ? 8 : 30) });
  draw();
}
function openProgress() {
  const st = QS();
  T.page('My progress', `<div class="cs-crumb">Learn › My progress</div>${ORDER.filter(visible).map(k => { const s = st[k] || {n: 0, ok: 0, wrong: []}; const tot = makeQs(k).length; const pc = s.n ? Math.round(100 * s.ok / s.n) : 0; const cov = tot ? Math.round(100 * (s.seen || []).length / tot) : 0; return `<div class="pl-sec"><h4>${h(UNITS[k].name)}</h4><div class="tsmall">Correct ${pc} % · seen ${cov} % of ${tot} questions · ${s.wrong.length} to repeat</div><div class="qz-bar" style="margin-top:6px"><i style="width:${cov}%"></i></div></div>` }).join('')}<p class="tsmall">Each round puts the questions you got wrong first, then new ones.</p>`);
}
window.otQuiz = openQuiz; window.otQuizRun = runQuiz;
function openMyPlant() {
  const M = KB().myplant || {}; const ids = Object.keys(M).filter(id => EQ[id] && (M[id].text || (M[id].tags || []).length || (M[id].jobs || []).length));
  const p = T.page('My plant notes', `<div class="cs-crumb">Plant › My plant notes</div><p class="tsmall">Open any equipment → “My plant” tab to add your verified tags, values, notes and job history. They are searchable from the home screen.</p>${ids.map(eqBtn).join('') || '<div class="pl-sec"><p>No notes yet.</p></div>'}<button class="tbtn pri" id="mpAll">Browse all equipment</button>`);
  p.addEventListener('click', e => { const b = e.target.closest('[data-eq]'); if (b) window.otEquip(b.dataset.eq, 'mine'); if (e.target.id === 'mpAll') window.otEquipList() });
}
window.otMyPlant = openMyPlant;
} catch (err) { window.otErr && otErr('t16: ' + err.message) }
})();
