/* Control & Safety Toolkit — Work tools: troubleshooting wizards, calculators, open forces & bypasses. */
(() => {
const T = window.otTools; if (!T) return;
const AN = window.Android, O = () => window.OT || {}, h = T.h, $q = (s, r = document) => r.querySelector(s);
const KB = () => { window.KB = window.KB || {}; return window.KB }, saveKB = () => { try { T.saveKB() } catch (e) { try { O().saveLocal() } catch (er) {} } };
const toast = m => { try { O().toast(m) } catch (e) {} };
try {
const css = document.createElement('style');
css.textContent = `
.wz-q{font-size:17px;font-weight:500;margin:6px 0 10px}.wz-why{color:#98a1aa;font-size:13.5px;margin-bottom:10px}
.wz-a{display:block;width:100%;text-align:left;background:#262b30;border:1px solid #2f353b;color:#e6e8ea;border-radius:12px;padding:12px;margin-bottom:8px;font:15px system-ui}
.wz-res{background:#1f2a22;border:1px solid #2e6b45;border-radius:14px;padding:12px;margin-top:8px}.wz-res.bad{background:#2a1c1f;border-color:#7a2e3a}
.wz-res ol{margin:6px 0 0 18px;padding:0}.wz-res li{margin:4px 0}.wz-path{font-size:12px;color:#98a1aa;margin-bottom:6px}
.cl-g{display:grid;grid-template-columns:1fr 1fr;gap:8px}.cl-g label{font-size:12.5px;color:#98a1aa}.cl-g input,.cl-g select{width:100%;box-sizing:border-box;background:#1d2125;border:1px solid #3a4148;color:#e6e8ea;border-radius:10px;padding:9px;font:15px system-ui;margin-top:3px}
.cl-out{font-size:20px;font-weight:600;margin-top:8px}.cl-out small{display:block;font-size:12.5px;color:#98a1aa;font-weight:400}
.fo-it{background:#262b30;border:1px solid #2f353b;border-left:4px solid #ff4f6b;border-radius:12px;padding:10px 12px;margin-bottom:8px}.fo-it.done{border-left-color:#2e8b57;opacity:.65}
.fo-it b{font-size:15px}.fo-it .tsmall{margin-top:2px}.fo-over{color:#ff7b8a;font-weight:600}`;
document.head.appendChild(css);

/* ================= wizards ================= */
// node: {q, why?, a:[[label, nextId]]} or result {r:[steps], cause, bad?}
const WZ = {
 val: {t: 'DCS value missing / bad / frozen', n: {
  s: {q: 'What does the DCS show?', a: [['BAD / ????? / magenta (bad PV)', 'bad'], ['A value, but it is wrong or stuck', 'wrong'], ['Value at 0 % or below range', 'low'], ['Value at 100 % or above range', 'high']]},
  bad: {q: 'Is only this one point bad, or several points on the same card?', why: 'Several points together = card, power or communication. One point = loop or transmitter.', a: [['Only this point', 'one'], ['Several points on the same IO card', 'card'], ['A whole controller / many cards', 'ctl']]},
  card: {r: ['Check the IO module status in the System Status display / Control Builder (red / yellow?)', 'Check the IOTA power LEDs and the module fuse', 'Check the IOLink cable to the controller and the redundant partner', 'If the module is failed: follow the card replacement checklist (permit, MOS if it carries trips, like-for-like, online replace if redundant)'], cause: 'IO card, IOTA power or IO link'},
  ctl: {r: ['Check controller state in System Status (RUN / BACKUP / FAIL)', 'Check FTE LAN A / B and the CF9 control firewall LEDs', 'Inform the panel and your senior immediately — many points affected', 'Do not reset or reboot anything without approval'], cause: 'Controller or network problem', bad: true},
  one: {q: 'Measure the loop current at the marshalling / transmitter (mA clamp or in series). What do you read?', a: [['0 mA', 'zero'], ['Below 3.6 mA', 'under'], ['4–20 mA, normal looking', 'okma'], ['Above 21 mA', 'over']]},
  zero: {r: ['Open loop: check fuse on the IOTA / marshalling terminal', 'Check the wiring: JB terminals, marshalling, loose or corroded screws', 'Check 24 V loop power at the transmitter terminals', 'If Ex i: check the IS barrier / isolator (LED, fuse)', 'Fix, then confirm the value comes back, inform the operator'], cause: 'Open circuit or no loop power'},
  under: {r: ['Transmitter reports a failure (NAMUR low) or is losing power', 'Connect HART: read the diagnostics / error codes', 'Check the supply voltage at the transmitter under load (enough for 250 Ω + cable?)', 'Replace the transmitter if it reports an internal fault'], cause: 'Transmitter fault or low supply voltage'},
  over: {r: ['Transmitter fault high (NAMUR) or short circuit', 'HART diagnostics; check for water in the housing / short between wires', 'Check the range: process may truly be above range'], cause: 'Short circuit, transmitter fault high, or over-range'},
  okma: {r: ['Signal is fine in the field: the problem is in the DCS configuration or channel', 'Compare mA with what the DCS shows (AI channel value): mismatch = channel / calibration', 'Check PVSTS, PVSOURCE (not on MAN), and the range PVEUHI / PVEULO', 'Check that the point is not forced / inhibited'], cause: 'DCS channel or configuration'},
  wrong: {q: 'Is the reading stuck (does not move at all) or moving but wrong?', a: [['Stuck', 'stuck'], ['Moving, but offset / wrong', 'offset']]},
  stuck: {r: ['Check PVSOURCE = AUTO (not MAN / SUB) and the point is not forced', 'Check impulse lines: blocked, frozen, valve closed on the manifold', 'For DP flow: equalising valve open? Check the 3/5-valve manifold positions', 'For radar / GWR level: check for build-up, echo curve with HART / the device tool'], cause: 'Point on manual / forced, or blocked impulse line'},
  offset: {r: ['Compare with a local gauge or a second transmitter', 'HART: check range, zero, damping, units', 'Impulse lines: leaks, gas in liquid lines (or liquid in gas lines), unequal fill in wet legs', 'Calibrate (as-found / as-left) with permit; inform the panel before isolating'], cause: 'Calibration, impulse line or wrong range'},
  low: {q: 'Is the process really at 0 (machine stopped / no flow)?', a: [['Yes, process stopped', 'real'], ['No, process is running', 'zero']]},
  high: {q: 'Is the process really that high (check local gauge)?', a: [['Yes', 'real'], ['No', 'over']]},
  real: {r: ['The value is probably correct — confirm with the operator and a local indication', 'No action on the instrument'], cause: 'Real process condition'}}},
 valve: {t: 'Control valve not moving', n: {
  s: {q: 'Does the DCS output (OP) change when the operator moves it (in MAN)?', a: [['Yes, OP changes', 'op'], ['No, OP does not change', 'dcs']]},
  dcs: {r: ['Check the mode: CAS / AUTO from a cascade, or OP limits OPHILM / OPLOLM', 'Check the point is not on a interlock / override (signal selector, SIS permissive)', 'Check the AO channel status'], cause: 'DCS mode, limits or interlock'},
  op: {q: 'Is there current at the positioner (4–20 mA) matching the OP?', a: [['Yes', 'ma'], ['No / 0 mA', 'nma']]},
  nma: {r: ['Check AO channel, fuse, wiring, JB, marshalling', 'With HART: positioner gets power?', 'Repair and stroke-test with the operator'], cause: 'AO loop open'},
  ma: {q: 'Is instrument air pressure at the positioner normal (check the regulator gauge)?', a: [['Yes', 'air'], ['No / low', 'nair']]},
  nair: {r: ['Check the air supply valve, filter-regulator (drain water), air header pressure', 'Check tubing for leaks'], cause: 'No instrument air'},
  air: {q: 'Is there a solenoid valve (SOV) on the actuator from the SIS?', a: [['Yes', 'sov'], ['No', 'pos']]},
  sov: {r: ['If the SIS has tripped the SOV, the valve goes to its fail position whatever the positioner does', 'Check the SIS trip status / C&E; the SOV must be energised (healthy)', 'Do not force the SOV without permit and approval'], cause: 'SIS solenoid de-energised (trip)', bad: true},
  pos: {r: ['Positioner: check its display / HART diagnostics (travel deviation, calibration)', 'Run the positioner auto-calibration only with operator agreement (valve will stroke!)', 'Mechanical: stuck stem, gland too tight, linkage / feedback arm loose', 'Actuator diaphragm leak: listen for air leaking'], cause: 'Positioner or mechanical problem'}}},
 motor: {t: 'Motor does not start from DCS', n: {
  s: {q: 'Does the DCS show a start permissive / interlock OK?', a: [['Permissive missing', 'perm'], ['Permissive OK, command given', 'cmd']]},
  perm: {r: ['Open the DEVCTL / motor faceplate: which permissive is missing (interlock, SIS, MCC ready, local/remote)?', 'MCC in LOCAL? Must be REMOTE for DCS start', 'SIS trip latched? Needs reset after the cause is healthy', 'Check the C&E for this motor'], cause: 'Start permissive not met'},
  cmd: {q: 'Does the DO card / interposing relay switch when start is given?', why: 'Look at the DO channel LED and the interposing relay LED.', a: [['No', 'do'], ['Yes, relay switches', 'rel']]},
  do: {r: ['Check DO channel status and fuse', 'Check output configuration (pulse length too short? command disagree?)', 'Wet contact: is the 24 V present on the card output?'], cause: 'DO channel'},
  rel: {q: 'Does the MCC contactor pull in?', a: [['No', 'mcc'], ['Yes, but motor trips / no run feedback', 'fb']]},
  mcc: {r: ['Dry contact: measure across the relay contact going to the MCC — voltage there = MCC side OK, the contact is not closing', 'Check the wiring between marshalling and MCC', 'MCC: control fuse, overload relay tripped, earth fault, test/service position — call the electrical team'], cause: 'Wiring or MCC side'},
  fb: {r: ['Run feedback (auxiliary contact) not reaching the DCS → DEVCTL "command disagree" stops it', 'Check the feedback DI channel and wiring', 'If the motor really tripped: electrical protection (overload, earth fault) — electrical team'], cause: 'Run feedback or electrical protection'}}},
 reset: {t: 'SIS trip will not reset', n: {
  s: {q: 'Are all trip causes back to normal (check C&E / first-out)?', a: [['No, a cause is still active', 'act'], ['Yes, all healthy', 'ok']]},
  act: {r: ['The trip is latched with a set-dominant flip-flop: reset only works when every cause is healthy', 'Find the active cause on the first-out / SOE', 'If an instrument is faulty, MOS / bypass only with permit, JSA and approval'], cause: 'A trip cause is still active', bad: true},
  ok: {q: 'Is there a diagnostic fault in the controller (Safety Builder diagnostics / FSC system info)?', a: [['Yes', 'diag'], ['No', 'rst']]},
  diag: {r: ['Note the fault (photo), repair the cause (card, wiring)', 'Fault reset with the key switch / command', 'Then trip reset from the DCS'], cause: 'Controller diagnostic fault'},
  rst: {r: ['Check the reset signal reaches the SIS (COM point / DI from the DCS) — Point Viewer', 'Some resets need the field reset push button too', 'Check reset is not blocked by a timer (minimum time after trip)'], cause: 'Reset signal path'}}},
 bently: {t: 'Bently alarm / channel Not OK', n: {
  s: {q: 'What do you see on the 3500 rack?', a: [['Not OK LED on a channel', 'nok'], ['Alert / Danger on a channel', 'al']]},
  nok: {r: ['Not OK = probe / cable / proximitor problem, not machine vibration', 'Measure gap voltage at the monitor input (typical −7 to −11 V ⚠ check your rack config)', 'Check the proximitor connections, cable, earthing', 'Channel trip is suppressed while Not OK — inform the panel'], cause: 'Transducer fault'},
  al: {q: 'Do both X and Y probes (or other channels) show high vibration?', a: [['Yes', 'real'], ['Only one probe', 'one']]},
  real: {r: ['Probably real vibration — inform the panel and mechanical engineer', 'Compare with System 1 trends / spectrum', 'After the machine is healthy, rack reset to clear the latched alarms'], cause: 'Real vibration', bad: true},
  one: {r: ['Check that probe: gap voltage, cable, connector', 'Electrical runout / scratches on the shaft can give one high probe', 'Discuss with the mechanical / condition-monitoring engineer'], cause: 'Single probe issue'}}}};
function openWiz(id) {
  if (!id) { const p = T.page('Troubleshooting wizards', `<p class="tsmall">Answer the questions; each step tells you what to check and why. ⚠ General guidance — your site procedures and permit rules come first.</p>${Object.entries(WZ).map(([k, w]) => `<button class="cs-row" data-wz="${k}" style="--c:#ffb347"><span><b>${h(w.t)}</b></span><span class="ch">›</span></button>`).join('')}`);
    p.onclick = e => { const b = e.target.closest('[data-wz]'); if (b) openWiz(b.dataset.wz) }; return }
  const W = WZ[id], path = []; let cur = 's';
  const p = T.page(W.t, `<div id="wzB"></div>`);
  const draw = () => { const n = W.n[cur];
    $q('#wzB', p).innerHTML = `<div class="wz-path">${path.map(x => h(x)).join(' → ') || 'Start'}</div>` + (n.r ? `<div class="wz-res ${n.bad ? 'bad' : ''}"><b>Likely: ${h(n.cause)}</b><ol>${n.r.map(x => `<li>${h(x)}</li>`).join('')}</ol></div><div class="cs-chips" style="margin-top:10px"><button class="tbtn" id="wzBack">‹ Step back</button><button class="tbtn" id="wzAgain">Start again</button><button class="tbtn pri" id="wzNote">Save to diary</button></div>`
      : `<div class="wz-q">${h(n.q)}</div>${n.why ? `<div class="wz-why">${h(n.why)}</div>` : ''}${n.a.map((a, i) => `<button class="wz-a" data-a="${i}">${h(a[0])}</button>`).join('')}${path.length ? '<button class="tbtn" id="wzBack">‹ Step back</button>' : ''}`) };
  const hist = [];
  p.addEventListener('click', e => { const a = e.target.closest('[data-a]'); const n = W.n[cur];
    if (a) { const [l, nx] = n.a[+a.dataset.a]; hist.push(cur); path.push(l); cur = nx; draw(); return }
    if (e.target.id === 'wzBack' && hist.length) { cur = hist.pop(); path.pop(); draw() }
    if (e.target.id === 'wzAgain') { cur = 's'; path.length = 0; hist.length = 0; draw() }
    if (e.target.id === 'wzNote') { try { window.otDiaryAdd(W.t + ': ' + path.join(' → ') + ' → likely ' + W.n[cur].cause); toast('Saved to diary') } catch (er) { toast('Could not save') } } });
  draw();
}
window.otWiz = openWiz;

/* ================= calculators ================= */
// thermocouple reference tables (°C → mV), cold junction 0 °C; values from IEC 60584 at 100 °C steps (⚠ interpolated between)
const TC = {K: [[-200, -5.891], [-100, -3.554], [0, 0], [100, 4.096], [200, 8.138], [300, 12.209], [400, 16.397], [500, 20.644], [600, 24.905], [700, 29.129], [800, 33.275], [900, 37.326], [1000, 41.276], [1100, 45.119], [1200, 48.838], [1300, 52.410]],
            J: [[-200, -7.890], [-100, -4.633], [0, 0], [100, 5.269], [200, 10.779], [300, 16.327], [400, 21.848], [500, 27.393], [600, 33.102], [700, 39.132], [800, 45.494], [900, 51.877], [1000, 57.953], [1100, 63.792], [1200, 69.553]],
            T: [[-200, -5.603], [-100, -3.379], [0, 0], [100, 4.279], [200, 9.288], [300, 14.862], [400, 20.872]],
            E: [[-200, -8.825], [-100, -5.237], [0, 0], [100, 6.319], [200, 13.421], [300, 21.036], [400, 28.946], [500, 36.999], [600, 45.093], [700, 53.112], [800, 61.017], [900, 68.787], [1000, 76.373]]};
const lerp = (tab, x, a, b) => { for (let i = 1; i < tab.length; i++) { const p = tab[i - 1], q = tab[i]; if (x <= q[a] || i === tab.length - 1) return p[b] + (x - p[a]) * (q[b] - p[b]) / (q[a] - p[a]) } };
const rtd = t => { const A = 3.9083e-3, B = -5.775e-7, C = t < 0 ? -4.183e-12 : 0; return 100 * (1 + A * t + B * t * t + C * (t - 100) * t * t * t) };
const rtdInv = r => { let t = (r / 100 - 1) / 3.9083e-3; for (let i = 0; i < 20; i++) { const d = (rtd(t + .01) - rtd(t)) / .01; t -= (rtd(t) - r) / d } return t };
const PU = {bar: 1, kPa: .01, MPa: 10, psi: 0.0689476, 'kg/cm²': 0.980665, mbar: .001, mmH2O: 9.80665e-5, inH2O: 0.00249089, mmHg: 0.00133322, atm: 1.01325};
function openCalc() {
  const f = (id, l, v, t = 'number') => `<label>${l}<input id="${id}" type="${t}" value="${v}" step="any"></label>`;
  const sel = (id, l, opts, v) => `<label>${l}<select id="${id}">${opts.map(o => `<option ${o === v ? 'selected' : ''}>${o}</option>`).join('')}</select></label>`;
  const p = T.page('Calculators', `<p class="tsmall">Change any value — results update at once.</p>
   <div class="cs-card"><b>mA ↔ % ↔ engineering units</b><div class="cl-g" style="margin-top:8px">${f('mA', 'Current (mA)', 12)}${f('pc', 'Percent (%)', 50)}${f('lo', 'Range low (LRV)', 0)}${f('hi', 'Range high (URV)', 100)}${f('eu', 'Value (EU)', 50)}${sel('sq', 'Square root (DP flow)', ['No', 'Yes'], 'No')}</div><div class="cl-out" id="o1"></div></div>
   <div class="cs-card"><b>DP flow (orifice / venturi)</b><div class="cl-g" style="margin-top:8px">${f('dpm', 'DP at max flow', 250)}${f('qm', 'Max flow', 100)}${f('dp', 'Measured DP', 62.5)}${f('q', 'Flow', 50)}</div><div class="cl-out" id="o2"></div><div class="tsmall">Q = Qmax × √(DP / DPmax). Below ~5 % flow the DP is tiny — low-flow cut-off is normal.</div></div>
   <div class="cs-card"><b>Thermocouple (cold junction 0 °C)</b><div class="cl-g" style="margin-top:8px">${sel('tct', 'Type', Object.keys(TC), 'K')}${f('tcc', 'Temperature (°C)', 400)}${f('tcm', 'mV', 16.397)}${f('tcj', 'Cold junction (°C)', 25)}</div><div class="cl-out" id="o3"></div><div class="tsmall">⚠ Interpolated from IEC 60584 table points (100 °C steps) — good to about ±1 °C; use the full table / calibrator for calibration.</div></div>
   <div class="cs-card"><b>RTD Pt100 (IEC 60751)</b><div class="cl-g" style="margin-top:8px">${f('rt', 'Temperature (°C)', 100)}${f('rr', 'Resistance (Ω)', 138.51)}</div><div class="cl-out" id="o4"></div><div class="tsmall">Callendar–Van Dusen, α = 0.00385. For Pt1000 multiply Ω by 10.</div></div>
   <div class="cs-card"><b>Pressure units</b><div class="cl-g" style="margin-top:8px">${f('pv', 'Value', 1)}${sel('pf', 'From', Object.keys(PU), 'bar')}</div><div id="o5" class="tsmall" style="font-size:14px;color:#e6e8ea;margin-top:8px"></div></div>
   <div class="cs-card"><b>Temperature units</b><div class="cl-g" style="margin-top:8px">${f('tc2', '°C', 25)}${f('tf2', '°F', 77)}</div><div class="cl-out" id="o6"></div></div>
   <div class="cs-card"><b>Loop voltage check (4–20 mA)</b><div class="cl-g" style="margin-top:8px">${f('vs', 'Supply (V)', 24)}${f('rl', 'Loop resistance incl. 250 Ω HART (Ω)', 250)}${f('vt', 'Transmitter min. (V)', 10.5)}${f('rc', 'Cable (Ω, both cores)', 20)}</div><div class="cl-out" id="o7"></div></div>`);
  const g = id => +$q('#' + id, p).value, set = (id, v, d = 3) => { $q('#' + id, p).value = +(+v).toFixed(d) };
  const upd = src => {
    const lo = g('lo'), hi = g('hi'), sq = $q('#sq', p).value === 'Yes';
    if (src === 'mA') set('pc', (g('mA') - 4) / 16 * 100, 2); if (src === 'eu') { let r = (g('eu') - lo) / (hi - lo); if (sq) r = r * r; set('pc', r * 100, 2) }
    if (src !== 'mA') set('mA', 4 + g('pc') / 100 * 16, 3);
    const pc = g('pc') / 100; if (src !== 'eu') set('eu', lo + (sq ? Math.sqrt(Math.max(0, pc)) : pc) * (hi - lo), 3);
    $q('#o1', p).innerHTML = `${g('mA').toFixed(2)} mA = ${g('pc').toFixed(1)} % ${sq ? 'DP' : ''} = ${g('eu').toFixed(2)} EU<small>${g('mA') < 3.6 ? '⚠ below 3.6 mA: fault (NAMUR NE43)' : g('mA') > 21 ? '⚠ above 21 mA: fault (NAMUR NE43)' : 'Normal live range'}</small>`;
    if (src === 'dp') set('q', g('qm') * Math.sqrt(Math.max(0, g('dp') / g('dpm'))), 3); if (src === 'q') set('dp', g('dpm') * Math.pow(g('q') / g('qm'), 2), 3);
    $q('#o2', p).innerHTML = `${(g('q') / g('qm') * 100).toFixed(1)} % flow ⇔ ${(g('dp') / g('dpm') * 100).toFixed(1)} % DP`;
    const tab = TC[$q('#tct', p).value], cj = lerp(tab, g('tcj'), 0, 1);
    if (src === 'tcc' || src === 'tct' || src === 'tcj' || !src) set('tcm', lerp(tab, g('tcc'), 0, 1) - cj, 3); if (src === 'tcm') set('tcc', lerp(tab, g('tcm') + cj, 1, 0), 1);
    $q('#o3', p).innerHTML = `${g('tcc').toFixed(1)} °C ⇔ ${g('tcm').toFixed(3)} mV<small>measured mV with the cold junction at ${g('tcj')} °C (add ${cj.toFixed(3)} mV for the 0 °C table value)</small>`;
    if (src === 'rt') set('rr', rtd(g('rt')), 3); if (src === 'rr') set('rt', rtdInv(g('rr')), 2);
    $q('#o4', p).innerHTML = `${g('rt').toFixed(2)} °C ⇔ ${g('rr').toFixed(3)} Ω`;
    const bar = g('pv') * PU[$q('#pf', p).value]; $q('#o5', p).innerHTML = Object.keys(PU).map(u => `${u}: <b>${+(bar / PU[u]).toPrecision(5)}</b>`).join(' · ');
    if (src === 'tc2') set('tf2', g('tc2') * 9 / 5 + 32, 2); if (src === 'tf2') set('tc2', (g('tf2') - 32) * 5 / 9, 2); $q('#o6', p).innerHTML = `${g('tc2')} °C = ${g('tf2')} °F = ${(g('tc2') + 273.15).toFixed(2)} K`;
    const left = g('vs') - .02 * (g('rl') + g('rc')); $q('#o7', p).innerHTML = `${left.toFixed(1)} V at the transmitter at 20 mA<small>${left >= g('vt') ? '✓ enough voltage' : '⚠ not enough — transmitter may drop out at high signal'} · max loop resistance ${((g('vs') - g('vt')) / .02).toFixed(0)} Ω</small>`;
  };
  p.addEventListener('input', e => { if (e.target.id) upd(e.target.id) }); p.addEventListener('change', e => { if (e.target.tagName === 'SELECT') upd(e.target.id) });
  upd(null);
}
window.otCalc = openCalc;

/* ================= open forces & bypasses ================= */
const F = () => { KB().forces = KB().forces || []; return KB().forces };
window.otForcesOpen = () => F().filter(x => !x.removedAt);
function openForces() {
  const p = T.page('Open forces & bypasses', `<p class="tsmall">Add every force, bypass, MOS or jumper you put in on a call. It stays on the home screen in red until you mark it removed. ⚠ Never force or bypass a safety function without permit, JSA / MOS and approval.</p>
   <button class="tbtn pri" id="foAdd">+ Add force / bypass</button><div id="foL" style="margin-top:10px"></div>`);
  const draw = () => {
    const now = Date.now(), open = F().filter(x => !x.removedAt), done = F().filter(x => x.removedAt).slice(-15).reverse();
    $q('#foL', p).innerHTML = (open.length ? '' : '<div class="cs-card">✓ Nothing open.</div>') + open.map(x => { const over = x.until && now > x.until; return `<div class="fo-it"><b>${h(x.tag)}</b> · ${h(x.type)}${x.value ? ' = ' + h(x.value) : ''}<div class="tsmall">${h(x.sys || '')} · ${h(x.reason || '')}${x.permit ? ' · ' + h(x.permit) : ''}</div><div class="tsmall">Set ${new Date(x.at).toLocaleString('en-GB', {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'})}${x.until ? ` · <span class="${over ? 'fo-over' : ''}">remove by ${new Date(x.until).toLocaleString('en-GB', {hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short'})}${over ? ' — OVERDUE' : ''}</span>` : ''}</div><div class="cs-chips"><button class="tbtn pri" data-rm="${x.id}">Mark removed</button></div></div>` }).join('')
      + (done.length ? `<h4 style="margin:14px 2px 6px;color:#98a1aa;font-weight:500">Recently removed</h4>` + done.map(x => `<div class="fo-it done"><b>${h(x.tag)}</b> · ${h(x.type)}<div class="tsmall">removed ${new Date(x.removedAt).toLocaleString('en-GB', {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'})}</div></div>`).join('') : '');
  };
  p.addEventListener('click', e => {
    const rm = e.target.closest('[data-rm]'); if (rm) { const x = F().find(y => y.id === rm.dataset.rm); if (x) { x.removedAt = Date.now(); saveKB(); toast('Marked removed'); draw(); window.otHomeAB && otHomeAB.refresh() } return }
    if (e.target.id === 'foAdd') add();
  });
  const add = () => {
    const s = T.page('Add force / bypass', `<div class="cl-g">
     <label>Tag<input id="fT" placeholder="e.g. PT-1012A"></label><label>Type<select id="fY"><option>Force</option><option>Bypass</option><option>MOS</option><option>Jumper / link</option><option>Inhibit</option></select></label>
     <label>System<select id="fS"><option>Safety Manager</option><option>FSC</option><option>Experion</option><option>TPS</option><option>Triconex</option><option>GE</option><option>Bently</option><option>Field</option></select></label><label>Forced value<input id="fV" placeholder="e.g. 1 / 60 bar"></label>
     <label>Reason<input id="fR" placeholder="e.g. transmitter replacement"></label><label>Permit / MOS no.<input id="fP"></label>
     <label>Remove by (hours from now)<input id="fH" type="text" inputmode="decimal" value="2"></label></div>
     <div class="cs-chips" style="margin-top:12px"><button class="tbtn pri" id="fOK">Save</button></div>`);
    $q('#fOK', s).onclick = () => { const tag = $q('#fT', s).value.trim(); if (!tag) return toast('Enter the tag');
      const hrs = +$q('#fH', s).value; F().push({id: 'f' + Date.now(), tag, type: $q('#fY', s).value, sys: $q('#fS', s).value, value: $q('#fV', s).value.trim(), reason: $q('#fR', s).value.trim(), permit: $q('#fP', s).value.trim(), at: Date.now(), until: hrs > 0 ? Date.now() + hrs * 3600e3 : 0});
      saveKB();
      // reminder at the "remove by" time through the diary reminder system
      try { if (hrs > 0) window.otDiaryAdd('Remove ' + $q('#fY', s).value.toLowerCase() + ' on ' + tag + ' (' + ($q('#fR', s).value.trim() || 'force list') + ')', {task: true, due: Date.now() + hrs * 3600e3}) } catch (er) {}
      s.querySelector('.tback').click(); draw(); window.otHomeAB && otHomeAB.refresh(); toast('Added — shown on home until removed') };
  };
  draw();
}
window.otForces = openForces;
} catch (err) { window.otErr && otErr('t17: ' + err.message) }
})();
