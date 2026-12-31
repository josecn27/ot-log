/* Control & Safety Toolkit — (1) Network & security window (animated), (2) Learn A–Z (instrumentation, automation,
   mechanical, electrical incl. dry vs wet contacts, security, safety). General knowledge, plain words. */
(() => {
const T = window.otTools; if (!T) return;
const h = T.h, $q = (s, r = document) => r.querySelector(s);
const speak = t => (window.otSpeak ? otSpeak(t) : null);
try {
/* ================= Network & security ================= */
const NB = [ // [id, x, y, w, h, title, sub, colour]
 ['inet', 120, 8, 120, 30, 'Internet / cloud', 'OneDrive · SharePoint · e-mail', '#ffb347'],
 ['corp', 10, 60, 340, 52, 'Level 4 — Corporate network', 'SAP · e-mail · office PCs · file & print servers', '#ffb347'],
 ['fw1', 130, 124, 100, 22, 'IT / OT firewall', '', '#ff5d8f'],
 ['dmz', 10, 158, 340, 56, 'Level 3.5 — DMZ', 'historian mirror · patch (WSUS) · antivirus · jump host', '#ff9ef0'],
 ['fw2', 130, 226, 100, 22, 'OT firewall', '', '#ff5d8f'],
 ['phd', 10, 262, 105, 46, 'Historian (PHD)', 'years of data', '#ffd166'], ['dc', 128, 262, 105, 46, 'Domain controller', 'AD · DNS · NTP time', '#ffd166'], ['bk', 245, 262, 105, 46, 'Backup server', 'images · configs', '#ffd166'],
 ['srv', 10, 330, 105, 46, 'Experion servers A/B', 'database · alarms', '#9fb8ff'], ['stn', 128, 330, 105, 46, 'Operator stations', 'Console / Flex', '#9fb8ff'], ['eng', 245, 330, 105, 46, 'Engineering PCs', 'CB · Safety Builder · TriStation', '#9fb8ff'],
 ['fte', 10, 392, 340, 24, 'FTE network (LAN A yellow + LAN B green) · managed switches', '', '#3cf2ff'],
 ['cf9', 10, 428, 105, 36, 'Control firewall (CF9)', 'protects C300', '#ff5d8f'], ['sms', 128, 428, 105, 36, 'SafeNet / SM', 'SIS network', '#ff5d8f'], ['ccs', 245, 428, 105, 36, 'CCS network', 'Triconex TCM · Bently 3500/92', '#ff5d8f'],
 ['l1', 10, 476, 340, 30, 'Level 1 — C300 · Safety Manager · Triconex · GE · Bently racks', '', '#3cf2ff'],
 ['l0', 10, 518, 340, 28, 'Level 0 — transmitters · valves · motors · probes', '', '#5df2a0']];
const NI = {
 inet: 'The outside world. Company cloud storage (OneDrive / SharePoint), e-mail and the internet live here. The control system must never be reachable from here directly.',
 corp: 'Level 4: the business network — SAP (work orders, purchase orders), e-mail, office PCs, file and print servers. OneDrive is for documents and reports, not for control-system configurations unless your site policy allows a specific use.',
 fw1: 'Firewall between IT and OT. Only listed, needed connections are allowed (e.g. historian mirror out to IT). Everything else is blocked.',
 dmz: 'Level 3.5 — the "demilitarised zone". Servers that both sides need sit here: a historian mirror (so IT users read data without touching the control network), the patch server (WSUS) that downloads Microsoft updates, the antivirus management server, and the jump host used for remote support with approval and multi-factor login.',
 fw2: 'Second firewall between DMZ and the plant network. Two firewalls of different types are common, so one weakness is not enough to get in.',
 phd: 'Historian (Honeywell PHD or similar): collects process values from the Experion servers and keeps them for years — trends, reports, incident investigation.',
 dc: 'Domain controller (Windows Active Directory) for the control network: user accounts, passwords, groups and permissions (who may change what), group policy (security settings pushed to every PC), DNS (names → addresses) and NTP time. Correct time is vital: SOE and alarm time-stamps from DCS, SIS and Bently must line up.',
 bk: 'Backup server: regular images of servers/stations and copies of configurations (Experion database, SM application, Tricon project). Needed to recover after a disk failure or cyber incident. Backups are tested by restoring.',
 srv: 'Experion servers (redundant A/B): point database, alarm & event handling, short-term history, serve the displays. If A fails, B takes over.',
 stn: 'Operator stations (Console / Flex): the control-room screens.',
 eng: 'Engineering PCs: Control Builder (Experion), Safety Builder (Safety Manager), TriStation (Triconex), ToolboxST (GE), System 1 (Bently). Access is restricted; changes need permit + MOC.',
 fte: 'Fault Tolerant Ethernet: every node has two connections (LAN A and LAN B). Managed switches with port security; unused ports disabled.',
 cf9: 'Control Firewall (CF9) in front of the C300 controllers: only allows the traffic the controllers need, protecting Level 1 from storms or attacks on the FTE.',
 sms: 'Safety Manager network (SafeNet) and its link to Experion. SIS is kept separate from the DCS so a DCS/network problem cannot stop a trip.',
 ccs: 'Compressor control network: Triconex communication module (TCM) to the DCS (Modbus/OPC), Bently 3500/92 gateway. Trips themselves are hard-wired.',
 l1: 'Level 1: controllers that run the logic every scan.', l0: 'Level 0: the field devices.'};
const NLINK = [['inet', 'corp'], ['corp', 'fw1'], ['fw1', 'dmz'], ['dmz', 'fw2'], ['fw2', 'dc'], ['phd', 'srv'], ['dc', 'stn'], ['bk', 'eng'], ['srv', 'fte'], ['stn', 'fte'], ['eng', 'fte'], ['fte', 'cf9'], ['fte', 'sms'], ['fte', 'ccs'], ['cf9', 'l1'], ['sms', 'l1'], ['ccs', 'l1'], ['l1', 'l0']];
const CYBER = ['Never plug personal USB sticks or phones into control-system PCs; use the site\'s scanned / approved media.', 'Each person uses their own account — no shared passwords; lock the screen when you walk away.', 'Patches and antivirus updates come only from the DMZ servers after testing.', 'Remote access only through the jump host, with approval, time limit and multi-factor login.', 'Logic or configuration changes need permit + MOC + backup before and after.', 'Report strange behaviour (unknown logins, slow PCs, pop-ups) to the system admin immediately.'];
function openNet() {
  const byId = Object.fromEntries(NB.map(b => [b[0], b]));
  const mid = b => [b[1] + b[3] / 2, b[2] + b[4] / 2];
  const links = NLINK.map(([a, b], i) => { const A = byId[a], B2 = byId[b], [ax] = mid(A), [bx] = mid(B2); const y1 = A[2] + A[4], y2 = B2[2]; const p = `M${ax} ${y1} V${(y1 + y2) / 2} H${bx} V${y2}`; return `<g class="pln"><path d="${p}" class="pb" stroke="#3cf2ff"/><path d="${p}" class="pf" stroke="#3cf2ff"/></g>` }).join('');
  const boxes = NB.map(([id, x, y, w, hh, t, s, c]) => `<g class="bx" data-b="${id}"><rect x="${x}" y="${y}" width="${w}" height="${hh}" rx="7" style="stroke:${c}"/><text x="${x + w / 2}" y="${y + (s ? hh / 2 - 1 : hh / 2 + 3)}" text-anchor="middle">${h(t)}</text>${s ? `<text class="sb" x="${x + w / 2}" y="${y + hh / 2 + 11}" text-anchor="middle">${h(s)}</text>` : ''}</g>`).join('');
  const p = T.page('Network & security', `<p class="tsmall">How the plant's computers are layered and protected. Tap any box. Moving dashes = data flow.</p>
   <svg class="ar pfd" viewBox="0 0 360 552">${links}${boxes}</svg><div class="pinfo" id="nInfo" hidden></div>
   <h3 style="margin:16px 2px 6px">Cyber-security basics for technicians</h3>${CYBER.map(c => `<div class="tcard">${h(c)}</div>`).join('')}
   <p class="pdisc">General Honeywell-style architecture. Your site's network drawing and IT/OT security policy are the reference.</p>`);
  $q('svg', p).onclick = e => { const b = e.target.closest('.bx'); if (!b) return; p.querySelectorAll('.bx').forEach(x => x.classList.toggle('hl', x === b)); const box = byId[b.dataset.b], txt = NI[b.dataset.b]; const I = $q('#nInfo', p); I.hidden = false;
    I.innerHTML = `<h4>${h(box[5])}</h4><p>${h(txt)}</p><div><button class="tbtn rd" id="nR">🔊 Read</button><button class="tbtn" id="nX">✕</button></div>`; $q('#nR', I).onclick = () => speak(box[5] + '. ' + txt); $q('#nX', I).onclick = () => { I.hidden = true } };
}
window.otNet = openNet;

/* ================= Learn A–Z ================= */
const DRYWET = `<svg viewBox="0 0 360 230" style="width:100%;background:#0b1529;border-radius:12px" id="dwSvg">
 <text x="10" y="18" fill="#cfd8ea" font-size="11" font-weight="600">DRY (potential-free) contact — DCS/SIS gives only a switch</text>
 <rect x="10" y="28" width="90" height="70" rx="6" fill="#13233f" stroke="#5a7bbd"/><text x="55" y="44" text-anchor="middle" fill="#cfd8ea" font-size="9">DO card / relay</text>
 <line x1="40" y1="70" x2="70" y2="62" stroke="#e6e8ea" stroke-width="2" id="dwS1"/><circle cx="40" cy="70" r="2.5" fill="#e6e8ea"/><circle cx="72" cy="70" r="2.5" fill="#e6e8ea"/>
 <rect x="250" y="28" width="100" height="70" rx="6" fill="#13233f" stroke="#5a7bbd"/><text x="300" y="44" text-anchor="middle" fill="#cfd8ea" font-size="9">MCC starter</text><text x="300" y="58" text-anchor="middle" fill="#ffb347" font-size="9">own 110 VAC</text><circle cx="300" cy="78" r="9" fill="none" stroke="#5a7bbd" id="dwC1"/><text x="300" y="81" text-anchor="middle" fill="#cfd8ea" font-size="8">K</text>
 <path d="M40 70 H20 V110 H330 V78 H309" fill="none" stroke="#3a4a6b" stroke-width="2" id="dwW1"/><path d="M72 70 H120 V60 H291 V78" fill="none" stroke="#3a4a6b" stroke-width="2" id="dwW1b"/>
 <text x="10" y="138" fill="#cfd8ea" font-size="11" font-weight="600">WET contact — DCS/SIS sends the voltage (e.g. 24 VDC)</text>
 <rect x="10" y="148" width="90" height="70" rx="6" fill="#13233f" stroke="#5a7bbd"/><text x="55" y="164" text-anchor="middle" fill="#cfd8ea" font-size="9">DO card</text><text x="55" y="178" text-anchor="middle" fill="#ffb347" font-size="9">+24 VDC out</text>
 <rect x="250" y="148" width="100" height="70" rx="6" fill="#13233f" stroke="#5a7bbd"/><text x="300" y="164" text-anchor="middle" fill="#cfd8ea" font-size="9">Interposing relay</text><circle cx="300" cy="196" r="9" fill="none" stroke="#5a7bbd" id="dwC2"/><text x="300" y="199" text-anchor="middle" fill="#cfd8ea" font-size="8">K</text>
 <path d="M100 190 H291" fill="none" stroke="#3a4a6b" stroke-width="2" id="dwW2"/><path d="M309 196 H330 V224 H40 V218" fill="none" stroke="#3a4a6b" stroke-width="2" id="dwW2b"/></svg>
 <div class="pctl"><button class="tbtn pri" id="dwBtn">Give start command</button></div>`;
const LEARN = {
 Instrumentation: [
  ['4–20 mA signal', '4 mA = 0 % of range, 20 mA = 100 %. The "live zero" (4 not 0) lets the system tell a real 0 % from a broken wire (0 mA). Below ~3.6 mA or above ~21 mA is usually treated as a fault (NAMUR NE43). Value % = (mA − 4) / 16 × 100.'],
  ['HART', 'A digital signal riding on the 4–20 mA wires. With a HART communicator or the asset manager you read the range, tag, diagnostics and can re-range — without disturbing the analog signal.'],
  ['Transmitters', 'Pressure (gauge, absolute, differential), DP flow (orifice + DP cell, square root), level (DP, radar, guided wave, displacer), temperature (thermocouple, RTD + head transmitter), analysers. Check: range, zero, impulse lines, manifold valves, power.'],
  ['Control valves', 'Positioner turns 4–20 mA into air on the actuator. Fail-safe position (fail open / fail close / fail last) is chosen for process safety. ESD valves use a solenoid (SOV) — de-energise to trip.'],
  ['Loop check & calibration', '1) Permit + inform operator. 2) Isolate / simulate (calibrator). 3) Inject 0, 25, 50, 75, 100 % and read on DCS. 4) Check alarms/trip points. 5) Restore, remove forces, inform. Record as-found / as-left.'],
  ['Hazardous areas', 'Ex d (flameproof), Ex i (intrinsically safe — barriers/isolators limit energy), Ex e. Never open Ex d housings live without gas test and permit. IS circuits use blue cables and separate trays.'],
  ['Thermocouple vs RTD', 'Thermocouple: two metals make a small mV (type K, J…), wide range, needs cold-junction compensation. RTD (Pt100): resistance rises with temperature, more accurate at lower temperatures; 3- or 4-wire to cancel lead resistance.']],
 Automation: [
  ['DCS vs SIS vs CCS', 'DCS (Experion/TPS) controls the plant day to day. SIS (Safety Manager/FSC) is independent and only trips the plant to a safe state when limits are passed. CCS (Triconex/GE) controls and protects big rotating machines (speed, anti-surge, machine trips).'],
  ['Voting', '1oo1: one sensor trips. 1oo2: either of two trips (safe, more spurious trips). 2oo2: both needed (fewer spurious trips, less safe). 2oo3: two of three — safe and tolerant to one faulty sensor, the most common for important trips.'],
  ['SIL', 'Safety Integrity Level 1–4: how reliable a safety function must be. Higher SIL = more redundancy, diagnostics and proof testing. Trip functions are proof-tested at a fixed interval.'],
  ['Scan & redundancy', 'Controllers read inputs, run logic, write outputs every scan (ms to 1 s). Redundant pairs (C300 A/B, QPP A/B, Tricon MP A/B/C) take over without stopping the plant.'],
  ['Bypass, force, MOS', 'Force: technician overrides a value in the controller (key switch + permit). MOS / bypass: approved override of a trip input for maintenance, time-limited, with compensating measures. Always removed before handover.'],
  ['Function blocks', 'Logic is built from blocks: gates (AND/OR/NOT), timers, flip-flops, comparators, maths, PID, I/O channels. Practise in Home → Simulator; details in Home → Blocks and the Handbook.']],
 Mechanical: [
  ['Centrifugal pumps', 'Impeller spins and flings liquid outwards. Needs enough suction pressure (NPSH) or it cavitates (noise, vibration, damage). Minimum-flow recycle protects it from running dead-headed.'],
  ['Compressors', 'Centrifugal (impellers, stages, intercoolers; surge protection) and reciprocating (pistons, valves). Big ones are steam-turbine driven with lube/seal oil systems.'],
  ['Bearings & seals', 'Journal bearings (oil film) hold the shaft; thrust bearings take axial force. Mechanical seals on pumps, dry gas seals on compressors keep the fluid in.'],
  ['Steam turbines', 'Steam expands through blade rows and spins the shaft. Governor valve controls speed; trip & throttle valve stops it instantly on a trip.'],
  ['Valves', 'Gate (on/off), globe (throttling), ball and butterfly (quarter-turn), check (one-way), relief/safety valves (overpressure protection — never isolate without permit).'],
  ['Alignment & vibration', 'Misalignment and imbalance show as vibration at 1× / 2× running speed. Bently probes and System 1 help mechanical engineers diagnose.']],
 Electrical: [
  ['Dry vs wet contact (pump start)', 'DRY (potential-free) contact: the DCS/SIS output is only a relay contact; the voltage (often 110 VAC or 24 VDC) comes from the MCC. WET contact: the DCS/SIS card itself sends the voltage (e.g. 24 VDC) to an interposing relay, whose own contact goes to the MCC. Check the loop drawing / MCC schematic to know which; measuring voltage across an open dry contact shows the MCC voltage. Try the animation below.', DRYWET],
  ['Start / stop / run feedback', 'Typical motor interface: START command (pulse or maintained), STOP command, RUN feedback (auxiliary contact of the contactor), TRIP/fault feedback, and from the SIS a hard-wired TRIP / permissive contact in series with the coil. DCS DEVCTL compares command and feedback ("command disagree").'],
  ['Interposing relays', 'Separate the 24 VDC control system from MCC voltages. Check coil LED, contact, and fuse when "command given but motor doesn\'t start".'],
  ['Power & earthing', 'Control systems run on UPS-backed 24 VDC / 110–230 VAC. Instrument (clean) earth and safety earth are separate; screens are earthed at one end only to avoid noise loops.'],
  ['Motor protection', 'Overload relay / motor protection relay trips on overcurrent, earth fault, phase loss. A tripped protection relay needs electrical reset — coordinate with the electrical team.']],
 'SIS (SM / FSC)': [
  ['Architecture', 'Safety Manager: redundant controller with two Quad Processor Packs (QPP) — Control Processor 1 and 2 (CP1/CP2) — running the same application. I/O is on USIO/PUIO or Series C I/O; SafeNet links controllers. FSC (the older generation) has Central Part 1 and 2 with I/O racks. Both talk to Experion for operator displays, MOS requests and resets (COM signals).'],
  ['Scan and safe state', 'Each scan: read inputs, run the FLD logic, write outputs. Outputs are de-energise-to-trip: loss of power, a broken wire or a processor fault all lead to the safe state (valve closes, motor stops).'],
  ['Diagnostics', 'The controller tests itself and its I/O continuously (open/short circuit, processor compare, memory). In Safety Builder: Controller → Diagnostics. In FSC Navigator: Monitor system → system info. Note every fault before any reset; take a photo for the report.'],
  ['Fault reset vs trip reset', 'Fault reset clears diagnostic messages after the hardware fault is repaired (key switch / command). Trip reset releases the latched trip — usually a DCS button wired as a COM signal — and only works when every trip cause is healthy again (set-dominant flip-flop). Never reset while a cause is active; ask the operator to confirm the process is safe.'],
  ['Forces', 'A force overrides an input or output value in the running controller. Needs the Force Enable key switch, permit, JSA and approval. Forces are logged; remove every force before handover and check the force count is zero.'],
  ['MOS / bypass', 'Maintenance Override Switch: an approved, time-limited bypass of one trip input so the instrument can be worked on. Requested from the DCS, enabled by the SIS logic only with the MOS key / permissive. Compensating measures (operator watching, other channels healthy) are required.'],
  ['Replacing an I/O card', 'General order: permit and JSA → check redundancy / which signals are affected → MOS or bypass the affected trips if needed (approved) → replace like-for-like (same type, firmware) → wait for the card to come online → fault reset → verify all signals → remove MOS → inform operator. Follow the hardware manual for your exact card. ⚠ Steps differ per card type.'],
  ['Practice', 'Home → System practice → Safety Builder or FSC Navigator: make a trip, see diagnostics, force, MOS, reset. Home → Simulator: build and test FLD logic.']],
 Security: CYBER.map((c, i) => ['Rule ' + (i + 1), c]),
 Safety: [
  ['Permit to work', 'No job starts without a valid permit for that job and area. Read the conditions; get the operator\'s handover.'],
  ['JSA', 'Job Safety Analysis: list steps, hazards and controls before starting. For SIS work include: what protection is lost, compensating measures, who to inform.'],
  ['Isolation (LOTO)', 'Electrical and process isolation, locked and tagged, verified dead before work.'],
  ['Gas testing', 'Before opening Ex equipment or hot work: valid gas test; personal gas detector worn.'],
  ['Handover', 'Remove forces/bypasses, restore normal, inform the operator, close the permit, write the report.']]};
function openLearn(sec) {
  const keys = Object.keys(LEARN); let cur = sec || keys[0];
  const p = T.page('Learn A–Z', `<div class="ptabs" id="lnT">${keys.map(k => `<span class="tchip" data-k="${k}">${k}</span>`).join('')}</div><div id="lnB"></div>`);
  const show = k => { cur = k; p.querySelectorAll('#lnT .tchip').forEach(c => c.classList.toggle('on', c.dataset.k === k));
    $q('#lnB', p).innerHTML = LEARN[k].map(([t, x, extra], i) => `<div class="tcard"><b>${h(t)}</b><div class="stx" style="font-size:14px;margin-top:6px">${h(x)}</div>${extra || ''}<button class="tbtn rd" data-r="${i}" style="margin-top:6px">🔊 Read</button></div>`).join('');
    const dw = $q('#dwBtn', p); if (dw) { let on = false; dw.onclick = () => { on = !on; dw.textContent = on ? 'Remove start command' : 'Give start command'; const c = on ? '#ffb347' : '#3a4a6b';
      ['dwW1', 'dwW1b', 'dwW2', 'dwW2b'].forEach(id => { const e = $q('#' + id, p); e.setAttribute('stroke', c); e.setAttribute('stroke-dasharray', on ? '6 6' : 'none'); e.style.animation = on ? 'pflow .6s linear infinite' : 'none' });
      $q('#dwS1', p).setAttribute('y2', on ? 70 : 62); ['dwC1', 'dwC2'].forEach(id => $q('#' + id, p).setAttribute('fill', on ? '#5df2a0' : 'none')) } }
    p.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { const it = (LEARN[cur] || [])[+b.dataset.r]; if (it) speak(it[0] + '. ' + it[1]) }) };
  $q('#lnT', p).onclick = e => { const c = e.target.closest('[data-k]'); if (c) show(c.dataset.k) };
  show(cur);
}
window.otLearn = openLearn;

/* ================= Notifications (one place) ================= */
function openNotif() {
  const AN = window.Android, S = () => (window.OT && OT.S) || {}, save = () => { try { OT.saveLocal() } catch (e) {} };
  let C = {}; try { C = JSON.parse(AN.getCfg() || '{}') } catch (e) {}
  const sw = (id, on, t, d) => `<div class="tcard" style="display:flex;gap:10px;align-items:center"><div style="flex:1"><b>${t}</b><div class="tsmall">${d}</div></div><button class="tbtn" id="${id}" style="min-width:64px">${on ? 'On' : 'Off'}</button></div>`;
  const lnk = (id, t, d) => `<button class="tcard" id="${id}" style="display:flex;width:100%;text-align:left;color:inherit;align-items:center;gap:10px"><div style="flex:1"><b>${t}</b><div class="tsmall">${d}</div></div><span style="font-size:20px;color:#98a1aa">›</span></button>`;
  const p = T.page('Notifications', `<p class="tsmall">Every reminder the app can send, in one place. Notifications never change the ringer: the phone stays silent 06:30–14:30 and rings only on marked on-call days.</p>
   ${lnk('nDuty', 'Duty reminders', 'Home Wi-Fi, Saturday "Overtime today?", OT log and daily report times, callout reminder, pause')}
   ${sw('nN8', C.n8 !== false, '08:00 "Overtime today?"', 'On work days, a quiet notification at 8:00')}
   ${lnk('nDiary', 'Diary task reminders', 'Things people asked you to do — set a time when you add them')}
   ${sw('nVoice', S().holmesVoice !== false, 'Assistant voice', 'Reads answers aloud when you ask. Never speaks on its own during duty hours.')}
   ${sw('nHap', S().haptic !== false, 'Phone vibration in simulators', 'Short buzz on alarm, pattern on trip')}
   ${sw('nLarge', (() => { try { return AN.ntLarge() } catch (e) { return true } })(), 'Large text notifications', 'Bigger title and text with the app logo. Off = standard Android style (expand to read everything).')}
   <div class="tcard"><b>Show a sample</b><div class="tsmall">See exactly how each notification looks.</div><div class="cs-chips" style="margin-top:8px">${[['sat', 'Overtime question'], ['leaveq', 'Leave question'], ['log', 'OT log reminder'], ['report', 'Report reminder'], ['callout', 'Callout'], ['diary', 'Diary'], ['docs', 'Documents']].map(([k, l]) => `<button class="tbtn" data-ns="${k}">${l}</button>`).join('')}</div></div>
   ${lnk('nTest', 'Check permissions', 'Notifications, exact alarms, Do Not Disturb, Xiaomi auto-start and battery')}`);
  const q = s2 => $q(s2, p), flip = (b, on) => b.textContent = on ? 'On' : 'Off';
  q('#nDuty').onclick = () => window.otDuty && otDuty();
  q('#nDiary').onclick = () => { try { window.otT3.openDiary() } catch (e) {} };
  q('#nTest').onclick = () => { try { T.openTest() } catch (e) {} };
  q('#nN8').onclick = e => { C.n8 = C.n8 === false; flip(e.target, C.n8 !== false); try { AN.setCfg(JSON.stringify(C)) } catch (er) { window.OT && OT.toast && OT.toast('Works in the installed app') } };
  q('#nLarge').onclick = e => { let on = true; try { on = !AN.ntLarge(); AN.ntSetLarge(on) } catch (er) { return window.OT && OT.toast && OT.toast('Works in the installed app') } flip(e.target, on) };
  p.addEventListener('click', e => { const b = e.target.closest('[data-ns]'); if (b) { try { AN.ntSample(b.dataset.ns) } catch (er) { window.OT && OT.toast && OT.toast('Works in the installed app') } } });
  q('#nVoice').onclick = e => { S().holmesVoice = S().holmesVoice === false; save(); flip(e.target, S().holmesVoice !== false) };
  q('#nHap').onclick = e => { S().haptic = S().haptic === false; save(); flip(e.target, S().haptic !== false); if (S().haptic !== false) try { navigator.vibrate(60) } catch (er) {} };
}
window.otNotif = openNotif;
} catch (err) { window.otErr && otErr('t14: ' + err.message) }
})();
