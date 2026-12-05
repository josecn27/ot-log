/* Control & Safety Toolkit — equipment "inside view" windows: animated cutaways, tappable parts,
   instrument bubbles with signal routing (Bently / OSPS / CCS / SIS / DCS), and a live
   compressor trip simulator. General learning model, not a specific vendor drawing. */
(() => {
const T = window.otTools; if (!T) return;
const h = T.h, $q = (s, r = document) => r.querySelector(s);
const speak = t => (window.otSpeak ? otSpeak(t) : null);
try {
const SYS = {BN: ['Bently 3500', '#5df2a0'], OS: ['Overspeed (OSPS)', '#ff4f6b'], CCS: ['CCS', '#ffb347'], SIS: ['SIS (Safety Manager)', '#ff5d8f'], DCS: ['DCS (Experion)', '#3cf2ff'], BMS: ['BMS (in SIS)', '#ff9ef0']};
const ROUTE = {BN: 'Probe → proximitor → Bently 3500 monitor card → Alert (alarm) / Danger relay → hardwired to CCS/SIS trip logic → trip solenoids. Values also → 3500/92 gateway → DCS.',
 OS: 'Speed pickup ×3 → overspeed module (each channel compares with ~110 % setpoint) → 2oo3 voting → trip relays → turbine trip solenoids (trip & throttle valve closes).',
 CCS: 'Transmitter 4–20 mA → CCS I/O → anti-surge / performance controller → ASV positioner or governor valve. Values → DCS over Modbus/OPC.',
 SIS: 'SIS transmitter/switch → SIS marshalling → Safety Manager input → logic (voting, delay, latch) → SM output de-energises → SOV / trip relay.',
 DCS: 'Transmitter → JB → marshalling → IOTA/IOM → C300 → Experion server → operator display (indication, alarm, control).',
 BMS: 'Flame scanner / burner valves → burner management logic in the SIS → fuel valves close on flame failure.'};
const css = document.createElement('style');
css.textContent = `
.cw{width:100%;height:auto;background:radial-gradient(ellipse at 50% 20%,#0f2142,#050a16 75%);border:1px solid #1d2d52;border-radius:14px;touch-action:manipulation}
.cw .m{fill:#13233f;stroke:#5a7bbd;stroke-width:1.3}.cw .m2{fill:#0b1730;stroke:#3a5288;stroke-width:1}.cw .cut{fill:#0a1428;stroke:#2a4580;stroke-dasharray:4 3}
.cw .lbl{fill:#9fb3d8;font:8.5px system-ui}.cw .lbl2{fill:#e6eefb;font:600 9px system-ui}
.cw .part{cursor:pointer}.cw .part.hl>*:first-child{stroke:#ff4fd8!important;stroke-width:2.2;filter:drop-shadow(0 0 6px rgba(255,79,216,.9))}
.cw .flow{fill:none;stroke-width:2.4;stroke-dasharray:4 9;stroke-linecap:round;animation:cwf calc(1s / var(--fs,1)) linear infinite}
@keyframes cwf{to{stroke-dashoffset:-13}}
.cw .stripe{stroke:#9fb8ff;stroke-width:1.2;stroke-dasharray:2 4;animation:cwf var(--sd,.3s) linear infinite;opacity:.8}
.cw .rot{transform-box:fill-box;transform-origin:center;animation:cwr var(--rd,.6s) linear infinite}
@keyframes cwr{to{transform:rotate(360deg)}}
.cw.stop .rot,.cw.stop .stripe,.cw.stop .flow{animation-play-state:paused}.cw.stop .flow{opacity:.15}
.cw .flame{fill:#ff8a2a;transform-box:fill-box;transform-origin:50% 0;animation:cwfl .35s ease-in-out infinite alternate}
@keyframes cwfl{to{transform:scaleY(1.3);fill:#ffd166}}
.cw .bub{fill:#e8f4ff;opacity:.8;animation:cwb 2s linear infinite}@keyframes cwb{0%{transform:translateY(0);opacity:0}15%{opacity:.8}100%{transform:translateY(-60px);opacity:0}}
.cw .drip{fill:#29b6f6;animation:cwd 1.3s linear infinite}@keyframes cwd{0%{transform:translateY(0);opacity:0}15%{opacity:1}100%{transform:translateY(70px);opacity:0}}
.cw .ins{cursor:pointer;display:none}.cw.showins .ins{display:inline}
.cw .ins circle{stroke:#050a16;stroke-width:1.2}.cw .ins text{font:700 6.6px system-ui;fill:#050a16}
.cw .route{display:none}.cw.showroute .route{display:inline}.cw .route path{fill:none;stroke-width:1.1;stroke-dasharray:3 4;animation:cwf 1s linear infinite;opacity:.8}
.cw .sysb rect{stroke-width:1.2}.cw .sysb text{font:600 7.5px system-ui}
.cw.trip .tripglow{display:inline}.cw .tripglow{display:none}
.cwbtns{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:10px 0}.cwbtns .tbtn{width:100%;margin:0;white-space:normal;min-height:46px}
.cwbtns .wide{grid-column:1/-1}
.cwhap{display:flex;align-items:center;justify-content:space-between;background:#0e1830;border:1px solid #1d2d52;border-radius:10px;padding:8px 10px;margin:6px 0;font-size:13px}
.cwk{display:flex;flex-wrap:wrap;gap:4px 10px;font-size:11.5px;color:#9fb3d8;margin:6px 2px}.cwk i{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:4px;vertical-align:-1px}
.cwgrid{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.cwsl{background:#0e1830;border:1px solid #1d2d52;border-radius:10px;padding:6px 8px}.cwsl b{float:right}.cwsl input{width:100%;accent-color:#3cf2ff}.cwsl.al{border-color:#ffb347}.cwsl.tr{border-color:#ff4f6b;background:#2a0d16}
.cwfo{font:12px/1.5 ui-monospace,Menlo,monospace;background:#0a0f1c;border:1px solid #1d2d52;border-radius:10px;padding:8px;min-height:40px;white-space:pre-wrap}`;
document.head.appendChild(css);

/* helper: instrument bubble [tag, x, y, sys, name, purpose, alarm/trip] */
const bub = (i, k) => `<g class="ins" data-i="${k}"><circle cx="${i[1]}" cy="${i[2]}" r="8.5" fill="${SYS[i[3]][1]}"/><text x="${i[1]}" y="${i[2] + 2.3}" text-anchor="middle">${h(i[0].split('-')[0])}</text></g>`;
function routes(E) { if (!E.sysY) return ''; const keys = [...new Set(E.ins.map(i => i[3]))]; const W = 352 / keys.length; const pos = {};
  let s = keys.map((k, j) => { pos[k] = 8 + j * W + W / 2; return `<g class="sysb route" style="display:none"></g><g class="route"><rect x="${8 + j * W + 2}" y="${E.sysY}" width="${W - 4}" height="18" rx="5" fill="${SYS[k][1]}22" stroke="${SYS[k][1]}"/><text x="${pos[k]}" y="${E.sysY + 12}" text-anchor="middle" fill="${SYS[k][1]}" style="font:600 7.5px system-ui">${SYS[k][0]}</text></g>` }).join('');
  s += E.ins.map(i => `<g class="route"><path d="M${i[1]} ${i[2] + 8} V${E.sysY - 8 - (i[1] % 7)} H${pos[i[3]]} V${E.sysY}" stroke="${SYS[i[3]][1]}"/></g>`).join(''); return s }

/* ---------------- equipment library ---------------- */
const EQ = {};
/* 1. Centrifugal compressor + steam turbine (with stages) */
EQ.comp = {name: 'Centrifugal compressor + steam turbine', H: 300, sysY: 270,
 svg: () => { let s = '';
  // turbine
  s += `<g class="part" data-p="turb"><path d="M262 70 L340 52 L340 168 L262 150 Z" class="m"/>${[0, 1, 2, 3, 4].map(k => `<line x1="${272 + k * 14}" y1="${76 - k * 3}" x2="${272 + k * 14}" y2="${144 + k * 3}" class="stripe" style="stroke:#ffd166"/>`).join('')}<text x="301" y="186" text-anchor="middle" class="lbl2">Steam turbine</text></g>`;
  s += `<path d="M300 20 V54" class="flow" stroke="#ff7aa8"/><text x="306" y="30" class="lbl">HP steam in</text><path d="M320 168 V205" class="flow" stroke="#f7b2ff"/><text x="326" y="200" class="lbl">exhaust</text>`;
  s += `<g class="part" data-p="tt"><rect x="288" y="40" width="24" height="12" rx="2" class="m" style="fill:#3a1f2a"/><text x="282" y="38" class="lbl" text-anchor="end">trip &amp; throttle valve</text></g>`;
  s += `<g class="part" data-p="coup"><rect x="236" y="104" width="26" height="12" class="m2"/><text x="249" y="128" text-anchor="middle" class="lbl">coupling</text></g>`;
  // compressor casing (cut open)
  s += `<g class="part" data-p="casing"><path id="casingP" d="M28 60 H234 V160 H28 Z" class="cut"/><text x="131" y="54" text-anchor="middle" class="lbl2">Compressor casing (cut open)</text></g>`;
  s += `<g id="rotor"><rect x="18" y="106" width="226" height="8" class="m2"/>${[0, 1, 2, 3, 4, 5].map(k => `<line x1="${24 + k * 38}" y1="107" x2="${24 + k * 38}" y2="113" class="stripe"/>`).join('')}`;
  const st = [[62, 'st1', 'Stage 1'], [102, 'st2', 'Stage 2'], [160, 'st3', 'Stage 3'], [200, 'st4', 'Stage 4']];
  st.forEach(([x, id, n]) => { s += `<g class="part" data-p="${id}"><path d="M${x - 10} 106 L${x - 6} 74 H${x + 6} L${x + 10} 106 Z" class="m"/><path d="M${x - 10} 114 L${x - 6} 146 H${x + 6} L${x + 10} 114 Z" class="m"/><line x1="${x}" y1="76" x2="${x}" y2="104" class="stripe"/><line x1="${x}" y1="116" x2="${x}" y2="144" class="stripe"/><text x="${x}" y="70" text-anchor="middle" class="lbl">${n.replace('Stage ', 'S')}</text></g>` });
  s += `<rect x="22" y="98" width="4" height="24" fill="#9fb8ff"/></g>`; // thrust collar (end of rotor group)
  s += `<rect id="koLiq" x="0" y="0" width="0" height="0" fill="#29b6f6" opacity=".8"/>`;
  // gas path through stages
  s += `<path d="M44 30 V80 Q50 70 62 74 Q80 66 86 88 Q92 72 102 74 Q120 66 126 88 V40 H134" class="flow" stroke="#3cf2ff"/><text x="40" y="26" class="lbl">suction</text>`;
  s += `<path d="M134 40 H146 V88 Q150 72 160 74 Q178 66 184 88 Q190 72 200 74 Q218 66 222 88 V30" class="flow" stroke="#3cf2ff"/><text x="222" y="26" class="lbl" text-anchor="middle">discharge</text>`;
  s += `<g class="part" data-p="ic"><rect x="122" y="22" width="28" height="16" rx="8" class="m"/><text x="136" y="17" text-anchor="middle" class="lbl">intercooler</text></g>`;
  // bearings and seals
  [[34, 'brg1'], [228, 'brg2']].forEach(([x, id]) => { s += `<g class="part" data-p="${id}"><rect class="m brgR" x="${x - 6}" y="98" width="12" height="24" rx="2" style="fill:#2a3b5f"/></g>` });
  s += `<g class="part" data-p="thrust"><rect x="16" y="94" width="8" height="32" rx="2" class="m" style="fill:#2a3b5f"/><text x="20" y="140" text-anchor="middle" class="lbl">thrust</text></g>`;
  [[46, 'seal1'], [216, 'seal2']].forEach(([x, id]) => { s += `<g class="part" data-p="seal"><rect x="${x - 4}" y="100" width="8" height="20" class="m2" style="fill:#3a2f10"/></g>` });
  s += `<text x="40" y="178" class="lbl">bearings · dry gas seals</text>`;
  // anti-surge recycle
  s += `<g class="part" data-p="asv"><path d="M222 30 H244 V230 H12 V40 H44" fill="none" stroke="#3cf2ff" stroke-width="1" stroke-dasharray="2 3" opacity=".5"/><path d="M120 224 L134 236 V224 L120 236 Z" class="m"/><text x="127" y="250" text-anchor="middle" class="lbl">anti-surge valve (recycle)</text></g>`;
  s += `<path id="recf" d="M244 140 V230 H12 V40 H44" class="flow" stroke="#3cf2ff" style="opacity:var(--rec,0)"/>`;
  // end view: spinning impeller
  s += `<g class="part" data-p="imp"><circle cx="300" cy="230" r="28" class="m2"/><g class="rot">${Array.from({length: 8}, (_, k) => { const a = k * Math.PI / 4; return `<path d="M${300 + 6 * Math.cos(a)} ${230 + 6 * Math.sin(a)} Q${300 + 18 * Math.cos(a + .5)} ${230 + 18 * Math.sin(a + .5)} ${300 + 25 * Math.cos(a + .9)} ${230 + 25 * Math.sin(a + .9)}" stroke="#9fb8ff" stroke-width="2" fill="none"/>` }).join('')}<circle cx="300" cy="230" r="6" fill="#5a7bbd"/></g><text x="300" y="196" text-anchor="middle" class="lbl">impeller (end view)</text></g>`;
  s += `<text id="rpm" x="300" y="268" text-anchor="middle" class="lbl2"></text>`;
  return s },
 parts: {turb: ['Steam turbine', 'HP steam expands through rows of blades and spins the shaft. The governor valve controls how much steam goes in, and so the speed. Exhaust steam goes to a lower-pressure header or condenser.'],
  tt: ['Trip & throttle valve', 'Big quick-closing steam valve held open by oil/air pressure. When any trip solenoid de-energises (overspeed, Bently danger, CCS or SIS trip), it slams shut in under a second and the machine stops.'],
  coup: ['Coupling', 'Flexible link between turbine and compressor shafts; allows small misalignment.'], casing: ['Casing', 'Pressure-holding shell. Horizontally or vertically split; inside are diaphragms that guide the gas from stage to stage.'],
  st1: ['Stage 1 (impeller + diffuser)', 'Gas enters the impeller "eye" in the middle. The spinning impeller throws it outward at high speed (gives velocity). In the diffuser around it the gas slows down and the velocity turns into pressure. A return channel guides it into the next impeller. Each stage raises pressure by ~1.2–1.6×; temperature also rises.'],
  st2: ['Stage 2', 'Same principle: impeller adds speed, diffuser turns it into pressure. After stage 2 the hot gas leaves the casing to the intercooler.'],
  st3: ['Stage 3', 'Cooled gas comes back in from the intercooler — cooler gas needs less power to compress.'], st4: ['Stage 4 (last)', 'Final pressure. Discharge temperature is watched (high temperature trip).'],
  ic: ['Intercooler', 'Shell-and-tube cooler with cooling water between compressor sections. Its outlet temperature matters for efficiency; a knock-out drum after it removes condensed liquid.'],
  brg1: ['Journal bearing (non-drive end)', 'Oil-film bearing that holds the shaft. Two proximity probes (X & Y at 90°) measure shaft vibration; an RTD measures bearing metal temperature.'], brg2: ['Journal bearing (drive end)', 'Same as the other end: X/Y vibration probes + bearing temperature.'],
  thrust: ['Thrust bearing', 'Takes the axial (end-to-end) force of the gas on the rotor. Two axial-position probes watch the thrust collar — if it moves too far (worn pads), Bently trips the machine before the rotor rubs.'],
  seal: ['Dry gas seals', 'Non-contact seals where the shaft leaves the casing, keeping process gas in. Filtered seal gas is supplied; primary vent flow is monitored (high = seal failing).'],
  asv: ['Anti-surge valve', 'Recycles discharge gas back to suction when flow is too low, to keep the compressor away from surge. Controlled by the CCS anti-surge controller; fails open.'],
  imp: ['Impeller (end view)', 'The impeller spins at thousands of rpm. Watch it slow down and stop when the machine trips (Trips tab).']},
 stages: ['st1', 'st2', 'ic', 'st3', 'st4'],
 ins: [['PT-101', 44, 44, 'CCS', 'Suction pressure', 'Anti-surge and performance control input; low-low suction pressure may trip (SIS).', 'L alarm / LL trip'],
  ['TT-101', 30, 62, 'CCS', 'Suction temperature', 'Used by the anti-surge controller to calculate the operating point.', '—'],
  ['FT-101', 58, 40, 'CCS', 'Flow (DP across a flow element)', 'The key anti-surge input: low flow = close to surge.', 'Surge control line'],
  ['PT-102', 232, 44, 'CCS', 'Discharge pressure', 'Performance control (holds pressure by changing speed) and anti-surge.', 'H alarm / HH trip'],
  ['TT-102', 214, 34, 'SIS', 'Discharge temperature', 'High temperature means problems (recycle too hot, surge, fouling).', 'HH trip'],
  ['VT-1XY', 34, 90, 'BN', 'Radial vibration X/Y, bearing 1', 'Two proximity probes at 90°: shaft vibration in µm peak-to-peak.', 'Alert ~60 µm / Danger ~90 µm (typical)'],
  ['VT-2XY', 228, 90, 'BN', 'Radial vibration X/Y, bearing 2', 'Same as bearing 1, drive end.', 'Alert / Danger'],
  ['ZT-1AB', 20, 84, 'BN', 'Axial position (thrust) A/B', 'Two probes on the thrust collar, usually 2oo2 voting to trip.', '±0.5 mm alert / ±0.7 mm danger (typical)'],
  ['KPH-1', 250, 98, 'BN', 'Keyphasor', 'Once-per-turn reference mark for speed and phase analysis.', '—'],
  ['SE-1/2/3', 340, 100, 'OS', 'Speed pickups ×3', 'Three independent speed probes on a toothed wheel for the overspeed system and governor.', 'Overspeed trip ~110 % (2oo3)'],
  ['TE-BRG', 228, 128, 'DCS', 'Bearing temperatures', 'RTDs in the bearing pads; slow rise warns of lube or alignment trouble.', 'H alarm / HH trip'],
  ['PT-LO', 120, 186, 'SIS', 'Lube oil header pressure', 'Low → aux pump auto-starts; low-low → machine trip (2oo3 switches/transmitters).', 'L: aux pump start · LL: trip'],
  ['ZT-ASV', 150, 224, 'CCS', 'ASV position', 'Feedback that the anti-surge valve really moved.', '—'],
  ['FT-SEAL', 46, 128, 'DCS', 'Seal primary vent flow', 'High vent flow = dry gas seal leaking.', 'H alarm / HH trip']],
 ops: 'Normal: the CCS holds the process pressure by changing turbine speed; the anti-surge controller keeps flow above the surge line (opening the ASV if needed). Operator watches speed, suction/discharge pressure, surge margin, vibration, axial position, bearing temperatures, lube-oil pressure and seal vent flow. Start-up: lube oil running, seal gas on, casing purged, ASV open, turbine warm-up and slow roll, then ramp through critical speeds quickly to minimum governor speed, then load by closing the ASV. Shutdown/trip: trip & throttle valve closes, ASV fails open, check valve stops reverse flow, aux lube pump keeps oil on the bearings while it coasts down.',
 sim: 'comp'};
/* 2. Primary reformer */
EQ.pref = {name: 'Primary reformer (top-fired)', H: 290, sysY: 262,
 svg: () => { let s = `<g class="part" data-p="box"><rect x="20" y="40" width="210" height="190" class="cut"/><text x="125" y="34" text-anchor="middle" class="lbl2">Radiant box (cut open)</text></g>`;
  for (let k = 0; k < 4; k++) s += `<g class="part" data-p="burn"><rect x="${38 + k * 52}" y="42" width="16" height="8" class="m" style="fill:#3a1f10"/><path d="M${42 + k * 52} 50 q4 30 4 48 q4 -18 4 -48 z" class="flame"/></g>`;
  for (let k = 0; k < 5; k++) s += `<g class="part" data-p="tube"><rect x="${30 + k * 46}" y="58" width="8" height="160" rx="3" class="m" style="fill:#3a2a12"/><line x1="${34 + k * 46}" y1="60" x2="${34 + k * 46}" y2="216" class="flow" stroke="#ffb347"/></g>`;
  s += `<g class="part" data-p="inh"><rect x="22" y="52" width="206" height="6" class="m2"/><text x="240" y="58" class="lbl">inlet header (gas + steam)</text></g><g class="part" data-p="outh"><rect x="22" y="218" width="206" height="7" class="m2"/><text x="240" y="225" class="lbl">outlet header ~800 °C → secondary</text></g>`;
  s += `<g class="part" data-p="tun"><path d="M60 230 V246 H190 V230" fill="none" stroke="#ff6b6b" stroke-width="1.4"/><path d="M125 240 H250 V140" class="flow" stroke="#ff6b6b"/><text x="160" y="254" class="lbl">flue-gas tunnels</text></g>`;
  s += `<g class="part" data-p="conv"><rect x="236" y="60" width="44" height="80" class="m"/>${[0, 1, 2, 3].map(k => `<path d="M240 ${72 + k * 16} h36" stroke="#ff7aa8" stroke-width="1.5"/>`).join('')}<path d="M258 140 V60" class="flow" stroke="#ff6b6b"/><text x="258" y="52" text-anchor="middle" class="lbl">convection section</text></g>`;
  s += `<g class="part" data-p="idf"><circle cx="312" cy="80" r="16" class="m2"/><g class="rot"><path d="M312 66 L316 80 L312 94 L308 80 Z" fill="#9fb8ff"/><path d="M298 80 L312 76 L326 80 L312 84 Z" fill="#9fb8ff"/></g><text x="312" y="108" text-anchor="middle" class="lbl">ID fan → stack</text></g>`;
  return s },
 parts: {box: ['Radiant box', 'Refractory-lined firebox. The burners heat the catalyst tubes mainly by radiation.'], burn: ['Top burners', 'Uhde design fires downward from the roof between tube rows. Fuel = natural gas + purge gas. Each burner has a fuel valve; the BMS supervises flame and purge.'],
  tube: ['Catalyst tubes', 'Hundreds of tubes (~10–13 m) filled with nickel catalyst. Gas + steam flow down inside; CH₄ + H₂O → CO + 3H₂. Tube-skin temperature is the life-limiting factor — too hot shortens tube life quickly.'],
  inh: ['Inlet header & pigtails', 'Distributes the pre-heated gas/steam mixture (~500 °C) to every tube.'], outh: ['Outlet header', 'Collects reformed gas (~780–820 °C) and sends it to the secondary reformer.'],
  tun: ['Flue-gas tunnels', 'At the floor; collect the flue gas and lead it to the convection section.'], conv: ['Convection section', 'Recovers heat from flue gas: pre-heats feed, superheats steam, heats process air and boiler water.'], idf: ['ID fan', 'Induced-draft fan pulls flue gas out and keeps the box under slight vacuum. ID fan trip → reformer trip.']},
 ins: [['TI-SKIN', 70, 140, 'DCS', 'Tube-skin temperatures', 'Thermocouples / IR pyrometer surveys on tubes. Hot tubes = flame impingement or catalyst problem.', 'H alarm'],
  ['TT-OUT', 200, 232, 'DCS', 'Outlet temperature', 'Controls the firing (fuel flow) to hold reforming temperature.', 'H/L alarm'],
  ['FT-FUEL', 46, 22, 'BMS', 'Fuel gas flow / pressure', 'Burner fuel control; low-low fuel pressure trips burners.', 'LL trip'],
  ['BE-FLM', 150, 70, 'BMS', 'Flame scanners', 'Confirm flame; loss of flame closes fuel valves.', 'Flame failure trip'],
  ['PT-BOX', 120, 120, 'SIS', 'Box draft (pressure)', 'Box must stay under slight vacuum; positive pressure = ID fan problem.', 'HH trip'],
  ['AT-O2', 258, 120, 'DCS', 'Flue O₂ analyser', 'Excess air control for efficient, safe combustion.', 'L alarm'],
  ['FT-S/C', 24, 160, 'SIS', 'Steam / carbon ratio', 'Steam and gas flows; low S/C = carbon formation → trip.', 'LL trip']],
 ops: 'Operator holds outlet temperature with fuel, keeps steam/carbon ratio above the minimum (steam first on, last off), watches tube-skin temperatures, box draft and flue O₂. Start-up is slow with controlled heating rates; burners lit one by one under BMS permissives (purge complete, fuel pressure OK).'};
/* 3. Ammonia converter (3 radial beds) */
EQ.conv = {name: 'Ammonia converter (3 radial beds)', H: 280, sysY: 254,
 svg: () => { let s = `<g class="part" data-p="shell"><rect x="90" y="20" width="180" height="220" rx="30" class="m"/><text x="180" y="14" text-anchor="middle" class="lbl2">Pressure shell ~180 bar (cut)</text></g>`;
  [[40, 'b1', 'Bed 1'], [110, 'b2', 'Bed 2'], [170, 'b3', 'Bed 3']].forEach(([y, id, n]) => { s += `<g class="part" data-p="${id}"><rect x="108" y="${y}" width="144" height="50" rx="6" class="m2" style="fill:#2a2412"/>${Array.from({length: 22}, (_, k) => `<circle cx="${114 + (k % 11) * 13}" cy="${y + 14 + Math.floor(k / 11) * 20}" r="2" fill="#7a6a3a"/>`).join('')}<path d="M112 ${y + 25} H170" class="flow" stroke="#3cf2ff"/><path d="M248 ${y + 25} H190" class="flow" stroke="#3cf2ff"/><text x="260" y="${y + 28}" class="lbl">${n}</text></g>` });
  s += `<g class="part" data-p="hx"><rect x="166" y="92" width="28" height="16" class="m" style="fill:#3a1f2a"/><rect x="166" y="222" width="28" height="12" class="m" style="fill:#3a1f2a"/><text x="200" y="104" class="lbl">inter-bed exchanger</text></g>`;
  s += `<path d="M180 4 V40" class="flow" stroke="#3cf2ff"/><text x="186" y="8" class="lbl">syngas in</text><path d="M60 230 H90" class="flow" stroke="#5df2a0"/><text x="10" y="226" class="lbl">gas + ~18 % NH₃</text>`;
  s += `<g class="part" data-p="quench"><path d="M290 70 H270" class="flow" stroke="#3cf2ff"/><path d="M296 64 L308 76 V64 L296 76 Z" class="m"/><text x="300" y="58" text-anchor="middle" class="lbl">quench / bypass</text></g>`;
  return s },
 parts: {shell: ['Pressure shell', 'Thick steel shell at ~180 bar. Inside, a basket holds the catalyst beds; cool gas flows along the shell to protect it from hydrogen at high temperature.'],
  b1: ['Bed 1', 'Gas flows radially through iron catalyst; N₂ + 3H₂ → 2NH₃ releases heat, so temperature rises ~400 → ~500 °C. Bed inlet temperature is controlled to keep the catalyst in its best range.'], b2: ['Bed 2', 'After cooling in the exchanger, gas reacts further.'], b3: ['Bed 3', 'Final bed; outlet ~18–20 % NH₃.'],
  hx: ['Inter-bed exchangers', 'Remove reaction heat between beds (to make steam or pre-heat feed) — cooler gas lets more ammonia form.'], quench: ['Quench / bypass valves', 'Cold gas injected or bypassed to control bed inlet temperatures.']},
 ins: [['TT-B1', 108, 65, 'DCS', 'Bed 1 temperatures (multipoint)', 'Several thermocouples per bed show the reaction profile.', 'H alarm'], ['TT-B2', 108, 135, 'DCS', 'Bed 2 temperatures', '', 'H alarm'], ['TT-B3', 108, 195, 'DCS', 'Bed 3 temperatures', '', 'HH trip (SIS) in some plants'],
  ['PT-LOOP', 236, 30, 'SIS', 'Loop pressure', 'High loop pressure → purge / load cut; HH → trip.', 'HH trip'], ['PDT-CV', 300, 140, 'DCS', 'Converter ΔP', 'Rising ΔP = catalyst/basket problem.', 'H alarm'], ['TT-SHL', 84, 100, 'SIS', 'Shell temperature', 'Protects the shell from overheating.', 'HH trip']],
 ops: 'Operator controls bed inlet temperatures with quench/bypass valves, watches loop pressure (purge rate), H/N ratio (from secondary-reformer air), and inerts. A methanator trip or CO/CO₂ slip poisons the catalyst — loop is isolated.'};
/* 4. Urea reactor */
EQ.ureac = {name: 'Urea reactor (sieve trays)', H: 290, sysY: 262,
 svg: () => { let s = `<g class="part" data-p="shell"><rect x="120" y="14" width="110" height="230" rx="40" class="m"/><text x="175" y="10" text-anchor="middle" class="lbl2">HP shell + stainless liner</text></g>`;
  for (let k = 0; k < 8; k++) s += `<g class="part" data-p="tray"><line x1="132" y1="${44 + k * 24}" x2="218" y2="${44 + k * 24}" stroke="#5a7bbd" stroke-width="2" stroke-dasharray="6 3"/></g>`;
  s += `<rect x="128" y="40" width="94" height="196" fill="#fff59d" opacity=".12"/>`;
  for (let k = 0; k < 14; k++) s += `<circle cx="${135 + (k * 37) % 80}" cy="${230 - (k % 4) * 10}" r="${1.5 + (k % 3)}" class="bub" style="animation-delay:${k * .15}s"/>`;
  s += `<path d="M90 236 H128" class="flow" stroke="#ffa0c8"/><text x="20" y="232" class="lbl">carbamate + NH₃ in</text><path d="M222 30 H270 V60" class="flow" stroke="#fff176"/><text x="236" y="76" class="lbl">urea solution → stripper</text><path d="M175 14 V0" class="flow" stroke="#ffa0c8"/><text x="182" y="8" class="lbl">inerts → scrubber</text>`;
  s += `<g class="part" data-p="lds"><circle cx="232" cy="150" r="5" class="m" style="fill:#3a2f10"/><text x="242" y="153" class="lbl">leak detection</text></g>`; return s },
 parts: {shell: ['Reactor shell', 'Thick carbon-steel shell with a corrosion-resistant stainless/titanium liner — carbamate destroys plain steel.'], tray: ['Sieve trays', 'Perforated plates that stop back-mixing and give the liquid residence time (~1 hour) so carbamate can turn into urea.'], lds: ['Leak detection system', 'Small weep holes/tubes between liner and shell: if the liner leaks, NH₃ is detected here before the shell is attacked.']},
 ins: [['TT-R', 120, 120, 'DCS', 'Temperature profile (multipoint)', 'Reactor ~183–185 °C; profile shows mixing and conversion.', 'H/L alarm'], ['PT-R', 175, 250, 'SIS', 'Reactor / synthesis pressure', 'HP loop ~140 bar.', 'HH trip'], ['AT-LDS', 248, 140, 'DCS', 'Leak detection analyser', 'NH₃ found in weep system = liner leak.', 'Alarm'], ['LT-R', 230, 30, 'DCS', 'Level / density (some designs)', '', '—']],
 ops: 'Keep N/C ratio (~3), temperature and pressure steady; ensure passivation air in the CO₂; follow strict blocking-in and draining procedures on shutdown so carbamate does not crystallise.'};
/* 5. HP stripper */
EQ.strip = {name: 'HP stripper (falling film, CO₂ stripping)', H: 280, sysY: 254,
 svg: () => { let s = `<g class="part" data-p="shell"><rect x="110" y="30" width="130" height="200" rx="10" class="m"/><text x="175" y="24" text-anchor="middle" class="lbl2">Shell side: ~20 bar steam</text></g>`;
  for (let k = 0; k < 6; k++) { const x = 124 + k * 20; s += `<g class="part" data-p="tube"><rect x="${x}" y="40" width="10" height="180" fill="#0a1428" stroke="#5a7bbd"/><line x1="${x + 1.5}" y1="42" x2="${x + 1.5}" y2="218" class="flow" stroke="#fff176" style="animation-direction:reverse"/><line x1="${x + 5}" y1="218" x2="${x + 5}" y2="42" class="flow" stroke="#c58bff"/></g>` }
  s += `<path d="M60 40 H110" class="flow" stroke="#fff176"/><text x="10" y="36" class="lbl">urea solution in (top)</text><path d="M60 224 H110" class="flow" stroke="#c58bff"/><text x="10" y="220" class="lbl">fresh CO₂ in (bottom)</text>`;
  s += `<path d="M175 30 V8" class="flow" stroke="#ffa0c8"/><text x="182" y="12" class="lbl">NH₃ + CO₂ gas → carbamate condenser</text><path d="M240 222 H290" class="flow" stroke="#fff176"/><text x="250" y="240" class="lbl">stripped urea → LP</text>`;
  s += `<g class="part" data-p="steam"><path d="M260 60 H240" class="flow" stroke="#ff7aa8"/><text x="262" y="56" class="lbl">steam</text></g>`; return s },
 parts: {shell: ['Shell (steam side)', 'Condensing steam outside the tubes gives the heat that decomposes carbamate.'], tube: ['Tubes (falling film)', 'Urea solution runs down the inside walls as a thin film (yellow); fresh CO₂ gas flows up the middle (purple) and carries away NH₃ and CO₂ released from the film — "CO₂ stripping".'], steam: ['Steam supply', 'Steam pressure sets the stripping efficiency; too high → corrosion & biuret.']},
 ins: [['PT-STM', 270, 70, 'DCS', 'Steam pressure', 'Main handle for stripper performance.', 'H/L alarm'], ['LT-S', 260, 210, 'SIS', 'Bottom level', 'Too low → gas blow-by to LP section (dangerous); too high → poor stripping.', 'LL trip'], ['TT-S', 100, 130, 'DCS', 'Outlet temperatures', '', 'H alarm']],
 ops: 'Watch bottom level carefully (level control valve to LP), steam pressure and CO₂ flow. Oil or fouling in the tubes reduces efficiency.'};
/* 6. CO2 absorber */
EQ.abs = {name: 'CO₂ absorber (packed column)', H: 280, sysY: 254,
 svg: () => { let s = `<g class="part" data-p="col"><rect x="130" y="16" width="90" height="220" rx="40" class="m"/><text x="175" y="10" text-anchor="middle" class="lbl2">Absorber</text></g>`;
  [[50, 'pk1'], [130, 'pk2']].forEach(([y, id]) => { s += `<g class="part" data-p="pack"><rect x="140" y="${y}" width="70" height="60" fill="#1d2d52" stroke="#3a5288"/>${Array.from({length: 18}, (_, k) => `<path d="M${144 + (k % 6) * 11} ${y + 6 + Math.floor(k / 6) * 18} l4 6 l4 -6" stroke="#4f6fae" fill="none"/>`).join('')}</g>` });
  for (let k = 0; k < 10; k++) s += `<circle cx="${148 + (k * 13) % 60}" cy="200" r="2" class="bub" style="fill:#3cf2ff;animation-delay:${k * .2}s;animation-duration:3s"/>`;
  for (let k = 0; k < 8; k++) s += `<circle cx="${150 + (k * 17) % 56}" cy="40" r="1.7" class="drip" style="fill:#80cbc4;animation-delay:${k * .17}s"/>`;
  s += `<path d="M70 210 H130" class="flow" stroke="#3cf2ff"/><text x="12" y="206" class="lbl">gas with CO₂ in</text><path d="M175 16 V2 H260" class="flow" stroke="#3cf2ff"/><text x="232" y="14" class="lbl">clean gas</text><path d="M280 40 H220" class="flow" stroke="#80cbc4"/><text x="240" y="54" class="lbl">lean solvent</text><path d="M175 236 V252 H280" class="flow" stroke="#80cbc4"/><text x="236" y="248" class="lbl">rich solvent → regenerator</text>`; return s },
 parts: {col: ['Absorber column', 'Gas rises, solvent falls. Contact on the packing lets the solvent absorb CO₂.'], pack: ['Packing', 'Metal or plastic rings giving large surface area. Fouling or foaming increases ΔP.']},
 ins: [['LT-A', 222, 220, 'DCS', 'Bottom level', 'Controls rich solvent flow out. Level loss → gas blow-through to the regenerator (dangerous).', 'LL trip (SIS)'], ['PDT-A', 112, 110, 'DCS', 'Column ΔP', 'Rising ΔP = foaming (add antifoam) or fouling.', 'H alarm'], ['FT-SOL', 260, 30, 'DCS', 'Lean solvent flow', '', 'L alarm'], ['AT-CO2', 240, 2, 'DCS', 'CO₂ slip analyser', 'ppm CO₂ in clean gas — high slip overheats the methanator.', 'H alarm']],
 ops: 'Watch solvent flow and temperature, column ΔP (foaming), bottom level and CO₂ slip. Foaming is a classic upset: ΔP jumps, level swings.'};
/* 7. Cooling tower */
EQ.ct = {name: 'Cooling tower (induced draft)', H: 270, sysY: 244,
 svg: () => { let s = `<g class="part" data-p="tower"><path d="M60 60 H300 L320 210 H40 Z" class="m"/><text x="180" y="54" text-anchor="middle" class="lbl2">Cell (cut open)</text></g>`;
  s += `<g class="part" data-p="fan"><rect x="150" y="20" width="60" height="40" class="m2"/><g class="rot" style="--rd:.4s"><path d="M180 40 L200 36 L200 44 Z M180 40 L160 44 L160 36 Z" fill="#9fb8ff"/></g><text x="216" y="30" class="lbl">fan + gearbox</text></g>`;
  s += `<g class="part" data-p="fill"><rect x="70" y="110" width="220" height="50" fill="#1d2d52" stroke="#3a5288"/>${Array.from({length: 12}, (_, k) => `<line x1="${78 + k * 18}" y1="112" x2="${78 + k * 18}" y2="158" stroke="#3a5288"/>`).join('')}<text x="180" y="140" text-anchor="middle" class="lbl">fill packing</text></g>`;
  for (let k = 0; k < 14; k++) s += `<circle cx="${80 + k * 15}" cy="${92 + (k % 3) * 4}" r="1.6" class="drip" style="animation-delay:${k * .1}s"/>`;
  s += `<g class="part" data-p="basin"><rect x="34" y="210" width="292" height="22" class="m" style="fill:#0b2a4a"/><text x="44" y="225" class="lbl">basin (cold water)</text></g><path d="M330 90 H300" class="flow" stroke="#29b6f6"/><text x="300" y="84" class="lbl">warm water in</text>`;
  s += `<path d="M30 190 Q60 180 70 170" class="flow" stroke="#9fb8ff"/><path d="M180 100 V60" class="flow" stroke="#e8f4ff"/><text x="10" y="200" class="lbl">air in</text>`; return s },
 parts: {tower: ['Tower cell', 'Warm water is sprayed at the top; air is pulled up by the fan; a small part of the water evaporates, cooling the rest by ~10 °C.'], fan: ['Fan + gearbox', 'Large axial fan; vibration switch trips it on high vibration (broken blade).'], fill: ['Fill', 'Spreads water into thin films for good air contact.'], basin: ['Basin', 'Collects cold water for the CW pumps. Level controlled by make-up water.']},
 ins: [['VS-FAN', 216, 46, 'DCS', 'Fan vibration switch', 'Trips the fan motor on high vibration.', 'Trip'], ['LT-BAS', 290, 222, 'DCS', 'Basin level', 'Low level → pump cavitation; controls make-up.', 'L / LL alarm'], ['TT-CWS', 60, 222, 'DCS', 'Cold water temperature', '', 'H alarm'], ['AT-CND', 120, 222, 'DCS', 'Conductivity / pH', 'Water chemistry control (blowdown, dosing).', 'Alarm']],
 ops: 'Keep the right number of fans and pumps running for the heat load, watch basin level, water chemistry and fan vibration.'};
/* 8. Prilling tower */
EQ.prill = {name: 'Prilling tower', H: 300, sysY: 274,
 svg: () => { let s = `<g class="part" data-p="tower"><rect x="110" y="30" width="140" height="230" class="m"/><text x="180" y="22" text-anchor="middle" class="lbl2">Tower ~60–100 m</text></g>`;
  s += `<g class="part" data-p="bucket"><rect x="168" y="36" width="24" height="16" rx="4" class="m2" style="fill:#3a3010"/><g class="rot" style="--rd:.3s"><line x1="180" y1="44" x2="190" y2="44" stroke="#fff176"/></g><text x="200" y="46" class="lbl">rotating bucket</text></g>`;
  for (let k = 0; k < 24; k++) s += `<circle cx="${125 + (k * 23) % 110}" cy="${60 + (k % 5) * 30}" r="1.8" class="drip" style="fill:#fff59d;animation-delay:${k * .09}s;animation-duration:1.6s"/>`;
  s += `<path d="M60 240 H110" class="flow" stroke="#9fb8ff"/><path d="M180 240 V40" class="flow" stroke="#9fb8ff" style="opacity:.35"/><text x="10" y="236" class="lbl">cooling air in</text><path d="M180 30 V6" class="flow" stroke="#e8f4ff"/><text x="186" y="12" class="lbl">air + dust → scrubber</text>`;
  s += `<g class="part" data-p="scr"><path d="M120 260 L180 272 L240 260" fill="none" stroke="#5a7bbd" stroke-width="2"/><path d="M240 262 H300" class="flow" stroke="#fff59d"/><text x="250" y="256" class="lbl">prills → conveyor</text></g>`; return s },
 parts: {tower: ['Tower', 'Melt droplets fall through rising air and solidify into prills.'], bucket: ['Prilling bucket', 'Perforated bucket spun by a motor; speed sets droplet size (prill size).'], scr: ['Bottom scraper / outlet', 'Collects prills onto the product conveyor.']},
 ins: [['ST-BKT', 210, 36, 'DCS', 'Bucket speed', 'Controls prill size.', 'Alarm'], ['TT-MLT', 150, 40, 'DCS', 'Melt temperature', '~138 °C; too low → freezing in bucket.', 'L alarm'], ['TT-PRL', 260, 250, 'DCS', 'Prill temperature', 'Hot prills cake in storage.', 'H alarm'], ['AT-DST', 210, 10, 'DCS', 'Dust / NH₃ emission', 'Environmental limits.', 'Alarm']],
 ops: 'Keep melt temperature and bucket speed steady; watch prill temperature and emissions.'};
/* 9. Centrifugal pump */
EQ.pump = {name: 'Centrifugal pump', H: 250, sysY: 224,
 svg: () => { let s = `<g class="part" data-p="vol"><circle cx="120" cy="110" r="60" class="m"/><path d="M120 50 H200 V80" class="m" fill="none"/><text x="120" y="40" text-anchor="middle" class="lbl2">Volute casing (cut)</text></g>`;
  s += `<g class="part" data-p="imp"><g class="rot" style="--rd:.25s">${Array.from({length: 6}, (_, k) => { const a = k * Math.PI / 3; return `<path d="M${120 + 8 * Math.cos(a)} ${110 + 8 * Math.sin(a)} Q${120 + 30 * Math.cos(a + .5)} ${110 + 30 * Math.sin(a + .5)} ${120 + 48 * Math.cos(a + .9)} ${110 + 48 * Math.sin(a + .9)}" stroke="#9fb8ff" stroke-width="3" fill="none"/>` }).join('')}<circle cx="120" cy="110" r="8" fill="#5a7bbd"/></g></g>`;
  s += `<path d="M20 110 H64" class="flow" stroke="#3d8bff"/><text x="14" y="104" class="lbl">suction</text><path d="M200 80 V20 H300" class="flow" stroke="#3d8bff"/><text x="240" y="14" class="lbl">discharge</text>`;
  s += `<g class="part" data-p="seal"><rect x="184" y="100" width="16" height="20" class="m2" style="fill:#3a2f10"/><text x="192" y="135" text-anchor="middle" class="lbl">mech. seal</text></g><g class="part" data-p="mot"><rect x="230" y="88" width="90" height="44" rx="6" class="m"/><text x="275" y="114" text-anchor="middle" class="lbl2">Motor</text></g><rect x="200" y="106" width="30" height="8" class="m2"/>`; return s },
 parts: {vol: ['Volute', 'Spiral casing that turns the liquid\'s speed into pressure.'], imp: ['Impeller', 'Spins and flings liquid outward — like the compressor, but for liquids.'], seal: ['Mechanical seal', 'Stops leakage along the shaft; seal pot level/pressure monitored on critical pumps.'], mot: ['Motor', 'Started/stopped from the MCC; SIS can trip it via a hardwired relay.']},
 ins: [['PT-D', 270, 20, 'DCS', 'Discharge pressure', 'Low pressure → standby auto-start.', 'L alarm'], ['FT-MIN', 300, 40, 'DCS', 'Minimum-flow', 'Protects the pump from running dead-headed (min-flow valve).', 'L alarm'], ['VT-P', 120, 176, 'DCS', 'Vibration (critical pumps: Bently)', '', 'H alarm'], ['II-M', 275, 150, 'DCS', 'Motor current', 'High current = overload; zero = tripped.', '—'], ['LT-SP', 192, 150, 'DCS', 'Seal pot level', '', 'L alarm']],
 ops: 'Start with suction open, discharge throttled; keep above minimum flow; on trip the standby pump auto-starts if configured.'};
/* 10. Catalyst bed reactor (generic: desulphuriser, HTS, LTS, methanator) */
EQ.bed = {name: 'Fixed-bed catalyst reactor', H: 260, sysY: 234,
 svg: () => { let s = `<g class="part" data-p="ves"><rect x="120" y="20" width="120" height="190" rx="40" class="m"/><text x="180" y="14" text-anchor="middle" class="lbl2">Reactor (cut)</text></g>`;
  s += `<g class="part" data-p="cat"><rect x="132" y="60" width="96" height="120" fill="#2a2412" stroke="#7a6a3a"/>${Array.from({length: 40}, (_, k) => `<circle cx="${138 + (k % 8) * 12}" cy="${68 + Math.floor(k / 8) * 22}" r="3" fill="#7a6a3a"/>`).join('')}</g>`;
  s += `<path d="M180 0 V170" class="flow" stroke="#3cf2ff"/><path d="M180 200 V230 H290" class="flow" stroke="#3cf2ff"/><text x="186" y="8" class="lbl">gas in (top)</text><text x="230" y="226" class="lbl">gas out</text>`; return s },
 parts: {ves: ['Vessel', 'Pressure vessel, often refractory lined for hot service.'], cat: ['Catalyst bed', 'Pellets that speed up the reaction without being used up. Poisons (sulphur, chlorides, water) and overheating kill it.']},
 ins: [['TT-TOP', 112, 70, 'DCS', 'Bed top temperature', 'Shows where the reaction happens.', 'H alarm'], ['TT-MID', 112, 120, 'SIS', 'Bed temperatures (e.g. methanator 2oo3)', 'Fast rise = runaway (e.g. CO₂ slip to the methanator).', 'HH trip'], ['TT-BOT', 112, 170, 'DCS', 'Bed bottom temperature', '', 'H alarm'], ['PDT-B', 260, 110, 'DCS', 'Bed ΔP', 'Crushing/fouling of catalyst.', 'H alarm']],
 ops: 'Watch inlet temperature and the temperature profile down the bed; protect from poisons and liquid water.'};
/* 11. Steam drum */
EQ.drum = {name: 'Steam drum (internals)', H: 250, sysY: 224,
 svg: () => { let s = `<g class="part" data-p="shell"><rect x="40" y="40" width="280" height="110" rx="55" class="m"/></g><rect x="44" y="96" width="272" height="50" rx="20" fill="#29b6f666"/>`;
  for (let k = 0; k < 4; k++) s += `<g class="part" data-p="cyc"><rect x="${90 + k * 50}" y="70" width="16" height="40" rx="4" class="m2"/></g>`;
  for (let k = 0; k < 12; k++) s += `<circle cx="${60 + k * 22}" cy="140" r="2" class="bub" style="animation-duration:1.4s;animation-delay:${k * .1}s"/>`;
  s += `<path d="M180 40 V10" class="flow" stroke="#e8f4ff"/><text x="186" y="16" class="lbl">saturated steam → superheater</text><path d="M80 180 V150" class="flow" stroke="#e8f4ff"/><text x="40" y="194" class="lbl">risers (steam+water)</text><path d="M280 150 V190" class="flow" stroke="#3d8bff"/><text x="250" y="204" class="lbl">downcomers</text><path d="M330 110 H320" class="flow" stroke="#7fb3ff"/>`; return s },
 parts: {shell: ['Drum', 'Separates steam from water. Water level must stay in a narrow band.'], cyc: ['Cyclone separators', 'Spin the steam-water mixture so water drops out and dry steam goes up.']},
 ins: [['LT-A/B/C', 30, 100, 'SIS', 'Drum level ×3 (2oo3)', 'LL trip protects tubes; HH trip protects turbines.', 'LL / HH trip'], ['LG', 330, 80, 'DCS', 'Gauge glass / level indicator', 'Local reference for transmitter checks.', '—'], ['PT-D', 120, 30, 'DCS', 'Drum pressure', '', 'H alarm'], ['FT-FW', 334, 128, 'DCS', 'Feed-water flow', '3-element control input.', '—']],
 ops: '3-element level control; beware shrink & swell on load changes. Try the drum simulation in Plant → GT + HRSG.'};
/* 12. Secondary reformer */
EQ.sref = {name: 'Secondary reformer', H: 280, sysY: 254,
 svg: () => { let s = `<g class="part" data-p="shell"><rect x="120" y="20" width="120" height="210" rx="30" class="m"/><text x="180" y="14" text-anchor="middle" class="lbl2">Refractory-lined vessel</text></g>`;
  s += `<g class="part" data-p="burner"><rect x="166" y="22" width="28" height="18" class="m2" style="fill:#3a1f10"/><path d="M172 40 q8 50 8 60 q0 -10 8 -60 z" class="flame"/></g>`;
  s += `<g class="part" data-p="cat"><rect x="132" y="130" width="96" height="80" fill="#2a2412" stroke="#7a6a3a"/></g><rect x="126" y="26" width="6" height="200" fill="#3a2a1a"/><rect x="228" y="26" width="6" height="200" fill="#3a2a1a"/>`;
  s += `<path d="M60 30 H166" class="flow" stroke="#9fb8ff"/><text x="10" y="26" class="lbl">process air</text><path d="M300 60 H240" class="flow" stroke="#3cf2ff"/><text x="246" y="54" class="lbl">gas from primary</text><path d="M180 230 V252 H290" class="flow" stroke="#3cf2ff"/><text x="230" y="248" class="lbl">~1000 °C → WHB</text>`; return s },
 parts: {shell: ['Vessel', 'Thick refractory inside keeps the steel cool; shell temperature is watched for hot spots (refractory damage).'], burner: ['Air mixer / burner', 'Air and gas mix and burn: ~1200 °C flame zone.'], cat: ['Catalyst bed', 'Remaining methane reforms on nickel catalyst.']},
 ins: [['FT-AIR', 90, 20, 'SIS', 'Process air flow', 'Air/gas ratio; air compressor trip closes air valves at once.', 'Trip interlock'], ['TT-OUT', 250, 236, 'DCS', 'Outlet temperature', '', 'H alarm'], ['TI-SHL', 250, 120, 'DCS', 'Shell skin temperatures', 'Hot spot = refractory failure.', 'H alarm'], ['AT-CH4', 300, 230, 'DCS', 'Methane slip analyser', 'Low slip = good reforming.', 'H alarm']],
 ops: 'Air flow sets the H/N ratio of syngas; watch shell temperatures and methane slip.'};

/* which plant node opens which inside view */
const MAP = {'amm:sgc': 'comp', 'amm:acomp': 'comp', 'amm:rcomp': 'comp', 'amm:st1': 'comp', 'urea:co2c': 'comp', 'urea:st2': 'comp', 'comp:lpc': 'comp', 'comp:hpc': 'comp', 'comp:st': 'comp', 'comp:asv': 'comp', 'comp:ccc': 'comp', 'comp:bn': 'comp', 'comp:jq': 'comp', 'util:iac': 'comp', 'overview:comp': 'comp',
 'amm:pref': 'pref', 'amm:sref': 'sref', 'amm:conv': 'conv', 'urea:reac': 'ureac', 'urea:strip': 'strip', 'amm:abs': 'abs', 'util:ct': 'ct', 'urea:prill': 'prill', 'prod:pt': 'prill',
 'amm:hds': 'bed', 'amm:hts': 'bed', 'amm:lts': 'bed', 'amm:meth': 'bed', 'urea:nh3p': 'pump', 'hrsg:bfw': 'pump', 'util:cwp': 'pump', 'mel:mp': 'pump', 'hrsg:drum': 'drum', 'amm:whb': 'drum'};
window.otCutFor = key => MAP[key];

/* ---------------- window ---------------- */
function open(id) {
  const E = EQ[id]; if (!E) return;
  const p = T.page(E.name, `<div class="ptabs" id="cTabs"><span class="tchip on" data-t="how">How it works</span><span class="tchip" data-t="ins">Instruments</span>${E.sim ? '<span class="tchip" data-t="sim">Trips & simulation</span>' : ''}<span class="tchip" data-t="ctl">Control system</span><span class="tchip" data-t="ops">Operation</span></div>
   <svg class="cw" id="cSvg" viewBox="0 0 360 ${E.H}">${E.svg()}${E.ins.map(bub).join('')}${routes(E)}</svg>
   <div class="cwk" id="cKey"></div><div id="cBody"></div><div class="pinfo" id="cInfo" hidden></div>
   <p class="pdisc">Simplified learning drawing — not to scale. Tag numbers are examples; use your plant's P&ID and cause-and-effect chart.</p>`, () => stop && stop());
  const svg = $q('#cSvg', p); let stop = null, stI = -1;
  const card = (t, x, extra = '') => { const c = $q('#cInfo', p); c.hidden = false; c.innerHTML = `<h4>${h(t)}</h4><p>${h(x)}</p>${extra}<div><button class="tbtn rd" id="cR">🔊 Read</button><button class="tbtn" id="cX">✕</button></div>`; $q('#cR', c).onclick = () => speak(t + '. ' + x); $q('#cX', c).onclick = () => { c.hidden = true; svg.querySelectorAll('.part').forEach(g => g.classList.remove('hl')) } };
  svg.addEventListener('click', e => {
    const b = e.target.closest('.ins'); if (b) { const i = E.ins[+b.dataset.i]; card(i[0] + ' · ' + i[4], i[5] || '', `<p><b style="color:${SYS[i[3]][1]}">→ ${SYS[i[3]][0]}</b> · ${h(i[6] || '')}</p><p class="tsmall">${h(ROUTE[i[3]])}</p>`); return }
    const g = e.target.closest('.part'); if (!g) return; svg.querySelectorAll('.part').forEach(x => x.classList.toggle('hl', x === g)); const pt = E.parts[g.dataset.p]; if (pt) card(pt[0], pt[1]) });
  const tab = t => { p.querySelectorAll('#cTabs .tchip').forEach(c => c.classList.toggle('on', c.dataset.t === t)); stop && stop(); stop = null; svg.classList.remove('showins', 'showroute', 'stop', 'trip'); $q('#cKey', p).innerHTML = ''; const B = $q('#cBody', p);
    if (t === 'how') { B.innerHTML = `<div class="tsmall">👆 Tap any part.${E.stages ? ' Or step through the gas path:' : ''}</div>${E.stages ? `<div class="pctl"><button class="tbtn" id="cP">‹</button><button class="tbtn pri" id="cN">Step through ›</button></div>` : ''}`;
      if (E.stages) { const go = d => { stI = Math.max(0, Math.min(E.stages.length - 1, stI + d)); const id2 = E.stages[stI]; svg.querySelectorAll('.part').forEach(x => x.classList.toggle('hl', x.dataset.p === id2)); const pt = E.parts[id2]; card(`${stI + 1}/${E.stages.length} · ${pt[0]}`, pt[1]) }; $q('#cN', B).onclick = () => go(1); $q('#cP', B).onclick = () => go(-1) } }
    else if (t === 'ins') { svg.classList.add('showins'); const used = [...new Set(E.ins.map(i => i[3]))]; $q('#cKey', p).innerHTML = used.map(k => `<span><i style="background:${SYS[k][1]}"></i>${SYS[k][0]}</span>`).join('');
      B.innerHTML = `<div class="pctl"><button class="tbtn" id="cRt">〰 Show signal routing</button></div>${E.ins.map((i, k) => `<div class="tcard" data-ii="${k}" style="border-left:3px solid ${SYS[i[3]][1]};cursor:pointer"><b>${h(i[0])}</b> · ${h(i[4])}<div class="tsmall">→ ${SYS[i[3]][0]} · ${h(i[6] || '')}</div></div>`).join('')}`;
      $q('#cRt', B).onclick = () => svg.classList.toggle('showroute');
      B.onclick = e => { const c = e.target.closest('[data-ii]'); if (!c) return; const i = E.ins[+c.dataset.ii]; card(i[0] + ' · ' + i[4], i[5] || '', `<p><b style="color:${SYS[i[3]][1]}">→ ${SYS[i[3]][0]}</b> · ${h(i[6] || '')}</p><p class="tsmall">${h(ROUTE[i[3]])}</p>`); $q('#cInfo', p).scrollIntoView({behavior: 'smooth', block: 'nearest'}) } }
    else if (t === 'ops') B.innerHTML = `<div class="tcard"><p class="stx" style="font-size:14.5px;line-height:1.6">${h(E.ops)}</p><button class="tbtn rd" id="cOR">🔊 Read</button></div>`, $q('#cOR', B).onclick = () => speak(E.ops);
    else if (t === 'sim') stop = SIMC(B, svg);
    else if (t === 'ctl') { if (window.otCtl) otCtl(B, id); else B.innerHTML = '<p class="tsmall">Loading…</p>' }
  };
  $q('#cTabs', p).onclick = e => { const c = e.target.closest('[data-t]'); if (c) tab(c.dataset.t) };
  tab('how');
}
window.otCut = open;

/* ---------------- compressor trip simulator ---------------- */
function SIMC(B, svg) {
  const P = [ // key, label, unit, min, max, normal, alarm, trip, dir(+1 high trips / -1 low trips), system, voting
   ['spd', 'Speed setpoint', '%', 70, 115, 95, 105, 110, 1, 'OS', 'Overspeed 2oo3'], ['vib', 'Vibration X/Y', 'µm', 10, 140, 25, 60, 90, 1, 'BN', 'Danger, X & Y'],
   ['axl', 'Axial position', 'mm', 0, 1.2, .2, .5, .7, 1, 'BN', '2oo2 probes'], ['lop', 'Lube oil pressure', 'bar', 0, 3, 2, 1.2, .8, -1, 'SIS', '2oo3'],
   ['ko', 'KO drum level', '%', 0, 100, 20, 60, 80, 1, 'SIS', '2oo3'], ['tdis', 'Discharge temp', '°C', 60, 200, 120, 150, 165, 1, 'SIS', '2oo3'], ['psuc', 'Suction pressure', 'bar', 5, 35, 25, 15, 10, -1, 'SIS', '2oo3']];
  const v = Object.fromEntries(P.map(x => [x[0], x[5]]));
  B.innerHTML = `<p class="tsmall">Move a value past its trip point and watch the machine trip and coast down. The first-out shows what tripped first. Reset only works when everything is back to normal.</p>
   <div class="pmeter"><div>Speed<b id="sS">0 rpm</b></div><div>State<b id="sSt">—</b></div><div>ASV<b id="sA">—</b></div></div>
   <div class="cwgrid">${P.map(x => `<div class="cwsl" id="w_${x[0]}"><span class="tsmall">${x[1]}</span><b id="o_${x[0]}"></b><input type="range" data-k="${x[0]}" min="${x[3]}" max="${x[4]}" step="${(x[4] - x[3]) / 100}" value="${x[5]}"><div class="tsmall" style="font-size:10.5px">${x[8] > 0 ? 'H' : 'L'} ${x[6]} · trip ${x[7]} · ${SYS[x[9]][0]} · ${x[10]}</div>${x[0] === 'spd' ? '<div class="tsmall" style="font-size:10.5px;color:#ffb347">Overspeed: no bypass — ever</div>' : `<div class="bpr"><button class="tbtn bpb" data-bp="${x[0]}">Bypass…</button><span class="bpt" id="bt_${x[0]}"></span></div><div class="dmb"><i id="dm_${x[0]}"></i></div>`}</div>`).join('')}</div>
   <div class="pmeter"><div>Machine health<b id="sH">100 %</b></div><div>Bypasses<b id="sB">0</b></div></div>
   <div class="cwbtns"><button class="tbtn pri" id="sStart">▶ Start</button><button class="tbtn" id="sRst">⟲ Reset</button><button class="tbtn warn" id="sOS">Overspeed test</button><button class="tbtn warn" id="sESD">Manual trip</button><button class="tbtn wide" id="sNorm">All values normal</button></div>
   <div class="cwhap"><span>📳 Phone vibration on alarm / trip</span><button class="tbtn" id="sHap"></button></div>
   <div class="tsmall">First-out / event log</div><div class="cwfo" id="sLog">Machine stopped. Press Start.</div>
   <div class="tsmall" style="margin-top:10px">Cause &amp; effect (live)</div><div id="sCE"></div><div id="sCons"></div>`;
  if (!document.getElementById('bpcss')) { const st = document.createElement('style'); st.id = 'bpcss'; st.textContent = `
.bpr{display:flex;align-items:center;gap:6px;margin-top:4px}.bpb{padding:4px 8px!important;font-size:11.5px!important}.bpt{font:600 11px system-ui;color:#ffb347}
.cwsl.byp{outline:2px dashed #ffb347;outline-offset:-2px}.dmb{height:4px;background:#1b2740;border-radius:2px;margin-top:5px;overflow:hidden}.dmb i{display:block;height:100%;width:0;background:linear-gradient(90deg,#ffb347,#ff4f6b)}
.bpsh{position:fixed;inset:0;z-index:95;background:rgba(0,0,0,.6);display:flex;align-items:flex-end}.bpsh>div{background:#16202e;color:#e6e8ea;width:100%;max-height:88%;overflow:auto;border-radius:16px 16px 0 0;padding:16px 16px calc(16px + var(--sab,0px));font:14px/1.45 system-ui}
.bpsh h3{margin:0 0 4px;font-size:17px}.bpsh label{display:flex;gap:8px;align-items:flex-start;margin:7px 0}.bpsh select,.bpsh input[type=text]{width:100%;background:#0e1620;color:#e6e8ea;border:1px solid #2f3b4c;border-radius:8px;padding:8px;font:14px system-ui;box-sizing:border-box}
.bpsh .st{font-size:12px;color:#98a1aa;margin-top:10px;font-weight:600}.bpsh .err{color:#ff7b8a;font-size:13px;min-height:18px}
.cet{width:100%;border-collapse:collapse;font:11.5px system-ui;color:#cfd8ea}.cet th,.cet td{border:1px solid #24324a;padding:4px 3px;text-align:center}.cet td:first-child,.cet th:first-child{text-align:left}.cet th{font-weight:500;color:#98a1aa;font-size:10px;line-height:1.15}
.cet tr.al td:first-child{color:#ffd166}.cet tr.tr td{background:rgba(255,79,107,.15)}.cet tr.tr td:first-child{color:#ff7b8a;font-weight:600}.cet tr.by td:first-child::after{content:' BYP';color:#ffb347;font-weight:700}.cet td.x{color:#5a6a85}.cet td.x.on{color:#fff;background:#ff4f6b;font-weight:700}
.cons{background:#2a1218;border:1px solid #ff4f6b;border-radius:12px;padding:12px;margin-top:10px;color:#ffd9de;font-size:13.5px}.cons h4{margin:0 0 6px;color:#ff7b8a}
.cw.dmg svg,.cw svg.dmg{animation:dmgsh .12s infinite}@keyframes dmgsh{0%{transform:translate(1px,0)}50%{transform:translate(-1px,1px)}100%{transform:translate(0,-1px)}}
svg.dmg #casingP{fill:#ff2a2a!important}svg.dmg .spark{display:inline}.spark{display:none}`; document.head.appendChild(st) }
  let rpm = 0, run = false, tripped = false, os = false, first = '', log = [], asv = 100; const RATED = 10800;
  const SS = () => (window.OT && OT.S) || {}; const hapOn = () => SS().haptic !== false;
  const buzz = pat => { if (hapOn()) try { navigator.vibrate && navigator.vibrate(pat) } catch (e) {} };
  const hb = B.querySelector('#sHap'); const hpaint = () => hb.textContent = hapOn() ? 'ON' : 'OFF'; hpaint();
  hb.onclick = () => { SS().haptic = !hapOn(); try { OT.saveLocal() } catch (e) {} hpaint(); if (hapOn()) buzz(60) };
  const CONS = {vib: ['High vibration ignored', 'Bearings wiped, labyrinth and dry gas seals rubbed, possible rotor-to-casing contact. Typical result: weeks of outage, rotor sent for repair, gas release risk from the seals.'],
   axl: ['Thrust bearing failure', 'Thrust pads melt, rotor moves axially and impellers hit the diaphragms — catastrophic internal damage within seconds. This is why axial position trips are 2oo2 and never left bypassed.'],
   lop: ['Lube oil lost', 'Oil film disappears, journal bearings wipe within seconds, shaft scored, rotor drops; turbine may be damaged too. Fire risk from hot oil.'],
   ko: ['Liquid carry-over', 'A liquid slug enters the first impeller: blades crack or break, severe imbalance, seal damage. Often the whole rotor is scrapped.'],
   tdis: ['Discharge over-temperature', 'Seals and O-rings fail, rotor can bow, fouling and coking; gas leak / fire risk downstream.'],
   psuc: ['Very low suction pressure', 'Machine goes into surge or pulls air/vacuum: repeated flow reversals hammer the thrust bearing and seals, risk of explosive mixture if air leaks in.']};
  const byp = {}, dmg = Object.fromEntries(P.map(x => [x[0], 0])); let broken = false, simMin = 0;
  const isTr = x => x[8] > 0 ? v[x[0]] >= x[7] : v[x[0]] <= x[7], isAl = x => x[8] > 0 ? v[x[0]] >= x[6] : v[x[0]] <= x[6];
  const bpSheet = k => { const x = P.find(y => y[0] === k);
    if (byp[k]) { delete byp[k]; L('Bypass removed: ' + x[1] + ' — trip protection active again'); return }
    const d = document.createElement('div'); d.className = 'bpsh';
    d.innerHTML = `<div><h3>Bypass request — ${h(x[1])}</h3><div class="tsmall">${h(SYS[x[9]][0])} trip · ${h(x[10])} · trip at ${x[7]} ${h(x[2])}</div>
     <div class="st">1 · Reason</div><select id="bR"><option value="">— choose —</option><option>Transmitter / probe calibration</option><option>Faulty sensor — replacement planned</option><option>Proof test of the trip</option><option>Start-up permissive (temporary)</option></select>
     <div class="st">2 · Risk assessment &amp; compensating measures</div>
     <label><input type="checkbox" class="bC"> The other channels (voting) are healthy and still read correctly</label>
     <label><input type="checkbox" class="bC"> An operator watches this value continuously and can trip by hand</label>
     <label><input type="checkbox" class="bC"> Process is in a stable condition; no other bypass on this machine</label>
     <div class="st">3 · Permit / MOS</div><input type="text" id="bP" placeholder="Permit or MOS number (e.g. PTW-1234)">
     <div class="st">4 · Approvals</div>
     <label><input type="checkbox" class="bA"> Shift supervisor / panel in-charge</label><label><input type="checkbox" class="bA"> Area / instrument engineer</label>
     <div class="st">5 · Time limit</div><select id="bT"><option value="30">30 min</option><option value="60">1 hour</option><option value="120">2 hours</option><option value="480">8 hours (one shift)</option></select>
     <p class="tsmall" style="color:#ffb347">In the real plant this is done in the SIS/CCS by an authorised person with key switch and a written bypass register. In this simulator one minute passes every 2 seconds.</p>
     <div class="err" id="bE"></div><div class="cwbtns"><button class="tbtn" id="bX">Cancel</button><button class="tbtn pri" id="bOK">Apply bypass</button></div></div>`;
    document.body.appendChild(d); const g = s2 => d.querySelector(s2);
    g('#bX').onclick = () => d.remove(); d.onclick = e => { if (e.target === d) d.remove() };
    g('#bOK').onclick = () => { const miss = !g('#bR').value ? 'Choose a reason.' : [...d.querySelectorAll('.bC')].some(c => !c.checked) ? 'All compensating measures must be in place.' : !/\w{3,}/.test(g('#bP').value) ? 'Enter the permit / MOS number.' : [...d.querySelectorAll('.bA')].some(c => !c.checked) ? 'Both approvals are needed.' : '';
      if (miss) return g('#bE').textContent = miss;
      const nOther = Object.keys(byp).length; byp[k] = {until: simMin + +g('#bT').value, why: g('#bR').value, permit: g('#bP').value};
      L(`BYPASS ${x[1]} — ${byp[k].why}, ${byp[k].permit}, ${g('#bT').value} min${nOther ? ' ⚠ another bypass already active' : ''}`); buzz(60); d.remove() } };
  B.querySelectorAll('[data-bp]').forEach(b2 => b2.onclick = () => bpSheet(b2.dataset.bp));
  const effects = [['T&T valve close', x => true], ['ASV open', x => true], ['Aux LO pump', x => x[0] === 'lop'], ['Alarm', x => true]];
  const drawCE = () => { q('#sCE').innerHTML = `<div style="overflow-x:auto"><table class="cet"><tr><th>Cause</th>${effects.map(e => `<th>${e[0]}</th>`).join('')}</tr>${P.map(x => { const val = x[0] === 'spd' ? rpm / RATED * 100 : v[x[0]], tr = x[8] > 0 ? val >= x[7] : val <= x[7], al = x[8] > 0 ? val >= x[6] : val <= x[6];
      const live = (tr && !byp[x[0]]) || (x[0] === 'lop' && al), cls = (tr ? 'tr ' : al ? 'al ' : '') + (byp[x[0]] ? 'by' : '');
      return `<tr class="${cls}"><td>${h(x[1])}</td>${effects.map((e, i) => `<td class="x ${e[1](x) && (live && (i !== 2 || x[0] === 'lop')) && (run || tripped || i === 2) ? 'on' : ''}">${e[1](x) ? (i === 3 && al && !tr ? 'A' : 'X') : ''}</td>`).join('')}</tr>` }).join('')}</table></div><div class="tsmall" style="font-size:10.5px">X = this cause does this effect (red when active) · A = alarm only · BYP = bypassed</div>` };
  let bucket = -1, alarmed = {}; const rotor = svg.querySelector('#rotor'), casing = svg.querySelector('#casingP'), ko = svg.querySelector('#koLiq'), brgs = svg.querySelectorAll('.brgR');
  const lerp = (a, b, k) => Math.round(a + (b - a) * k), heat = k => { k = Math.max(0, Math.min(1, k)); return k < .5 ? `rgb(${lerp(10, 120, k * 2)},${lerp(20, 90, k * 2)},${lerp(40, 20, k * 2)})` : `rgb(${lerp(120, 200, (k - .5) * 2)},${lerp(90, 30, (k - .5) * 2)},${lerp(20, 20, 0)})` };
  const q = s => $q(s, B), L = t => { const d = new Date(); log.unshift(`${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}  ${t}`); q('#sLog').textContent = log.slice(0, 8).join('\n') };
  B.querySelectorAll('input[data-k]').forEach(i => i.oninput = () => { v[i.dataset.k] = +i.value });
  const trip = why => { if (tripped) return; buzz([300, 120, 300, 120, 600]); tripped = true; run = false; os = false; first = first || why; L('⛔ TRIP — ' + why + ' → trip solenoids de-energised, T&T valve closed, ASV fails open'); svg.classList.add('trip') };
  q('#sStart').onclick = () => { if (tripped) return L('Cannot start: machine tripped — find the cause and reset first.'); if (broken) return L('Cannot start: the machine is damaged — repair needed (tap Repair).'); const bad = P.find(x => !byp[x[0]] && isTr(x)); if (bad && bad[0] !== 'spd') return L('Start blocked — permissive not OK: ' + bad[1]); run = true; L('Start: lube oil OK, seal gas OK, ASV open → ramping up') };
  q('#sOS').onclick = () => { if (!run) return L('Overspeed test needs the machine running (and a permit!).'); os = true; L('Overspeed test: speed raised above the setpoint…') };
  q('#sESD').onclick = () => { if (run) trip('Manual trip (field / DCS push button)') };
  q('#sRst').onclick = () => { const bad = P.find(x => x[0] !== 'spd' && !byp[x[0]] && isTr(x)); if (bad) return L('Reset refused: ' + bad[1] + ' still in trip condition.'); if (rpm > 200) return L('Reset refused: wait until the rotor has stopped.'); tripped = false; first = ''; svg.classList.remove('trip'); L('Reset OK — trip latch cleared. Ready to start.') };
  q('#sNorm').onclick = () => { P.forEach(x => { v[x[0]] = x[5]; B.querySelector(`input[data-k="${x[0]}"]`).value = x[5] }); L('All values set back to normal.') };
  const iv = setInterval(() => {
    let target = run ? v.spd : 0; if (os) target = 116;
    rpm += ((target / 100) * RATED - rpm) * (run ? .05 : .025); if (rpm < 30 && !run) rpm = 0;
    const pct = rpm / RATED * 100;
    if (run && !tripped) {
      if (pct >= 110) { const n = pct > 111 ? 3 : 2; L(`Speed probes over 110 %: ${n} of 3 → 2oo3 met`); trip('Overspeed (OSPS 2oo3) ' + pct.toFixed(1) + ' %') }
      for (const x of P) { if (x[0] === 'spd' || byp[x[0]]) continue; const val = v[x[0]]; if (x[8] > 0 ? val >= x[7] : val <= x[7]) { trip(`${x[1]} ${x[8] > 0 ? 'high-high' : 'low-low'} (${val.toFixed(x[0] === 'axl' ? 2 : 0)} ${x[2]}) — ${SYS[x[9]][0]}`); break } }
    }
    simMin += .05; // 1 sim-minute per 2 s
    for (const k in byp) { const left = byp[k].until - simMin; const el = q('#bt_' + k); if (el) el.textContent = 'BYPASSED · ' + Math.max(0, Math.ceil(left)) + ' min left';
      if (left <= 0) { delete byp[k]; L('⏱ Bypass time expired: ' + P.find(y => y[0] === k)[1] + ' — protection restored automatically'); buzz(120) } }
    P.forEach(x => { if (x[0] === 'spd') return; const el = q('#bt_' + x[0]); if (el && !byp[x[0]]) el.textContent = ''; const w = q('#w_' + x[0]); w && w.classList.toggle('byp', !!byp[x[0]]); const bb = B.querySelector(`[data-bp="${x[0]}"]`); if (bb) bb.textContent = byp[x[0]] ? 'Remove bypass' : 'Bypass…' });
    if (rpm > 300 && !broken) for (const x of P) { if (x[0] === 'spd' || !byp[x[0]] || !isTr(x)) continue;
      const over = Math.abs(v[x[0]] - x[7]) / Math.abs(x[4] - x[3] || 1); dmg[x[0]] = Math.min(100, dmg[x[0]] + 0.2 + over * 3);
      if (dmg[x[0]] > 20 && !alarmed['d' + x[0]]) { alarmed['d' + x[0]] = 1; L('⚠ Running in trip condition with ' + x[1] + ' bypassed — damage building up'); buzz([100, 60, 100]) }
      if (dmg[x[0]] >= 100) { broken = true; run = false; tripped = true; first = first || 'DAMAGE'; svg.classList.add('trip', 'dmg'); buzz([600, 200, 600, 200, 900]); const c = CONS[x[0]];
        L('💥 MACHINE DAMAGED — ' + c[0]); q('#sCons').innerHTML = `<div class="cons"><h4>💥 ${h(c[0])}</h4><p>${h(c[1])}</p><p><b>What went wrong:</b> the trip on <b>${h(x[1])}</b> was bypassed (${h(byp[x[0]].why)}, ${h(byp[x[0]].permit)}) and the value went past its trip point while the machine ran. The compensating measure — the operator tripping by hand — was not taken.</p><p><b>Lesson:</b> a bypass removes protection. While a trip is bypassed, watch that value continuously, keep the time short, and trip manually if it approaches the limit. Never bypass more than one trip on a machine.</p><button class="tbtn pri" id="sRep">Repair (reset simulator)</button></div>`;
        q('#sRep').onclick = () => { broken = false; for (const k in dmg) dmg[k] = 0; for (const k in byp) delete byp[k]; alarmed = {}; svg.classList.remove('dmg'); q('#sCons').innerHTML = ''; L('Machine repaired (simulated). All bypasses removed.') }; break } }
    if (broken) svg.classList.add('dmg');
    const health = 100 - Math.max(...Object.values(dmg)); q('#sH').textContent = Math.round(health) + ' %'; q('#sH').style.color = health < 50 ? '#ff4f6b' : health < 90 ? '#ffb347' : ''; q('#sB').textContent = Object.keys(byp).length;
    P.forEach(x => { const d2 = q('#dm_' + x[0]); if (d2) d2.style.width = dmg[x[0]] + '%' });
    if (Math.round(simMin * 20) % 5 === 0) drawCE();
    asv = tripped || !run ? 100 : Math.max(0, Math.min(100, (80 - pct) * 4));
    // animation speed — changed only in 10 % steps so the phone does not restart animations every tick (no lag)
    const b2 = rpm <= 50 ? 0 : Math.max(1, Math.round(pct / 10));
    if (b2 !== bucket) { bucket = b2; svg.classList.toggle('stop', b2 === 0); const dur = b2 ? Math.max(.08, 0.9 / b2) : 1;
      svg.style.setProperty('--rd', dur.toFixed(3) + 's'); svg.style.setProperty('--sd', (dur / 3).toFixed(3) + 's'); svg.style.setProperty('--fs', Math.max(.2, b2 / 10).toFixed(2)) }
    svg.style.setProperty('--rec', asv > 5 && rpm > 50 ? 1 : 0);
    // realism: vibration shake, axial shift, temperature colour, KO drum liquid
    const vib = v.vib, ax = v.axl, spinning = rpm > 50, shake = spinning ? Math.max(0, vib - 20) / 25 : 0;
    const dx = (spinning ? ax * 9 : 0) + (shake ? (Math.random() - .5) * shake : 0), dy = shake ? (Math.random() - .5) * shake : 0;
    rotor && rotor.setAttribute('transform', `translate(${dx.toFixed(2)} ${dy.toFixed(2)})`);
    casing && (casing.style.fill = heat((v.tdis - 100) / 80)); brgs.forEach(b => b.style.fill = v.lop < 1.2 && spinning ? heat(.9) : vib > 60 && spinning ? heat(.6) : '#2a3b5f');
    if (ko) { const lv = v.ko / 100; ko.setAttribute('x', 12); ko.setAttribute('width', 8); ko.setAttribute('y', 230 - lv * 20); ko.setAttribute('height', lv * 20) }
    // alarms → light buzz once each time a value enters its alarm band
    P.forEach(x => { if (x[0] === 'spd') return; const val = v[x[0]], al = x[8] > 0 ? val >= x[6] : val <= x[6]; if (al && !alarmed[x[0]] && run) buzz(80); alarmed[x[0]] = al });
    const r = svg.querySelector('#rpm'); if (r) r.textContent = Math.round(rpm) + ' rpm';
    q('#sS').textContent = Math.round(rpm) + ' rpm'; q('#sSt').textContent = tripped ? (rpm > 50 ? 'TRIPPED · coasting' : 'TRIPPED') : run ? 'RUNNING' : 'STOPPED'; q('#sSt').style.color = tripped ? '#ff4f6b' : run ? '#5df2a0' : '';
    q('#sA').textContent = Math.round(asv) + ' %';
    P.forEach(x => { const val = x[0] === 'spd' ? (run ? pct : v.spd) : v[x[0]]; q('#o_' + x[0]).textContent = (x[0] === 'axl' ? val.toFixed(2) : Math.round(val)) + ' ' + x[2];
      const al = x[8] > 0 ? val >= x[6] : val <= x[6], tr = x[8] > 0 ? val >= x[7] : val <= x[7]; const w = q('#w_' + x[0]); w.classList.toggle('al', al && !tr); w.classList.toggle('tr', tr) });
  }, 100);
  return () => clearInterval(iv);
}
} catch (err) { window.otErr && otErr('t9: ' + err.message) }
})();
