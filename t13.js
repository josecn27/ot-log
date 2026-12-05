/* Control & Safety Toolkit — practice screens that look and navigate like the real systems:
   Experion Station · TPS Native Window · Safety Builder · FSC Navigator · TriStation 1131 · Bently 3500 rack.
   A small simulated plant (tank, pump, flow loop, pressure trip) drives all of them so you can practise
   faceplates, alarms, point detail, forces/MOS, diagnostics, resets. Not the vendors' software — a learning look-alike. */
(() => {
const T = window.otTools; if (!T) return;
const h = T.h, $q = (s, r = document) => r.querySelector(s);
const toast = m => { try { window.OT.toast(m) } catch (e) {} };
try {
/* ---------- shared mini plant ---------- */
const P = {ptRead: 62, lt: 55, ft: 48, pt: 62, sp: 50, op: 45, mode: 'AUTO', pump: 1, trip: 0, forced: {}, mos: {}, keyForce: 0, alarms: [], acked: {}, diag: [], tick: 0, fault: null, bnDanger: 0, bnOK: 1, fin: 50, xvIn: 1, lowT: 0, why: ''};
const ALIM = {lt: [80, 20], pt: [90, 30]};
function plantStep() {
  P.tick++;
  if (P.mode === 'AUTO') { const e = P.sp - P.ft; P.op = Math.max(0, Math.min(100, P.op + e * .25)) }
  const run = P.pump && !P.trip;
  // flow through FV-100: needs the pump running and liquid in the tank
  const target = run && P.lt > 1 ? P.op * 1.1 : 0;
  P.ft += (target - P.ft) * .35 + (run ? (Math.random() - .5) * .5 : 0); if (P.ft < 0) P.ft = 0;
  // tank: inlet (XV-099 closes on level high-high) minus pump flow — visible within seconds
  if (P.lt > 90) P.xvIn = 0; else if (P.lt < 85 && !P.xvInMan) P.xvIn = 1;
  const fin = P.xvIn ? P.fin : 0;
  P.lt += (fin - P.ft) * .03; P.lt = Math.max(0, Math.min(100, P.lt));
  P.pt = run ? 40 + P.ft * .45 + (100 - P.op) * .12 + (Math.random() - .5) * .4 : Math.max(5, P.pt - 2);
  if (P.fault === 'ow') P.ptRead = -999; else P.ptRead = P.forced.pt !== undefined ? P.forced.pt : P.pt;
  // DEVCTL interlocks of the pump: minimum flow (dead-head) and tank level low-low (dry running)
  if (run && P.ft < 5) P.lowT += .5; else P.lowT = 0;
  if (run && P.lowT >= 15) { P.pump = 0; P.why = 'minimum flow (pump running against a closed valve)'; P.diag.unshift(new Date().toLocaleTimeString() + '  P-100 stopped by DCS interlock: minimum flow') }
  if (run && P.lt < 10) { P.pump = 0; P.why = 'tank level low-low (dry running)'; P.diag.unshift(new Date().toLocaleTimeString() + '  P-100 stopped by DCS interlock: LSLL-100') }
  const raise = (id, txt, pri) => { if (!P.alarms.find(a => a.id === id)) { P.alarms.unshift({id, txt, pri, t: new Date()}); delete P.acked[id] } }, clear = id => { P.alarms = P.alarms.filter(a => a.id !== id || !P.acked[id]) };
  run && P.lowT >= 5 ? raise('LF', 'P-100 LOW FLOW — interlock stops the pump in ' + Math.max(0, 15 - P.lowT).toFixed(0) + ' s', 'High') : clear('LF');
  !P.pump && P.why ? raise('ILK', 'P-100 STOPPED — ' + P.why, 'High') : clear('ILK');
  !P.xvIn ? raise('XV', 'XV-099 inlet CLOSED — LSHH-100 tank level high-high', 'High') : clear('XV');
  P.lt > ALIM.lt[0] ? raise('LT-HI', 'LIC-100 PV HIGH', 'High') : clear('LT-HI'); P.lt < ALIM.lt[1] ? raise('LT-LO', 'LIC-100 PV LOW', 'High') : clear('LT-LO');
  const ptTrip = P.ptRead !== -999 && P.ptRead < ALIM.pt[1] && !P.mos.pt;
  if (P.fault === 'ow') raise('PT-BAD', 'PT-101 BAD PV (open wire)', 'Urgent'); else clear('PT-BAD');
  if (ptTrip && run && P.tick > 30) { P.trip = 1; raise('TRIP', 'XS-101 PUMP P-100 TRIPPED (PT-101 LL)', 'Urgent'); P.diag.unshift(new Date().toLocaleTimeString() + '  SOE  PT-101 LL → XS-101 trip') }
  if (P.bnDanger) { P.trip = 1; raise('BN', 'VT-100 VIBRATION DANGER (Bently)', 'Urgent') }
}
setInterval(() => { if (document.getElementById('sysw')) plantStep() }, 500);

/* update the DOM in place instead of replacing it: no blinking, scroll and focus are kept */
function morph(el, html) {
  const t = el.namespaceURI === 'http://www.w3.org/2000/svg' ? document.createElementNS('http://www.w3.org/2000/svg', 'svg') : document.createElement('div'); t.innerHTML = html; sync(el, t);
}
window.otMorph = morph;
function sync(a, b) {
  const ac = [...a.childNodes], bc = [...b.childNodes];
  bc.forEach((bn, i) => { const an = ac[i];
    if (!an) { a.appendChild(bn.cloneNode(true)); return }
    if (an.nodeType !== bn.nodeType || an.nodeName !== bn.nodeName) { a.replaceChild(bn.cloneNode(true), an); return }
    if (an.nodeType === 3) { if (an.nodeValue !== bn.nodeValue) an.nodeValue = bn.nodeValue; return }
    if (an.nodeType !== 1) return;
    [...an.attributes].forEach(x => { if (!bn.hasAttribute(x.name)) an.removeAttribute(x.name) });
    [...bn.attributes].forEach(x => { if (an.getAttribute(x.name) !== x.value) { if (an === document.activeElement && x.name === 'value') return; an.setAttribute(x.name, x.value) } });
    if ((an.tagName === 'INPUT' || an.tagName === 'SELECT') && an !== document.activeElement && bn.hasAttribute('value')) an.value = bn.getAttribute('value');
    sync(an, bn) });
  for (let i = ac.length - 1; i >= bc.length; i--) ac[i].remove();
}
const css = document.createElement('style');
css.textContent = `
#sysw{position:fixed;inset:0;z-index:86;display:flex;flex-direction:column;font:13px system-ui,sans-serif;background:#111}
#sysw .top{display:flex;align-items:center;gap:8px;padding:calc(6px + var(--sat,env(safe-area-inset-top))) 8px 6px;background:#1d2125;color:#e6e8ea}
#sysw .top b{flex:1;font-size:15px;font-weight:500}#sysw .top button,#sysw .tb{background:#2e343a;border:0;color:#e6e8ea;border-radius:8px;padding:7px 10px;font-size:13px}
#sysw .scr{flex:1;overflow:auto;position:relative}
#sysw .tabs{display:flex;gap:4px;overflow-x:auto;padding:5px 6px;background:#1d2125}#sysw .tabs button{flex:0 0 auto;background:none;border:1px solid #3a4148;color:#cfd4d9;border-radius:999px;padding:5px 10px;font-size:12.5px}#sysw .tabs button.on{background:#e6e8ea;color:#15181b}
/* Experion */
.ex{background:#c6c9ce;min-height:100%;color:#000;font-family:Tahoma,Verdana,sans-serif}
.ex .hdr{display:flex;align-items:center;gap:6px;background:#3a4a5c;color:#fff;padding:5px 8px;font-size:12px}.ex .hdr .alm{flex:1;background:#000;color:#ff3b30;padding:3px 6px;font-family:monospace;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ex .menu{display:flex;flex-wrap:wrap;gap:3px;background:#9aa3ad;padding:4px}.ex .menu button{background:linear-gradient(#f3f4f6,#cfd3d8);border:1px solid #6b7480;border-radius:2px;padding:5px 8px;font:12px Tahoma}
.ex .gfx{position:relative;margin:8px;background:#b9bdc3;border:1px solid #7a828c;height:340px}
.ex .val{position:absolute;background:#000;color:#00e5ff;font:12px monospace;padding:2px 5px;border:1px solid #555;cursor:pointer}.ex .val.al{color:#ff3b30;animation:exb 1s steps(2) infinite}@keyframes exb{50%{background:#5a0000}}
.ex .fp{position:absolute;right:8px;top:8px;width:170px;background:#d8dbe0;border:2px solid #3a4a5c;box-shadow:2px 2px 6px rgba(0,0,0,.4);font-size:11px}.ex .fp .t{background:#3a4a5c;color:#fff;padding:3px 6px;display:flex;justify-content:space-between}
.ex .fp .bars{display:flex;gap:6px;justify-content:center;padding:6px}.ex .fp .bar{width:22px;height:110px;background:#000;position:relative;border:1px solid #333}.ex .fp .bar i{position:absolute;left:0;right:0;bottom:0;background:#00e5ff}.ex .fp .bar.sp i{background:#fff}.ex .fp .bar.op i{background:#ffcc00}
.ex .fp table{width:100%;font:11px monospace}.ex .fp td{padding:1px 6px}.ex .fp .btns{display:flex;flex-wrap:wrap;gap:3px;padding:5px}.ex .fp .btns button{flex:1;font:11px Tahoma;padding:4px;border:1px solid #6b7480;background:#eef0f2}.ex .fp .btns button.on{background:#3a4a5c;color:#fff}
.ex table.list{width:calc(100% - 16px);margin:8px;border-collapse:collapse;background:#fff;font:12px Tahoma}.ex table.list td,.ex table.list th{border:1px solid #9aa3ad;padding:4px 6px;text-align:left}.ex table.list th{background:#3a4a5c;color:#fff}.ex tr.u td{color:#c00;font-weight:700}.ex tr.k td{color:#555}
/* Native Window */
.nw{background:#000;min-height:100%;color:#00e0e0;font:13px "Courier New",monospace;padding:8px}.nw .y{color:#ffff40}.nw .g{color:#00e000}.nw .r{color:#ff4040}.nw .w{color:#fff}.nw pre{margin:0;white-space:pre-wrap;font:inherit}
.nw .fk{display:flex;flex-wrap:wrap;gap:4px;margin-top:10px}.nw .fk button{background:#003;color:#ff0;border:1px solid #00a;padding:6px 8px;font:12px "Courier New",monospace}
/* Safety Builder / TriStation (Windows-like) */
.win{background:#f0f0f0;min-height:100%;color:#000;font:12px "Segoe UI",Tahoma,sans-serif}.win .mb{display:flex;gap:2px;background:#fff;border-bottom:1px solid #ccc;padding:2px 4px;overflow-x:auto}.win .mb span{padding:4px 8px;white-space:nowrap}
.win .tbar{display:flex;gap:4px;padding:4px;border-bottom:1px solid #ccc;background:#f7f7f7;overflow-x:auto}.win .tbar button{background:#fff;border:1px solid #bbb;border-radius:3px;padding:4px 8px;font:12px "Segoe UI";white-space:nowrap}.win .tbar button.on{background:#cce4f7;border-color:#3a8ee6}
.win .body{display:flex;min-height:420px}.win .tree{width:38%;background:#fff;border-right:1px solid #ccc;padding:6px;font-size:12px}.win .tree div{padding:3px 2px;cursor:pointer}.win .tree div.on{background:#cce4f7}.win .main{flex:1;padding:8px;overflow:auto}
.win table{width:100%;border-collapse:collapse;background:#fff}.win td,.win th{border:1px solid #ccc;padding:4px;text-align:left;font-size:12px}.win th{background:#e9e9e9}.win .led{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:4px;vertical-align:-1px}
.win{position:relative}.win .mb span{cursor:pointer;border-radius:3px}.win .mb span.on{background:#cce4f7}.win .dd{position:absolute;top:27px;background:#fff;border:1px solid #999;box-shadow:2px 3px 8px rgba(0,0,0,.35);z-index:6;min-width:190px;font-size:13px}.win .dd div{padding:9px 14px;border-bottom:1px solid #eee}.win .dd div:active{background:#cce4f7}.win .dd .sep{padding:0;border-bottom:1px solid #ccc}.win .nc{padding:30px 10px;text-align:center;color:#666}
.win .key{display:flex;align-items:center;gap:8px;background:#fff8e1;border:1px solid #e0b000;padding:8px;margin:6px 0;border-radius:4px}
/* FSC Navigator */
.fsc{background:#3a6ea5;min-height:100%;padding:10px;font:13px "Courier New",monospace}.fsc .w{background:#e8e4d8;border:2px solid #fff;box-shadow:2px 2px 0 #000;color:#000}.fsc .w .t{background:#0a246a;color:#fff;padding:3px 6px;font-family:Tahoma}
.fsc .list{display:grid;grid-template-columns:repeat(3,1fr);gap:4px 12px;padding:14px}.fsc .list span{padding:2px 6px;cursor:pointer}.fsc .list span.on{background:#0a246a;color:#fff}.fsc .st{border-top:1px solid #999;padding:6px 10px;font-size:12px}
.fsc .mn div{padding:6px 12px;cursor:pointer}.fsc .mn div:hover{background:#0a246a;color:#fff}
/* Bently */
.bn{background:#2a2a2a;min-height:100%;padding:10px;color:#ddd}.bn .rack{display:flex;gap:3px;background:#555;padding:6px;border-radius:4px;overflow-x:auto}.bn .mod{flex:0 0 52px;background:#1b1b1b;border:1px solid #777;border-radius:3px;min-height:230px;padding:4px;font:9px Arial;text-align:center;cursor:pointer}
.bn .mod b{display:block;font-size:9px;color:#fff;margin-bottom:6px}.bn .ld{display:block;margin:4px auto;width:12px;height:12px;border-radius:50%;background:#333;border:1px solid #000}.bn .ld.g{background:#2ecc40;box-shadow:0 0 6px #2ecc40}.bn .ld.r{background:#ff4136;box-shadow:0 0 6px #ff4136}.bn .ld.y{background:#ffdc00;box-shadow:0 0 6px #ffdc00}
.bn .info{background:#111;border:1px solid #555;border-radius:6px;padding:10px;margin-top:10px;font-size:13px;line-height:1.5}
.sysinfo{background:#0e1830;color:#cfd8ea;border-top:1px solid #1d2d52;padding:10px 12px;font:13.5px/1.5 system-ui}`;
document.head.appendChild(css);

/* ---------- screens ---------- */
const menuBar = (st, names) => `<div class="mb">${names.map(n => `<span data-mn="${n}" class="${st.menu === n ? 'on' : ''}">${n}</span>`).join('')}</div>`;
const menuDrop = (st, defs) => st.menu && defs[st.menu] ? `<div class="dd" style="left:${st.menuX || 4}px">${defs[st.menu].map(([id, l]) => id === '-' ? '<div class="sep"></div>' : `<div data-mi="${id}">${l}</div>`).join('')}</div>` : '';
const menuClick = (e, st, act) => { const mn = e.target.closest('[data-mn]'); if (mn) { st.menu = st.menu === mn.dataset.mn ? null : mn.dataset.mn; st.menuX = mn.offsetLeft; return true }
  const mi = e.target.closest('[data-mi]'); if (mi) { st.menu = null; act(mi.dataset.mi); return true } if (st.menu) { st.menu = null; return !e.target.closest('button,[data-v],input') } return false };
const SCR = {};
// Experion Station
SCR.exp = {name: 'Experion Station', render(el, st) {
  st.view = st.view || 'gfx';
  const top = P.alarms.find(a => !P.acked[a.id]);
  morph(el, `<div class="ex"><div class="hdr"><span>Station</span><span class="alm">${top ? '■ ' + h(top.txt) : 'No unacknowledged alarms'}</span><span>${new Date().toLocaleTimeString()}</span></div>
   <div class="menu">${[['gfx', 'Display: Unit 100'], ['alm', 'Alarm Summary'], ['evt', 'Event Summary'], ['pd', 'Point Detail'], ['trd', 'Trend'], ['sys', 'System Status']].map(([k, l]) => `<button data-v="${k}" style="${st.view === k ? 'font-weight:700' : ''}">${l}</button>`).join('')}<button data-ack="1">Ack page</button></div>
   <div id="exv"></div></div>`);
  const v = $q('#exv', el);
  const draw = () => {
    if (st.view === 'gfx') { const al = id => P.alarms.find(a => a.id === id) ? 'al' : '';
      const flowing = P.ft > 1, vy = 102 - P.op * .14;
      morph(v, `<div class="gfx"><svg viewBox="0 0 360 340" style="width:100%;height:100%"><style>.fl{stroke-dasharray:8 6;animation:exf .6s linear infinite}@keyframes exf{to{stroke-dashoffset:-14}}</style>
        <path d="M0 40 H70 V60" stroke="#333" stroke-width="5" fill="none"/>${P.xvIn ? '<path d="M0 40 H70 V60" stroke="#2a6fb0" stroke-width="2" fill="none" class="fl"/>' : ''}
        <path d="M28 32 l10 8 l-10 8 z M48 32 l-10 8 l10 8 z" fill="${P.xvIn ? '#2e8b57' : '#c00'}" stroke="#333"/><text x="38" y="26" text-anchor="middle" font-size="10">XV-099</text>
        <rect x="30" y="60" width="80" height="150" fill="#9aa1a9" stroke="#333"/><rect x="31" y="${210 - P.lt * 1.48}" width="78" height="${P.lt * 1.48}" fill="#5b7fa6"/><text x="70" y="226" text-anchor="middle" font-size="11">T-100</text>
        <line x1="30" y1="${210 - 90 * 1.48}" x2="110" y2="${210 - 90 * 1.48}" stroke="#c00" stroke-dasharray="3 2"/><line x1="30" y1="${210 - 10 * 1.48}" x2="110" y2="${210 - 10 * 1.48}" stroke="#c00" stroke-dasharray="3 2"/>
        <path d="M110 190 H160" stroke="#333" stroke-width="5"/>${flowing ? '<path d="M110 190 H160" stroke="#2a6fb0" stroke-width="2" class="fl"/>' : ''}
        <circle cx="180" cy="190" r="20" fill="${P.trip ? '#c00' : P.pump ? '#2e8b57' : '#9aa1a9'}" stroke="#333"/><text x="180" y="236" text-anchor="middle" font-size="11">P-100</text>
        <path d="M200 190 H250 V110 H330" stroke="#333" stroke-width="5" fill="none"/>${flowing ? '<path d="M200 190 H250 V110 H330" stroke="#2a6fb0" stroke-width="2" fill="none" class="fl"/>' : ''}
        <path d="M260 102 l14 8 l-14 8 z M288 102 l-14 8 l14 8 z" fill="${P.op < 2 ? '#c00' : '#ccc'}" stroke="#333"/><line x1="274" y1="110" x2="274" y2="${vy - 6}" stroke="#333" stroke-width="2"/><rect x="264" y="${vy - 14}" width="20" height="8" fill="#ccc" stroke="#333"/><text x="300" y="${vy - 6}" font-size="10">OP ${P.op.toFixed(0)} %</text><text x="274" y="128" text-anchor="middle" font-size="10">FV-100</text></svg>
        <div class="val" data-pt="FI-099" style="left:8px;top:2px">FI-099 ${(P.xvIn ? P.fin : 0).toFixed(0)} m³/h</div>
        <div class="val ${al('LT-HI') || al('LT-LO')}" data-pt="LIC-100" style="left:24px;top:240px">LIC-100 ${P.lt.toFixed(1)} %</div>
        <div class="val" data-pt="FIC-100" style="left:220px;top:130px">FIC-100 ${P.ft.toFixed(1)} m³/h</div>
        <div class="val ${al('PT-BAD') || (P.trip ? 'al' : '')}" data-pt="PT-101" style="left:150px;top:250px">PT-101 ${P.ptRead === -999 ? '?????' : P.ptRead.toFixed(1)} bar</div>
        <div class="val ${P.trip ? 'al' : ''}" data-pt="XS-101" style="left:150px;top:282px">P-100 ${P.trip ? 'TRIPPED' : P.pump ? 'RUNNING' : 'STOPPED'}</div>
        ${st.fp ? fpHtml(st.fp) : ''}</div><div class="sysinfo">Tap a value to open its faceplate. FIC-100 SP sets the flow: SP 0 closes FV-100 — the pump keeps running (as in a real plant) but the DCS minimum-flow interlock stops it after 15 s; the tank fills from the inlet and XV-099 closes at level high-high. The SIS trips the pump if PT-101 falls below 30 bar.</div>`) }
    else if (st.view === 'alm' || st.view === 'evt') morph(v, `<table class="list"><tr><th>Time</th><th>Pri</th><th>Description</th><th>State</th></tr>${(st.view === 'alm' ? P.alarms : P.alarms.concat([{id: 'e1', txt: 'Operator changed FIC-100 SP', pri: 'Event', t: new Date()}])).map(a => `<tr class="${P.acked[a.id] ? 'k' : a.pri === 'Urgent' ? 'u' : ''}"><td>${a.t.toLocaleTimeString()}</td><td>${a.pri}</td><td>${h(a.txt)}</td><td>${P.acked[a.id] ? 'ACK' : 'UNACK'}</td></tr>`).join('') || '<tr><td colspan=4>No alarms</td></tr>'}</table>`);
    else if (st.view === 'pd') morph(v, `<table class="list"><tr><th colspan=2>Point Detail — FIC-100 (CM) · Main</th></tr>${[['PV', P.ft.toFixed(2) + ' m³/h'], ['SP', P.sp], ['OP', P.op.toFixed(1) + ' %'], ['MODE', P.mode], ['PVSTS', 'NORMAL'], ['PVEUHI / PVEULO', '100 / 0'], ['PVHITP / PVLOTP', '90 / 10'], ['K / T1 / T2', '0.8 / 0.5 min / 0'], ['CTLACTN', 'REVERSE'], ['Execution', 'C300 CEE · 1 s']].map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('')}</table><p class="sysinfo">Point detail shows the block parameters (Main / Config / Alarms tabs in the real station). Block details: Home → Blocks.</p>`);
    else if (st.view === 'trd') { st.hist = st.hist || []; morph(v, `<div style="margin:8px;background:#000;height:220px"><svg viewBox="0 0 300 200" style="width:100%;height:100%"><polyline fill="none" stroke="#00e5ff" points="${st.hist.map((p, i) => i * 3 + ',' + (200 - p[0] * 2)).join(' ')}"/><polyline fill="none" stroke="#fff" stroke-dasharray="4 3" points="${st.hist.map((p, i) => i * 3 + ',' + (200 - p[1] * 2)).join(' ')}"/><polyline fill="none" stroke="#ffcc00" points="${st.hist.map((p, i) => i * 3 + ',' + (200 - p[2] * 2)).join(' ')}"/></svg></div><p class="sysinfo">FIC-100: PV (cyan), SP (white), OP (yellow).</p>`) }
    else morph(v, `<table class="list"><tr><th>Node</th><th>Status</th></tr>${[['SERVER A (primary)', 'OK'], ['SERVER B (backup)', 'OK · synchronised'], ['C300_01 A', 'RUN · primary'], ['C300_01 B', 'BACKUP · synced'], ['FTE LAN A / B', 'OK / OK'], ['SM_01 (Safety Manager)', P.trip ? 'RUN · trip active' : 'RUN'], ['Series C IOM AI-HART 3', P.fault === 'ow' ? 'CHANNEL FAULT ch 5' : 'OK']].map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('')}</table>`);
  };
  const fpHtml = pt => { if (pt !== 'FIC-100') return `<div class="fp"><div class="t"><span>${pt}</span><span data-fpx>✕</span></div><table><tr><td>PV</td><td>${pt === 'LIC-100' ? P.lt.toFixed(1) + ' %' : pt === 'PT-101' ? (P.ptRead === -999 ? 'BAD' : P.ptRead.toFixed(1) + ' bar') : P.trip ? 'TRIPPED' : 'RUN'}</td></tr></table><div class="btns">${pt === 'XS-101' ? '<button data-pmp="1">Start</button><button data-pmp="0">Stop</button>' : ''}</div></div>`;
    return `<div class="fp"><div class="t"><span>FIC-100</span><span data-fpx>✕</span></div><div class="bars"><div class="bar"><i style="height:${P.ft}%"></i></div><div class="bar sp"><i style="height:${P.sp}%"></i></div><div class="bar op"><i style="height:${P.op}%"></i></div></div><table><tr><td>PV</td><td>${P.ft.toFixed(1)}</td></tr><tr><td>SP</td><td>${P.sp}</td></tr><tr><td>OP</td><td>${P.op.toFixed(1)} %</td></tr><tr><td>MODE</td><td>${P.mode}</td></tr></table><div class="btns"><button data-md="MAN" class="${P.mode === 'MAN' ? 'on' : ''}">MAN</button><button data-md="AUTO" class="${P.mode === 'AUTO' ? 'on' : ''}">AUTO</button><button data-sp="-5">SP −</button><button data-sp="5">SP +</button><button data-op="-5">OP −</button><button data-op="5">OP +</button></div></div>` };
  el.onclick = e => { const t = e.target;
    if (t.dataset.v) { st.view = t.dataset.v; st.fp = null; return SCR.exp.render(el, st) }
    if (t.dataset.ack) { P.alarms.forEach(a => P.acked[a.id] = 1); toast('Alarms acknowledged') }
    const val = t.closest('[data-pt]'); if (val) st.fp = val.dataset.pt; if (t.dataset.fpx !== undefined) st.fp = null;
    if (t.dataset.md) P.mode = t.dataset.md; if (t.dataset.sp) P.sp = Math.max(0, Math.min(100, P.sp + +t.dataset.sp)); if (t.dataset.op) { if (P.mode === 'MAN') P.op = Math.max(0, Math.min(100, P.op + +t.dataset.op)); else toast('OP can only be changed in MAN') }
    if (t.dataset.pmp) { if (t.dataset.pmp === '1' && P.trip) toast('Start blocked — trip is latched in the SIS. Reset in Safety Builder first.'); else if (t.dataset.pmp === '1' && P.lt < 12) toast('Start blocked — tank level low (LSLL-100)'); else { P.pump = +t.dataset.pmp; if (P.pump) { P.why = ''; P.lowT = 0 } } }
    draw() };
  draw(); st.iv = setInterval(() => { if (st.view === 'trd') { st.hist = (st.hist || []).concat([[P.ft, P.sp, P.op]]).slice(-100) } if (st.view !== 'pd') draw(); const a = el.querySelector('.alm'); if (a) { const t2 = P.alarms.find(x => !P.acked[x.id]); a.textContent = t2 ? '■ ' + t2.txt : 'No unacknowledged alarms' } }, 500);
}};
// TPS Native Window
SCR.nw = {name: 'TPS Native Window', render(el, st) {
  st.view = st.view || 'det';
  const pad = (s, n) => String(s).padEnd(n);
  const draw = () => {
    let body = '';
    if (st.view === 'det') body = `<pre><span class="w">POINT DETAIL</span>              <span class="y">FIC100</span>   REGCTL  PID
 DESC   FEED FLOW CONTROL          UNIT 10  HPM 02
 ─────────────────────────────────────────────
 PV     <span class="g">${pad(P.ft.toFixed(1), 8)}</span> M3/H       MODE   <span class="y">${P.mode}</span>
 SP     <span class="g">${pad(P.sp.toFixed(1), 8)}</span> M3/H       MODATTR OPERATOR
 OP     <span class="g">${pad(P.op.toFixed(1), 8)}</span> %          PVSOURCE AUTO
 PVEUHI 100.0   PVEULO 0.0     PVCHAR LINEAR
 PVHITP 90.0    PVLOTP 10.0    ALENBST ENABLE
 K 0.80  T1 0.50  T2 0.00      CTLEQN EQB
 PTEXECST ACTIVE    PVSTS <span class="${P.fault === 'ow' ? 'r' : 'g'}">${P.fault === 'ow' ? 'BAD' : 'NORMAL'}</span></pre>`;
    else if (st.view === 'grp') body = `<pre><span class="w">GROUP 101   UNIT 10 FEED SECTION</span></pre><div style="display:flex;gap:8px;margin-top:8px">${[['LIC100', P.lt, '%'], ['FIC100', P.ft, 'M3/H'], ['PI101', P.ptRead === -999 ? 0 : P.ptRead, 'BAR'], ['XS101', P.trip ? 0 : 100, P.trip ? 'TRIP' : 'RUN']].map(([n, v, u]) => `<div style="width:70px;text-align:center"><div class="y">${n}</div><div style="height:140px;border:1px solid #0a0;position:relative;margin:4px auto;width:26px"><div style="position:absolute;bottom:0;left:0;right:0;height:${Math.max(0, Math.min(100, v))}%;background:#00a0a0"></div></div><div class="g">${(+v).toFixed(1)}</div><div>${u}</div></div>`).join('')}</div>`;
    else body = `<pre><span class="w">ALARM SUMMARY</span>\n${P.alarms.map(a => `<span class="${P.acked[a.id] ? '' : 'r'}">${a.t.toLocaleTimeString()} ${pad(a.pri.toUpperCase(), 7)} ${a.txt}</span>`).join('\n') || 'NO ALARMS'}</pre>`;
    morph(el, `<div class="nw">${body}<div class="fk"><button data-v="det">DETAIL</button><button data-v="grp">GROUP</button><button data-v="alm">ALM SUMM</button><button data-ack="1">ACK</button><button data-md="1">MODE</button><button data-sp="1">SP ▲</button><button data-sp="-1">SP ▼</button></div>
     <p class="g" style="margin-top:10px;font-size:12px">Native Window shows the TPS/HPM point database in text form: point detail, group (8 points as bars), alarm summary. Keys at the bottom are the function-key row of the US/GUS keyboard. ⚠ layout simplified.</p></div>`) };
  el.onclick = e => { const t = e.target; if (t.dataset.v) st.view = t.dataset.v; if (t.dataset.ack) P.alarms.forEach(a => P.acked[a.id] = 1); if (t.dataset.md) P.mode = P.mode === 'AUTO' ? 'MAN' : 'AUTO'; if (t.dataset.sp) P.sp = Math.max(0, Math.min(100, P.sp + +t.dataset.sp * 2)); draw() };
  draw(); st.iv = setInterval(draw, 1000);
}};
// Safety Builder
SCR.sb = {name: 'Safety Builder', render(el, st) {
  st.view = st.view || 'diag';
  const draw = () => {
    const tree = [['diag', 'Controller SM_01 — Diagnostics'], ['pts', 'Point Viewer'], ['force', 'Forces'], ['mos', 'MOS / bypasses'], ['fld', 'Application Viewer (online FLD)'], ['soe', 'SOE / events']];
    let main = '';
    if (st.view === 'diag') main = `<b>Diagnostics — SM_01</b><table style="margin-top:6px"><tr><th>Item</th><th>Status</th></tr><tr><td><span class="led" style="background:#2ecc40"></span>QPP A (CP1)</td><td>Running</td></tr><tr><td><span class="led" style="background:#2ecc40"></span>QPP B (CP2)</td><td>Running · redundant</td></tr><tr><td><span class="led" style="background:${P.fault === 'ow' ? '#ff4136' : '#2ecc40'}"></span>USIO-1 / SAI ch 5 (PT-101)</td><td>${P.fault === 'ow' ? 'Open loop detected' : 'OK'}</td></tr><tr><td><span class="led" style="background:#2ecc40"></span>SafeNet</td><td>OK</td></tr></table>
      <div class="key"><span>Fault reset (Reset key switch / command):</span><button class="tb" id="sbFR" style="background:#0a246a;color:#fff">Fault reset</button></div><p>Messages:</p><pre style="background:#fff;border:1px solid #ccc;padding:6px;font-size:11px;white-space:pre-wrap">${P.diag.slice(0, 8).join('\n') || 'No new messages'}</pre>
      <div class="key"><span>Practice:</span><button class="tb" id="sbOW">${P.fault === 'ow' ? 'Repair wire' : 'Simulate open wire on PT-101'}</button></div>`;
    else if (st.view === 'pts') main = `<b>Point Viewer</b><table style="margin-top:6px"><tr><th>Tag</th><th>Type</th><th>Value</th><th>Forced</th><th>MOS</th></tr>${[['PT-101', 'AI', P.ptRead === -999 ? 'BAD' : P.ptRead.toFixed(1)], ['XS-101', 'DO', P.trip ? '0 (trip)' : '1'], ['RESET-101', 'DI COM', '0'], ['ESD-HS-101', 'DI', '1 (healthy)']].map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td><td>${P.forced[r[0] === 'PT-101' ? 'pt' : r[0]] !== undefined ? 'YES' : ''}</td><td>${r[0] === 'PT-101' && P.mos.pt ? 'ACTIVE' : ''}</td></tr>`).join('')}</table>`;
    else if (st.view === 'force') main = `<b>Forces</b><div class="key"><span>Force Enable key switch:</span><button class="tb" id="sbKey">${P.keyForce ? 'ON (forces allowed)' : 'OFF'}</button></div>
      <p>Force PT-101 value: <input id="sbFv" type="number" value="60" style="width:70px"> bar <button class="tb" id="sbF">Force</button> <button class="tb" id="sbUF">Remove force</button></p>
      <p style="color:#a00">Real rule: forces only with permit, JSA, approval, Force Enable key ON — and remove them before handing back. A force on a trip input disables protection.</p><table><tr><th>Forced point</th><th>Value</th></tr>${Object.keys(P.forced).map(k => `<tr><td>${k === 'pt' ? 'PT-101' : k}</td><td>${P.forced[k]}</td></tr>`).join('') || '<tr><td colspan=2>None</td></tr>'}</table>`;
    else if (st.view === 'mos') main = `<b>MOS / bypasses</b><table style="margin-top:6px"><tr><th>MOS</th><th>Protects</th><th>State</th></tr><tr><td>MOS-PT-101</td><td>PT-101 LL trip of P-100</td><td><button class="tb" id="sbMos">${P.mos.pt ? 'ACTIVE — click to remove' : 'Normal — click to activate'}</button></td></tr></table><p>MOS is requested from the DCS (COM signal) and enabled by the SIS logic only with the MOS key / permissive. While active the trip input is ignored — compensating measures and a time limit are required.</p>`;
    else if (st.view === 'fld') main = `<b>Application Viewer</b><p>Opens the FLD online with live signal states.</p><button class="tb" id="sbFld" style="background:#0a246a;color:#fff">Open FLD 100 (2oo3 LL trip) online</button>`;
    else main = `<b>Sequence of events</b><pre style="background:#fff;border:1px solid #ccc;padding:6px;font-size:11px;white-space:pre-wrap">${P.diag.join('\n') || 'No events'}</pre>`;
    if (st.conn === undefined) st.conn = true;
    if (!st.conn) main = `<div class="nc">Not connected to SM_01.<br><br><button class="tb" data-mi="conn" style="background:#0a246a;color:#fff">Connect</button></div>`;
    morph(el, `<div class="win">${menuBar(st, ['File', 'Edit', 'View', 'Controller', 'Tools', 'Help'])}${menuDrop(st, SBM)}<div class="tbar"><button data-mi="conn" class="${st.conn ? 'on' : ''}">${st.conn ? 'Disconnect' : 'Connect'}</button><button data-mi="v:fld">Application Viewer</button><button data-mi="v:diag">Diagnostics</button><button data-mi="v:pts">Point Viewer</button><button data-mi="rst" style="background:#fde">Reset trip (DCS COM)</button></div>
     <div class="body"><div class="tree"><div style="font-weight:600">▾ Project PLANT_SIS</div><div>&nbsp;▾ SM_01 ${st.conn ? '🟢' : '⚪'}</div>${tree.map(([k, l]) => `<div data-v="${k}" class="${st.view === k ? 'on' : ''}">&nbsp;&nbsp;&nbsp;${l}</div>`).join('')}</div><div class="main">${main}</div></div>
     <div class="sysinfo">Practice: make the pump trip (simulate open wire or force PT-101 to 20 bar), see it in Diagnostics/SOE, put PT-101 on MOS, remove the force, then Reset — and start the pump from Experion. Menus and toolbar work; ⚠ items simplified.</div></div>`) };
  const SBM = {File: [['save', 'Save snapshot'], ['-'], ['close', 'Exit Safety Builder']], Edit: [['v:force', 'Forces…'], ['v:mos', 'MOS / bypasses…']], View: [['v:diag', 'Diagnostics'], ['v:pts', 'Point Viewer'], ['v:fld', 'Application Viewer (online FLD)'], ['v:soe', 'SOE / events']], Controller: [['conn', 'Connect / Disconnect'], ['fr', 'Fault reset'], ['rst', 'Reset trip (DCS COM)']], Tools: [['key', 'Force Enable key switch'], ['ow', 'Simulate open wire on PT-101']], Help: [['about', 'About this practice screen']]};
  const act = id => { if (id.startsWith('v:')) { if (!st.conn && id !== 'v:fld') { toast('Connect first'); return } st.view = id.slice(2); return }
    ({conn: () => { st.conn = !st.conn; toast(st.conn ? 'Connected to SM_01' : 'Disconnected') }, fr: () => clickId('sbFR'), rst: () => clickId('sbRst'), key: () => { P.keyForce = !P.keyForce; toast('Force Enable key ' + (P.keyForce ? 'ON' : 'OFF')) }, ow: () => clickId('sbOW'), save: () => toast('Snapshot saved (practice)'), close: () => { const b = document.getElementById('swBack'); b && b.click() }, about: () => toast('Practice look-alike of Safety Builder — not the real software')})[id]() };
  const clickId = id => { const f = {sbFR: () => { if (P.fault) toast('Fault still present — repair first'); else { P.diag.unshift(new Date().toLocaleTimeString() + '  Fault reset'); toast('Fault reset done') } }, sbOW: () => { P.fault = P.fault === 'ow' ? null : 'ow'; P.diag.unshift(new Date().toLocaleTimeString() + (P.fault ? '  USIO-1 ch 5 open loop (PT-101)' : '  USIO-1 ch 5 restored')) }, sbRst: () => { const cause = P.ptRead !== -999 && P.ptRead < ALIM.pt[1] && !P.mos.pt; if (cause || P.bnDanger) toast('Reset ignored — trip cause still active (set-dominant latch)'); else { P.trip = 0; P.alarms = P.alarms.filter(a => a.id !== 'TRIP' && a.id !== 'BN'); P.diag.unshift(new Date().toLocaleTimeString() + '  Trip reset from DCS'); toast('Trip reset — start the pump from Experion') } }}[id]; f && f() };
  el.onclick = e => { const t = e.target;
    if (menuClick(e, st, act)) return draw();
    if (t.dataset.v) { if (!st.conn) toast('Connect first'); else st.view = t.dataset.v }
    if (t.id === 'sbOW') { P.fault = P.fault === 'ow' ? null : 'ow'; P.diag.unshift(new Date().toLocaleTimeString() + (P.fault ? '  USIO-1 ch 5 open loop (PT-101)' : '  USIO-1 ch 5 restored')) }
    if (t.id === 'sbFR') { if (P.fault) toast('Fault still present — repair first'); else { P.diag.unshift(new Date().toLocaleTimeString() + '  Fault reset'); toast('Fault reset done') } }
    if (t.id === 'sbKey') P.keyForce = !P.keyForce;
    if (t.id === 'sbF') { if (!P.keyForce) toast('Force refused — Force Enable key switch is OFF'); else { P.forced.pt = +$q('#sbFv', el).value; P.diag.unshift(new Date().toLocaleTimeString() + '  FORCE PT-101 = ' + P.forced.pt) } }
    if (t.id === 'sbUF') { delete P.forced.pt; P.diag.unshift(new Date().toLocaleTimeString() + '  Force removed PT-101') }
    if (t.id === 'sbMos') { P.mos.pt = !P.mos.pt; P.diag.unshift(new Date().toLocaleTimeString() + '  MOS-PT-101 ' + (P.mos.pt ? 'ACTIVATED' : 'normal')) }
    if (t.id === 'sbFld') { const lib = window.otSimLib; lib && window.otSimOpen('SM', lib.EX.SM[0]) }
    draw() };
  draw(); st.iv = setInterval(() => { if (st.view === 'pts' || st.view === 'diag') draw() }, 1500);
}};
// FSC Navigator
SCR.fsc = {name: 'FSC Navigator', render(el, st) {
  st.app = st.app || 'EC01'; st.cp = st.cp || 1; st.step = st.step || 'apps';
  const apps = ['EC01', 'EC02', 'EC11', 'EC12', 'EC13', 'EC21', 'EC22', 'EC23', 'EC31', 'EC32', 'EC41', 'EC42'];
  const draw = () => {
    let inner = '';
    if (st.step === 'apps') inner = `<div class="list">${apps.map(a => `<span data-a="${a}" class="${a === st.app ? 'on' : ''}">${a}</span>`).join('')}</div><div class="st">Use cursor keys to select application, press &lt;Enter&gt; to confirm   Appl.: ${st.app}_13   Central part : <b data-cp="1">${st.cp}</b></div><div style="padding:8px"><button class="tb" data-k="enter">Enter</button> <button class="tb" data-cp="1">Central part 1/2</button></div>`;
    else inner = `<div class="mn">${[['fld', '1  View FLDs (online)'], ['force', '2  Force / unforce variables'], ['diag', '3  System info / diagnostics'], ['soe', '4  SOE (FSCSOE)'], ['back', 'Esc  Back to application selection']].map(([k, l], n) => `<div data-m="${k}" style="${(st.mi || 0) === n ? 'background:#0a246a;color:#fff' : ''}">${l}</div>`).join('')}</div><div class="st">Appl.: ${st.app}_13   Central part : ${st.cp}   Status: RUNNING   Forces: ${Object.keys(P.forced).length}</div>${st.msg ? `<div class="st">${h(st.msg)}</div>` : ''}`;
    morph(el, `<div class="fsc"><div class="w"><div class="t">Monitor system</div>${inner}</div><div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">${[['up', '↑'], ['down', '↓'], ['left', '←'], ['right', '→'], ['enter', 'Enter'], ['esc', 'Esc']].map(([k, l]) => `<button class="tb" data-k="${k}" style="min-width:52px;padding:10px">${l}</button>`).join('')}</div><div class="sysinfo" style="margin-top:10px">Like the real FSC Navigator: choose the application (EC01…EC42) and central part (CP1/CP2), press Enter, then view FLDs online, forces, diagnostics or SOE. ⚠ Menu texts are a learning approximation; in FSC, forcing also needs the force key/enable.</div></div>`) };
  const MI = ['fld', 'force', 'diag', 'soe', 'back'];
  el.onclick = e => { const pick = sel => { const x = e.target.closest(sel); return x ? x.dataset : null };
    const A = pick('[data-a]'), CP = pick('[data-cp]'), K = pick('[data-k]'), M0 = pick('[data-m]');
    if (A) st.app = A.a; if (CP) st.cp = st.cp === 1 ? 2 : 1;
    if (K) { const k = K.k, i = apps.indexOf(st.app);
      if (st.step === 'apps') { if (k === 'up') st.app = apps[Math.max(0, i - 3)]; if (k === 'down') st.app = apps[Math.min(apps.length - 1, i + 3)]; if (k === 'left') st.app = apps[Math.max(0, i - 1)]; if (k === 'right') st.app = apps[Math.min(apps.length - 1, i + 1)]; if (k === 'enter') { st.step = 'menu'; st.mi = 0 } }
      else { st.mi = st.mi || 0; if (k === 'up') st.mi = Math.max(0, st.mi - 1); if (k === 'down') st.mi = Math.min(MI.length - 1, st.mi + 1); if (k === 'esc') st.step = 'apps'; if (k === 'enter') { e._m = MI[st.mi] } } }
    const mSel = M0 ? M0.m : e._m;
    if (mSel) { const m = mSel; st.msg = ''; st.mi = MI.indexOf(m);
      if (m === 'back') st.step = 'apps';
      if (m === 'fld') { const lib = window.otSimLib; lib && window.otSimOpen('FSC', lib.EX.SM[0]) }
      if (m === 'force') st.msg = Object.keys(P.forced).length ? 'Forced: ' + Object.entries(P.forced).map(([k, v]) => (k === 'pt' ? 'PT-101' : k) + '=' + v).join(', ') : 'No forced variables. (Force via Safety Builder practice screen — same rules.)';
      if (m === 'diag') st.msg = P.fault === 'ow' ? 'I/O: analog input channel open loop (PT-101) — CP' + st.cp : 'System OK — CP1 and CP2 running';
      if (m === 'soe') st.msg = P.diag.slice(0, 3).join(' | ') || 'No events' }
    draw() };
  draw();
}};
// TriStation
SCR.tri = {name: 'TriStation 1131', render(el, st) {
  st.view = st.view || 'panel';
  const mods = [['MP A', 'mp'], ['MP B', 'mp'], ['MP C', 'mp'], ['DI 3503E', 'io'], ['DI 3503E', 'io'], ['DO 3601E', 'io'], ['AI 3700A', 'io'], ['TCM 4351B', 'cm']];
  const draw = () => {
    let main = '';
    if (st.view === 'panel') main = `<b>Controller Panel — Tricon (TMR)</b><div style="display:flex;gap:4px;margin-top:8px;overflow-x:auto">${mods.map(([n, k], i) => { const bad = st.mpFail === i; return `<div data-mod="${i}" style="flex:0 0 58px;background:#2b2b2b;color:#fff;border-radius:3px;padding:4px;font-size:9px;text-align:center;min-height:150px;cursor:pointer"><b>${n}</b><span class="led" style="display:block;margin:6px auto;background:${bad ? '#ff4136' : '#2ecc40'}"></span><div>${k === 'mp' ? (bad ? 'FAULT' : 'ACTIVE') : 'PASS'}</div><span class="led" style="display:block;margin:6px auto;background:${bad ? '#333' : '#2ecc40'}"></span><div>${k === 'mp' ? 'RUN' : 'ACTIVE'}</div></div>` }).join('')}</div>
      <p>Three Main Processors (A, B, C) run the same program and vote 2-out-of-3 on every input and output. Tap MP A to make it fail: the controller keeps running on B and C (TMR) and reports the fault.</p><p><b>Status:</b> ${st.mpFail !== undefined ? 'Degraded — running on 2 MPs, replace faulty MP (hot-swap)' : 'All three MPs healthy · RUN'}</p>`;
    else if (st.view === 'prog') main = `<b>Programs</b><p>Open a program in the FBD editor (Logic simulator → Triconex tab).</p>${(window.otSimLib ? window.otSimLib.EX.TRI : []).map((x, i) => `<div style="padding:6px;border-bottom:1px solid #ddd"><button class="tb" data-prog="${i}">Open</button> ${h(x.t)}</div>`).join('')}`;
    else main = `<b>Tagnames</b><table style="margin-top:6px"><tr><th>Tagname</th><th>Type</th><th>Point</th><th>Value</th></tr>${[['VT_X_DNG', 'BOOL', 'DI 01.01', '0'], ['PSLL_LO_A', 'BOOL', 'DI 01.02', '0'], ['SE_1', 'REAL', 'PI 03.01', '95.0'], ['XY_TRIP_SOL', 'BOOL', 'DO 02.01', '1']].map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</table>`;
    if (st.msg) main = `<div class="key">${h(st.msg)}</div>` + main;
    morph(el, `<div class="win">${menuBar(st, ['File', 'Edit', 'View', 'Project', 'Controller', 'Help'])}${menuDrop(st, TRM)}<div class="tbar"><button data-v="panel" class="${st.view === 'panel' ? 'on' : ''}">Controller Panel</button><button data-v="prog" class="${st.view === 'prog' ? 'on' : ''}">Programs</button><button data-v="tags" class="${st.view === 'tags' ? 'on' : ''}">Tagnames</button><button data-mi="emul">Emulator</button><button data-mi="dl">Download Changes</button></div>
     <div class="main">${main}</div><div class="sysinfo">TriStation 1131: develop programs (FBD/LD/ST), declare tagnames, test in the emulator, download to the Tricon, and monitor online in the Controller Panel. ⚠ Simplified look.</div></div>`) };
  const TRM = {File: [['save', 'Save project'], ['-'], ['close', 'Exit TriStation']], Edit: [['v:tags', 'Tagnames…']], View: [['v:panel', 'Controller Panel'], ['v:prog', 'Programs'], ['v:tags', 'Tagnames']], Project: [['compile', 'Compile all'], ['emul', 'Run in emulator']], Controller: [['conn', 'Connect'], ['dl', 'Download Changes…']], Help: [['about', 'About this practice screen']]};
  const act = id => { if (id.startsWith('v:')) { st.view = id.slice(2); st.msg = ''; return }
    st.msg = ({save: 'Project saved (practice).', compile: 'Compile: 0 errors, 0 warnings.', emul: 'Emulator: program running offline — test the logic here before download.', conn: 'Connected to Tricon (TCM, node 1).', dl: 'Download Changes needs an approved MOC and the keyswitch in PROGRAM. Simulated: download complete, controller back in RUN.', about: 'Practice look-alike of TriStation 1131 — not the real software.', close: ''})[id];
    if (id === 'close') { const b = document.getElementById('swBack'); b && b.click() } };
  el.onclick = e => { const t = e.target; if (menuClick(e, st, act)) return draw(); if (t.dataset.v) { st.view = t.dataset.v; st.msg = '' } const m = t.closest('[data-mod]'); if (m && +m.dataset.mod === 0) st.mpFail = st.mpFail === 0 ? undefined : 0; if (t.dataset.prog) window.otSimOpen('TRI', window.otSimLib.EX.TRI[+t.dataset.prog]); draw() };
  draw();
}};
// Bently 3500
SCR.bn = {name: 'Bently 3500 rack', render(el, st) {
  const draw = () => {
    const v = P.bnDanger ? 105 : st.vib || 28;
    morph(el, `<div class="bn"><div class="rack">
      ${[['PWR', 'Power supply', 'g', 'g'], ['22M', 'Rack interface (TDI)', P.bnOK ? 'g' : 'r', 'g'], ['42M', 'Prox/Seismic monitor ch1-4 (VT-100 X/Y, ZT-100 A/B)', v >= 60 ? 'y' : 'g', v >= 90 ? 'r' : 'g'], ['42M', 'Monitor ch 5-8', 'g', 'g'], ['50', 'Tachometer', 'g', 'g'], ['32', 'Relay module (Alert/Danger contacts → SIS/CCS)', v >= 90 ? 'r' : 'g', 'g'], ['92', 'Comms gateway (Modbus → DCS)', 'g', 'g']].map(([n, d, a, b], i) => `<div class="mod" data-m="${i}"><b>3500/${n}</b><span class="ld ${a}"></span>${i === 2 ? 'ALERT' : 'OK'}<span class="ld ${b}"></span>${i === 2 ? 'DANGER' : 'TX/RX'}<span class="ld"></span>BYPASS</div>`).join('')}
     </div>
     <div class="info"><b>VT-100X:</b> ${v.toFixed(0)} µm pp &nbsp; <b>VT-100Y:</b> ${(v * .9).toFixed(0)} µm pp &nbsp; Alert 60 · Danger 90<br>
     <input type="range" min="10" max="120" value="${v}" id="bnV" style="width:100%"><br>
     <button class="tb" id="bnRst">Rack reset (front panel / 22M)</button> <button class="tb" id="bnNok">${P.bnOK ? 'Simulate probe Not OK' : 'Fix probe'}</button>
     <p>Alert = alarm only. Danger (here X <i>and</i> Y above 90 µm) energises the relay module contacts that trip the machine through the CCS/SIS. Alarms <b>latch</b> — after the vibration is back to normal, press <b>Rack reset</b>. A probe "Not OK" (gap voltage out of range) suppresses that channel's trip and raises a fault — it is not a machine problem but must be fixed. Full steps: Procedures → Bently rack reset.</p></div></div>`) };
  el.oninput = e => { if (e.target.id === 'bnV') { st.vib = +e.target.value; if (st.vib >= 90 && P.bnOK) P.bnDanger = 1; draw() } };
  el.onclick = e => { const t = e.target;
    if (t.id === 'bnRst') { if ((st.vib || 28) >= 90) toast('Reset refused — vibration still above Danger'); else { P.bnDanger = 0; P.alarms = P.alarms.filter(a => a.id !== 'BN'); toast('Rack reset — latched alarms cleared. Reset the trip in the SIS, then restart.') } }
    if (t.id === 'bnNok') { P.bnOK = !P.bnOK; toast(P.bnOK ? 'Probe OK' : 'Probe Not OK — channel trip suppressed, fault alarm') }
    draw() };
  draw();
}};

const ORDER = ['exp', 'nw', 'sb', 'fsc', 'tri', 'bn'];
function open(which) {
  let w = document.getElementById('sysw'); if (w) w.remove();
  w = document.createElement('div'); w.id = 'sysw'; let cur = which || 'exp', st = {};
  w.innerHTML = `<div class="top"><button id="swBack">‹</button><b>System practice</b><button id="swPlant">Reset plant</button></div><div class="tabs">${ORDER.map(k => `<button data-s="${k}">${SCR[k].name}</button>`).join('')}</div><div class="scr" id="swScr"></div>`;
  document.body.appendChild(w);
  const show = k => { clearInterval(st.iv); st = {}; cur = k; w.querySelectorAll('[data-s]').forEach(b => b.classList.toggle('on', b.dataset.s === k)); const s = $q('#swScr', w); s.onclick = null; s.oninput = null; SCR[k].render(s, st) };
  w.querySelector('.tabs').onclick = e => { const b = e.target.closest('[data-s]'); if (b) show(b.dataset.s) };
  $q('#swBack', w).onclick = () => { clearInterval(st.iv); w.remove() };
  $q('#swPlant', w).onclick = () => { Object.assign(P, {fin: 50, xvIn: 1, lowT: 0, why: '', ptRead: 62, lt: 55, ft: 48, pt: 62, sp: 50, op: 45, mode: 'AUTO', pump: 1, trip: 0, forced: {}, mos: {}, keyForce: 0, alarms: [], acked: {}, diag: [], tick: 0, fault: null, bnDanger: 0, bnOK: 1}); show(cur); toast('Plant reset') };
  show(cur);
}
window.otSys = open;
} catch (err) { window.otErr && otErr('t13: ' + err.message) }
})();
