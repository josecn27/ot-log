/* Control & Safety Toolkit — "Control system" tab for every equipment inside view:
   DCS control loops (Experion CM), SIS / CCS trip logic (FLD / FBD, opens live in the Logic simulator),
   and the Cause & Effect matrix. Generated from compact data so every equipment has the same structure.
   General learning model — the plant's own C&E chart and SRS are the reference. */
(() => {
const T = window.otTools; if (!T) return;
const h = T.h, $q = (s, r = document) => r.querySelector(s);
try {
/* ---------- generators ---------- */
// trip logic for the simulator. causes: {tag, svc, kind:'LT'|'GT'|'DI'|'DIn'(trip when 0), k, vote:'2oo3'|'2oo2'|'1oo1', delay}
function tripLogic(sys, title, desc, causes, outs, ce) {
  const L = sys === 'TRI' ? {ai: 'Input REAL', di: 'Input BOOL', pb: 'Push button', lt: 'LT', gt: 'GT', v: '2oo3 vote (user FB)', and: 'AND', or: 'OR', not: 'NOT', ton: 'TON', ff: 'SR', dout: 'Output BOOL', lamp: 'Output lamp'}
    : {ai: 'AI · analog input', di: 'DI · digital input', pb: 'DI · push button', lt: 'LT gate', gt: 'GT gate', v: '2oo3 voting (≥2)', and: 'AND gate', or: 'OR gate', not: 'Inverter', ton: 'Delayed ON', ff: 'Flip-flop (set dominant)', dout: 'DO · solenoid valve', lamp: 'DO · to DCS (COM)', rst: 'DI · from DCS (COM)'};
  const b = [], w = []; let y = 20, n = 0; const ends = [];
  causes.forEach((c, ci) => {
    const chans = c.vote === '2oo3' ? ['A', 'B', 'C'] : c.vote === '2oo2' ? ['A', 'B'] : [''];
    const outsC = [];
    chans.forEach(ch => {
      const id = 'c' + ci + ch, tag = c.tag + (ch ? ch : '');
      if (c.kind === 'LT' || c.kind === 'GT') { b.push([id, L.ai, 20, y, {tag, svc: c.svc + (ch ? ' ' + ch : ''), qual: c.unit || '', v: c.normal ?? 50}]); b.push([id + 'k', c.kind === 'LT' ? L.lt : L.gt, 190, y, {k: c.k}]); w.push([id, 0, id + 'k', 0]); outsC.push(id + 'k') }
      else if (c.kind === 'DIn') { b.push([id, L.di, 20, y, {tag, svc: c.svc + (ch ? ' ' + ch : ''), qual: c.qual || 'HEALTHY', v: 1}]); b.push([id + 'n', L.not, 190, y, {}]); w.push([id, 0, id + 'n', 0]); outsC.push(id + 'n') }
      else { b.push([id, c.pb ? L.pb : L.di, 20, y, {tag, svc: c.svc + (ch ? ' ' + ch : ''), qual: c.qual || 'ACTIVE', v: 0}]); outsC.push(id) }
      y += c.kind === 'DI' || c.kind === 'DIn' ? 64 : 70; n++;
    });
    let end = outsC[0];
    if (outsC.length === 3) { const id = 'v' + ci; b.push([id, L.v, 320, y - 140, {}]); outsC.forEach((o, i) => w.push([o, 0, id, i])); end = id }
    else if (outsC.length === 2) { const id = 'a' + ci; b.push([id, L.and, 320, y - 100, {n: 2}]); outsC.forEach((o, i) => w.push([o, 0, id, i])); end = id }
    if (c.delay) { const id = 'd' + ci; b.push([id, L.ton, 440, Math.max(20, y - 110), {t: c.delay}]); w.push([end, 0, id, 0]); end = id }
    ends.push(end); y += 10;
  });
  const oy = Math.max(60, y / 2 - 40);
  b.push(['or', L.or, 580, oy, {n: Math.max(2, ends.length)}]); ends.forEach((e, i) => w.push([e, 0, 'or', i]));
  b.push(['rst', L.rst || L.pb, 580, oy + 40 + ends.length * 20, {tag: 'RESET', svc: 'TRIP RESET', qual: 'REQUEST'}]);
  b.push(['ff', L.ff, 720, oy + 10, {}]); w.push(['or', 0, 'ff', 0]); w.push(['rst', 0, 'ff', 1]);
  b.push(['nf', L.not, 850, oy + 10, {}]); w.push(['ff', 0, 'nf', 0]);
  outs.forEach((o, i) => { const id = 'o' + i; b.push([id, o.alarm ? L.lamp : L.dout, 980, oy - 40 + i * 70, {tag: o.tag, svc: o.svc, qual: o.alarm ? 'TRIPPED' : 'ENERGISED'}]); w.push([o.alarm ? 'ff' : 'nf', 0, id, 0]) });
  return {t: title, d: desc, b, w, ce: ce || causes.map(c => [c.label || (c.svc + ' ' + (c.kind === 'LT' ? '< ' + c.k : c.kind === 'GT' ? '> ' + c.k : '')), outs.filter(o => !o.alarm).map(o => o.svc).join(', ') || 'Trip'])};
}
function loopCM(title, desc, pv, spv, hi, op) {
  return {t: title, d: desc, b: [['ai', 'AICHANNEL', 20, 60, {v: 50, tag: pv + '_AI'}], ['da', 'DATAACQ (DACA)', 180, 50, {lo: 0, hi, hitp: hi * .85, lotp: hi * .15}], ['sp', 'NUMERIC', 20, 200, {v: spv, tag: pv + '_SP'}], ['pid', 'PID (PIDA)', 360, 90, {}], ['ao', 'AOCHANNEL', 520, 100, {tag: op}]],
    w: [['ai', 0, 'da', 0], ['da', 0, 'pid', 0], ['sp', 0, 'pid', 1], ['pid', 0, 'ao', 0]], ce: [['PV below SP', 'OP rises'], ['PV above SP', 'OP falls']]};
}
/* ---------- equipment data ---------- */
// loops: [tag, what it controls, how (in plain words), where it runs]
const CT = {
 comp: {loops: [['PIC-101 → SIC', 'Suction (or discharge) pressure', 'Performance control: the pressure controller sets the turbine speed setpoint; the governor moves the steam valve.', 'CCS'], ['UIC-101', 'Anti-surge', 'Keeps the operating point a margin away from the surge line by opening the ASV (fast open, slow close).', 'CCS'], ['PIC-LO', 'Lube oil header pressure', 'Back-pressure valve holds header pressure; low pressure auto-starts the auxiliary pump.', 'DCS / local'], ['PDIC-SG', 'Seal gas differential pressure', 'Keeps seal gas above process pressure so process gas cannot leak out through the seals.', 'DCS / local']],
  sys: 'TRI', title: 'Compressor machine trip (CCS)', desc: 'Machine protection in the CCS: any cause trips the turbine through the trip solenoids; latched until reset.',
  causes: [{tag: 'VT-1', svc: 'VIBRATION', kind: 'DI', vote: '2oo2', qual: 'DANGER', label: 'Vibration X & Y danger (2oo2)'}, {tag: 'ZT-1', svc: 'AXIAL POSITION', kind: 'DI', vote: '2oo2', qual: 'DANGER', label: 'Axial position A & B danger (2oo2)'}, {tag: 'PT-LO', svc: 'LUBE OIL PRESS', kind: 'LT', k: .8, vote: '2oo3', normal: 2, unit: 'bar', label: 'Lube oil pressure LL (2oo3)'}, {tag: 'LSHH-KO', svc: 'KO DRUM LEVEL', kind: 'DI', vote: '1oo1', qual: 'HIGH HIGH', label: 'KO drum level HH'}, {tag: 'SE', svc: 'SPEED', kind: 'GT', k: 110, vote: '2oo3', normal: 95, unit: '%', label: 'Overspeed (2oo3)'}, {tag: 'HS-ESD', svc: 'MANUAL ESD', kind: 'DI', vote: '1oo1', pb: 1, qual: 'PRESSED', label: 'Manual ESD'}],
  outs: [{tag: 'XY-TT', svc: 'TRIP & THROTTLE VALVE'}, {tag: 'XY-ASV', svc: 'ASV (fail open)'}, {tag: 'XA-101', svc: 'TRIP TO DCS', alarm: 1}],
  effects: ['T&T valve closes', 'ASV opens', 'Governor to min', 'Suction/discharge ESD valves close', 'Aux lube pump start', 'Alarm / first-out to DCS'],
  matrix: [[1, 1, 1, 0, 0, 1], [1, 1, 1, 0, 0, 1], [1, 1, 1, 0, 1, 1], [1, 1, 1, 1, 0, 1], [1, 1, 1, 0, 0, 1], [1, 1, 1, 1, 0, 1]]},
 pref: {loops: [['TIC-OUT → FIC-FG', 'Reformer outlet temperature', 'Cascade: outlet temperature sets the fuel gas flow (or pressure) setpoint to the burners.', 'DCS'], ['FFIC-S/C', 'Steam-to-carbon ratio', 'Steam flow follows feed-gas flow × ratio (≈ 3). Steam leads on increase, gas leads on decrease.', 'DCS'], ['PIC-BOX', 'Box draft', 'ID fan speed / damper keeps the firebox at a slight vacuum.', 'DCS'], ['AIC-O2', 'Flue O₂', 'Trims combustion air / fuel for efficient, safe burning.', 'DCS']],
  sys: 'SM', title: 'Primary reformer trip (SIS / BMS)', desc: 'Low steam/carbon, low fuel pressure, flame failure, ID fan trip or high box pressure trip the reformer: fuel and feed gas close, steam stays on to protect the catalyst.',
  causes: [{tag: 'FFSLL', svc: 'STEAM/CARBON', kind: 'LT', k: 2.5, vote: '2oo3', normal: 3, unit: 'ratio', label: 'Steam/carbon LL (2oo3)'}, {tag: 'PSLL-FG', svc: 'FUEL GAS PRESS', kind: 'LT', k: .5, vote: '2oo3', normal: 2, unit: 'bar', label: 'Fuel gas pressure LL'}, {tag: 'BSL', svc: 'FLAME', kind: 'DIn', vote: '1oo1', qual: 'FLAME ON', delay: 2, label: 'Flame failure (2 s)'}, {tag: 'XS-IDF', svc: 'ID FAN', kind: 'DIn', vote: '1oo1', qual: 'RUNNING', label: 'ID fan stopped'}, {tag: 'PSHH-BOX', svc: 'BOX PRESSURE', kind: 'GT', k: 5, vote: '2oo3', normal: -2, unit: 'mbar', label: 'Box pressure HH'}, {tag: 'HS-ESD', svc: 'MANUAL ESD', kind: 'DI', vote: '1oo1', pb: 1, qual: 'PRESSED', label: 'Manual ESD'}],
  outs: [{tag: 'XY-FG', svc: 'FUEL GAS SSVs'}, {tag: 'XY-NG', svc: 'FEED GAS VALVE'}, {tag: 'XA-REF', svc: 'REFORMER TRIP', alarm: 1}],
  effects: ['Fuel gas SSVs close', 'Feed gas valve closes', 'Steam kept on', 'Purge gas to flare', 'Alarm / first-out'], matrix: [[1, 1, 1, 1, 1], [1, 1, 1, 1, 1], [1, 1, 1, 0, 1], [1, 1, 1, 1, 1], [1, 1, 1, 1, 1], [1, 1, 1, 1, 1]]},
 sref: {loops: [['FFIC-AIR', 'Process air / gas ratio', 'Air flow follows process gas flow to give H₂ : N₂ = 3 : 1 in syngas.', 'DCS'], ['TI-OUT', 'Outlet temperature', 'Indication; set by air ratio.', 'DCS']],
  sys: 'SM', title: 'Secondary reformer air isolation (SIS)', desc: 'Air compressor trip, low process gas flow or high outlet temperature close the air valves at once (prevents back-flow of hot gas into the air line).',
  causes: [{tag: 'XS-AC', svc: 'AIR COMPRESSOR', kind: 'DIn', vote: '1oo1', qual: 'RUNNING', label: 'Air compressor trip'}, {tag: 'FSLL-PG', svc: 'PROCESS GAS FLOW', kind: 'LT', k: 30, vote: '2oo3', normal: 80, unit: '%', label: 'Process gas flow LL'}, {tag: 'TSHH-OUT', svc: 'OUTLET TEMP', kind: 'GT', k: 1050, vote: '2oo3', normal: 980, unit: '°C', label: 'Outlet temperature HH'}],
  outs: [{tag: 'XY-AIR1', svc: 'AIR SHUT-OFF VALVE 1'}, {tag: 'XY-AIR2', svc: 'AIR SHUT-OFF VALVE 2'}, {tag: 'XA-SR', svc: 'AIR ISOLATED', alarm: 1}],
  effects: ['Air valves close', 'Steam purge to air line', 'Alarm'], matrix: [[1, 1, 1], [1, 1, 1], [1, 0, 1]]},
 conv: {loops: [['TIC-B1/B2/B3', 'Bed inlet temperatures', 'Quench / bypass valves mix cooler gas to hold each bed in its best range.', 'DCS'], ['PIC-LOOP', 'Loop pressure', 'Purge rate and refrigeration hold loop pressure.', 'DCS']],
  sys: 'SM', title: 'Synthesis loop trip (SIS)', desc: 'Syngas compressor trip or high loop pressure isolate the converter and open the vent to flare.',
  causes: [{tag: 'XS-SGC', svc: 'SYNGAS COMP', kind: 'DIn', vote: '1oo1', qual: 'RUNNING', label: 'Syngas compressor trip'}, {tag: 'PSHH-LOOP', svc: 'LOOP PRESSURE', kind: 'GT', k: 210, vote: '2oo3', normal: 180, unit: 'bar', label: 'Loop pressure HH'}, {tag: 'TSHH-B1', svc: 'BED 1 TEMP', kind: 'GT', k: 540, vote: '2oo3', normal: 480, unit: '°C', label: 'Bed temperature HH'}],
  outs: [{tag: 'XY-CONV-IN', svc: 'CONVERTER INLET VALVE'}, {tag: 'XY-VENT', svc: 'VENT TO FLARE (opens)'}, {tag: 'XA-LOOP', svc: 'LOOP TRIP', alarm: 1}], effects: ['Converter isolated', 'Vent to flare', 'Alarm'], matrix: [[1, 1, 1], [1, 1, 1], [1, 0, 1]]},
 bed: {loops: [['TIC-IN', 'Bed inlet temperature', 'Bypass around a heater/exchanger holds the inlet temperature.', 'DCS']],
  sys: 'SM', title: 'Methanator high temperature trip (SIS)', desc: 'CO₂ slip makes the methanator overheat; 2oo3 bed temperature HH isolates it.',
  causes: [{tag: 'TSHH-M', svc: 'METHANATOR BED TEMP', kind: 'GT', k: 400, vote: '2oo3', normal: 320, unit: '°C', label: 'Bed temperature HH (2oo3)'}, {tag: 'HS-ESD', svc: 'MANUAL ESD', kind: 'DI', vote: '1oo1', pb: 1, qual: 'PRESSED', label: 'Manual ESD'}],
  outs: [{tag: 'XY-MI', svc: 'METHANATOR INLET'}, {tag: 'XY-MV', svc: 'FRONT-END VENT (opens)'}, {tag: 'XA-M', svc: 'METHANATOR TRIP', alarm: 1}], effects: ['Inlet closes', 'Front-end vent opens', 'Alarm'], matrix: [[1, 1, 1], [1, 1, 1]]},
 ureac: {loops: [['FFIC-NC', 'N/C ratio', 'NH₃ pump speed follows CO₂ flow to hold N/C ≈ 3.', 'DCS'], ['PIC-SYN', 'Synthesis pressure', 'HP loop pressure via scrubber/inerts vent.', 'DCS'], ['TI-R', 'Reactor temperature profile', 'Indication of conversion.', 'DCS']],
  sys: 'SM', title: 'Urea synthesis trip (SIS)', desc: 'CO₂ compressor or NH₃ pump trip, or synthesis pressure HH, block in the HP loop.',
  causes: [{tag: 'XS-CO2C', svc: 'CO2 COMPRESSOR', kind: 'DIn', vote: '1oo1', qual: 'RUNNING', label: 'CO₂ compressor trip'}, {tag: 'XS-NH3P', svc: 'HP NH3 PUMP', kind: 'DIn', vote: '1oo1', qual: 'RUNNING', label: 'HP NH₃ pump trip'}, {tag: 'PSHH-SYN', svc: 'SYNTHESIS PRESS', kind: 'GT', k: 160, vote: '2oo3', normal: 140, unit: 'bar', label: 'Synthesis pressure HH'}],
  outs: [{tag: 'XY-CO2', svc: 'CO2 FEED VALVE'}, {tag: 'XY-NH3', svc: 'NH3 FEED VALVE'}, {tag: 'XA-SYN', svc: 'SYNTHESIS TRIP', alarm: 1}], effects: ['CO₂ feed closes', 'NH₃ feed closes', 'HP loop blocked in', 'Alarm'], matrix: [[1, 1, 1, 1], [1, 1, 1, 1], [1, 1, 1, 1]]},
 strip: {loops: [['LIC-S', 'Stripper bottom level', 'Level valve to the LP section; too low lets HP gas blow through.', 'DCS'], ['PIC-STM', 'Steam pressure', 'Sets the stripping efficiency.', 'DCS']],
  sys: 'SM', title: 'Stripper low-low level (SIS)', desc: 'Low-low level closes the outlet so 140 bar gas cannot blow into the 4 bar section.',
  causes: [{tag: 'LSLL-S', svc: 'STRIPPER LEVEL', kind: 'LT', k: 10, vote: '2oo3', normal: 50, unit: '%', label: 'Level LL (2oo3)'}], outs: [{tag: 'XY-LV', svc: 'OUTLET SHUT-OFF'}, {tag: 'XA-S', svc: 'LEVEL LL', alarm: 1}], effects: ['Outlet shut-off closes', 'Alarm'], matrix: [[1, 1]]},
 abs: {loops: [['LIC-A', 'Absorber bottom level', 'Rich-solvent level valve (often via a hydraulic turbine).', 'DCS'], ['FIC-SOL', 'Lean solvent flow', 'Enough solvent to absorb the CO₂.', 'DCS'], ['PDI-A', 'Column ΔP', 'Foaming indicator.', 'DCS']],
  sys: 'SM', title: 'Absorber low-low level (SIS)', desc: 'Low-low level closes the rich-solvent outlet to stop HP gas blowing into the regenerator.',
  causes: [{tag: 'LSLL-A', svc: 'ABSORBER LEVEL', kind: 'LT', k: 10, vote: '2oo3', normal: 50, unit: '%', label: 'Level LL (2oo3)'}], outs: [{tag: 'XY-RS', svc: 'RICH SOLVENT SHUT-OFF'}, {tag: 'XA-A', svc: 'LEVEL LL', alarm: 1}], effects: ['Rich solvent shut-off closes', 'Alarm'], matrix: [[1, 1]]},
 drum: {loops: [['LIC-D (3-element)', 'Drum level', 'Level controller output + steam flow (feed-forward) set the feed-water flow controller.', 'DCS'], ['PIC-D', 'Drum pressure', 'Indication / firing.', 'DCS']],
  sys: 'SM', title: 'Drum level LL / HH (SIS)', desc: '2oo3 level LL trips the boiler/HRSG firing; HH protects turbines from water.',
  causes: [{tag: 'LT-D', svc: 'DRUM LEVEL LL', kind: 'LT', k: 15, vote: '2oo3', normal: 50, unit: '%', label: 'Level LL (2oo3)'}, {tag: 'LT-D', svc: 'DRUM LEVEL HH', kind: 'GT', k: 85, vote: '2oo3', normal: 50, unit: '%', label: 'Level HH (2oo3)'}],
  outs: [{tag: 'XY-DB', svc: 'DUCT BURNER FUEL'}, {tag: 'XA-D', svc: 'DRUM LEVEL TRIP', alarm: 1}], effects: ['Firing / duct burner trip', 'Turbine protection (HH)', 'Alarm'], matrix: [[1, 0, 1], [0, 1, 1]]},
 pump: {loops: [['FIC-MIN', 'Minimum flow', 'Recycle valve keeps flow above the pump minimum.', 'DCS'], ['DEVCTL', 'Start / stop', 'Start command with permissives; run feedback; auto-changeover to standby.', 'DCS']],
  sys: 'SM', title: 'Pump protection (SIS)', desc: 'Low-low suction level or high-high seal leak stop the pump.',
  causes: [{tag: 'LSLL-SUC', svc: 'SUCTION LEVEL', kind: 'LT', k: 10, vote: '2oo3', normal: 50, unit: '%', label: 'Suction level LL'}, {tag: 'LSHH-SP', svc: 'SEAL POT', kind: 'DI', vote: '1oo1', qual: 'HIGH HIGH', label: 'Seal pot level HH'}],
  outs: [{tag: 'P-101', svc: 'PUMP STOP (MCC)'}, {tag: 'XA-P', svc: 'PUMP TRIP', alarm: 1}], effects: ['Pump stops (MCC)', 'Standby blocked', 'Alarm'], matrix: [[1, 1, 1], [1, 0, 1]]},
 ct: {loops: [['LIC-BASIN', 'Basin level', 'Make-up water valve.', 'DCS'], ['TIC-CWS', 'Cold water temperature', 'Number / speed of fans.', 'DCS / local']],
  sys: 'SM', title: 'Cooling tower fan protection', desc: 'High vibration stops a fan; low-low basin level stops the CW pumps.',
  causes: [{tag: 'VSHH-F', svc: 'FAN VIBRATION', kind: 'DI', vote: '1oo1', qual: 'HIGH HIGH', label: 'Fan vibration HH'}, {tag: 'LSLL-B', svc: 'BASIN LEVEL', kind: 'LT', k: 15, vote: '2oo3', normal: 60, unit: '%', label: 'Basin level LL'}],
  outs: [{tag: 'F-101', svc: 'FAN STOP'}, {tag: 'XA-CT', svc: 'CT TRIP', alarm: 1}], effects: ['Fan stops', 'CW pumps stop (LL)', 'Alarm'], matrix: [[1, 0, 1], [0, 1, 1]]},
 prill: {loops: [['SIC-BKT', 'Bucket speed', 'Sets prill size.', 'DCS'], ['TIC-MELT', 'Melt temperature', 'Steam tracing / heater.', 'DCS']],
  sys: 'SM', title: 'Prilling melt divert', desc: 'Prilling bucket stop or melt temperature LL divert the melt to a dissolving tank so it does not freeze.',
  causes: [{tag: 'XS-BKT', svc: 'BUCKET MOTOR', kind: 'DIn', vote: '1oo1', qual: 'RUNNING', label: 'Bucket stopped'}, {tag: 'TSLL-M', svc: 'MELT TEMP', kind: 'LT', k: 133, vote: '2oo3', normal: 138, unit: '°C', label: 'Melt temperature LL'}],
  outs: [{tag: 'XY-DIV', svc: 'MELT DIVERT VALVE'}, {tag: 'XA-PR', svc: 'MELT DIVERTED', alarm: 1}], effects: ['Melt diverted', 'Alarm'], matrix: [[1, 1], [1, 1]]}
};
CT.sref.outs = CT.sref.outs; // keep
const cssT = document.createElement('style');
cssT.textContent = `.ctm{width:100%;border-collapse:collapse;font-size:12px;margin-top:6px}.ctm th,.ctm td{border:1px solid #2f3a52;padding:5px;text-align:center}.ctm th{background:#0e1830;font-weight:500}.ctm td:first-child,.ctm th:first-child{text-align:left}.ctm td.x{color:#ff8f9a;font-weight:700}
.ctl h4{margin:14px 0 6px;font-size:14px;color:#cfd8ea}.ctl .lp{background:#0e1830;border:1px solid #1d2d52;border-radius:10px;padding:10px;margin-bottom:6px}.ctl .lp b{display:block}.ctl .lp small{color:#8fa3c6}`;
document.head.appendChild(cssT);

window.otCtl = (B, id) => {
  const c = CT[id]; if (!c) { B.innerHTML = '<p class="tsmall">Control data for this equipment is coming.</p>'; return }
  const logic = tripLogic(c.sys, c.title, c.desc, c.causes, c.outs, c.causes.map(x => [x.label || x.svc, c.effects[0]]));
  B.innerHTML = `<div class="ctl">
   <h4>DCS / control loops</h4>${c.loops.map(l => `<div class="lp"><b>${h(l[0])} · ${h(l[1])}</b><small>${h(l[3])}</small><div class="stx" style="font-size:13.5px;margin-top:4px">${h(l[2])}</div></div>`).join('')}
   <button class="tbtn" id="ctLoop">▶ Open the main loop as an Experion CM</button>
   <h4>${c.sys === 'TRI' ? 'CCS trip logic (TriStation FBD)' : 'SIS trip logic (Safety Builder FLD)'}</h4><p class="tsmall">${h(c.desc)}</p>
   <button class="tbtn pri" id="ctTrip">▶ Open the trip logic in the simulator</button>${c.sys === 'TRI' ? '' : ' <button class="tbtn" id="ctFsc">Open as FSC</button>'}
   <h4>Cause & Effect</h4><div style="overflow-x:auto"><table class="ctm"><tr><th>Cause</th>${c.effects.map(e => `<th>${h(e)}</th>`).join('')}</tr>${c.causes.map((x, i) => `<tr><td>${h(x.label || x.svc)}</td>${c.effects.map((e, j) => `<td class="${c.matrix[i] && c.matrix[i][j] ? 'x' : ''}">${c.matrix[i] && c.matrix[i][j] ? 'X' : ''}</td>`).join('')}</tr>`).join('')}</table></div>
   <p class="pdisc">Typical learning C&E. Your plant's Cause & Effect chart / SRS defines the real trips, voting and set points.</p></div>`;
  $q('#ctTrip', B).onclick = () => window.otSimOpen && otSimOpen(c.sys, logic);
  const f = $q('#ctFsc', B); if (f) f.onclick = () => window.otSimOpen && otSimOpen('FSC', logic);
  $q('#ctLoop', B).onclick = () => window.otSimOpen && otSimOpen('EXP', loopCM(c.loops[0][0] + ' · ' + c.loops[0][1], c.loops[0][2], c.loops[0][0].split(' ')[0].replace(/[^A-Z0-9-]/g, ''), 60, 100, 'OUT'));
};
window.otCtlData = CT; window.otTripLogic = tripLogic;
} catch (err) { window.otErr && otErr('t12: ' + err.message) }
})();
