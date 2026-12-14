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
const P = {ptRead: 62, lt: 55, ft: 48, pt: 62, sp: 50, op: 45, mode: 'AUTO', pump: 1, trip: 0, forced: {}, mos: {}, keyForce: 0, alarms: [], acked: {}, diag: [], tick: 0, fault: null, bnDanger: 0, bnOK: 1, fin: 50, xvIn: 1, lowT: 0, why: '', kp: 0.8, ti: 0.3, ep: 0, spHi: 100, spLo: 0, opHi: 100, opLo: 0, fa: {hh: 95, hi: 90, lo: 10, ll: 5, en: {hh: 1, hi: 1, lo: 1, ll: 1}}, nmode: 'AUTO', attr: 'OPERATOR'};
const ALIM = {lt: [80, 20], pt: [90, 30]};
window.otPlant = P;
function plantStep() {
  P.tick++;
  P.sp = Math.max(P.spLo, Math.min(P.spHi, P.sp));
  // PI controller (velocity form). One scan = 6 s of plant time, so Reset (Ti) is in minutes like the real block.
  if (P.mode === 'AUTO') { const e = P.sp - P.ft; const dop = P.kp * (e - P.ep) + P.kp * 6 / (Math.max(0.02, P.ti) * 60) * e; P.ep = e; P.wind = 0; let op = P.op + dop; if (op > P.opHi) { op = P.opHi; P.wind = 1 } else if (op < P.opLo) { op = P.opLo; P.wind = -1 } P.op = op } else { P.ep = P.sp - P.ft; P.wind = 0; P.op = Math.max(P.opLo, Math.min(P.opHi, P.op)) }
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
  { const f = P.fa; const chk = (id, on, cond, txt, pri) => on && cond ? raise(id, txt, pri) : clear(id);
    chk('FIC-HH', f.en.hh, P.ft > f.hh, 'FIC-100 PV HIGH-HIGH', 'High'); chk('FIC-HI', f.en.hi, P.ft > f.hi && !(f.en.hh && P.ft > f.hh), 'FIC-100 PV HIGH', 'Low');
    chk('FIC-LL', f.en.ll, P.pump && !P.trip && P.ft < f.ll && P.tick > 20, 'FIC-100 PV LOW-LOW', 'High'); chk('FIC-LO', f.en.lo, P.pump && !P.trip && P.ft < f.lo && !(f.en.ll && P.ft < f.ll) && P.tick > 20, 'FIC-100 PV LOW', 'Low') }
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
#sysw .zwrap{flex:1;position:relative;min-height:0;overflow:hidden}#sysw .zv{position:absolute;inset:0;overflow:hidden}#sysw .zv .scr{position:absolute;left:0;top:0;right:0;bottom:0;overflow:auto;transform-origin:0 0}
#sysw .pdw{margin:6px;background:#d0d3d8;border:1px solid #6b7480;color:#222;font:12px Tahoma,system-ui,sans-serif}#sysw .pdh{background:#2e3338;color:#fff;padding:5px 8px;display:flex;justify-content:space-between;gap:8px}#sysw .pdh span{color:#bbb;font-size:11px}
#sysw .pdb{display:flex}#sysw .pdl{width:140px;flex:0 0 140px;background:#c4c8ce;padding:4px 0 6px;border-right:1px solid #9aa3ad}#sysw .pdl .ptgl{padding:2px 7px;font:700 13px Tahoma,system-ui}#sysw .pdl .ds{padding:0 7px 4px;font-size:10px;color:#445}
#sysw .pdr{flex:1;min-width:0}#sysw .pdtabs{display:flex;overflow-x:auto;background:#2e3338}#sysw .pdtabs button{flex:0 0 auto;border:0;background:#3a4148;color:#cfd4d9;padding:7px 9px;font:12px Tahoma,system-ui;min-height:0;border-radius:0;margin:0}#sysw .pdtabs button.on{background:#e9ebee;color:#222}
#sysw .pdp{padding:6px 8px}#sysw .ph{margin:8px 0 3px;font-weight:700;border-bottom:1px solid #aab;padding-bottom:2px}#sysw .pk{display:flex;align-items:center;gap:6px;padding:3px 0;flex-wrap:wrap}#sysw .pk span{flex:1;min-width:110px;color:#445}#sysw .pk b{font:600 12px ui-monospace,monospace;background:#f1f3f1;border:1px solid #cfd3d8;padding:1px 6px;min-width:50px;text-align:right}#sysw .pk em{color:#778;font-size:11px}
#sysw .rd{color:#c00}#sysw .pdot{display:inline-block;width:12px;height:12px;border-radius:50%;background:#333;border:1px solid #111}#sysw .pdot.on{background:#e02020}
#sysw .pst{display:inline-flex;gap:3px;padding:1px 0}#sysw .pst button,#sysw .pdl .fsg button,#sysw .btns2 button,#sysw .ptg{min-height:0;min-width:0;height:26px;padding:0 9px;border:1px solid #8a929c;border-radius:2px;background:linear-gradient(#f5f6f8,#d3d7dc);font:600 12px Tahoma,system-ui;color:#222;margin:0;box-shadow:none}#sysw .ptg.on{background:#3a4a5c;color:#fff}
#sysw .pdl .pst{padding:1px 7px 3px 25px;display:flex}#sysw .pdl .pst button{flex:1;padding:0}#sysw .pdl .fsg{display:flex;gap:3px;padding:1px 7px 4px}#sysw .pdl .fsg button{flex:1;padding:0;font-size:10.5px}#sysw .pdl .fsg button.on{background:#3a4a5c;color:#fff}
#sysw .pdl .gr{position:relative;height:90px;margin:2px 7px 6px;display:flex;gap:3px;justify-content:flex-end;padding-left:26px}#sysw .pdl .sc{position:absolute;left:0;top:0;bottom:0;width:22px;font-size:9px;color:#667}#sysw .pdl .sc span{position:absolute;right:2px;transform:translateY(50%)}#sysw .pdl .b{position:relative;background:#fff;border:1px solid #888}#sysw .pdl .b1{width:22px}#sysw .pdl .b2{width:12px;background:#d9dbdf}#sysw .pdl .b i{position:absolute;left:0;right:0;bottom:0;background:#00c4c8}#sysw .pdl .b2 i{background:#f2d600}#sysw .pdl .b u{position:absolute;left:-8px;width:0;height:0;border:5px solid transparent;border-left:8px solid #1ec24a;border-right:0;transform:translateY(50%)}
#sysw .pdl .r{display:flex;align-items:center;gap:2px;padding:1px 5px}#sysw .pdl .r .n{width:30px;color:#556;font-size:10.5px}#sysw .pdl .r .m{width:3px;height:16px}#sysw .pdl .r .v{flex:1;min-width:0;background:#f1f3f1;border:1px solid #cfd3d8;text-align:right;padding:1px 3px;font:11.5px ui-monospace,monospace}#sysw .pdl .r .v.md{text-align:left}#sysw .pdl .r .un{width:28px;font-size:9px;color:#667}
#sysw .btns2{padding:4px 0}#sysw .pnote{margin:8px 0 2px;color:#445;font-size:11.5px;line-height:1.45}
#sysw .cn{display:flex;flex-wrap:wrap;gap:4px;align-items:stretch;margin:4px 0 8px}#sysw .cn div{flex:1 1 90px;background:#f1f3f1;border:1px solid #8a929c;padding:4px 6px;display:flex;flex-direction:column}#sysw .cn small{color:#667;font-size:10px}#sysw .cn em{font:600 11px ui-monospace,monospace;font-style:normal;color:#07a}#sysw .cn>span{align-self:center;color:#667;font-size:10px}
#sysw .zc{position:absolute;left:6px;bottom:8px;display:flex;flex-direction:column;gap:4px;z-index:3}#sysw .zc button{width:34px;height:34px;border-radius:8px;border:1px solid #6b7480;background:#2a2f34e6;color:#e6e8ea;font:600 18px system-ui;padding:0}
#sysw .fpl{position:absolute;inset:0;pointer-events:none;z-index:4}
.fpl .fp{position:absolute;pointer-events:auto;width:158px;background:#c9ccd1;border:1px solid #5d6670;box-shadow:2px 3px 8px rgba(0,0,0,.45);font:11px Tahoma,system-ui,sans-serif;color:#111;user-select:none;-webkit-user-select:none;padding-bottom:5px}
.fpl .fp .grip{background:#3a4a5c;color:#cfd6de;height:14px;display:flex;justify-content:space-between;align-items:center;touch-action:none;cursor:move;padding:0 5px;font-size:10px;letter-spacing:1px}.fpl .fp .grip i{font-style:normal;padding:0 4px;font-size:12px;cursor:pointer}
.fpl .fp .ftg{padding:3px 8px 0;font:700 14px Tahoma,system-ui;color:#000}.fpl .fp .ds{padding:0 8px 2px;font-size:11px;color:#222}
.fpl .fp .lp{padding:1px 8px 3px;display:flex;align-items:center;gap:6px}.fpl .fp .lp small{font-size:10px;color:#444}
.fpl .fp .dd{flex:1;min-width:0;height:20px;line-height:18px;background:#f2f3f4;border:1px solid #7d848c;padding:0 16px 0 5px;font:11.5px Tahoma,system-ui;color:#111;position:relative;cursor:pointer;box-sizing:border-box}.fpl .fp .dd::after,#sysw .pdl .dd::after{content:"";position:absolute;right:5px;top:7px;border:4px solid transparent;border-top:5px solid #333}
.fpl .fp .gr{display:flex;justify-content:center;padding:0 4px;border-top:1px solid #aab0b8}.fpl .fp .gr svg{width:150px;height:98px;display:block}
.fpl .fp .ic{display:flex;justify-content:space-between;padding:1px 8px 2px;border-bottom:1px solid #aab0b8}
.fpl .fp .sc2{padding:3px 8px 1px;font-weight:700;font-size:11.5px}
.fpl .fp .r{display:flex;align-items:center;gap:3px;padding:2px 6px}.fpl .fp .r .n{width:20px;color:#333;font-size:11px}.fpl .fp .r .m{width:4px;height:20px;flex:none}.fpl .fp .r .v{flex:1;min-width:0;height:20px;line-height:18px;box-sizing:border-box;background:#f2f3f4;border:1px solid #7d848c;text-align:right;padding:0 5px;font:13px Tahoma,system-ui;color:#000}.fpl .fp .r .v.tap{cursor:pointer;background:#fff}.fpl .fp .r .un{width:36px;font-size:10px;color:#333}
.fpl .fp .fsg{display:flex;gap:3px;padding:2px 8px 2px}.fpl .fp button{min-height:0;min-width:0;height:24px;box-shadow:none;margin:0;flex:1;padding:0;font:600 12px Tahoma,system-ui;border:1px solid #7d848c;border-radius:2px;background:linear-gradient(#f5f6f8,#d3d7dc);color:#222;touch-action:manipulation}
#sysw .swpop{position:absolute;inset:0;pointer-events:none;z-index:6}
.fpop{position:absolute;pointer-events:auto;background:#eceef0;border:1px solid #4c5560;box-shadow:0 4px 14px rgba(0,0,0,.55);font:12px Tahoma,system-ui;color:#111;z-index:7}
.fpop.menu div{padding:8px 14px;border-bottom:1px solid #d0d4d8;cursor:pointer;white-space:nowrap}.fpop.menu div.s{background:#cfe3ff;font-weight:700}.fpop.menu div:last-child{border:0}
.fpop.pad{width:210px;padding:6px}.fpop.pad .h{display:flex;justify-content:space-between;font-size:10.5px;color:#333;margin-bottom:3px}.fpop.pad .d{background:#fff;border:1px solid #7d848c;text-align:right;font:600 18px ui-monospace,monospace;padding:3px 6px;min-height:26px}.fpop.pad .msg{min-height:14px;color:#c00;font-size:10.5px;margin:2px 0}
.fpop.pad .g{display:grid;grid-template-columns:repeat(4,1fr);gap:4px}.fpop.pad .g span{background:linear-gradient(#f9fafb,#d2d6db);border:1px solid #7d848c;border-radius:3px;text-align:center;padding:9px 0;font:600 15px system-ui;cursor:pointer;touch-action:manipulation}.fpop.pad .g .e{background:#2d7d46;color:#fff;grid-row:span 2;display:flex;align-items:center;justify-content:center}.fpop.pad .g .x,.fpop.pad .g .e{font-size:11.5px;padding:9px 0}
#sysw .pdl .dd{flex:1;min-width:0;height:20px;line-height:18px;box-sizing:border-box;background:#f2f3f4;border:1px solid #7d848c;padding:0 16px 0 5px;font:11.5px Tahoma,system-ui;position:relative;cursor:pointer}#sysw .tap{cursor:pointer;background:#fff!important;outline:1px dashed #8aa}
#sysw .tabs{display:flex;gap:4px;overflow-x:auto;padding:5px 6px;background:#1d2125}#sysw .tabs button{flex:0 0 auto;background:none;border:1px solid #3a4148;color:#cfd4d9;border-radius:999px;padding:5px 10px;font-size:12.5px}#sysw .tabs button.on{background:#e6e8ea;color:#15181b}
/* Experion */
.ex{background:#c6c9ce;min-height:100%;color:#000;font-family:Tahoma,Verdana,sans-serif}
.ex .hdr{display:flex;align-items:center;gap:6px;background:#3a4a5c;color:#fff;padding:5px 8px;font-size:12px}.ex .hdr .alm{flex:1;background:#000;color:#ff3b30;padding:3px 6px;font-family:monospace;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ex .menu{display:flex;flex-wrap:wrap;gap:3px;background:#9aa3ad;padding:4px}.ex .menu button{background:linear-gradient(#f3f4f6,#cfd3d8);border:1px solid #6b7480;border-radius:2px;padding:5px 8px;font:12px Tahoma}
.ex .gfx{position:relative;margin:8px;background:#b9bdc3;border:1px solid #7a828c;height:340px}
.ex .ib{position:absolute;display:flex;flex-direction:column;align-items:stretch;cursor:pointer;min-width:58px;text-align:center}.ex .ib b{background:#eef0f2;border:2px solid #20262c;font:700 10.5px Tahoma,Verdana,sans-serif;padding:3px 4px;color:#000;white-space:nowrap}.ex .ib span{background:#000;color:#00e5ff;font:600 10.5px ui-monospace,monospace;padding:1px 3px;white-space:nowrap}.ex .ib.al span{color:#ff3b30;animation:exb 1s steps(2) infinite}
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

/* ---------- dropdown menu + number pad (own widgets: they survive the 0.5 s screen refresh) ---------- */
const popLayer = () => document.getElementById('swPop');
const popClose = () => { const L = popLayer(); L && L.querySelectorAll('.fpop').forEach(x => x.remove()) };
const popPlace = (box, anchor) => { const L = popLayer(); if (!L) return; const lr = L.getBoundingClientRect(), ar = anchor.getBoundingClientRect(); L.appendChild(box);
  const bw = box.offsetWidth, bh = box.offsetHeight; let x = ar.left - lr.left, y = ar.bottom - lr.top + 2; if (x + bw > lr.width - 4) x = lr.width - bw - 4; if (y + bh > lr.height - 4) y = Math.max(4, ar.top - lr.top - bh - 2); box.style.left = Math.max(4, x) + 'px'; box.style.top = Math.max(4, y) + 'px' };
const DD = {
  md: {items: () => ['MAN', 'AUTO', 'CAS'], cur: () => P.mode, pick: v => { if (v === 'CAS') { toast('CAS (cascade) is not available in this model'); return } if (v === 'AUTO' && P.mode !== 'AUTO') P.ep = P.sp - P.ft; P.mode = v }},
  at: {items: () => ['OPERATOR', 'PROGRAM'], cur: () => P.attr, pick: v => { P.attr = v }},
  rem: {items: () => ['LOCAL', 'REMOTE'], cur: () => P.rem || 'LOCAL', pick: v => { P.rem = v }},
  lp: {items: () => ['Main'], cur: () => 'Main', pick: () => {}}
};
const openDd = (anchor, st) => { const d = DD[anchor.dataset.dd]; if (!d) return; popClose();
  const m = document.createElement('div'); m.className = 'fpop menu'; m.style.minWidth = anchor.offsetWidth + 'px';
  d.items().forEach(it => { const r = document.createElement('div'); r.textContent = it; if (it === d.cur()) r.className = 's'; r.onclick = e => { e.stopPropagation(); d.pick(it); popClose(); st.redraw && st.redraw() }; m.appendChild(r) });
  popPlace(m, anchor) };
const F = () => P.fa;
const NUMS = {
  sp: {t: 'SP', u: 'm³/h', dec: 2, lo: () => P.spLo, hi: () => P.spHi, get: () => P.sp, set: v => { P.sp = v }},
  op: {t: 'OP', u: '%', dec: 2, lo: () => P.opLo, hi: () => P.opHi, get: () => P.op, set: v => { P.op = v }, guard: () => P.mode === 'MAN' || (toast('OP can only be changed in MAN'), false)},
  kp: {t: 'Gain', u: '', dec: 2, lo: () => 0, hi: () => 10, get: () => P.kp, set: v => { P.kp = v }},
  ti: {t: 'Reset T1', u: 'min', dec: 2, lo: () => 0.05, hi: () => 10, get: () => P.ti, set: v => { P.ti = v }},
  spHi: {t: 'SP high limit', u: 'm³/h', dec: 0, lo: () => P.spLo + 5, hi: () => 100, get: () => P.spHi, set: v => { P.spHi = v; P.sp = Math.min(P.sp, v) }},
  spLo: {t: 'SP low limit', u: 'm³/h', dec: 0, lo: () => 0, hi: () => P.spHi - 5, get: () => P.spLo, set: v => { P.spLo = v; P.sp = Math.max(P.sp, v) }},
  opHi: {t: 'OP high limit', u: '%', dec: 0, lo: () => P.opLo + 5, hi: () => 100, get: () => P.opHi, set: v => { P.opHi = v }},
  opLo: {t: 'OP low limit', u: '%', dec: 0, lo: () => 0, hi: () => P.opHi - 5, get: () => P.opLo, set: v => { P.opLo = v }},
  fahh: {t: 'PV high-high', u: 'm³/h', dec: 0, lo: () => F().hi, hi: () => 100, get: () => F().hh, set: v => { F().hh = v }},
  fahi: {t: 'PV high', u: 'm³/h', dec: 0, lo: () => F().lo + 5, hi: () => F().hh, get: () => F().hi, set: v => { F().hi = v }},
  falo: {t: 'PV low', u: 'm³/h', dec: 0, lo: () => F().ll, hi: () => F().hi - 5, get: () => F().lo, set: v => { F().lo = v }},
  fall: {t: 'PV low-low', u: 'm³/h', dec: 0, lo: () => 0, hi: () => F().lo, get: () => F().ll, set: v => { F().ll = v }}
};
const openNum = (anchor, st) => { const c = NUMS[anchor.dataset.num]; if (!c) return; if (c.guard && !c.guard()) return; popClose();
  let buf = ''; const lo = c.lo(), hi = c.hi();
  const b = document.createElement('div'); b.className = 'fpop pad';
  b.innerHTML = `<div class="h"><span>${h(c.t)} (${lo} – ${hi})</span><span>${h(c.u)}</span></div><div class="d"></div><div class="msg"></div><div class="g">${['7', '8', '9', '⌫', '4', '5', '6', 'Cancel', '1', '2', '3', 'Enter', '0', '.', '−'].map(k => `<span data-k="${k}" class="${k === 'Enter' ? 'e' : k === 'Cancel' ? 'x' : ''}">${k}</span>`).join('')}</div>`;
  const d = b.querySelector('.d'), msg = b.querySelector('.msg');
  const show = () => { d.textContent = buf === '' ? Number(c.get()).toFixed(c.dec) : buf; d.style.opacity = buf === '' ? .55 : 1 }; show();
  b.addEventListener('click', e => { e.stopPropagation(); const k = e.target.closest('[data-k]'); if (!k) return; const v = k.dataset.k; msg.textContent = '';
    if (v === 'Cancel') return popClose();
    if (v === '⌫') buf = buf.slice(0, -1);
    else if (v === '−') buf = buf.startsWith('-') ? buf.slice(1) : '-' + buf;
    else if (v === '.') { if (!buf.includes('.')) buf = (buf === '' || buf === '-' ? buf + '0' : buf) + '.' }
    else if (v === 'Enter') { const n = parseFloat(buf); if (buf === '' ) return popClose(); if (isNaN(n) || n < lo - 1e-9 || n > hi + 1e-9) { msg.textContent = `Enter a value from ${lo} to ${hi}`; return } c.set(+n.toFixed(c.dec)); popClose(); st.redraw && st.redraw(); return }
    else if (buf.replace(/[-.]/g, '').length < 7) buf += v;
    show() });
  popPlace(b, anchor) };
const fpUi = (target, st) => { if (!target || !target.closest) return false; const dd = target.closest('[data-dd]'); if (dd) { openDd(dd, st); return true } const nm = target.closest('[data-num]'); if (nm) { openNum(nm, st); return true } return false };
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
      const lv = Math.max(0, Math.min(100, P.lt)), ly = 206 - lv * 1.36, pc = P.trip ? '#c62828' : P.pump ? '#2e8b57' : '#8d949c';
      const ib = (pt, tag, val, x, y, bad) => `<div class="ib ${bad ? 'al' : ''}" data-pt="${pt}" style="left:${x}px;top:${y}px"><b>${tag}</b><span>${val}</span></div>`;
      morph(v, `<div class="gfx"><svg viewBox="0 0 360 340" style="width:100%;height:100%"><defs>
        <linearGradient id="gM" x1="0" x2="1"><stop offset="0" stop-color="#6f7780"/><stop offset=".28" stop-color="#e4e8ec"/><stop offset=".55" stop-color="#aab1b9"/><stop offset="1" stop-color="#5d656e"/></linearGradient>
        <linearGradient id="gL" x1="0" x2="1"><stop offset="0" stop-color="#2f5f93"/><stop offset=".4" stop-color="#6fa0d2"/><stop offset="1" stop-color="#28527f"/></linearGradient>
        <linearGradient id="gP" x1="0" x2="1"><stop offset="0" stop-color="#7c848d"/><stop offset=".4" stop-color="#d7dbe0"/><stop offset="1" stop-color="#6b737c"/></linearGradient>
        <linearGradient id="gV" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#e6e9ec"/><stop offset="1" stop-color="#8b929a"/></linearGradient>
        <radialGradient id="gD" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#f2f4f6"/><stop offset="1" stop-color="#7d858e"/></radialGradient>
        <linearGradient id="gF" x1="0" x2="1"><stop offset="0" stop-color="#3d6fa8"/><stop offset=".5" stop-color="#7fb0e0"/><stop offset="1" stop-color="#3d6fa8"/></linearGradient>
        <clipPath id="vc"><path d="M30 76 Q30 62 70 62 Q110 62 110 76 V196 Q110 212 70 212 Q30 212 30 196 Z"/></clipPath>
        <style>.fl{stroke-dasharray:8 6;animation:exf .6s linear infinite}@keyframes exf{to{stroke-dashoffset:-14}}</style></defs>
        <!-- pipes: metal tubes with highlight -->
        <path d="M0 40 H70 V62" stroke="#4a5058" stroke-width="7" fill="none"/><path d="M0 40 H70 V62" stroke="#a9b0b8" stroke-width="3" fill="none"/>${P.xvIn ? '<path d="M0 40 H70 V62" stroke="#2a6fb0" stroke-width="2" fill="none" class="fl"/>' : ''}
        <path d="M108 196 H158" stroke="#4a5058" stroke-width="7"/><path d="M108 196 H158" stroke="#a9b0b8" stroke-width="3"/>${flowing ? '<path d="M110 196 H158" stroke="#2a6fb0" stroke-width="2" class="fl"/>' : ''}
        <path d="M176 178 V150 H250 V110 H334" stroke="#4a5058" stroke-width="7" fill="none"/><path d="M176 178 V150 H250 V110 H334" stroke="#a9b0b8" stroke-width="3" fill="none"/>${flowing ? '<path d="M176 178 V150 H250 V110 H334" stroke="#2a6fb0" stroke-width="2" fill="none" class="fl"/>' : ''}
        <!-- inlet isolation valve XV-099 with spring-return actuator -->
        <path d="M28 31 L28 49 L48 31 L48 49 Z" fill="${P.xvIn ? '#3fa56a' : '#d04a3a'}" stroke="#222" stroke-width="1.5"/><line x1="38" y1="40" x2="38" y2="22" stroke="#222" stroke-width="2"/><rect x="29" y="12" width="18" height="10" rx="3" fill="url(#gV)" stroke="#222"/><rect x="26" y="38" width="3" height="4" fill="#555"/>
        <!-- vessel T-100: dished heads, shell shading, flanges, nozzles, level glass -->
        <path d="M30 76 Q30 62 70 62 Q110 62 110 76 V196 Q110 212 70 212 Q30 212 30 196 Z" fill="url(#gM)" stroke="#2b3036" stroke-width="1.6"/>
        <g clip-path="url(#vc)"><rect x="30" y="${ly}" width="80" height="${212 - ly}" fill="url(#gL)" opacity=".85"/><path d="M30 ${ly} Q50 ${ly - 2} 70 ${ly} T110 ${ly}" fill="none" stroke="#cfe6ff" stroke-width="1" opacity=".7"/></g>
        <path d="M30 76 Q70 84 110 76" fill="none" stroke="#2b3036" stroke-opacity=".5"/><path d="M30 196 Q70 188 110 196" fill="none" stroke="#2b3036" stroke-opacity=".5"/>
        <rect x="62" y="58" width="16" height="5" fill="url(#gP)" stroke="#2b3036"/><rect x="104" y="190" width="9" height="12" fill="url(#gP)" stroke="#2b3036"/>
        <rect x="24" y="${210 - 30}" width="7" height="3" fill="#555"/><path d="M26 212 L26 226 M114 212 L114 226" stroke="#555" stroke-width="3"/><rect x="20" y="224" width="100" height="5" fill="#59616a" stroke="#2b3036"/>
        <rect x="118" y="84" width="8" height="118" rx="2" fill="#dfe6ec" stroke="#2b3036"/><rect x="119.5" y="${ly}" width="5" height="${Math.max(0, 202 - ly)}" fill="url(#gF)"/><line x1="110" y1="88" x2="118" y2="88" stroke="#2b3036" stroke-width="2"/><line x1="110" y1="200" x2="118" y2="200" stroke="#2b3036" stroke-width="2"/>
        <line x1="30" y1="${206 - 90 * 1.36}" x2="110" y2="${206 - 90 * 1.36}" stroke="#c62828" stroke-dasharray="3 3" opacity=".6"/><line x1="30" y1="${206 - 10 * 1.36}" x2="110" y2="${206 - 10 * 1.36}" stroke="#c62828" stroke-dasharray="3 3" opacity=".6"/>
        <text x="70" y="244" text-anchor="middle" font-size="11" font-weight="700">T-100</text>
        <!-- pump P-100: volute casing, flanges, coupling, finned motor, base plate -->
        <rect x="150" y="226" width="96" height="6" fill="#59616a" stroke="#2b3036"/><rect x="164" y="212" width="24" height="14" fill="url(#gP)" stroke="#2b3036"/>
        <rect x="190" y="190" width="10" height="12" fill="#444"/><rect x="200" y="184" width="46" height="28" rx="3" fill="${pc}" stroke="#2b3036" stroke-width="1.4"/>${[206, 212, 218, 224, 230, 236, 242].map(x => `<line x1="${x}" y1="185" x2="${x}" y2="211" stroke="#000" stroke-opacity=".3"/>`).join('')}<rect x="204" y="180" width="10" height="5" fill="#333"/>
        <circle cx="176" cy="196" r="19" fill="url(#gD)" stroke="#2b3036" stroke-width="1.6"/><path d="M176 196 m-11 0 a11 11 0 1 1 11 11" fill="none" stroke="#2b3036" stroke-opacity=".45"/><circle cx="176" cy="196" r="4" fill="#4b525a"/><rect x="170" y="174" width="12" height="6" fill="url(#gP)" stroke="#2b3036"/><rect x="154" y="192" width="6" height="9" fill="url(#gP)" stroke="#2b3036"/>
        <text x="176" y="248" text-anchor="middle" font-size="11" font-weight="700">P-100</text>
        <!-- control valve FV-100: bow-tie body, bonnet, yoke, actuator, positioner -->
        <path d="M258 99 L258 121 L290 99 L290 121 Z" fill="url(#gP)" stroke="#222" stroke-width="1.6"/><rect x="270" y="92" width="8" height="8" fill="url(#gP)" stroke="#222"/><rect x="256" y="96" width="3" height="28" fill="#555"/><rect x="289" y="96" width="3" height="28" fill="#555"/>
        <path d="M268 92 L268 ${vy - 4} M280 92 L280 ${vy - 4}" stroke="#444" stroke-width="2"/><line x1="274" y1="92" x2="274" y2="${vy}" stroke="#bbb" stroke-width="2"/>
        <path d="M258 ${vy - 4} Q258 ${vy - 24} 274 ${vy - 24} Q290 ${vy - 24} 290 ${vy - 4} Z" fill="url(#gD)" stroke="#222" stroke-width="1.5"/><rect x="292" y="${vy - 18}" width="14" height="12" rx="2" fill="#2f3f55" stroke="#111"/><path d="M290 ${vy - 12} H292" stroke="#111"/>
        <text x="274" y="140" text-anchor="middle" font-size="11" font-weight="700">FV-100</text><text x="318" y="${vy - 8}" font-size="10" fill="#222">${P.op.toFixed(0)} %</text></svg>
        ${ib('FI-099', 'FI-099', (P.xvIn ? P.fin : 0).toFixed(0) + ' m³/h', 84, 10)}
        ${ib('LIC-100', 'LIC-100', P.lt.toFixed(1) + ' %', 130, 70, al('LT-HI') || al('LT-LO'))}
        ${ib('FIC-100', 'FIC-100', P.ft.toFixed(1) + ' m³/h', 236, 150)}
        ${ib('PT-101', 'PT-101', (P.ptRead === -999 ? '?????' : P.ptRead.toFixed(1)) + ' bar', 190, 108, al('PT-BAD') || P.trip)}
        ${ib('XS-101', 'P-100', P.trip ? 'TRIPPED' : P.pump ? 'RUNNING' : 'STOPPED', 258, 232, P.trip)}
        </div><div class="sysinfo">Tap a value to open its faceplate. FIC-100 SP sets the flow: SP 0 closes FV-100 — the pump keeps running (as in a real plant) but the DCS minimum-flow interlock stops it after 15 s; the tank fills from the inlet and XV-099 closes at level high-high. The SIS trips the pump if PT-101 falls below 30 bar.</div>`) }
    else if (st.view === 'alm' || st.view === 'evt') morph(v, `<table class="list"><tr><th>Time</th><th>Pri</th><th>Description</th><th>State</th></tr>${(st.view === 'alm' ? P.alarms : P.alarms.concat([{id: 'e1', txt: 'Operator changed FIC-100 SP', pri: 'Event', t: new Date()}])).map(a => `<tr class="${P.acked[a.id] ? 'k' : a.pri === 'Urgent' ? 'u' : ''}"><td>${a.t.toLocaleTimeString()}</td><td>${a.pri}</td><td>${h(a.txt)}</td><td>${P.acked[a.id] ? 'ACK' : 'UNACK'}</td></tr>`).join('') || '<tr><td colspan=4>No alarms</td></tr>'}</table>`);
    else if (st.view === 'pd') morph(v, pdHtml(st));
    else if (st.view === 'trd') { st.hist = st.hist || []; morph(v, `<div style="margin:8px;background:#000;height:220px"><svg viewBox="0 0 300 200" style="width:100%;height:100%"><polyline fill="none" stroke="#00e5ff" points="${st.hist.map((p, i) => i * 3 + ',' + (200 - p[0] * 2)).join(' ')}"/><polyline fill="none" stroke="#fff" stroke-dasharray="4 3" points="${st.hist.map((p, i) => i * 3 + ',' + (200 - p[1] * 2)).join(' ')}"/><polyline fill="none" stroke="#ffcc00" points="${st.hist.map((p, i) => i * 3 + ',' + (200 - p[2] * 2)).join(' ')}"/></svg></div><p class="sysinfo">FIC-100: PV (cyan), SP (white), OP (yellow).</p>`) }
    else morph(v, `<table class="list"><tr><th>Node</th><th>Status</th></tr>${[['SERVER A (primary)', 'OK'], ['SERVER B (backup)', 'OK · synchronised'], ['C300_01 A', 'RUN · primary'], ['C300_01 B', 'BACKUP · synced'], ['FTE LAN A / B', 'OK / OK'], ['SM_01 (Safety Manager)', P.trip ? 'RUN · trip active' : 'RUN'], ['Series C IOM AI-HART 3', P.fault === 'ow' ? 'CHANNEL FAULT ch 5' : 'OK']].map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('')}</table>`);
    renderFp(st);
  };
  /* PID Point Detail (Experion style): left column = faceplate values, tabs = Main, Loop Tune, SetPoint, PV & OP, Alarms, Connections, Chart. Values are the live plant model. */
  const PDT = [['main', 'Main'], ['tune', 'Loop Tune'], ['sp', 'SetPoint'], ['pvop', 'PV & OP'], ['alm', 'Alarms'], ['con', 'Connections'], ['cht', 'Chart']];
  const fx = (v, n = 1) => Number(v).toFixed(n);
  const kv = (n, v, extra = '') => `<div class="pk"><span>${n}</span><b>${v}</b>${extra}</div>`;
  const dot = on => `<i class="pdot ${on ? 'on' : ''}"></i>`;
  const pdHtml = st => { st.pt = st.pt || 'main';
    const bad = false, pvPct = Math.max(0, Math.min(100, P.ft)), opPct = Math.max(0, Math.min(100, P.op)), f = P.fa;
    const left = `<div class="pdl"><div class="ptgl">FIC_100</div><div class="ds">FEED FLOW CONTROL</div><div class="gr"><div class="sc"><span style="bottom:0">0</span><span style="bottom:50%">50</span><span style="bottom:100%">100</span></div><div class="b b1"><i style="height:${pvPct}%"></i><u style="bottom:${Math.max(0, Math.min(100, P.sp))}%"></u></div><div class="b b2"><i style="height:${opPct}%"></i></div></div>
      <div class="r"><span class="n">SP</span><span class="m" style="background:#00a651"></span><span class="v tap" data-num="sp">${fx(P.sp, 2)}</span><span class="un">m³/h</span></div>
      <div class="r"><span class="n">PV</span><span class="m" style="background:#00bcd4"></span><span class="v">${fx(P.ft, 2)}</span><span class="un">m³/h</span></div>
      <div class="r"><span class="n">OP</span><span class="m" style="background:#d4c400"></span><span class="v tap" data-num="op">${fx(P.op, 2)}</span><span class="un">%</span></div>
      <div class="r"><span class="n">MD</span><span class="m" style="background:transparent"></span><div class="dd" data-dd="md">${P.mode}</div></div>
      <div class="r"><span class="n">MD attr</span><span class="m" style="background:transparent"></span><div class="dd" data-dd="at">${P.attr}</div></div></div>`;
    let body = '';
    if (st.pt === 'main') {
      const flags = [['PV HIGH-HIGH', P.ft > f.hh && f.en.hh], ['PV HIGH', P.ft > f.hi && f.en.hi], ['PV LOW', P.pump && !P.trip && P.ft < f.lo && f.en.lo && P.tick > 20], ['PV LOW-LOW', P.pump && !P.trip && P.ft < f.ll && f.en.ll && P.tick > 20], ['OP HIGH (limit)', P.op >= P.opHi - .01 && P.mode === 'AUTO'], ['OP LOW (limit)', P.op <= P.opLo + .01 && P.mode === 'AUTO']];
      body = `<div class="ph">Execution and control</div>${kv('Execution state', 'ACTIVE')}${kv('Control level', (P.mode === 'AUTO' ? 'PID active' : 'Manual'))}${kv('Windup status', P.wind > 0 ? '<span class="rd">HIGH windup</span>' : P.wind < 0 ? '<span class="rd">LOW windup</span>' : 'No windup')}${kv('Safety interlock', P.trip ? '<span class="rd">TRIPPED — pump</span>' : 'Normal')}
        <div class="ph">Alarm enable and summary</div>${flags.map(([n, on]) => `<div class="pk"><span>${n}</span>${dot(on)}</div>`).join('')}
        <div class="ph">Mode</div>${kv('Normal mode', P.nmode)}${kv('Normal mode attribute', P.attr)}${kv('Permit operator mode changes', 'PERMIT')}${kv('Permit external mode changes', 'NOTPERM')}
        <div class="ph">Assigned controller</div>${kv('Controller name', 'C300_01')}${kv('Execution environment', 'CEE_C300')}`;
    } else if (st.pt === 'tune') {
      body = `<div class="ph">Tuning (PID, equation B)</div><div class="pk"><span>Gain (GAIN)</span><b class="tap" data-num="kp">${fx(P.kp, 2)}</b></div><div class="pk"><span>Reset (T1, min)</span><b class="tap" data-num="ti">${fx(P.ti, 2)}</b></div><div class="pk"><span>Rate (T2, min)</span><b>0.00</b><em>not used here</em></div>
        <div class="pk"><span>Control equation</span><b>EQB</b></div><div class="btns2"><button data-pa="tune:default">Default tuning</button></div>
        <p class="pnote">Try it: set SP higher in AUTO. Too much gain or too short reset time makes the flow overshoot and oscillate; too little makes it slow. Real tuning follows the loop's own response — change one value at a time. ⚠ the plant here is a simple model.</p>`;
    } else if (st.pt === 'sp') {
      body = `<div class="ph">Setpoint</div>${kv('SP', fx(P.sp, 2) + ' m³/h')}<div class="pk"><span>SP high limit</span><b class="tap" data-num="spHi">${fx(P.spHi, 0)}</b></div><div class="pk"><span>SP low limit</span><b class="tap" data-num="spLo">${fx(P.spLo, 0)}</b></div>${kv('SP source', 'LOCAL (operator)')}
        <p class="pnote">SP cannot be set outside the limits. Lowering the SP high limit below the SP moves the SP down to it.</p>`;
    } else if (st.pt === 'pvop') {
      body = `<div class="ph">Process variable</div>${kv('PV', fx(P.ft, 2) + ' m³/h')}${kv('PV source', 'AUTO (AI channel)')}${kv('PV EU range', '0.0 – 100.0 m³/h')}${kv('PV status', 'NORMAL')}
        <div class="ph">Output</div>${kv('OP', fx(P.op, 2) + ' %')}<div class="pk"><span>OP high limit</span><b class="tap" data-num="opHi">${fx(P.opHi, 0)}</b></div><div class="pk"><span>OP low limit</span><b class="tap" data-num="opLo">${fx(P.opLo, 0)}</b></div>${kv('FV-100 position', fx(P.op, 1) + ' % open')}
        <p class="pnote">An OP high limit of 50 % holds the valve at half open. In AUTO the SP can then not be reached and the controller shows windup.</p>`;
    } else if (st.pt === 'alm') {
      const lim = (k, n) => `<div class="pk"><span>${n}</span><b class="tap" data-num="fa${k}">${fx(f[k], 0)}</b><button class="ptg ${f.en[k] ? 'on' : ''}" data-pa="faen:${k}">${f.en[k] ? 'Enabled' : 'Disabled'}</button></div>`;
      body = `<div class="ph">PV alarm limits (m³/h)</div>${lim('hh', 'PV high-high')}${lim('hi', 'PV high')}${lim('lo', 'PV low')}${lim('ll', 'PV low-low')}
        <p class="pnote">Limits are kept in order: high-high ≥ high > low ≥ low-low. Disabling an alarm hides it from the Alarm Summary — never disable a safety alarm without approval. ⚠ Priorities here: high-high / low-low = High, high / low = Low.</p>`;
    } else if (st.pt === 'con') {
      const ok = true;
      body = `<div class="ph">Block connections (flow loop)</div><div class="cn"><div><b>AICHANNEL</b><small>FT-100 · 4–20 mA</small><em>${fx(P.ft, 1)}</em></div><span>PV ▶</span><div><b>DATAACQ</b><small>PV conditioning, alarms</small><em>${fx(P.ft, 1)}</em></div><span>PV ▶</span><div><b>PID</b><small>FIC_100 · ${P.mode}</small><em>OP ${fx(P.op, 1)}</em></div><span>OP ▶</span><div><b>AOCHANNEL</b><small>FV-100 · 4–20 mA</small><em>${fx(4 + P.op * .16, 1)} mA</em></div></div>
        <div class="pk"><span>PID.PVSOURCE</span><b>DATAACQ.PV</b></div><div class="pk"><span>AOCHANNEL.OP</span><b>PID.OP</b></div><div class="pk"><span>PID.BACKCALCIN</span><b>AOCHANNEL.BACKCALCOUT</b></div>${kv('Connection status', ok ? 'All connected' : 'Broken')}
        <p class="pnote">This is the same chain as the Control Module you can build in the Logic simulator.</p>`;
    } else {
      const H = st.hist || [], pts = i => H.map((q, k) => (k * (300 / 100)) + ',' + (200 - q[i] * 2)).join(' ');
      body = `<div style="background:#000;height:200px;margin:0 0 6px"><svg viewBox="0 0 300 200" style="width:100%;height:100%"><polyline fill="none" stroke="#00e5ff" points="${pts(0)}"/><polyline fill="none" stroke="#fff" stroke-dasharray="4 3" points="${pts(1)}"/><polyline fill="none" stroke="#ffcc00" points="${pts(2)}"/></svg></div><p class="pnote"><span style="color:#00a0b0">PV</span> · <span style="color:#444">SP</span> · <span style="color:#a08800">OP</span> — last ${H.length} samples.</p>`;
    }
    return `<div class="pdw"><div class="pdh"><b>PID Point Detail</b><span>Location: Asset 100 · FIC_100</span></div><div class="pdb">${left}<div class="pdr"><div class="pdtabs">${PDT.map(([k, n]) => `<button data-pt2="${k}" class="${st.pt === k ? 'on' : ''}">${n}</button>`).join('')}</div><div class="pdp">${body}</div></div></div></div>` };
  const pdAct = (st, a) => { const [k, v] = a.split(':'), d = +v, f = P.fa;
    if (k === 'sp') P.sp = Math.max(P.spLo, Math.min(P.spHi, P.sp + d));
    else if (k === 'op') { if (P.mode === 'MAN') P.op = Math.max(P.opLo, Math.min(P.opHi, P.op + d)); else toast('OP can only be changed in MAN') }
    else if (k === 'md') { if (v === 'AUTO' && P.mode !== 'AUTO') { P.ep = P.sp - P.ft } P.mode = v }
    else if (k === 'at') P.attr = v;
    else if (k === 'kp') P.kp = Math.max(0, Math.min(10, +(P.kp + d).toFixed(2)));
    else if (k === 'ti') P.ti = Math.max(0.05, Math.min(10, +(P.ti + d).toFixed(2)));
    else if (k === 'tune') { P.kp = 0.8; P.ti = 0.3 }
    else if (k === 'spHi') { P.spHi = Math.max(P.spLo + 5, Math.min(100, P.spHi + d)); P.sp = Math.min(P.sp, P.spHi) }
    else if (k === 'spLo') { P.spLo = Math.max(0, Math.min(P.spHi - 5, P.spLo + d)); P.sp = Math.max(P.sp, P.spLo) }
    else if (k === 'opHi') P.opHi = Math.max(P.opLo + 5, Math.min(100, P.opHi + d));
    else if (k === 'opLo') P.opLo = Math.max(0, Math.min(P.opHi - 5, P.opLo + d));
    else if (k === 'fahh') f.hh = Math.max(f.hi, Math.min(100, f.hh + d)); else if (k === 'fahi') f.hi = Math.max(f.lo + 5, Math.min(f.hh, f.hi + d)); else if (k === 'falo') f.lo = Math.max(f.ll, Math.min(f.hi - 5, f.lo + d)); else if (k === 'fall') f.ll = Math.max(0, Math.min(f.lo, f.ll + d));
    else if (k === 'faen') { f.en[v] = f.en[v] ? 0 : 1; if (!f.en[v] && (v === 'hh' || v === 'll')) toast('A safety alarm was disabled — needs approval on a real plant') } };
  /* Faceplate in the Experion Station style: narrow grey panel, tag + description, loop, bar graph with scale, SP/PV/OP rows with colour marks, mode. Draggable; kept small so the picture stays visible. */
  const FPC = {
    'FIC-100': {d: 'Feed Flow Controller', sec: 'Flow', u: 'm³/h', lo: 0, hi: 100, pv: () => P.ft, sp: () => P.sp, op: () => P.op, ctl: 1, lp: 'Main'},
    'LIC-100': {d: 'Tank Level', sec: 'Level', u: '%', lo: 0, hi: 100, pv: () => P.lt, lp: 'Main', al: ['LT-HI', 'LT-LO']},
    'PT-101': {d: 'Pump Discharge Pressure', sec: 'Pressure', u: 'bar', lo: 0, hi: 100, pv: () => P.ptRead === -999 ? null : P.ptRead, lp: 'Main', al: ['PT-BAD']},
    'FI-099': {d: 'Inlet flow', u: 'm³/h', lo: 0, hi: 100, pv: () => P.xvIn ? P.fin : 0, lp: 'Main'},
    'XS-101': {d: 'Pump P-100 start / stop', pump: 1, lp: 'Main'}
  };
  const fpHtml = f => { const pt = f.pt, c = FPC[pt] || {d: '', u: '', lo: 0, hi: 100, pv: () => 0};
    const pv = c.pv ? c.pv() : null, bad = c.pv && pv === null, rng = c.hi - c.lo, pc = v => Math.max(0, Math.min(100, (v - c.lo) / rng * 100));
    const alarm = (c.al || []).some(id => P.alarms.find(a => a.id === id)) || (c.pump && P.trip);
    const Y = v => 92 - v * .86, HH = v => v * .86;   // 0..100 % -> svg y / height
    const lab = [0, 50, 100].map(t => `<text x="50" y="${Y(t) + 4}">${c.lo + rng * t / 100}</text><line x1="54" x2="60" y1="${Y(t)}" y2="${Y(t)}" stroke="#7a828c"/>`).join('');
    const bars = c.pv ? `<svg viewBox="0 0 150 98" data-dt="cht"><g font-size="10" fill="#555" text-anchor="end">${lab}</g>
      <rect x="62" y="5" width="34" height="88" fill="#fff" stroke="#7d848c"/><rect x="63" y="${Y(bad ? 0 : pc(pv))}" width="32" height="${bad ? 0 : HH(pc(pv))}" fill="#12c7c9"/>
      <rect x="99" y="5" width="9" height="88" fill="#d6d9de" stroke="#7d848c"/><rect x="100" y="${Y(c.op ? pc(c.op()) : 0)}" width="7" height="${c.op ? HH(pc(c.op())) : 0}" fill="#f3d800"/>
      <rect x="111" y="5" width="32" height="88" fill="#fff" stroke="#7d848c"/><rect x="112" y="${Y(c.op ? pc(c.op()) * .72 : 0)}" width="30" height="${c.op ? HH(pc(c.op())) * .72 : 0}" fill="#bfb400" opacity=".8"/>
      ${c.sp ? `<polygon points="50,${Y(pc(c.sp())) - 5} 61,${Y(pc(c.sp()))} 50,${Y(pc(c.sp())) + 5}" fill="#1fc04c"/>` : ''}</svg>` : '';
    const ic = `<div class="ic"><svg width="22" height="20" viewBox="0 0 26 24" style="visibility:${alarm ? 'visible' : 'hidden'}"><path d="M13 2 L25 22 H1 Z" fill="#f2bf17" stroke="#7a5a00" stroke-width="1.5"/><rect x="11.8" y="8" width="2.4" height="7" fill="#222"/><circle cx="13" cy="18.5" r="1.4" fill="#222"/></svg><svg width="22" height="20" viewBox="0 0 26 24"><path d="M3 20 L8 8 L18 3 L22 7 L17 17 Z" fill="#7e9fd0" stroke="#456"/><path d="M2 22 H16" stroke="#456" stroke-width="2"/></svg></div>`;
    const row = (n, col, v, unit, num) => `<div class="r"><span class="n">${n}</span><span class="m" style="background:${col}"></span><span class="v${num ? ' tap' : ''}" ${num ? `data-num="${num}"` : ''}>${v}</span><span class="un">${unit}</span></div>`;
    let body;
    if (c.pump) body = `<div class="sc2">Pump</div>${row('ST', '#00bcd4', P.trip ? 'TRIPPED' : P.pump ? 'RUNNING' : 'STOPPED', '')}<div class="fsg"><button data-fa="pmp:1">START</button><button data-fa="pmp:0">STOP</button></div>`;
    else body = `<div class="sc2">${h(c.sec || 'Flow')}</div>${c.sp ? row('SP', '#1fa84a', c.sp().toFixed(2), c.u, 'sp') : ''}${row('PV', '#15bcc4', bad ? 'BAD' : pv.toFixed(2), c.u)}${c.op ? row('OP', '#d6c600', c.op().toFixed(2), '%', 'op') : ''}${c.ctl ? `<div class="r"><span class="n">MD</span><span class="m" style="background:transparent"></span><div class="dd" data-dd="md">${P.mode}</div></div><div class="r"><span class="n"></span><span class="m" style="background:transparent"></span><div class="dd" data-dd="rem">${P.rem || 'LOCAL'}</div></div>` : ''}`;
    return `<div class="fp" data-fid="${pt}" style="left:${f.x}px;top:${f.y}px"><div class="grip" data-drag><span>⋮⋮</span><i data-fa="x">✕</i></div><div class="ftg" data-dt="pd">${pt.replace('-', '_')}</div><div class="ds">${h(c.d)}</div><div class="lp"><small>LP</small><div class="dd" data-dd="lp">${c.lp || 'Main'}</div></div>${c.pv ? `<div class="gr">${bars}</div>${ic}` : ''}${body}</div>` };
  const FPPOS = SCR._fpPos = SCR._fpPos || {};
  const fpLayer = () => document.getElementById('swFpl');
  const renderFp = st => { const L = fpLayer(); if (!L) return; morph(L, st.view === 'gfx' ? (st.fps || []).map(f => fpHtml(f)).join('') : '') };
  const openFp = (st, pt) => { st.fps = st.fps || []; const i = st.fps.findIndex(f => f.pt === pt); if (i >= 0) { st.fps.push(st.fps.splice(i, 1)[0]); return }
    const L = fpLayer(), W = L ? L.clientWidth : 360, H = L ? L.clientHeight : 600; const n = st.fps.length, pos = FPPOS[pt] || {x: n % 2 === 0 ? Math.max(4, W - 162) : 4, y: 70 + Math.floor(n / 2) * 40};
    st.fps.push({pt, x: pos.x, y: pos.y}); if (st.fps.length > 3) st.fps.shift() };
  el.onclick = e => { if (fpUi(e.target, st)) return; const t = e.target.closest ? (e.target.closest('[data-pa],[data-pt2]') || e.target) : e.target;
    if (t.dataset.pt2) { st.pt = t.dataset.pt2; return draw() }
    if (t.dataset.pa) { pdAct(st, t.dataset.pa); return draw() }
    if (t.dataset.v) { st.view = t.dataset.v; return SCR.exp.render(el, st) }
    if (t.dataset.ack) { P.alarms.forEach(a => P.acked[a.id] = 1); toast('Alarms acknowledged') }
    const val = t.closest('[data-pt]'); if (val) openFp(st, val.dataset.pt);
    if (t.dataset.md) P.mode = t.dataset.md; if (t.dataset.sp) P.sp = Math.max(0, Math.min(100, P.sp + +t.dataset.sp)); if (t.dataset.op) { if (P.mode === 'MAN') P.op = Math.max(0, Math.min(100, P.op + +t.dataset.op)); else toast('OP can only be changed in MAN') }
    if (t.dataset.pmp) { if (t.dataset.pmp === '1' && P.trip) toast('Start blocked — trip is latched in the SIS. Reset in Safety Builder first.'); else if (t.dataset.pmp === '1' && P.lt < 12) toast('Start blocked — tank level low (LSLL-100)'); else { P.pump = +t.dataset.pmp; if (P.pump) { P.why = ''; P.lowT = 0 } } }
    draw() };
  st.click = el.onclick; st.redraw = draw;
  draw(); st.iv = setInterval(() => { { st.hist = (st.hist || []).concat([[P.ft, P.sp, P.op]]).slice(-100) } draw(); const a = el.querySelector('.alm'); if (a) { const t2 = P.alarms.find(x => !P.acked[x.id]); a.textContent = t2 ? '■ ' + t2.txt : 'No unacknowledged alarms' } }, 500);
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
      <p>Force PT-101 value: <input id="sbFv" type="text" inputmode="decimal" value="60" style="width:70px"> bar <button class="tb" id="sbF">Force</button> <button class="tb" id="sbUF">Remove force</button></p>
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
  w.innerHTML = `<div class="top"><button id="swBack">‹</button><b>System practice</b><button id="swPlant">Reset plant</button></div><div class="tabs">${ORDER.map(k => `<button data-s="${k}">${SCR[k].name}</button>`).join('')}</div><div class="zwrap"><div class="zv" id="swZv"><div class="scr" id="swScr"></div></div><div class="fpl" id="swFpl"></div><div class="swpop" id="swPop"></div><div class="zc"><button data-z="1" aria-label="Zoom in">+</button><button data-z="-1" aria-label="Zoom out">−</button><button data-z="0" aria-label="Reset zoom">⟲</button></div></div>`;
  document.body.appendChild(w);
  const Z = {z: 1, x: 0, y: 0};
  const zv = $q('#swZv', w), zs = $q('#swScr', w), fpl = $q('#swFpl', w);
  const zApply = () => { const W = zv.clientWidth, H = zv.clientHeight; Z.z = Math.max(1, Math.min(4, Z.z)); Z.x = Math.min(0, Math.max(W - W * Z.z, Z.x)); Z.y = Math.min(0, Math.max(H - H * Z.z, Z.y)); zs.style.transform = Z.z === 1 ? '' : `translate(${Z.x}px,${Z.y}px) scale(${Z.z})`; zs.style.overflow = Z.z === 1 ? 'auto' : 'hidden' };
  const zAt = (nz, cx, cy) => { const k = Math.max(1, Math.min(4, nz)) / Z.z; Z.x = cx - (cx - Z.x) * k; Z.y = cy - (cy - Z.y) * k; Z.z *= k; zApply() };
  w.querySelector('.zc').onclick = e => { const b = e.target.closest('[data-z]'); if (!b) return; const d = +b.dataset.z, W = zv.clientWidth, H = zv.clientHeight; if (d === 0) { Z.z = 1; Z.x = Z.y = 0; zApply() } else zAt(Z.z * (d > 0 ? 1.4 : 1 / 1.4), W / 2, H / 2) };
  // two-finger pinch + one-finger pan (only when zoomed in; at 1x the screen scrolls normally)
  let tp = null;
  const dist = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  zv.addEventListener('touchstart', e => { const r = zv.getBoundingClientRect(); if (e.touches.length === 2) tp = {d: dist(e.touches), z: Z.z, x: Z.x, y: Z.y, cx: (e.touches[0].clientX + e.touches[1].clientX) / 2 - r.left, cy: (e.touches[0].clientY + e.touches[1].clientY) / 2 - r.top}; else if (e.touches.length === 1) tp = {px: e.touches[0].clientX, py: e.touches[0].clientY, x: Z.x, y: Z.y} }, {passive: true});
  zv.addEventListener('touchmove', e => { if (!tp) return;
    if (e.touches.length === 2 && tp.d) { e.preventDefault(); Z.z = tp.z; Z.x = tp.x; Z.y = tp.y; zAt(tp.z * dist(e.touches) / tp.d, tp.cx, tp.cy) }
    else if (e.touches.length === 1 && tp.px !== undefined && Z.z > 1) { e.preventDefault(); Z.x = tp.x + e.touches[0].clientX - tp.px; Z.y = tp.y + e.touches[0].clientY - tp.py; zApply() } }, {passive: false});
  zv.addEventListener('touchend', e => { if (e.touches.length === 0) tp = null; else if (e.touches.length === 1) tp = {px: e.touches[0].clientX, py: e.touches[0].clientY, x: Z.x, y: Z.y} }, {passive: true});
  zv.addEventListener('dblclick', e => { const r = zv.getBoundingClientRect(); if (Z.z > 1) { Z.z = 1; Z.x = Z.y = 0; zApply() } else zAt(2, e.clientX - r.left, e.clientY - r.top) });
  // faceplates: drag by the title bar; buttons act on the plant (hold ± to repeat)
  let drag = null, rep = null;
  const stopRep = () => { clearTimeout(rep); clearInterval(rep); rep = null };
  const faDo = a => { const [k, v] = a.split(':'); const fake = d => ({target: {dataset: d, closest: () => null}});
    if (k === 'x') return;
    if (k === 'sp') st.click && st.click(fake({sp: v})); else if (k === 'op') st.click && st.click(fake({op: v})); else if (k === 'md') st.click && st.click(fake({md: v})); else if (k === 'pmp') st.click && st.click(fake({pmp: v})) };
  fpl.addEventListener('pointerdown', e => { const fp = e.target.closest('.fp'); if (!fp) return;
    const x = e.target.closest('[data-fa]');
    if (x) { e.preventDefault(); const a = x.dataset.fa;
      if (a === 'x') { st.fps = (st.fps || []).filter(f => f.pt !== fp.dataset.fid); st.redraw && st.redraw(); return }
      faDo(a); return }
    if (e.target.closest('[data-drag]')) { const f = (st.fps || []).find(q => q.pt === fp.dataset.fid); if (!f) return; st.fps.push(st.fps.splice(st.fps.indexOf(f), 1)[0]); drag = {f, el: fp, sx: e.clientX, sy: e.clientY, ox: f.x, oy: f.y}; try { fp.setPointerCapture(e.pointerId) } catch (er) {} e.preventDefault() } });
  fpl.addEventListener('pointermove', e => { if (!drag) return; const W = fpl.clientWidth, H = fpl.clientHeight, fw = drag.el.offsetWidth, fh = drag.el.offsetHeight;
    drag.f.x = Math.max(0, Math.min(W - fw, drag.ox + e.clientX - drag.sx)); drag.f.y = Math.max(0, Math.min(H - 40, drag.oy + e.clientY - drag.sy)); drag.el.style.left = drag.f.x + 'px'; drag.el.style.top = drag.f.y + 'px'; SCR._fpPos[drag.f.pt] = {x: drag.f.x, y: drag.f.y} });
  ['pointerup', 'pointercancel'].forEach(n => fpl.addEventListener(n, () => { drag = null; stopRep() }));
  fpl.addEventListener('click', e => { if (e.target.closest('.fp') && fpUi(e.target, st)) e.stopPropagation() });
  const gotoPd = (pt) => { st.view = 'pd'; st.pt = pt; st.fps = []; popClose(); SCR.exp.render($q('#swScr', w), st) };
  fpl.addEventListener('dblclick', e => { const fp = e.target.closest('.fp'); if (!fp || e.target.closest('[data-dd],[data-num],[data-fa]')) return; const dt = e.target.closest('[data-dt]'); if (!dt) return; gotoPd(dt.dataset.dt === 'cht' ? 'cht' : 'main') });

  w.addEventListener('pointerdown', e => { if (!e.target.closest('.fpop') && !e.target.closest('[data-dd],[data-num]')) popClose() }, true);
  const hist = []; let restoring = false;
  const snap = () => ({cur, view: st.view, pt: st.pt});
  w.addEventListener('click', e => { if (restoring) return; const before = snap(); setTimeout(() => { const a = snap(); if (a.cur !== before.cur || a.view !== before.view || a.pt !== before.pt) { hist.push(before); if (hist.length > 30) hist.shift() } }, 0) }, true);
  const close = () => { clearInterval(st.iv); w.remove(); window.otSysBack = null };
  /* Back: close keypad / menu first, then the top faceplate, then undo the last screen / view / tab change, then leave System practice */
  window.otSysBack = () => {
    const pop = w.querySelector('.fpop'); if (pop) { pop.remove(); return true }
    if (st.fps && st.fps.length && st.view === 'gfx') { st.fps.pop(); st.redraw && st.redraw(); return true }
    if (hist.length) { const h0 = hist.pop(); restoring = true; show(h0.cur, {view: h0.view, pt: h0.pt}); restoring = false; return true }
    close(); return true };
  const show = (k, init) => { clearInterval(st.iv); st = init || {}; Z.z = 1; Z.x = Z.y = 0; zApply(); cur = k; w.querySelectorAll('[data-s]').forEach(b => b.classList.toggle('on', b.dataset.s === k)); const s = $q('#swScr', w); s.onclick = null; s.oninput = null; SCR[k].render(s, st) };
  w.querySelector('.tabs').onclick = e => { const b = e.target.closest('[data-s]'); if (b) show(b.dataset.s) };
  $q('#swBack', w).onclick = () => window.otSysBack();
  $q('#swPlant', w).onclick = () => { Object.assign(P, {fin: 50, xvIn: 1, lowT: 0, why: '', ptRead: 62, lt: 55, ft: 48, pt: 62, sp: 50, op: 45, mode: 'AUTO', pump: 1, trip: 0, forced: {}, mos: {}, keyForce: 0, alarms: [], acked: {}, diag: [], tick: 0, fault: null, bnDanger: 0, bnOK: 1}); show(cur); toast('Plant reset') };
  show(cur);
}
window.otSys = open;
} catch (err) { window.otErr && otErr('t13: ' + err.message) }
})();
