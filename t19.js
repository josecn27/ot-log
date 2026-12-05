/* Control & Safety Toolkit — stability layer + instrument bubbles + missing content.
   1. Only the top page runs: pages underneath are hidden, their animations paused and their timers skipped.
   2. Glow kept but without per-frame filters on moving parts.
   3. Taps: no text selection on buttons, guard against "ghost" taps on freshly drawn content.
   4. Instruments drawn at their mounting positions with details + instrument list.
   5. Operation / Faults content for every equipment. */
(() => {
const T = window.otTools; if (!T) return;
const h = T.h, $q = (s, r = document) => r.querySelector(s);
try {
/* ---------- 1. only the top overlay is alive ---------- */
const css = document.createElement('style');
css.textContent = `
.cs-cov{visibility:hidden!important;content-visibility:hidden;pointer-events:none!important}
.cs-cov *,.cs-cov{animation-play-state:paused!important}
/* glow without per-frame cost: no filters on moving / animated elements */
.pfd .pln .pf{filter:none!important}.pfd .pln .pb{opacity:.45}
.pl-hero .gl,.pl-hero .pl-spin,.pl-hero .stgb{filter:none!important}
.ar .sig{filter:none!important}
#hT .gl{filter:none!important}
/* buttons, tabs, chips, drawings: not selectable / no copy pop-up; text stays selectable */
button,.tbtn,.tchip,.cs-row,.cs-p,.cs-call,.pl-eq,.tback,.tpage h2,.pl-tabs,.tabs,svg,label,.wz-a,.qz-o,.mb span,.tbar,.tree,.list span,.mn div,.fk,.menu,.hdr,.cs-chips,.ttile,.h-nv{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
button,.tchip,.cs-row,.pl-eq,[data-go],[data-pt]{touch-action:manipulation;-webkit-tap-highlight-color:transparent}
/* table header bars */
.pl-tbl th,.cs-tbl th{background:transparent!important;color:#98a1aa!important}
/* instrument bubbles */
.isa{cursor:pointer}.isa circle.b{fill:#0d1218;stroke-width:1.6}.isa text{font:600 7.5px system-ui;fill:#e6e8ea;pointer-events:none}
.isa.hl circle.b{stroke:#ffd166!important;stroke-width:3}.isa.al circle.b{fill:#4a3a10}.isa.tr circle.b{fill:#5a1f2a}
.isa-l{stroke:#5a6878;stroke-width:.8;stroke-dasharray:2 2}.isa-v{font:600 8px system-ui;fill:#ffd166}
.isa-tbl tr{cursor:pointer}.isa-tbl tr.hl td{background:rgba(255,209,102,.12)}`;
document.head.appendChild(css);
const OVL = '.tpage,#sysw,#lsim';
function restack() {
  const list = [...document.body.children].filter(e => e.matches && e.matches(OVL));
  const top = list[list.length - 1];
  list.forEach(e => e.classList.toggle('cs-cov', e !== top));
  const home = document.getElementById('csh'); if (home) home.classList.toggle('cs-cov', !!top);
}
new MutationObserver(restack).observe(document.body, {childList: true});
restack();
window.otCovered = el => !!(el && el.closest && el.closest('.cs-cov'));
// timers created while a page is on top only run while that page is on top
const topNow = () => { const l = [...document.body.children].filter(e => e.matches && e.matches(OVL)); return l[l.length - 1] || null };
const _si = window.setInterval.bind(window);
window.setInterval = (fn, ms, ...a) => { const owner = topNow(); if (typeof fn !== 'function' || !owner) return _si(fn, ms, ...a); return _si(() => { if (owner.classList.contains('cs-cov') || document.hidden) return; fn() }, ms, ...a) };

/* ---------- 3. ghost-tap guard: ignore taps on content drawn < 300 ms ago ---------- */
document.addEventListener('click', e => { const f = e.target.closest && e.target.closest('[data-fresh]'); if (f && Date.now() - +f.dataset.fresh < 300 && !e.target.closest('.pl-tabs,.tabs')) { e.stopPropagation(); e.preventDefault() } }, true);

/* ---------- 4. instruments on drawings ---------- */
const AN = {
 pump: {suction: [40, 140], discharge: [262, 30], flow: [318, 30], casing: [150, 88], brg: [235, 120], seal: [210, 122], motor: [307, 112], level: [20, 120]},
 recip: {suction: [50, 160], discharge: [262, 22], flow: [320, 22], cyl: [150, 62], brg: [300, 90], motor: [300, 90]},
 vessel: {level: [266, 135], inlet: [70, 62], outlet: [300, 14], bottom: [300, 216], pressure: [180, 28], temp: [120, 40]},
 column: {outlet: [300, 14], bottom: [300, 246], level: [262, 232], dp: [262, 140], inlet: [80, 192], feed: [300, 54], temp: [262, 70], pressure: [190, 14]},
 hx: {inlet: [30, 92], outlet: [325, 92], temp: [325, 92], coldin: [310, 186], coldout: [40, 14], shell: [180, 46], pressure: [180, 46]},
 aircooler: {inlet: [40, 62], outlet: [320, 62], temp: [320, 62], fan: [120, 150], motor: [120, 160]},
 reactor: {inlet: [215, 14], outlet: [300, 256], temp: [80, 100], bed: [80, 160], shell: [276, 50], pressure: [276, 30], dp: [276, 140]},
 furnace: {outlet: [310, 214], box: [70, 150], burner: [60, 74], inlet: [45, 34], temp: [310, 214], pressure: [86, 120], stack: [290, 22], flow: [45, 34]},
 turbine: {speed: [39, 136], inlet: [50, 34], outlet: [320, 188], brg: [200, 104], pos: [105, 22]},
 tank: {level: [86, 150], pressure: [180, 30], inlet: [45, 54], outlet: [305, 194], temp: [270, 180]},
 conveyor: {speed: [30, 140], pos: [100, 66], level: [200, 80], motor: [345, 92], flow: [260, 125]},
 ct: {temp: [100, 210], level: [260, 210], fan: [240, 46], motor: [240, 46]},
 fan: {inlet: [50, 92], outlet: [260, 24], casing: [240, 92], pos: [98, 80], temp: [260, 24]},
 dryer: {outlet: [310, 24], inlet: [45, 182], dp: [180, 110]},
 centrifuge: {casing: [250, 62], inlet: [70, 34], speed: [250, 150]},
 silo: {level: [262, 40], weight: [180, 210]},
 boiler: {inlet: [40, 182], outlet: [318, 34], temp: [318, 34], water: [40, 34], level: [180, 22]},
 screw: {inlet: [40, 52], outlet: [320, 52], temp: [320, 52], motor: [315, 140], pressure: [320, 52]},
 stg: {speed: [70, 140], brg: [92, 100], pos: [286, 100], inlet: [30, 20], temp: [30, 20], vac: [235, 248], pressure: [235, 248], motor: [324, 86], outlet: [235, 248]},
 gt: {speed: [56, 128], burner: [172, 76], outlet: [300, 100], temp: [300, 140], inlet: [23, 64], flow: [185, 210], motor: [39, 210], brg: [120, 120], dp: [23, 64]},
 drum2: {level: [334, 110], pressure: [180, 30], outlet: [300, 8], inlet: [40, 112]},
 dea: {level: [300, 150], pressure: [130, 16], outlet: [300, 210], inlet: [55, 34]},
 condenser: {pressure: [300, 40], vac: [300, 40], level: [222, 190], inlet: [30, 102], outlet: [325, 132], temp: [325, 132]},
 damper: {pos: [316, 172], pressure: [145, 180]},
 stack: {outlet: [233, 100], temp: [140, 140]},
 generic: {center: [180, 80]}};
const ALIAS = {pressure: ['pressure', 'discharge', 'outlet', 'shell', 'top'], temp: ['temp', 'outlet', 'bed', 'brg'], flow: ['flow', 'discharge', 'outlet', 'inlet'], level: ['level', 'bottom'], brg: ['brg', 'casing', 'motor'], thrust: ['thrust', 'pos', 'brg'], speed: ['speed', 'motor', 'brg'], motor: ['motor', 'casing'], dp: ['dp', 'shell', 'casing'], outlet: ['outlet', 'discharge'], inlet: ['inlet', 'suction'], burner: ['burner', 'box'], bed: ['bed', 'temp'], shell: ['shell', 'casing', 'bed'], pos: ['pos', 'motor'], vac: ['vac', 'pressure'], discharge: ['discharge', 'outlet'], suction: ['suction', 'inlet'], seal: ['seal', 'casing'], weight: ['weight', 'level']};
const kind = i => { const t = (i[0] + ' ' + i[1]).toLowerCase();
  if (/level|lsll|lshh|lt-|^l[st]/.test(t)) return 'level'; if (/vibration|^vt|vs-/.test(t)) return 'brg'; if (/axial|thrust|^zt-1|zt-xx|zt-10|zt-20/.test(t)) return 'thrust';
  if (/speed|^se-|^si-|^st-/.test(t)) return 'speed'; if (/bearing|winding/.test(t)) return 'brg'; if (/flame|^bs-/.test(t)) return 'burner'; if (/position|damper|limit|^z/.test(t)) return 'pos';
  if (/run feedback|-run/.test(t)) return 'motor'; if (/differential|\bdp\b|pdt|pdit/.test(t)) return 'dp'; if (/vacuum|condenser/.test(t)) return 'vac';
  if (/suction/.test(t)) return 'suction'; if (/discharge/.test(t)) return 'discharge'; if (/flow|^ft|^fi|^f[s]/.test(t)) return 'flow';
  if (/skin|shell/.test(t)) return 'shell'; if (/bed/.test(t)) return 'bed'; if (/weight|weigher/.test(t)) return 'weight';
  if (/analys|co2|o₂|o2|nox|cems|conductiv|ph|silica|sulphur|h2|nh3|dew|methane|^at-/.test(t)) return 'outlet'; if (/inlet/.test(t)) return 'inlet';
  if (/temperature|^tt|^te|^ts/.test(t)) return 'temp'; if (/pressure|^pt|^pi|^ps/.test(t)) return 'pressure'; return 'center' };
const SC = {DCS: '#3ce6ff', SIS: '#ff4f6b', SM: '#ff4f6b', FSC: '#ff4f6b', CCS: '#ffb347', TRI: '#ffb347', BN: '#b8a8ff', MCC: '#5df2a0', Local: '#9fb0c0', PLC: '#9fb0c0', 'Local PLC': '#9fb0c0'};
const letters = tag => { const m = tag.match(/^([A-Z]+)/); return m ? m[1].slice(0, 4) : tag.slice(0, 3) };
const num = tag => { const m = tag.match(/[-_]?([0-9]{2,5}[A-Z/]*)/); return m ? m[1].slice(0, 6) : '' };
window.otIsa = (p, e) => {
  const svg = p.querySelector('.pl-hero svg'); if (!svg || !e.ins || !e.ins.length) return;
  const A = Object.assign({}, AN[e.type] || {}, p._anch || {}), H = p._H || 220;
  const pick = k => { for (const a of (ALIAS[k] || [k])) if (A[a]) return A[a]; return A.center || A[Object.keys(A)[0]] || [180, 60] };
  const used = {}; let g = '<g class="isa-g">';
  e.ins.forEach((i, n) => { const k = kind(i), [ax, ay] = pick(k), key = ax + ',' + ay, c = used[key] = (used[key] || 0) + 1;
    const ang = (-90 + (c - 1) * 55) * Math.PI / 180, r = 22;
    let bx = ax + Math.cos(ang) * r, by = ay + Math.sin(ang) * r; bx = Math.max(12, Math.min(348, bx)); by = Math.max(12, Math.min(H - 12, by));
    const col = SC[i[2]] || '#3ce6ff';
    g += `<line class="isa-l" x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}"/><circle cx="${ax}" cy="${ay}" r="2" fill="${col}"/><g class="isa" data-isa="${n}"><circle class="b" cx="${bx}" cy="${by}" r="11" stroke="${col}"/>${i[2] === 'SIS' || i[2] === 'SM' ? `<rect x="${bx - 11}" y="${by - 11}" width="22" height="22" fill="none" stroke="${col}" stroke-width=".8"/>` : ''}<line x1="${bx - 11}" y1="${by}" x2="${bx + 11}" y2="${by}" stroke="${col}" stroke-width=".7"/><text x="${bx}" y="${by - 2.5}" text-anchor="middle">${h(letters(i[0]))}</text><text x="${bx}" y="${by + 8}" text-anchor="middle" style="font-size:6px;fill:#98a1aa">${h(num(i[0]))}</text></g>` });
  g += '</g>';
  svg.insertAdjacentHTML('beforeend', g);
  const info = p.querySelector('#eqI'), list = p.querySelector('#isaL');
  const show = n => { const i = e.ins[n]; p.querySelectorAll('.isa').forEach(x => x.classList.toggle('hl', +x.dataset.isa === n)); p.querySelectorAll('.isa-tbl tr[data-r]').forEach(x => x.classList.toggle('hl', +x.dataset.r === n));
    if (info) info.innerHTML = `<b class="pl-tag">${h(i[0])}</b> · <span class="pl-sys ${h(i[2])}">${h(i[2])}</span><br><b style="font-weight:500">${h(i[1])}</b><br>${h(i[3] || '')}<br><span class="tsmall">Path: field → JB → marshalling → ${i[2] === 'DCS' ? 'Experion C300 IO' : i[2] === 'CCS' || i[2] === 'TRI' ? 'Triconex IO' : i[2] === 'BN' ? 'Bently 3500 monitor' : i[2] === 'MCC' ? 'MCC starter' : 'Safety Manager IO'} · ⚠ typical tag</span>` };
  svg.addEventListener('click', ev => { const b = ev.target.closest('.isa'); if (b) { ev.stopPropagation(); show(+b.dataset.isa) } });
  const tog = p.querySelector('#isaTog'); if (tog) tog.onclick = () => { const gg = svg.querySelector('.isa-g'); const on = gg.style.display !== 'none'; gg.style.display = on ? 'none' : ''; tog.textContent = 'Instruments: ' + (on ? 'OFF' : 'ON') };
  const lb = p.querySelector('#isaList'); if (lb) lb.onclick = () => { if (list.innerHTML) { list.innerHTML = ''; lb.textContent = 'Instrument list'; return } lb.textContent = 'Hide list';
    list.innerHTML = `<div class="pl-sec"><h4>Instrument list</h4><table class="pl-tbl isa-tbl"><tr><th>Tag</th><th>Measures</th><th>System</th></tr>${e.ins.map((i, n) => `<tr data-r="${n}"><td class="pl-tag">${h(i[0])}</td><td>${h(i[1])}</td><td><span class="pl-sys ${h(i[2])}">${h(i[2])}</span></td></tr>`).join('')}</table><p class="tsmall">Tap a row to find it on the drawing.</p></div>`;
    list.onclick = ev => { const r = ev.target.closest('tr[data-r]'); if (r) { show(+r.dataset.r); svg.scrollIntoView({behavior: 'smooth', block: 'center'}) } } };
};

/* ---------- 5. Operation & Faults for every equipment ---------- */
const DB = window.otPlantDB; if (!DB) return;
const OPS = {
 mach: n => [`Pre-start checks: lube oil running and header pressure OK, seal gas and N₂ separation gas on, KO drum drained, casing drains open, anti-surge valve 100 % open, trips reset. Turbine: warm-up, gland steam, vacuum. Start and run through critical speeds quickly; load ${n} by closing the anti-surge valve as process flow takes over.`, 'Watch: vibration X/Y and axial position (Bently), bearing temperatures, surge margin and anti-surge valve opening, suction / discharge pressure and temperature, seal vent flow, lube oil pressure / temperature / filter DP.', 'Reduce load (anti-surge opens), trip or normal stop, check run-down time, keep lube oil running for cool-down, turning gear for steam turbines.'],
 reactor: n => [`Heat up slowly at the vendor rate (catalyst and refractory), purge with N₂, introduce feed only when inlet temperature and pressure permissives are met for the ${n}.`, 'Bed temperature profile (hot spots, temperature rise), inlet temperature control, DP across beds, outlet analyser, shell skin temperatures.', 'Cut feed, keep cooling / purge gas, cool down at the allowed rate; protect catalyst from moisture or air (oxidation) as the procedure says.'],
 column: n => ['Pressure up, establish liquid circulation and levels, then bring heat / gas in gradually.', `DP across the ${n} (foaming / flooding), bottom level, top and bottom temperatures, analyser at the outlet, reflux / solution flow.`, 'Reduce feed, stop heat, keep circulation until cool, drain as per procedure.'],
 vessel: n => ['Line up, vent / purge, fill to normal level, put level and pressure control in AUTO.', `Level in the normal band, pressure, high / low alarms; drain liquid as needed for the ${n}.`, 'Empty and isolate when the unit stops; depressurise to flare if required.'],
 hx: n => ['Open the cold side first, then slowly the hot side (avoid thermal shock); vent both sides.', `Outlet temperatures, approach temperature (fouling), DP, signs of tube leaks (analysis, pressure changes) on the ${n}.`, 'Close the hot side first, then the cold side; drain if freezing or crystallisation is possible.'],
 boiler: n => ['Fill with treated water, vent, warm up slowly (drum stress limits), raise pressure gradually.', `Water level (drum), water chemistry (conductivity, pH, silica), gas and steam temperatures across the ${n}, blowdown.`, 'Reduce firing, keep water level, cool down at the allowed rate.'],
 furnace: n => ['Purge the firebox (BMS), prove flame on pilots, light burners one by one, heat up at the allowed rate with steam / flow through the coils.', `Flame pattern, tube skin / coil temperatures, draft, outlet temperature, fuel pressure, O₂ in flue gas for the ${n}.`, 'Reduce firing, shut burners, keep circulation through the coils until cool.'],
 tank: n => ['Cool-down / commissioning as per procedure, then receive product slowly.', `Level (radar + independent high switches), pressure, boil-off compressors, gas detectors around the ${n}.`, 'Keep pressure control and boil-off running; never isolate the relief valves.'],
 conveyor: n => ['Walk-down: guards fitted, pull-cords reset, nobody on the belt; start horn; start downstream first.', `Belt tracking (sway switches), speed (zero-speed), spillage, chute blockage, motor current of the ${n}.`, 'Stop the feed first, run the belt empty, then stop; lock out before any work.'],
 pump: n => ['Prime and vent, line up suction, check seal flush, open minimum flow, start, open discharge slowly.', `Discharge pressure, flow, bearing temperature / vibration, seal pot, standby available for the ${n}.`, 'Close discharge, stop, keep the standby on auto unless isolated for work.'],
 turbine: n => [`Lube oil, governor and trip tests as per procedure before starting the ${n}.`, 'Speed / load, valve positions, trip system healthy, alarms.', 'Normal stop or trip; verify trip valve closed.'],
 generic: n => [`Follow the start-up procedure for the ${n}; check permissives on the DCS.`, 'Watch the main process values and alarms.', 'Follow the shutdown procedure.']};
const FAULTS = {
 mach: [['High vibration on one probe only', 'Probe gap / cable / proximitor (Bently Not OK?), compare X and Y, System 1 trend.'], ['Anti-surge valve hunting', 'Positioner / booster, flow transmitter zero, controller tuning.'], ['Lube oil pressure falling', 'Filter DP, PCV, pump wear; does the aux pump auto-start?'], ['Speed signal lost', 'Speed probe gap / cable; 2oo3 keeps protection with two.']],
 reactor: [['One thermocouple reads odd', 'Compare with neighbours; multipoint TC damage; check the wiring / card.'], ['Outlet analyser drifting', 'Sample system, calibration gas, filters.'], ['High DP across the bed', 'Catalyst fouling or crushing — trend and report.']],
 column: [['Level reading jumps', 'Foaming; DP transmitter impulse lines (gas in liquid lines).'], ['High DP', 'Foaming / flooding — antifoam, reduce load; check the transmitter first.']],
 vessel: [['Level frozen', 'Impulse lines blocked / frozen, gauge glass, tracing.'], ['Level switch false alarm', 'Float / probe stuck, wiring, compare with transmitter.']],
 hx: [['Outlet temperature drifting', 'Fouling, control valve, TT calibration.'], ['Suspected tube leak', 'Analysis of the low-pressure side, pressure changes.']],
 boiler: [['Gas temperature abnormal', 'Fouling or tube leak; check thermocouples.'], ['Water chemistry alarm', 'Analyser calibration, blowdown, dosing.']],
 furnace: [['Flame scanner flicker / trip', 'Lens dirty, alignment, cooling air, scanner amplifier.'], ['High tube skin temperature', 'Burner pattern, flow through coil, thermocouple check.']],
 conveyor: [['Belt stops for no reason', 'Pull-cord, sway switch, zero-speed sensor gap, chute blockage switch.'], ['Will not start', 'Downstream not running (sequence), local stop pressed, MCC REMOTE.']],
 pump: [['Will not start', 'Motor wizard: permissives, MCC, interposing relay, feedback.'], ['Low flow / noise', 'Suction strainer, NPSH, valve positions.']],
 generic: [['Value missing / bad on DCS', 'Use the "DCS value missing" wizard.'], ['Equipment will not start', 'Permissives on the faceplate, MCC, interlocks (C&E).']]};
const fam = t => ({recip: 'pump', screw: 'mach', stg: 'mach', gt: 'mach', aircooler: 'hx', condenser: 'hx', drum2: 'vessel', dea: 'vessel', dryer: 'vessel', ct: 'vessel', centrifuge: 'mach', fan: 'mach', silo: 'vessel', damper: 'generic', stack: 'generic'})[t] || t;
// specific ones that matter most
const SPEC = {
 pac: ['Lube oil on, intake filters clean, intercooler drains open, air vent / anti-surge open, turbine warm-up and roll. Bring air to the secondary reformer only when the reformer permissives are met (primary at temperature, steam to air coil). Increase air slowly while watching the secondary reformer temperature and H/N ratio.', 'Air flow vs H/N ratio, vibration / axial, intercooler outlet temperatures and condensate, filter DP, surge margin, turbine vacuum.', 'Air to vent first, isolate the air to the secondary reformer (back-flow protection), protective steam on, then stop the turbine.'],
 sgc: ['Purge with N₂, seal gas and separation gas on, lube oil OK, KO drums drained, all anti-surge valves open, turbine warm-up. Pressurise the loop slowly, then load by closing the recycle valves while the converter is heated by the start-up heater.', 'Vibration / axial each casing, seal vent flows, surge margins per section, KO drum levels, extraction pressure, loop pressure.', 'Reduce load, open anti-surge valves, isolate the loop, stop turbine, keep seal gas (N₂) and lube oil until cool.'],
 gt: ['Start permissives: lube oil, enclosure ventilation, fuel gas pressure, stack damper open. Sequence: crank → purge → ignite → accelerate → full speed no load → synchronise → load.', 'Exhaust temperature spread, vibration, flame detectors, fuel valve positions, filter DP, load.', 'Unload, breaker open, fuel off, cool-down on the cranking / turning gear.'],
 drum: ['Fill to start-up level (lower, to allow for swell), vent, warm up slowly, close vents when steam appears, put level on 3-element control at load.', 'Level vs. the 3 transmitters (agreement), gauge glass check each shift, blowdown, conductivity, pressure rise rate.', 'Keep level as pressure falls; open vents near atmospheric pressure to avoid vacuum.'],
 dmp: ['GT starts with the damper on bypass. When the HRSG is ready (water level, vents, drains), move the damper slowly to the HRSG side to limit the heating rate.', 'Damper position vs. command, limit switches, seal air pressure, HRSG warm-up rate.', 'Move to bypass before stopping the HRSG; on any HRSG trip it goes there automatically and fast.']};
DB.list().forEach(x => { const e = DB.eq(x.id); const f = fam(e.type);
  if (!e.ops) e.ops = SPEC[e.id] || (OPS[f] || OPS.generic)(e.n.toLowerCase());
  if (!e.faults) e.faults = FAULTS[f] || FAULTS.generic });
} catch (err) { window.otErr && otErr('t19: ' + err.message) }
})();
