/* Control & Safety Toolkit — Logic Simulator.
   One engine, five systems, each with its own block library, names and look:
   SM (Safety Builder FLD) · FSC (FSC Navigator FLD) · EXP (Experion Control Builder CM) · TPS (Native Window / HPM logic point) · TRI (Triconex TriStation FBD).
   Build by tapping blocks from the palette, connect output pin → input pin, press Run, toggle inputs, watch signals.
   Learning tool. Block sets follow public manuals and common practice; items marked ⚠ may differ slightly by release. */
(() => {
const T = window.otTools; if (!T) return;
const h = T.h, $q = (s, r = document) => r.querySelector(s);
const O = () => window.OT || {}, S = () => O().S || {};
const save = () => { try { O().saveLocal() } catch (e) {} };
const toast = m => { try { O().toast(m) } catch (e) {} };
try {

/* ================= core block behaviours ================= */
// each core: {ni: inputs (number or names), no: outputs (names), ty:'b'|'n' (output type), f(ins, st, p, dt) -> outs array}
const B = v => v ? 1 : 0, num = v => +v || 0;
const CORE = {
 AND: {ni: 2, no: ['Q'], f: i => [B(i.every(Boolean))]}, OR: {ni: 2, no: ['Q'], f: i => [B(i.some(Boolean))]},
 NAND: {ni: 2, no: ['Q'], f: i => [B(!i.every(Boolean))]}, NOR: {ni: 2, no: ['Q'], f: i => [B(!i.some(Boolean))]},
 XOR: {ni: 2, no: ['Q'], f: i => [B(i.filter(Boolean).length % 2)]}, XNOR: {ni: 2, no: ['Q'], f: i => [B(!(i.filter(Boolean).length % 2))]},
 NOT: {ni: 1, no: ['Q'], f: i => [B(!i[0])]}, BUF: {ni: 1, no: ['Q'], f: i => [B(i[0])]},
 QOR: {ni: 3, no: ['Q'], f: (i, s, p) => [B(i.filter(Boolean).length >= (p.k || 2))]},
 SR: {ni: ['S', 'R'], no: ['Q'], f: (i, s) => { if (i[0]) s.q = 1; else if (i[1]) s.q = 0; return [s.q || 0] }},     // set dominant
 RS: {ni: ['S', 'R'], no: ['Q'], f: (i, s) => { if (i[1]) s.q = 0; else if (i[0]) s.q = 1; return [s.q || 0] }},     // reset dominant
 TON: {ni: ['IN'], no: ['Q'], f: (i, s, p, dt) => { s.t = i[0] ? (s.t || 0) + dt : 0; return [B(i[0] && s.t >= (p.t || 3))] }},
 TOF: {ni: ['IN'], no: ['Q'], f: (i, s, p, dt) => { if (i[0]) { s.t = 0; s.on = 1 } else if (s.on) { s.t = (s.t || 0) + dt; if (s.t >= (p.t || 3)) s.on = 0 } return [s.on ? 1 : 0] }},
 TONM: {ni: ['IN', 'R'], no: ['Q'], f: (i, s, p, dt) => { if (i[1]) s.t = 0; else if (i[0]) s.t = (s.t || 0) + dt; return [B((s.t || 0) >= (p.t || 3))] }},   // delayed ON memorize (retentive)
 TP: {ni: ['IN'], no: ['Q'], f: (i, s, p, dt) => { if (i[0] && !s.l && !s.r) { s.r = 1; s.t = 0 } s.l = i[0]; if (s.r) { s.t += dt; if (s.t >= (p.t || 3)) s.r = 0 } return [s.r ? 1 : 0] }},
 TPR: {ni: ['IN'], no: ['Q'], f: (i, s, p, dt) => { if (i[0] && !s.l) { s.r = 1; s.t = 0 } s.l = i[0]; if (s.r) { s.t += dt; if (s.t >= (p.t || 3)) s.r = 0 } return [s.r ? 1 : 0] }},
 MINP: {ni: ['IN'], no: ['Q'], f: (i, s, p, dt) => { if (i[0]) { s.r = 1; s.t = 0 } else if (s.r) { s.t += dt; if (s.t >= (p.t || 3)) s.r = 0 } return [s.r ? 1 : 0] }},
 MAXP: {ni: ['IN'], no: ['Q'], f: (i, s, p, dt) => { if (!i[0]) { s.t = 0; return [0] } s.t = (s.t || 0) + dt; return [B(s.t < (p.t || 3))] }},
 RTRIG: {ni: ['CLK'], no: ['Q'], f: (i, s) => { const q = B(i[0] && !s.l); s.l = i[0]; return [q] }}, FTRIG: {ni: ['CLK'], no: ['Q'], f: (i, s) => { const q = B(!i[0] && s.l); s.l = i[0]; return [q] }},
 CHDET: {ni: ['IN'], no: ['Q'], f: (i, s) => { const q = B(s.l !== undefined && i[0] !== s.l); s.l = i[0]; return [q] }},
 CTU: {ni: ['CU', 'R'], no: ['Q', 'CV'], f: (i, s, p) => { if (i[1]) s.c = 0; else if (i[0] && !s.l) s.c = (s.c || 0) + 1; s.l = i[0]; return [B((s.c || 0) >= (p.pv || 3)), s.c || 0] }},
 CTD: {ni: ['CD', 'LD'], no: ['Q', 'CV'], f: (i, s, p) => { if (i[1] || s.c === undefined) s.c = p.pv || 3; else if (i[0] && !s.l) s.c = Math.max(0, s.c - 1); s.l = i[0]; return [B(s.c <= 0), s.c] }},
 CMP: {ni: ['A', 'B'], no: ['Q'], f: (i, s, p) => { const a = num(i[0]), b = p.useK ? num(p.k) : num(i[1]); return [B({gt: a > b, ge: a >= b, lt: a < b, le: a <= b, eq: Math.abs(a - b) < 1e-9, ne: Math.abs(a - b) >= 1e-9}[p.op || 'gt'])] }},
 MATH: {ni: ['A', 'B'], no: ['Y'], ty: 'n', f: (i, s, p) => { const a = num(i[0]), b = num(i[1]); return [({add: a + b, sub: a - b, mul: a * b, div: b ? a / b : 0, sqr: a * a, sqrt: a >= 0 ? Math.sqrt(a) : 0, max: Math.max(a, b), min: Math.min(a, b), abs: Math.abs(a)}[p.op || 'add'])] }},
 LIMIT: {ni: ['IN'], no: ['Y'], ty: 'n', f: (i, s, p) => [Math.min(num(p.hi ?? 100), Math.max(num(p.lo ?? 0), num(i[0])))]},
 SEL: {ni: ['G', 'IN0', 'IN1'], no: ['Y'], ty: 'n', f: i => [i[0] ? num(i[2]) : num(i[1])]},
 MOVE: {ni: ['IN'], no: ['Y'], ty: 'n', f: i => [num(i[0])]},
 AFILT: {ni: ['EN', 'IN'], no: ['Y'], ty: 'n', f: i => [i[0] ? num(i[1]) : 0]},
 REG: {ni: ['EN', 'IN'], no: ['Y'], ty: 'n', f: (i, s) => { if (i[0]) s.v = num(i[1]); return [s.v || 0] }},
 CHKBAD: {ni: ['IN'], no: ['Q'], f: i => [B(!isFinite(i[0]) || i[0] < -999 || i[0] === null)]},
 DISCREP: {ni: ['A', 'B'], no: ['Q'], f: (i, s, p, dt) => { s.t = B(i[0]) !== B(i[1]) ? (s.t || 0) + dt : 0; return [B(s.t >= (p.t || 5))] }},
 WDOG: {ni: ['IN'], no: ['Q'], f: (i, s, p, dt) => { if (i[0] !== s.l) s.t = 0; else s.t = (s.t || 0) + dt; s.l = i[0]; return [B(s.t >= (p.t || 5))] }},
 PID: {ni: ['PV', 'SP'], no: ['OP'], ty: 'n', f: (i, s, p, dt) => { const e = (num(i[1]) - num(i[0])) * (p.dir === 'dir' ? -1 : 1); s.i = Math.max(-100, Math.min(100, (s.i || 0) + e * dt / (p.ti || 10))); return [Math.max(0, Math.min(100, 50 + (p.k || 1) * (e + s.i)))] }},
 FB: {ni: ['A', 'B', 'C', 'D'], no: ['OUT'], ty: 'n', f: (i, s, p) => { try { if (!s.fn || s.src !== p.expr) { s.fn = compileExpr(p.expr || 'A AND B'); s.src = p.expr } return [s.fn(...i.map(v => v === undefined ? 0 : v))] } catch (e) { return [0] } }},
 CONSTB: {ni: 0, no: ['Q'], f: (i, s, p) => [B(p.v)]}, CONSTN: {ni: 0, no: ['Y'], ty: 'n', f: (i, s, p) => [num(p.v)]},
 SW: {ni: 0, no: ['Q'], f: (i, s, p) => [B(p.v)]}, PB: {ni: 0, no: ['Q'], f: (i, s, p) => [B(p.v)]}, ANA: {ni: 0, no: ['Y'], ty: 'n', f: (i, s, p) => [num(p.v)]},
 LAMP: {ni: ['IN'], no: [], f: () => []}, SOV: {ni: ['IN'], no: [], f: () => []}, MOTOR: {ni: ['IN'], no: [], f: () => []}, NUMD: {ni: ['IN'], no: [], f: () => []},
 XOUT: {ni: ['IN'], no: [], f: (i, s, p) => { XFER[p.name || 'A'] = i[0]; return [] }}, XIN: {ni: 0, no: ['Q'], f: (i, s, p) => [XFER[p.name || 'A'] || 0]},
 DEVCTL: {ni: ['CMD', 'FB', 'ILK'], no: ['OUT', 'ALM'], f: (i, s, p, dt) => { const out = B(i[0] && !i[2]); s.t = out !== B(i[1]) ? (s.t || 0) + dt : 0; return [out, B(s.t > (p.t || 5))] }},
 DACA: {ni: ['P1'], no: ['PV', 'HI', 'LO'], ty: 'n', f: (i, s, p) => { const pv = num(p.lo ?? 0) + (num(i[0]) / 100) * (num(p.hi ?? 100) - num(p.lo ?? 0)); return [pv, B(pv >= num(p.hitp ?? 80)), B(pv <= num(p.lotp ?? 20))] }}
};
const XFER = {};
/* Function / equation block: whitelisted tokens only → safe JS */
function compileExpr(src) {
  const toks = String(src).toUpperCase().match(/\s+|IF|THEN|ELSE|AND|OR|NOT|XOR|TRUE|FALSE|[A-D]|\d+(\.\d+)?|>=|<=|<>|!=|==|=|>|<|\+|-|\*|\/|\(|\)/g) || [];
  if (toks.join('').replace(/\s+/g, '') !== String(src).toUpperCase().replace(/\s+/g, '')) throw new Error('Only A–D, numbers, AND OR NOT XOR, + − × ÷, comparisons, IF THEN ELSE');
  let js = toks.map(t => ({AND: '&&', OR: '||', NOT: '!', XOR: '^', TRUE: '1', FALSE: '0', IF: '(', THEN: ')?(', ELSE: '):(', '=': '==', '<>': '!=', '==': '=='}[t.trim()] ?? t)).join('');
  if (/\?\(/.test(js)) js = js + ')';
  const f = new Function('A', 'B', 'C', 'D', '"use strict";return +(' + js + ')');
  f(0, 0, 0, 0); return f;
}

/* ================= systems: names, palettes and looks ================= */
// palette entry: [label, core, params, symbol, help]
const SYMS = {AND: '&', OR: '≥1', NAND: '&', NOR: '≥1', XOR: '=1', XNOR: '=', NOT: '1', BUF: '1'};
const SYS = {
 SM: {name: 'Safety Manager', sub: 'Safety Builder · FLD editor', look: 'fld',
  pal: [
   ['Inputs', [['DI · digital input', 'SW', {tag: 'XS-101', svc: 'FIELD SWITCH', qual: 'HEALTHY', loc: 'FSC'}, 'I', 'Digital input from the field (24 V = 1 / healthy). Location FSC = hardwired to SM I/O; COM = from DCS by communication.'], ['DI · push button', 'PB', {tag: 'HS-101', svc: 'ESD PUSH BUTTON', qual: 'PRESSED', loc: 'FSC'}, 'I', 'Momentary input — hold to press.'], ['AI · analog input', 'ANA', {tag: 'PT-101', svc: 'PRESSURE', qual: 'bar', loc: 'FSC', v: 60, lo: 0, hi: 100}, 'A', 'Analog input (4–20 mA scaled to engineering units).'], ['DI · from DCS (COM)', 'SW', {tag: 'RESET', svc: 'OPERATOR RESET', qual: 'REQUEST', loc: 'COM'}, 'I', 'Signal written from DCS over communication — never used as the only path for a trip.'], ['Diagnostic input', 'SW', {tag: 'DIAG-01', svc: 'CHANNEL FAULT', qual: 'FAULT', loc: 'SYS'}, 'I', 'System diagnostic: goes 1 when a channel/module has a fault — used to drive alarms or safe states.'], ['System alarm input', 'SW', {tag: 'SYS-ALM', svc: 'SYSTEM ALARM', qual: 'ACTIVE', loc: 'SYS'}, 'I', 'Controller system alarm status.'], ['Constant (B)', 'CONSTB', {v: 1}, 'K', 'Boolean constant 0/1.'], ['Constant (N)', 'CONSTN', {v: 20}, 'K', 'Numeric constant.'], ['Sheet transfer in', 'XIN', {name: 'A'}, '◁', 'Off-sheet transfer coming from another FLD (by name).']]],
   ['Logic', [['AND gate', 'AND', {n: 2}, '&', '1 only when all inputs are 1. Used for permissives.'], ['OR gate', 'OR', {n: 2}, '≥1', '1 when any input is 1. Used to collect trip causes.'], ['NAND gate', 'NAND', {n: 2}, '&', 'Inverted AND.'], ['NOR gate', 'NOR', {n: 2}, '≥1', 'Inverted OR.'], ['XOR gate', 'XOR', {n: 2}, '=1', '1 when an odd number of inputs are 1 — discrepancy checks.'], ['XNOR gate', 'XNOR', {n: 2}, '=', '1 when inputs agree.'], ['Inverter', 'NOT', {}, '1', 'Output is the opposite of the input (bubble on the output).'], ['Buffer', 'BUF', {}, '1', 'Passes the signal unchanged.'], ['2oo3 voting (≥2)', 'QOR', {n: 3, k: 2}, '≥2', 'Threshold gate: 1 when at least 2 of 3 inputs are 1. In FLDs it is often drawn with AND/OR gates.']]],
   ['Timers', [['Delayed ON', 'TON', {t: 3}, 'T', 'Output goes 1 only after the input has been 1 for t seconds. Filters short spikes.'], ['Delayed OFF', 'TOF', {t: 3}, 'T', 'Output stays 1 for t seconds after the input goes 0.'], ['Delayed ON memorize', 'TONM', {t: 3}, 'T', 'Accumulates ON-time even if the input drops; reset input clears it.'], ['Pulse', 'TP', {t: 3}, '⊓', 'Fixed-length pulse on a rising edge.'], ['Pulse (retriggerable)', 'TPR', {t: 3}, '⊓', 'Every new rising edge restarts the pulse.']]],
   ['Flip-flops', [['Flip-flop (set dominant)', 'SR', {}, 'SR', 'Latch: S sets, R resets; if both are 1, S wins (stays set). Typical trip latch: cause stays latched until reset AND cause cleared.'], ['Flip-flop (reset dominant)', 'RS', {}, 'RS', 'Latch where R wins if both are 1.']]],
   ['Compare', [['GT gate', 'CMP', {op: 'gt', useK: 1, k: 50}, '>', 'A > B'], ['GTE gate', 'CMP', {op: 'ge', useK: 1, k: 50}, '≥', 'A ≥ B'], ['LT gate', 'CMP', {op: 'lt', useK: 1, k: 20}, '<', 'A < B — low trips'], ['LTE gate', 'CMP', {op: 'le', useK: 1, k: 20}, '≤', 'A ≤ B'], ['EQ gate', 'CMP', {op: 'eq', useK: 1, k: 0}, '=', 'A = B'], ['NEQ gate', 'CMP', {op: 'ne', useK: 1, k: 0}, '≠', 'A ≠ B']]],
   ['Calculation', [['ADD', 'MATH', {op: 'add'}, '+', ''], ['SUB', 'MATH', {op: 'sub'}, '−', ''], ['MUL', 'MATH', {op: 'mul'}, '×', ''], ['DIV', 'MATH', {op: 'div'}, '÷', ''], ['SQR', 'MATH', {op: 'sqr'}, 'x²', ''], ['SQRT', 'MATH', {op: 'sqrt'}, '√', 'Square root (DP flow).'], ['AND filter', 'AFILT', {}, '&N', 'Passes a numeric value only when the boolean enable is 1, else 0.']]],
   ['Other', [['Counter', 'CTU', {pv: 3}, 'CTR', 'Counts rising edges; Q = 1 at preset.'], ['Register', 'REG', {}, 'REG', 'Stores a number while enabled.'], ['Function block', 'FB', {expr: 'IF A > 50 AND B THEN 1 ELSE 0'}, 'FB', 'Your own logic written as an expression with inputs A–D. In Safety Builder, function blocks are separate FLDs (500+) reused like one symbol.'], ['Equation block', 'FB', {expr: 'A * 2 + B'}, 'EB', 'Numeric equation.'], ['PID', 'PID', {k: 1, ti: 10}, 'PID', 'PID controller (SM supports PID; rarely used in SIS).']]],
   ['Outputs', [['DO · solenoid valve', 'SOV', {tag: 'XY-101', svc: 'ESD VALVE SOV', qual: 'ENERGISED', loc: 'FSC'}, 'O', 'Digital output: 1 = energised = valve open. Trip = de-energise (fail-safe).'], ['DO · alarm lamp', 'LAMP', {tag: 'XA-101', svc: 'TRIP ALARM', qual: 'ACTIVE', loc: 'FSC'}, 'O', ''], ['DO · motor trip', 'MOTOR', {tag: 'P-101', svc: 'PUMP', qual: 'RUN PERMIT', loc: 'FSC'}, 'O', 'Hardwired to the MCC.'], ['DO · to DCS (COM)', 'LAMP', {tag: 'XA-101', svc: 'TRIP STATUS TO DCS', qual: 'TRIPPED', loc: 'COM'}, 'O', ''], ['Numeric output', 'NUMD', {tag: 'AO-1', svc: 'VALUE'}, 'O', ''], ['Sheet transfer out', 'XOUT', {name: 'A'}, '▷', 'Sends the signal to another FLD (by name).']]]]},
 EXP: {name: 'Experion PKS', sub: 'Control Builder · Control Module (C300)', look: 'cb',
  pal: [
   ['IO channels', [['DICHANNEL', 'SW', {tag: 'DI_101', svc: 'DI channel'}, 'DI', 'Digital input channel block (hardware).'], ['AICHANNEL', 'ANA', {tag: 'AI_101', svc: 'AI channel (%)', v: 50, lo: 0, hi: 100}, 'AI', 'Analog input channel — value in % to DATAACQ.'], ['DOCHANNEL', 'LAMP', {tag: 'DO_101', svc: 'DO channel'}, 'DO', ''], ['AOCHANNEL', 'NUMD', {tag: 'AO_101', svc: 'AO channel (%)'}, 'AO', '']]],
   ['Data / control', [['DATAACQ (DACA)', 'DACA', {lo: 0, hi: 100, hitp: 80, lotp: 20}, 'DACA', 'Ranges P1 into PV (PVEULO/PVEUHI) and gives PVHI/PVLO alarm flags (PVHITP/PVLOTP).'], ['PID (PIDA)', 'PID', {k: 1, ti: 10}, 'PID', 'PV/SP → OP. MODE MAN/AUTO/CAS in the real block.'], ['DEVCTL', 'DEVCTL', {t: 5}, 'DEV', 'Device control: command, feedback, interlock → output and "command disagree" alarm.'], ['AUXCALC', 'FB', {expr: 'A * 2 + B'}, 'CALC', 'Expression block (Experion uses its own syntax; here A–D).'], ['FLAG', 'SW', {tag: 'FLAG_1', svc: 'Operator flag'}, 'FLAG', 'Stored boolean, can be set from the display.'], ['NUMERIC', 'ANA', {tag: 'NUM_1', svc: 'Numeric', v: 10, lo: 0, hi: 100}, 'NUM', 'Stored number.'], ['TYPECONVERT / MOVE', 'MOVE', {}, 'CNV', '']]],
   ['Logic', [['AND', 'AND', {n: 2}, 'AND', ''], ['OR', 'OR', {n: 2}, 'OR', ''], ['NOT', 'NOT', {}, 'NOT', ''], ['NAND', 'NAND', {n: 2}, 'NAND', ''], ['NOR', 'NOR', {n: 2}, 'NOR', ''], ['XOR', 'XOR', {n: 2}, 'XOR', ''], ['QOR (k of n)', 'QOR', {n: 3, k: 2}, 'QOR', 'True when at least k inputs are true.'], ['2OO3', 'QOR', {n: 3, k: 2}, '2OO3', '2 out of 3 voting.'], ['FLIPFLOP', 'SR', {}, 'FF', 'S/R latch (set dominant here).'], ['RTRIG', 'RTRIG', {}, 'RTRIG', 'Rising-edge pulse.'], ['FTRIG', 'FTRIG', {}, 'FTRIG', 'Falling-edge pulse.'], ['CHECKBAD', 'CHKBAD', {}, 'CHKBAD', '1 when the input value is bad/NaN.'], ['SEL / SWITCH', 'SEL', {}, 'SEL', 'Selects IN0 or IN1 by G.']]],
   ['Timing', [['ONDLY', 'TON', {t: 3}, 'ONDLY', 'On-delay.'], ['OFFDLY', 'TOF', {t: 3}, 'OFFDLY', 'Off-delay.'], ['PULSE', 'TP', {t: 3}, 'PULSE', 'Fixed pulse.'], ['MAXPULSE', 'MAXP', {t: 3}, 'MAXPLS', 'Output follows input but for at most t s.'], ['MINPULSE', 'MINP', {t: 3}, 'MINPLS', 'Output stays at least t s.'], ['WATCHDOG', 'WDOG', {t: 5}, 'WDOG', '1 if the input stops changing for t s.']]],
   ['Compare / math', [['GT', 'CMP', {op: 'gt', useK: 1, k: 80}, 'GT', ''], ['GE', 'CMP', {op: 'ge', useK: 1, k: 80}, 'GE', ''], ['LT', 'CMP', {op: 'lt', useK: 1, k: 20}, 'LT', ''], ['LE', 'CMP', {op: 'le', useK: 1, k: 20}, 'LE', ''], ['EQ', 'CMP', {op: 'eq', useK: 1, k: 0}, 'EQ', ''], ['NE', 'CMP', {op: 'ne', useK: 1, k: 0}, 'NE', ''], ['ADD', 'MATH', {op: 'add'}, 'ADD', ''], ['SUB', 'MATH', {op: 'sub'}, 'SUB', ''], ['MUL', 'MATH', {op: 'mul'}, 'MUL', ''], ['DIV', 'MATH', {op: 'div'}, 'DIV', ''], ['MAX', 'MATH', {op: 'max'}, 'MAX', ''], ['MIN', 'MATH', {op: 'min'}, 'MIN', ''], ['LIMIT', 'LIMIT', {lo: 0, hi: 100}, 'LIMIT', '']]]]},
 TPS: {name: 'TPS / Native Window', sub: 'HPM Logic point — LOGALGID algorithms ⚠', look: 'nw',
  pal: [
   ['Inputs (LISRC)', [['Logic input L', 'SW', {tag: 'L1', svc: 'DI POINT .PVFL'}, 'L', 'Logic input from a DI point / flag.'], ['Numeric input', 'ANA', {tag: 'L2', svc: 'AI POINT .PV', v: 50, lo: 0, hi: 100}, 'L', ''], ['Flag FL', 'SW', {tag: 'FL1', svc: 'FLAG'}, 'FL', ''], ['Numeric NN', 'CONSTN', {v: 50}, 'NN', 'Numeric constant / limit (NN1..NN8).']]],
   ['LOGALGID', [['AND', 'AND', {n: 3}, 'AND', ''], ['OR', 'OR', {n: 3}, 'OR', ''], ['NOT', 'NOT', {}, 'NOT', ''], ['NAND', 'NAND', {n: 3}, 'NAND', ''], ['NOR', 'NOR', {n: 3}, 'NOR', ''], ['XOR', 'XOR', {n: 2}, 'XOR', ''], ['QOR2', 'QOR', {n: 3, k: 2}, 'QOR2', '2 or more true.'], ['QOR3', 'QOR', {n: 3, k: 3}, 'QOR3', '3 or more true.'], ['EQ', 'CMP', {op: 'eq', useK: 1, k: 0}, 'EQ', ''], ['NE', 'CMP', {op: 'ne', useK: 1, k: 0}, 'NE', ''], ['GT', 'CMP', {op: 'gt', useK: 1, k: 80}, 'GT', ''], ['GE', 'CMP', {op: 'ge', useK: 1, k: 80}, 'GE', ''], ['LT', 'CMP', {op: 'lt', useK: 1, k: 20}, 'LT', ''], ['LE', 'CMP', {op: 'le', useK: 1, k: 20}, 'LE', ''], ['CHECKBAD', 'CHKBAD', {}, 'CHKBAD', ''], ['FLIPFLOP', 'SR', {}, 'FLIPFLOP', ''], ['PULSE', 'TP', {t: 3}, 'PULSE', ''], ['MAXPULSE', 'MAXP', {t: 3}, 'MAXPULSE', ''], ['MINPULSE', 'MINP', {t: 3}, 'MINPULSE', ''], ['ONDLY', 'TON', {t: 3}, 'ONDLY', ''], ['OFFDLY', 'TOF', {t: 3}, 'OFFDLY', ''], ['CHDETECT', 'CHDET', {}, 'CHDETECT', 'Change detect.'], ['WATCHDOG', 'WDOG', {t: 5}, 'WATCHDOG', ''], ['SWITCH', 'SEL', {}, 'SWITCH', ''], ['DISCREP', 'DISCREP', {t: 5}, 'DISCREP', 'Discrepancy with delay.']]],
   ['Outputs (SO / LOGOUT)', [['Logic output → DO point', 'LAMP', {tag: 'SO1', svc: 'LOGOUT → DO .ONPULSE'}, 'SO', ''], ['Output → flag', 'LAMP', {tag: 'SO2', svc: 'FLAG'}, 'SO', ''], ['Numeric output', 'NUMD', {tag: 'NN8', svc: 'NUMERIC'}, 'SO', '']]]]},
 TRI: {name: 'Triconex', sub: 'TriStation 1131 · FBD (IEC 61131-3)', look: 'fbd',
  pal: [
   ['Variables', [['Input BOOL', 'SW', {tag: 'PSLL_101A', svc: 'BOOL input'}, 'IN', 'Tagname connected to a Tricon input point.'], ['Push button', 'PB', {tag: 'HS_101', svc: 'BOOL input'}, 'IN', ''], ['Input REAL', 'ANA', {tag: 'PT_101', svc: 'REAL input', v: 60, lo: 0, hi: 100}, 'IN', ''], ['Constant BOOL', 'CONSTB', {v: 1}, 'K', ''], ['Constant REAL', 'CONSTN', {v: 20}, 'K', ''], ['Output BOOL', 'SOV', {tag: 'XY_101', svc: 'BOOL output'}, 'OUT', ''], ['Output lamp', 'LAMP', {tag: 'XA_101', svc: 'BOOL output'}, 'OUT', ''], ['Output REAL', 'NUMD', {tag: 'Y_101', svc: 'REAL output'}, 'OUT', '']]],
   ['Bit logic', [['AND', 'AND', {n: 2}, 'AND', ''], ['OR', 'OR', {n: 2}, 'OR', ''], ['XOR', 'XOR', {n: 2}, 'XOR', ''], ['NOT', 'NOT', {}, 'NOT', ''], ['SR', 'SR', {}, 'SR', 'Set-dominant bistable (IEC).'], ['RS', 'RS', {}, 'RS', 'Reset-dominant bistable (IEC).'], ['R_TRIG', 'RTRIG', {}, 'R_TRIG', ''], ['F_TRIG', 'FTRIG', {}, 'F_TRIG', ''], ['2oo3 vote (user FB)', 'QOR', {n: 3, k: 2}, 'VOTE_2OO3', 'Typical user function block for 2-out-of-3 voting.']]],
   ['Timers / counters', [['TON', 'TON', {t: 3}, 'TON', 'On-delay timer (PT preset).'], ['TOF', 'TOF', {t: 3}, 'TOF', 'Off-delay timer.'], ['TP', 'TP', {t: 3}, 'TP', 'Pulse timer.'], ['CTU', 'CTU', {pv: 3}, 'CTU', 'Up counter.'], ['CTD', 'CTD', {pv: 3}, 'CTD', 'Down counter.']]],
   ['Compare / math', [['GT', 'CMP', {op: 'gt', useK: 1, k: 80}, 'GT', ''], ['GE', 'CMP', {op: 'ge', useK: 1, k: 80}, 'GE', ''], ['LT', 'CMP', {op: 'lt', useK: 1, k: 20}, 'LT', ''], ['LE', 'CMP', {op: 'le', useK: 1, k: 20}, 'LE', ''], ['EQ', 'CMP', {op: 'eq', useK: 1, k: 0}, 'EQ', ''], ['NE', 'CMP', {op: 'ne', useK: 1, k: 0}, 'NE', ''], ['ADD', 'MATH', {op: 'add'}, 'ADD', ''], ['SUB', 'MATH', {op: 'sub'}, 'SUB', ''], ['MUL', 'MATH', {op: 'mul'}, 'MUL', ''], ['DIV', 'MATH', {op: 'div'}, 'DIV', ''], ['SQRT', 'MATH', {op: 'sqrt'}, 'SQRT', ''], ['MAX', 'MATH', {op: 'max'}, 'MAX', ''], ['MIN', 'MATH', {op: 'min'}, 'MIN', ''], ['LIMIT', 'LIMIT', {lo: 0, hi: 100}, 'LIMIT', ''], ['SEL', 'SEL', {}, 'SEL', ''], ['MOVE', 'MOVE', {}, 'MOVE', '']]],
   ['User FB', [['Function block (ST-like)', 'FB', {expr: 'IF A > 80 OR B THEN 1 ELSE 0'}, 'FB', 'Write a condition using A–D.']]]]}
};
SYS.FSC = {name: 'FSC', sub: 'FSC Navigator · Monitor / FLD', look: 'fsc', pal: SYS.SM.pal};
const ORDER = ['SM', 'FSC', 'EXP', 'TPS', 'TRI'];
const findPal = (sys, label) => { for (const [, items] of SYS[sys].pal) for (const it of items) if (it[0] === label) return it; return null };

/* ================= examples (ready-made logics) ================= */
// helper: E(sys, title, desc, blocks[[id,label,x,y,params]], wires[[from,outIdx,to,inIdx]], ce[[cause,effect]])
const EX = {
 SM: [
  {t: '2oo3 low-low pressure trip + MOS + latch', d: 'Three transmitters, each compared with 20 bar. 2oo3 vote, 3 s delay, OR with field ESD. Latched (set dominant) until reset from DCS and cause cleared. Output de-energises the SOV. MOS on one transmitter forces its vote healthy.',
   b: [['a', 'AI · analog input', 20, 40, {tag: 'PT-101A', svc: 'PRESSURE A', qual: 'bar', v: 60}], ['b', 'AI · analog input', 20, 120, {tag: 'PT-101B', svc: 'PRESSURE B', qual: 'bar', v: 60}], ['c', 'AI · analog input', 20, 200, {tag: 'PT-101C', svc: 'PRESSURE C', qual: 'bar', v: 60}],
    ['la', 'LT gate', 200, 40, {k: 20}], ['lb', 'LT gate', 200, 120, {k: 20}], ['lc', 'LT gate', 200, 200, {k: 20}], ['mos', 'DI · from DCS (COM)', 20, 280, {tag: 'MOS-101A', svc: 'MOS PT-101A', qual: 'ACTIVATED'}], ['nm', 'Inverter', 200, 280, {}], ['ga', 'AND gate', 320, 60, {n: 2}],
    ['v', '2oo3 voting (≥2)', 440, 110, {}], ['t', 'Delayed ON', 560, 110, {t: 3}], ['esd', 'DI · push button', 20, 360, {tag: 'HS-101', svc: 'FIELD ESD', qual: 'PRESSED'}], ['o', 'OR gate', 680, 140, {n: 2}],
    ['rst', 'DI · from DCS (COM)', 20, 440, {tag: 'RESET-101', svc: 'OPERATOR RESET', qual: 'REQUEST'}], ['ff', 'Flip-flop (set dominant)', 800, 170, {}], ['n', 'Inverter', 920, 170, {}], ['sov', 'DO · solenoid valve', 1040, 160, {tag: 'XY-101', svc: 'ESD VALVE', qual: 'ENERGISED'}], ['al', 'DO · to DCS (COM)', 1040, 260, {tag: 'XA-101', svc: 'TRIP ALARM', qual: 'TRIPPED'}]],
   w: [['a', 0, 'la', 0], ['b', 0, 'lb', 0], ['c', 0, 'lc', 0], ['mos', 0, 'nm', 0], ['la', 0, 'ga', 0], ['nm', 0, 'ga', 1], ['ga', 0, 'v', 0], ['lb', 0, 'v', 1], ['lc', 0, 'v', 2], ['v', 0, 't', 0], ['t', 0, 'o', 0], ['esd', 0, 'o', 1], ['o', 0, 'ff', 0], ['rst', 0, 'ff', 1], ['ff', 0, 'n', 0], ['n', 0, 'sov', 0], ['ff', 0, 'al', 0]],
   ce: [['2 of 3 PT < 20 bar for 3 s', 'SOV de-energised, trip alarm'], ['Field ESD pressed', 'SOV de-energised (no delay)'], ['MOS on PT-101A', 'A cannot vote → logic becomes 2oo2 on B & C'], ['Reset while cause active', 'Ignored (set dominant)']]},
  {t: 'Pump start permissive + auto-changeover', d: 'Pump A runs when start command AND suction level OK AND no trip. If A trips, B auto-starts after 2 s.',
   b: [['cmd', 'DI · from DCS (COM)', 20, 40, {tag: 'HS-201', svc: 'START P-201A', qual: 'COMMAND'}], ['lvl', 'DI · digital input', 20, 120, {tag: 'LSL-201', svc: 'SUCTION LEVEL', qual: 'NOT LOW', v: 1}], ['trp', 'DI · digital input', 20, 200, {tag: 'XS-201', svc: 'P-201A TRIP', qual: 'TRIPPED'}], ['nt', 'Inverter', 200, 200, {}],
    ['and', 'AND gate', 320, 100, {n: 3}], ['ma', 'DO · motor trip', 460, 90, {tag: 'P-201A', svc: 'PUMP A', qual: 'RUN'}], ['t', 'Delayed ON', 320, 220, {t: 2}], ['and2', 'AND gate', 460, 230, {n: 2}], ['mb', 'DO · motor trip', 600, 220, {tag: 'P-201B', svc: 'PUMP B', qual: 'RUN'}]],
   w: [['cmd', 0, 'and', 0], ['lvl', 0, 'and', 1], ['trp', 0, 'nt', 0], ['nt', 0, 'and', 2], ['and', 0, 'ma', 0], ['trp', 0, 't', 0], ['t', 0, 'and2', 0], ['lvl', 0, 'and2', 1], ['and2', 0, 'mb', 0]],
   ce: [['Start + level OK + no trip', 'P-201A runs'], ['P-201A trips', 'P-201B starts after 2 s (if level OK)'], ['Suction level low', 'Both pumps stopped']]},
  {t: 'Steam drum level LL / HH (2oo3)', d: 'Three level transmitters; LL (<15 %) 2oo3 → HRSG trip; HH (>85 %) 2oo3 → turbine protection.',
   b: [['a', 'AI · analog input', 20, 40, {tag: 'LT-301A', svc: 'DRUM LEVEL A', qual: '%', v: 50}], ['b', 'AI · analog input', 20, 140, {tag: 'LT-301B', svc: 'DRUM LEVEL B', qual: '%', v: 50}], ['c', 'AI · analog input', 20, 240, {tag: 'LT-301C', svc: 'DRUM LEVEL C', qual: '%', v: 50}],
    ['la', 'LT gate', 200, 20, {k: 15}], ['lb', 'LT gate', 200, 120, {k: 15}], ['lc', 'LT gate', 200, 220, {k: 15}], ['ha', 'GT gate', 200, 70, {k: 85}], ['hb', 'GT gate', 200, 170, {k: 85}], ['hc', 'GT gate', 200, 270, {k: 85}],
    ['vl', '2oo3 voting (≥2)', 340, 80, {}], ['vh', '2oo3 voting (≥2)', 340, 200, {}], ['ol', 'DO · alarm lamp', 480, 70, {tag: 'XS-301', svc: 'HRSG TRIP', qual: 'LL'}], ['oh', 'DO · alarm lamp', 480, 190, {tag: 'XS-302', svc: 'TURBINE PROTECTION', qual: 'HH'}]],
   w: [['a', 0, 'la', 0], ['b', 0, 'lb', 0], ['c', 0, 'lc', 0], ['a', 0, 'ha', 0], ['b', 0, 'hb', 0], ['c', 0, 'hc', 0], ['la', 0, 'vl', 0], ['lb', 0, 'vl', 1], ['lc', 0, 'vl', 2], ['ha', 0, 'vh', 0], ['hb', 0, 'vh', 1], ['hc', 0, 'vh', 2], ['vl', 0, 'ol', 0], ['vh', 0, 'oh', 0]],
   ce: [['2 of 3 level < 15 %', 'HRSG / duct burner trip'], ['2 of 3 level > 85 %', 'HH protection (turbine)']]},
  {t: 'Reformer BMS: purge + flame failure', d: 'Burners may light only after a 5 s purge (fan running). Flame lost for 2 s → fuel valves close (latched).',
   b: [['fan', 'DI · digital input', 20, 40, {tag: 'XS-401', svc: 'ID FAN RUNNING', qual: 'RUN', v: 1}], ['pg', 'Delayed ON', 200, 40, {t: 5}], ['fl', 'DI · digital input', 20, 140, {tag: 'BE-401', svc: 'FLAME DETECTED', qual: 'FLAME', v: 1}], ['nf', 'Inverter', 200, 140, {}], ['tf', 'Delayed ON', 320, 140, {t: 2}],
    ['lp', 'DI · digital input', 20, 240, {tag: 'PSLL-401', svc: 'FUEL PRESSURE', qual: 'NOT LOW LOW', v: 1}], ['nl', 'Inverter', 200, 240, {}], ['o', 'OR gate', 440, 170, {n: 2}], ['rst', 'DI · from DCS (COM)', 20, 330, {tag: 'RST-401', svc: 'BMS RESET', qual: 'REQUEST'}], ['ff', 'Flip-flop (set dominant)', 560, 190, {}], ['nff', 'Inverter', 680, 190, {}], ['and', 'AND gate', 800, 110, {n: 2}], ['sov', 'DO · solenoid valve', 920, 100, {tag: 'XY-401', svc: 'FUEL GAS SSV', qual: 'OPEN'}]],
   w: [['fan', 0, 'pg', 0], ['fl', 0, 'nf', 0], ['nf', 0, 'tf', 0], ['lp', 0, 'nl', 0], ['tf', 0, 'o', 0], ['nl', 0, 'o', 1], ['o', 0, 'ff', 0], ['rst', 0, 'ff', 1], ['ff', 0, 'nff', 0], ['pg', 0, 'and', 0], ['nff', 0, 'and', 1], ['and', 0, 'sov', 0]],
   ce: [['Fan running 5 s (purge)', 'Fuel permitted'], ['Flame lost 2 s', 'Fuel SSV closes, latched'], ['Fuel pressure LL', 'Fuel SSV closes, latched']]}],
 EXP: [
  {t: 'Flow control loop (CM)', d: 'AICHANNEL → DATAACQ → PID → AOCHANNEL, with PVHI alarm flag.', b: [['ai', 'AICHANNEL', 20, 60, {v: 50}], ['da', 'DATAACQ (DACA)', 180, 50, {lo: 0, hi: 200, hitp: 160, lotp: 20}], ['sp', 'NUMERIC', 20, 200, {v: 100, tag: 'SP'}], ['pid', 'PID (PIDA)', 360, 90, {}], ['ao', 'AOCHANNEL', 520, 100, {}], ['al', 'DOCHANNEL', 360, 220, {tag: 'PVHI_ALM'}]],
   w: [['ai', 0, 'da', 0], ['da', 0, 'pid', 0], ['sp', 0, 'pid', 1], ['pid', 0, 'ao', 0], ['da', 1, 'al', 0]], ce: [['PV > PVHITP', 'PVHI alarm'], ['PV below SP', 'OP increases']]},
  {t: 'Pump DEVCTL with interlock', d: 'Start command → DEVCTL output; interlock (low suction) blocks it; feedback mismatch for 5 s raises alarm.', b: [['cmd', 'FLAG', 20, 40, {tag: 'START_CMD'}], ['fb', 'DICHANNEL', 20, 130, {tag: 'RUN_FB'}], ['ilk', 'DICHANNEL', 20, 220, {tag: 'LSL_ILK'}], ['dev', 'DEVCTL', 220, 110, {t: 5}], ['out', 'DOCHANNEL', 420, 90, {tag: 'START_DO'}], ['alm', 'DOCHANNEL', 420, 190, {tag: 'CMDDIS_ALM'}]],
   w: [['cmd', 0, 'dev', 0], ['fb', 0, 'dev', 1], ['ilk', 0, 'dev', 2], ['dev', 0, 'out', 0], ['dev', 1, 'alm', 0]], ce: [['Command + no interlock', 'Start output'], ['No feedback in 5 s', 'Command-disagree alarm']]}],
 TPS: [
  {t: 'HPM logic point: 2oo3 + delay', d: 'L1..L3 inputs, QOR2 vote, ONDLY 3 s, FLIPFLOP latch with reset L4, SO1 to DO point.', b: [['l1', 'Logic input L', 20, 40, {tag: 'L1'}], ['l2', 'Logic input L', 20, 120, {tag: 'L2'}], ['l3', 'Logic input L', 20, 200, {tag: 'L3'}], ['q', 'QOR2', 200, 100, {}], ['d', 'ONDLY', 340, 100, {t: 3}], ['l4', 'Flag FL', 20, 290, {tag: 'FL1', svc: 'RESET FLAG'}], ['ff', 'FLIPFLOP', 480, 130, {}], ['so', 'Logic output → DO point', 620, 120, {tag: 'SO1'}]],
   w: [['l1', 0, 'q', 0], ['l2', 0, 'q', 1], ['l3', 0, 'q', 2], ['q', 0, 'd', 0], ['d', 0, 'ff', 0], ['l4', 0, 'ff', 1], ['ff', 0, 'so', 0]], ce: [['Any 2 of L1–L3 for 3 s', 'SO1 latched'], ['FL1 reset', 'Unlatch if cause gone']]}],
 TRI: [
  {t: 'Compressor machine trip (CCS)', d: 'Vibration X AND Y danger (2oo2), axial 2oo2, lube oil LL 2oo3, KO drum HH, manual ESD → OR → SR latch → trip solenoids de-energised.',
   b: [['vx', 'Input BOOL', 20, 20, {tag: 'VT_X_DNG'}], ['vy', 'Input BOOL', 20, 90, {tag: 'VT_Y_DNG'}], ['a1', 'AND', 200, 50, {n: 2}], ['za', 'Input BOOL', 20, 160, {tag: 'ZT_A_DNG'}], ['zb', 'Input BOOL', 20, 230, {tag: 'ZT_B_DNG'}], ['a2', 'AND', 200, 190, {n: 2}],
    ['l1', 'Input BOOL', 20, 300, {tag: 'PSLL_LO_A'}], ['l2', 'Input BOOL', 20, 370, {tag: 'PSLL_LO_B'}], ['l3', 'Input BOOL', 20, 440, {tag: 'PSLL_LO_C'}], ['v', '2oo3 vote (user FB)', 200, 360, {}], ['ko', 'Input BOOL', 20, 510, {tag: 'LSHH_KO'}], ['esd', 'Push button', 20, 580, {tag: 'HS_ESD'}],
    ['o', 'OR', 380, 260, {n: 5}], ['rst', 'Push button', 380, 460, {tag: 'HS_RESET'}], ['sr', 'SR', 520, 300, {}], ['n', 'NOT', 660, 300, {}], ['sov', 'Output BOOL', 780, 290, {tag: 'XY_TRIP_SOL'}]],
   w: [['vx', 0, 'a1', 0], ['vy', 0, 'a1', 1], ['za', 0, 'a2', 0], ['zb', 0, 'a2', 1], ['l1', 0, 'v', 0], ['l2', 0, 'v', 1], ['l3', 0, 'v', 2], ['a1', 0, 'o', 0], ['a2', 0, 'o', 1], ['v', 0, 'o', 2], ['ko', 0, 'o', 3], ['esd', 0, 'o', 4], ['o', 0, 'sr', 0], ['rst', 0, 'sr', 1], ['sr', 0, 'n', 0], ['n', 0, 'sov', 0]],
   ce: [['Vibration X and Y danger', 'Machine trip'], ['Axial A and B danger', 'Machine trip'], ['2 of 3 lube oil LL', 'Machine trip'], ['KO drum HH', 'Machine trip'], ['Manual ESD', 'Machine trip']]},
  {t: 'Overspeed 2oo3 (OSPS logic)', d: 'Three speed channels compared with 110 % → 2oo3 vote → latched trip.', b: [['s1', 'Input REAL', 20, 30, {tag: 'SE_1', v: 95}], ['s2', 'Input REAL', 20, 120, {tag: 'SE_2', v: 95}], ['s3', 'Input REAL', 20, 210, {tag: 'SE_3', v: 95}], ['g1', 'GT', 200, 30, {k: 110}], ['g2', 'GT', 200, 120, {k: 110}], ['g3', 'GT', 200, 210, {k: 110}], ['v', '2oo3 vote (user FB)', 340, 110, {}], ['rst', 'Push button', 340, 250, {tag: 'OS_RESET'}], ['sr', 'SR', 480, 130, {}], ['out', 'Output lamp', 620, 120, {tag: 'OVERSPEED_TRIP'}]],
   w: [['s1', 0, 'g1', 0], ['s2', 0, 'g2', 0], ['s3', 0, 'g3', 0], ['g1', 0, 'v', 0], ['g2', 0, 'v', 1], ['g3', 0, 'v', 2], ['v', 0, 'sr', 0], ['rst', 0, 'sr', 1], ['sr', 0, 'out', 0]], ce: [['2 of 3 speed > 110 %', 'Overspeed trip (latched)'], ['1 probe faulty high', 'No trip — still 2oo3 needed']]},
  {t: 'Anti-surge (simplified)', d: 'Flow vs surge-control line: if flow < line + margin, open ASV proportionally (PID). Fast open on step.', b: [['f', 'Input REAL', 20, 40, {tag: 'FT_SUCT', v: 70}], ['k', 'Constant REAL', 20, 140, {v: 60}], ['pid', 'Function block (ST-like)', 220, 70, {expr: 'IF A < B THEN (B - A) * 5 ELSE 0'}], ['lim', 'LIMIT', 400, 70, {lo: 0, hi: 100}], ['asv', 'Output REAL', 560, 70, {tag: 'ASV_OUT'}]],
   w: [['f', 0, 'pid', 0], ['k', 0, 'pid', 1], ['pid', 0, 'lim', 0], ['lim', 0, 'asv', 0]], ce: [['Flow below control line', 'ASV opens'], ['Flow healthy', 'ASV closed']]}]
};
EX.FSC = EX.SM;

/* ================= styles ================= */
const css = document.createElement('style');
css.textContent = `
#lsim{position:fixed;inset:0;z-index:90;background:#15181b;color:#e6e8ea;display:flex;flex-direction:column;font:14px system-ui,sans-serif}
#lsim .bar{display:flex;align-items:center;gap:8px;padding:calc(8px + var(--sat,env(safe-area-inset-top))) 10px 8px;background:#1d2125;border-bottom:1px solid #2a2f34}
#lsim .bar b{flex:1;font-size:16px;font-weight:500}
#lsim .ib{flex:0 0 auto;background:#2e343a;border:0;color:#e6e8ea;border-radius:10px;padding:8px 11px;font-size:13.5px;white-space:nowrap}
#lsim .ib.on{background:#e6e8ea;color:#15181b}
#lsim .tabs{display:flex;gap:4px;padding:6px 8px;overflow-x:auto;background:#1d2125}
#lsim .tabs button{flex:0 0 auto;background:none;border:1px solid #3a4148;color:#cfd4d9;border-radius:999px;padding:6px 12px;font-size:13px}
#lsim .tabs button.on{background:#e6e8ea;color:#15181b;border-color:#e6e8ea}
#lsim .tools{display:flex;gap:6px;padding:6px 8px;overflow-x:auto;background:#1a1e22;border-bottom:1px solid #2a2f34}
#lsim .cv{flex:1;position:relative;overflow:hidden;touch-action:none}
#lsim svg.ed{position:absolute;inset:0;width:100%;height:100%}
#lsim .sheet{position:absolute;left:0;right:0;bottom:0;max-height:55%;overflow:auto;background:#1d2125;border-top:1px solid #3a4148;border-radius:16px 16px 0 0;padding:12px 14px calc(14px + var(--sab,env(safe-area-inset-bottom)));box-shadow:0 -8px 30px rgba(0,0,0,.45)}
#lsim .sheet h4{margin:0 0 6px;font-size:15px}#lsim .sheet p{margin:4px 0;color:#b8c0c8;line-height:1.45}
#lsim .sheet label{display:block;font-size:12.5px;color:#98a1aa;margin-top:8px}
#lsim .sheet input,#lsim .sheet select,#lsim .sheet textarea{width:100%;background:#15181b;border:1px solid #3a4148;color:#e6e8ea;border-radius:8px;padding:8px;font:14px system-ui}
#lsim .pal .cat{font-size:12px;color:#98a1aa;margin:10px 0 4px}#lsim .pal .items{display:flex;flex-wrap:wrap;gap:6px}
#lsim .pal .items button{background:#2e343a;border:1px solid #3a4148;color:#e6e8ea;border-radius:8px;padding:7px 9px;font-size:12.5px}
#lsim .hint{position:absolute;left:10px;right:10px;top:8px;background:rgba(29,33,37,.92);border:1px solid #3a4148;border-radius:10px;padding:7px 10px;font-size:12.5px;color:#cfd4d9;pointer-events:none}
#lsim .ce{width:100%;border-collapse:collapse;font-size:12.5px;margin-top:6px}#lsim .ce td,#lsim .ce th{border:1px solid #3a4148;padding:5px 6px;text-align:left}#lsim .ce tr.act td{background:#4a1b1f;color:#ffd0d4}
.lk-blk{cursor:pointer}.lk-pin{cursor:crosshair}`;
document.head.appendChild(css);

/* ================= looks ================= */
const LOOK = {
 fld: {bg: '#ffffff', grid: '#eef0f3', ink: '#1a1a1a', box: '#ffffff', stroke: '#1a1a1a', on: '#d6262b', off: '#1a1a1a', pin: '#555', font: '"Courier New",monospace', area: 1, title: 'Safety Builder — FLD'},
 fsc: {bg: '#f4f1e6', grid: '#e7e2d2', ink: '#202020', box: '#f4f1e6', stroke: '#202020', on: '#d6262b', off: '#202020', pin: '#555', font: '"Courier New",monospace', area: 1, title: 'FSC Navigator — FLD (Monitor)'},
 cb: {bg: '#d9dde3', grid: '#cfd4db', ink: '#0b1a33', box: '#f7f8fa', stroke: '#5b6b85', head: '#1f4e9c', on: '#0a7d2c', off: '#5b6b85', pin: '#1f4e9c', font: 'Tahoma,Verdana,sans-serif', title: 'Control Builder — CM (monitoring)'},
 nw: {bg: '#000000', grid: '#0a1a0a', ink: '#00e0e0', box: '#000000', stroke: '#00c000', on: '#ffff40', off: '#00a0a0', pin: '#00c000', font: '"Courier New",monospace', title: 'Native Window — LOGIC POINT DETAIL'},
 fbd: {bg: '#ffffff', grid: '#f0f0f0', ink: '#000080', box: '#fffff0', stroke: '#000080', on: '#008000', off: '#000080', pin: '#000080', font: 'Arial,sans-serif', title: 'TriStation 1131 — FBD'}};

/* ================= editor ================= */
let el = null, sys = 'SM', blocks = [], wires = [], sel = null, wireFrom = null, running = false, view = {x: 0, y: 0, k: 1}, iv = 0, curEx = null, nid = 1;
const BW = 110, PH = 20;
const coreOf = b => CORE[b.core];
const nIn = b => { const c = coreOf(b); if (b.core === 'CMP' && b.p.useK) return 1; if (typeof c.ni === 'number') return c.ni === 0 ? 0 : (b.p.n || c.ni); return c.ni.length };
const inName = (b, i) => { const c = coreOf(b); return typeof c.ni === 'number' ? 'IN' + (i + 1) : c.ni[i] };
const outs = b => coreOf(b).no;
const bh = b => Math.max(46, Math.max(nIn(b), outs(b).length) * PH + 26);
const isIn = b => ['SW', 'PB', 'ANA', 'CONSTB', 'CONSTN', 'XIN'].includes(b.core), isOut = b => ['LAMP', 'SOV', 'MOTOR', 'NUMD', 'XOUT'].includes(b.core);

function addBlock(label, x, y, params, id) {
  const it = findPal(sys, label); if (!it) return null;
  const b = {id: id || 'b' + (nid++), label, core: it[1], sym: it[3], help: it[4], p: Object.assign({}, it[2], params || {}), x, y, st: {}, o: [], i: []};
  blocks.push(b); return b;
}
function loadEx(ex) {
  blocks = []; wires = []; nid = 1; curEx = ex;
  ex.b.forEach(([id, label, x, y, p]) => addBlock(label, x, y, p, id));
  ex.w.forEach(([f, oi, t, ii]) => wires.push({f, oi, t, ii}));
  fit(); draw(); showInfo();
}
function step(dt) {
  for (let pass = 0; pass < 3; pass++) for (const b of blocks) {
    const ins = []; for (let i = 0; i < nIn(b); i++) { const w = wires.find(w => w.t === b.id && w.ii === i); const s = w && blocks.find(x => x.id === w.f); ins.push(s ? (s.o[w.oi] ?? 0) : 0) }
    b.i = ins; b.o = coreOf(b).f(ins, b.st, b.p, pass === 0 ? dt : 0) || [];
  }
}
function pinPos(b, side, i) { const H = bh(b); if (side === 'in') return [b.x, b.y + 24 + i * PH]; const n = outs(b).length; return [b.x + BW, b.y + (n === 1 ? H / 2 + 6 : 24 + i * PH)] }
function val(b, i) { const v = b.o[i]; return v === undefined ? 0 : v }
const fmtV = v => typeof v === 'number' && !Number.isInteger(v) ? v.toFixed(1) : String(v);

function blockSVG(b) {
  const L = LOOK[SYS[sys].look], H = bh(b), x = b.x, y = b.y, selc = sel === b.id ? 'stroke-width="2.6"' : '';
  const n = nIn(b), no = outs(b), active = running && !isIn(b) && no.length && val(b, 0) && coreOf(b).ty !== 'n';
  const look = SYS[sys].look; let g = '';
  const pins = () => { let s = ''; for (let i = 0; i < n; i++) { const [px, py] = pinPos(b, 'in', i), on = running && b.i[i] && coreOf(b).ty !== 'n'; s += `<line x1="${px - 10}" y1="${py}" x2="${px}" y2="${py}" stroke="${on ? L.on : L.pin}" stroke-width="1.6"/><circle class="lk-pin" data-pin="in" data-b="${b.id}" data-i="${i}" cx="${px - 10}" cy="${py}" r="6" fill="${wireFrom ? '#ffb347' : 'transparent'}" stroke="${L.pin}" stroke-width=".8"/>` + (look !== 'fld' && look !== 'fsc' ? `<text x="${px + 3}" y="${py + 3}" font-size="8" fill="${L.ink}" font-family="${L.font}">${h(inName(b, i))}</text>` : (b.core === 'SR' || b.core === 'RS' || b.core === 'TONM' ? `<text x="${px + 3}" y="${py + 3}" font-size="9" fill="${L.ink}" font-family="${L.font}">${h(inName(b, i))}</text>` : '')) }
    no.forEach((nm, i) => { const [px, py] = pinPos(b, 'out', i), on = running && val(b, i) && coreOf(b).ty !== 'n'; s += `<line x1="${px}" y1="${py}" x2="${px + 10}" y2="${py}" stroke="${on ? L.on : L.pin}" stroke-width="1.6"/><circle class="lk-pin" data-pin="out" data-b="${b.id}" data-i="${i}" cx="${px + 10}" cy="${py}" r="6" fill="${wireFrom && wireFrom.b === b.id && wireFrom.i === i ? '#ffb347' : 'transparent'}" stroke="${L.pin}" stroke-width=".8"/>` + (no.length > 1 || look === 'cb' || look === 'fbd' || look === 'nw' ? `<text x="${px - 3}" y="${py + 3}" font-size="8" text-anchor="end" fill="${L.ink}" font-family="${L.font}">${h(nm)}</text>` : '') }); return s };
  // I/O boxes: FLD style = wide box with tag / service / qualification / location
  if (isIn(b) || isOut(b)) {
    const v0 = running ? (isIn(b) ? val(b, 0) : b.i[0]) : (isIn(b) ? (b.p.v || 0) : 0), on = !!v0 && !['ANA', 'CONSTN', 'NUMD'].includes(b.core);
    const tag = b.p.tag || b.label, svc = b.p.svc || '', qual = b.p.qual || '', loc = b.p.loc || '';
    let vis = '';
    if (b.core === 'ANA' || b.core === 'CONSTN') vis = `<text x="${x + BW - 6}" y="${y + 40}" text-anchor="end" font-size="11" font-weight="700" fill="${L.on}" font-family="${L.font}">${fmtV(running ? val(b, 0) : num(b.p.v))}</text>`;
    else if (b.core === 'NUMD') vis = `<text x="${x + BW - 6}" y="${y + 40}" text-anchor="end" font-size="11" font-weight="700" fill="${L.on}" font-family="${L.font}">${fmtV(b.i[0] || 0)}</text>`;
    else if (b.core === 'SW' || b.core === 'PB' || b.core === 'CONSTB') vis = `<rect class="lk-tog" data-b="${b.id}" x="${x + BW - 30}" y="${y + 28}" width="24" height="14" rx="7" fill="${on ? L.on : '#999'}"/><circle cx="${x + BW - (on ? 13 : 23)}" cy="${y + 35}" r="5" fill="#fff" pointer-events="none"/>`;
    else if (b.core === 'SOV') vis = `<path d="M${x + BW - 30} ${y + 28} l12 8 l-12 8 z M${x + BW - 6} ${y + 28} l-12 8 l12 8 z" fill="${on ? L.on : 'none'}" stroke="${L.stroke}"/>`;
    else if (b.core === 'MOTOR') vis = `<circle cx="${x + BW - 16}" cy="${y + 36}" r="9" fill="${on ? L.on : 'none'}" stroke="${L.stroke}"/><text x="${x + BW - 16}" y="${y + 40}" text-anchor="middle" font-size="10" fill="${on ? '#fff' : L.ink}">M</text>`;
    else vis = `<circle cx="${x + BW - 16}" cy="${y + 36}" r="8" fill="${on ? L.on : 'none'}" stroke="${L.stroke}"/>`;
    const tagCol = (look === 'fld' || look === 'fsc') && on ? L.on : L.ink;
    g = `<rect x="${x}" y="${y}" width="${BW}" height="${H}" fill="${L.box}" stroke="${on && (look === 'fld' || look === 'fsc') ? L.on : L.stroke}" ${selc}/>` +
      ((look === 'fld' || look === 'fsc') && loc ? `<rect x="${isIn(b) ? x + BW - 26 : x}" y="${y}" width="26" height="12" fill="none" stroke="${L.stroke}" stroke-width=".7"/><text x="${isIn(b) ? x + BW - 13 : x + 13}" y="${y + 9}" text-anchor="middle" font-size="7" fill="${L.ink}" font-family="${L.font}">${h(loc)}</text>` : '') +
      `<text x="${x + 4}" y="${y + 11}" font-size="9" font-weight="700" fill="${tagCol}" font-family="${L.font}">${h(tag)}</text><text x="${x + 4}" y="${y + 22}" font-size="7.5" fill="${L.ink}" font-family="${L.font}">${h(svc.slice(0, 20))}</text><text x="${x + 4}" y="${y + H - 6}" font-size="7.5" fill="${tagCol}" font-family="${L.font}">${qual ? '"' + h(qual) + '"' : ''}</text>` + vis;
    return `<g class="lk-blk" data-b="${b.id}">${g}${pins()}</g>`;
  }
  // logic / function blocks
  if (look === 'fld' || look === 'fsc') {
    const bw = 64, bx = x + (BW - bw) / 2, inv = ['NAND', 'NOR', 'NOT', 'XNOR'].includes(b.core);
    let sym = b.sym; if (b.core === 'QOR') sym = '≥' + (b.p.k || 2); if (b.core === 'CMP') sym = {gt: '>', ge: '≥', lt: '<', le: '≤', eq: '=', ne: '≠'}[b.p.op] + (b.p.useK ? ' ' + b.p.k : '');
    let inner = `<text x="${bx + bw / 2}" y="${y + H / 2 + 5}" text-anchor="middle" font-size="${sym.length > 4 ? 11 : 15}" font-weight="700" fill="${active ? L.on : L.ink}" font-family="${L.font}">${h(sym)}</text>`;
    if (['TON', 'TOF', 'TONM', 'TP', 'TPR'].includes(b.core)) inner = `<text x="${bx + bw / 2}" y="${y + 16}" text-anchor="middle" font-size="9" fill="${L.ink}" font-family="${L.font}">${{TON: 'DELAY ON', TOF: 'DELAY OFF', TONM: 'ON MEM', TP: 'PULSE', TPR: 'PULSE R'}[b.core]}</text>` + (b.core === 'TP' || b.core === 'TPR' ? `<path d="M${bx + 14} ${y + H - 18} h8 v-10 h18 v10 h8" fill="none" stroke="${active ? L.on : L.ink}"/>` : `<path d="M${bx + 12} ${y + H - 14} h12 v-12 h28" fill="none" stroke="${active ? L.on : L.ink}"/>`) + `<text x="${bx + bw / 2}" y="${y + H - 3}" text-anchor="middle" font-size="9" fill="${L.ink}" font-family="${L.font}">t=${b.p.t} S</text>`;
    if (b.core === 'SR' || b.core === 'RS') inner = `<text x="${bx + bw / 2}" y="${y + H / 2 + 5}" text-anchor="middle" font-size="13" font-weight="700" fill="${active ? L.on : L.ink}" font-family="${L.font}">${b.core === 'SR' ? 'S' : 'R'}</text><text x="${bx + bw / 2}" y="${y + H - 4}" text-anchor="middle" font-size="7" fill="${L.ink}" font-family="${L.font}">${b.core === 'SR' ? 'set dom.' : 'reset dom.'}</text>`;
    if (b.core === 'FB') inner = `<text x="${bx + bw / 2}" y="${y + 18}" text-anchor="middle" font-size="11" font-weight="700" fill="${L.ink}" font-family="${L.font}">${h(b.sym)}</text><text x="${bx + bw / 2}" y="${y + H - 8}" text-anchor="middle" font-size="9" fill="${L.on}" font-family="${L.font}">${running ? fmtV(val(b, 0)) : ''}</text>`;
    if (['MATH', 'LIMIT', 'AFILT', 'REG', 'PID', 'CTU', 'CTD', 'SEL', 'MOVE'].includes(b.core) && running) inner += `<text x="${bx + bw - 3}" y="${y + H - 4}" text-anchor="end" font-size="8" fill="${L.on}" font-family="${L.font}">${fmtV(val(b, b.core === 'CTU' || b.core === 'CTD' ? 1 : 0))}</text>`;
    g = `<rect x="${bx}" y="${y}" width="${bw}" height="${H}" fill="${L.box}" stroke="${active ? L.on : L.stroke}" stroke-width="1.4" ${selc}/>${inner}` + (inv ? `<circle cx="${bx + bw + 4}" cy="${pinPos(b, 'out', 0)[1]}" r="4" fill="${L.box}" stroke="${active ? L.on : L.stroke}"/>` : '');
    // pins must start at the narrow box edges
    let s = ''; for (let i = 0; i < n; i++) { const py = y + 24 + i * PH, on = running && b.i[i] && coreOf(b).ty !== 'n'; s += `<line x1="${x - 10}" y1="${py}" x2="${bx}" y2="${py}" stroke="${on ? L.on : L.pin}" stroke-width="1.6"/><circle class="lk-pin" data-pin="in" data-b="${b.id}" data-i="${i}" cx="${x - 10}" cy="${py}" r="6" fill="${wireFrom ? '#ffb347' : 'transparent'}" stroke="${L.pin}" stroke-width=".8"/>` + (['SR', 'RS', 'TONM', 'SEL', 'AFILT', 'REG', 'CTU', 'CTD', 'PID', 'DISCREP'].includes(b.core) ? `<text x="${bx + 3}" y="${py + 3}" font-size="7.5" fill="${L.ink}" font-family="${L.font}">${h(inName(b, i))}</text>` : '') }
    no.forEach((nm, i) => { const [px, py] = pinPos(b, 'out', i), on = running && val(b, i) && coreOf(b).ty !== 'n'; s += `<line x1="${bx + bw + (inv ? 8 : 0)}" y1="${py}" x2="${px + 10}" y2="${py}" stroke="${on ? L.on : L.pin}" stroke-width="1.6"/><circle class="lk-pin" data-pin="out" data-b="${b.id}" data-i="${i}" cx="${px + 10}" cy="${py}" r="6" fill="${wireFrom && wireFrom.b === b.id && wireFrom.i === i ? '#ffb347' : 'transparent'}" stroke="${L.pin}" stroke-width=".8"/>` });
    return `<g class="lk-blk" data-b="${b.id}"><rect x="${x}" y="${y}" width="${BW}" height="${H}" fill="transparent"/>${g}${s}</g>`;
  }
  // Control Builder / Native Window / TriStation: named rectangles with pin labels
  const name = b.sym, inst = (look === 'cb' ? (b.p.tag || name + '_' + b.id) : look === 'fbd' ? b.id.toUpperCase() : '');
  let body = '';
  if (look === 'cb') body = `<rect x="${x}" y="${y}" width="${BW}" height="${H}" fill="${L.box}" stroke="${active ? L.on : L.stroke}" stroke-width="1.2" ${selc}/><rect x="${x}" y="${y}" width="${BW}" height="14" fill="${L.head}"/><text x="${x + 4}" y="${y + 10.5}" font-size="9" fill="#fff" font-family="${L.font}">${h(inst)}</text><text x="${x + BW / 2}" y="${y + H - 5}" text-anchor="middle" font-size="9" font-weight="700" fill="${L.head}" font-family="${L.font}">${h(name)}</text>`;
  else if (look === 'nw') body = `<rect x="${x}" y="${y}" width="${BW}" height="${H}" fill="#000" stroke="${active ? L.on : L.stroke}" stroke-width="1.2" ${selc}/><text x="${x + BW / 2}" y="${y + 12}" text-anchor="middle" font-size="9.5" fill="${active ? L.on : '#ffffff'}" font-family="${L.font}">${h(name)}</text>`;
  else body = `<rect x="${x}" y="${y}" width="${BW}" height="${H}" fill="${L.box}" stroke="${active ? L.on : L.stroke}" stroke-width="1.4" ${selc}/><text x="${x + BW / 2}" y="${y + 12}" text-anchor="middle" font-size="10" font-weight="700" fill="${L.ink}" font-family="${L.font}">${h(name)}</text><text x="${x + BW / 2}" y="${y - 3}" text-anchor="middle" font-size="8" fill="${L.ink}" font-family="${L.font}">${h(inst)}</text>`;
  const extra = b.p.t !== undefined ? `t=${b.p.t}s` : b.p.useK ? `${b.p.k}` : b.core === 'QOR' ? `k=${b.p.k}` : '';
  if (extra) body += `<text x="${x + BW / 2}" y="${y + (look === 'cb' ? 24 : H - 5)}" text-anchor="middle" font-size="8" fill="${L.ink}" font-family="${L.font}">${h(extra)}</text>`;
  if (running && coreOf(b).ty === 'n') body += `<text x="${x + BW - 4}" y="${y + H - (look === 'cb' ? 16 : 16)}" text-anchor="end" font-size="9" fill="${L.on}" font-family="${L.font}">${fmtV(val(b, 0))}</text>`;
  return `<g class="lk-blk" data-b="${b.id}">${body}${pins()}</g>`;
}
function wireSVG(w) {
  const L = LOOK[SYS[sys].look], f = blocks.find(b => b.id === w.f), t = blocks.find(b => b.id === w.t); if (!f || !t) return '';
  const [x1, y1] = pinPos(f, 'out', w.oi), [x2, y2] = pinPos(t, 'in', w.ii); const a = x1 + 10, b = x2 - 10, mx = a + Math.max(12, (b - a) / 2);
  const v = f.o[w.oi], on = running && v && coreOf(f).ty !== 'n';
  const d = b > a + 10 ? `M${a} ${y1} H${mx} V${y2} H${b}` : `M${a} ${y1} H${a + 14} V${(y1 + y2) / 2} H${b - 14} V${y2} H${b}`;
  return `<path class="lk-w" data-w="${wires.indexOf(w)}" d="${d}" fill="none" stroke="${on ? L.on : L.off}" stroke-width="${on ? 2.4 : 1.3}"/><path class="lk-w" data-w="${wires.indexOf(w)}" d="${d}" fill="none" stroke="transparent" stroke-width="12"/>` + (running && coreOf(f).ty === 'n' ? `<text x="${mx + 3}" y="${Math.min(y1, y2) - 3}" font-size="8" fill="${L.on}" font-family="${L.font}">${fmtV(v || 0)}</text>` : '');
}
function draw() {
  if (!el) return; const L = LOOK[SYS[sys].look], svg = $q('svg.ed', el), W = svg.clientWidth || 400, H = svg.clientHeight || 600;
  const ext = blocks.reduce((m, b) => ({x: Math.max(m.x, b.x + BW + 40), y: Math.max(m.y, b.y + bh(b) + 40)}), {x: 600, y: 400});
  let areas = '';
  if (L.area) { const ix = blocks.filter(isIn).reduce((m, b) => Math.max(m, b.x + BW + 14), 150), ox = blocks.filter(isOut).reduce((m, b) => Math.min(m, b.x - 14), ext.x - 150);
    areas = `<line x1="${ix}" y1="-40" x2="${ix}" y2="${ext.y + 20}" stroke="${L.stroke}" stroke-width=".8"/><line x1="${ix + 6}" y1="-40" x2="${ix + 6}" y2="${ext.y + 20}" stroke="${L.stroke}" stroke-width=".8"/><line x1="${ox}" y1="-40" x2="${ox}" y2="${ext.y + 20}" stroke="${L.stroke}" stroke-width=".8"/>` +
      `<rect x="-20" y="${ext.y + 20}" width="${ext.x + 40}" height="26" fill="${L.box}" stroke="${L.stroke}" stroke-width=".8"/><text x="-12" y="${ext.y + 37}" font-size="10" fill="${L.ink}" font-family="${L.font}">FLD. ${String(100 + ORDER.indexOf(sys)).padStart(4, '0')}   ${h(curEx ? curEx.t.toUpperCase().slice(0, 48) : 'NEW FLD')}   Sheet 1   Cnt'd —</text>` }
  svg.style.background = L.bg;
  const html = `<defs><pattern id="lkg" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="${L.grid}" stroke-width="1"/></pattern></defs>
   <g transform="translate(${view.x} ${view.y}) scale(${view.k})"><rect x="-2000" y="-2000" width="6000" height="6000" fill="url(#lkg)" class="lk-bg"/>${areas}${wires.map(wireSVG).join('')}${blocks.map(blockSVG).join('')}</g>
   <text x="10" y="${H - 10}" font-size="10" fill="${L.ink}" opacity=".7" font-family="${L.font}">${h(L.title)}${running ? ' · ONLINE' : ' · EDIT'}</text>`;
  if (html === svg._last) return; svg._last = html;
  if (running && window.otMorph && svg.firstChild) otMorph(svg, html); else svg.innerHTML = html;
}
function fit() { if (!el) return; const svg = $q('svg.ed', el); const W = svg.clientWidth || 400, H = svg.clientHeight || 600; if (!blocks.length) { view = {x: 20, y: 40, k: 1}; return }
  const x0 = Math.min(...blocks.map(b => b.x)) - 30, y0 = Math.min(...blocks.map(b => b.y)) - 30, x1 = Math.max(...blocks.map(b => b.x + BW)) + 30, y1 = Math.max(...blocks.map(b => b.y + bh(b))) + 60;
  const k = Math.min(1.4, Math.max(.6, Math.min(W / (x1 - x0), (H - 40) / (y1 - y0)))); const wFit = (x1 - x0) * k <= W; view = {k, x: wFit ? -x0 * k + (W - (x1 - x0) * k) / 2 : -x0 * k + 4, y: -y0 * k + 44} }

function sheet(html) { let s = $q('.sheet', el); if (!html) { s && s.remove(); return } if (!s) { s = document.createElement('div'); s.className = 'sheet'; $q('.cv', el).appendChild(s) } s.innerHTML = html; return s }
function showInfo() {
  if (!curEx) { sheet(''); return }
  const act = running ? curEx.ce.map(c => false) : [];
  sheet(`<h4>${h(curEx.t)}</h4><p>${h(curEx.d)}</p><table class="ce"><tr><th>Cause</th><th>Effect</th></tr>${curEx.ce.map(c => `<tr><td>${h(c[0])}</td><td>${h(c[1])}</td></tr>`).join('')}</table><p style="font-size:12px;color:#98a1aa">Press ▶ Run, then tap the switches on the inputs (or select an analog input to move its value). Wires turn ${sys === 'TRI' ? 'green' : sys === 'EXP' ? 'green' : sys === 'TPS' ? 'yellow' : 'red'} when a signal is 1.</p><button class="ib" id="lkClose">Hide</button>`);
  $q('#lkClose', el).onclick = () => sheet('');
}
function showProps(b) {
  const it = findPal(sys, b.label) || [], p = b.p; const fields = [];
  if ('tag' in p) fields.push(['tag', 'Tag']); if ('svc' in p) fields.push(['svc', 'Service / description']); if ('qual' in p) fields.push(['qual', 'Qualification']); if ('loc' in p) fields.push(['loc', 'Location (FSC / COM / SYS / ANN)']);
  if ('t' in p) fields.push(['t', 'Time (s)']); if ('k' in p) fields.push(['k', b.core === 'QOR' ? 'k (how many must be 1)' : 'Compare value']); if ('n' in p) fields.push(['n', 'Number of inputs (2–8)']); if ('pv' in p) fields.push(['pv', 'Preset']);
  if ('lo' in p) fields.push(['lo', 'Range low']); if ('hi' in p) fields.push(['hi', 'Range high']); if ('hitp' in p) fields.push(['hitp', 'High alarm (PVHITP)']); if ('lotp' in p) fields.push(['lotp', 'Low alarm (PVLOTP)']); if ('name' in p) fields.push(['name', 'Transfer name']);
  const ana = b.core === 'ANA' || b.core === 'CONSTN';
  const s = sheet(`<h4>${h(b.label)} <span style="color:#98a1aa;font-size:12px">${h(b.id)}</span></h4><p>${h(it[4] || '')}</p>
   ${ana ? `<label>Value: <b id="lkVv">${fmtV(num(p.v))}</b></label><input type="range" id="lkV" min="${p.lo ?? 0}" max="${p.hi ?? 100}" step="0.5" value="${num(p.v)}">` : ''}
   ${b.core === 'FB' ? `<label>Expression (inputs A–D): AND OR NOT XOR, + − * /, > < >= <= = <>, IF … THEN … ELSE …</label><textarea id="lkE" rows="3">${h(p.expr)}</textarea><div id="lkEe" style="color:#ff8f9a;font-size:12px"></div>` : ''}
   ${fields.map(([k, l]) => `<label>${l}</label><input data-f="${k}" value="${h(p[k])}">`).join('')}
   ${b.core === 'CMP' ? `<label>Operator</label><select data-f="op">${['gt', 'ge', 'lt', 'le', 'eq', 'ne'].map(o => `<option ${p.op === o ? 'selected' : ''}>${o}</option>`).join('')}</select><label><input type="checkbox" id="lkUK" ${p.useK ? 'checked' : ''} style="width:auto"> Compare with the constant (else with input B)</label>` : ''}
   <div style="display:flex;gap:6px;margin-top:10px"><button class="ib" id="lkDel">Delete block</button><button class="ib" id="lkX">Close</button></div>`);
  s.querySelectorAll('[data-f]').forEach(inp => inp.onchange = () => { const k = inp.dataset.f, v = inp.value; p[k] = ['t', 'k', 'n', 'pv', 'lo', 'hi', 'hitp', 'lotp'].includes(k) ? +v : v; if (k === 'n') p.n = Math.max(2, Math.min(8, p.n)); draw() });
  const V = $q('#lkV', s); if (V) V.oninput = () => { p.v = +V.value; $q('#lkVv', s).textContent = fmtV(p.v); if (!running) draw() };
  const E = $q('#lkE', s); if (E) E.onchange = () => { try { compileExpr(E.value); p.expr = E.value; b.st = {}; $q('#lkEe', s).textContent = '✓ OK' } catch (er) { $q('#lkEe', s).textContent = er.message } };
  const UK = $q('#lkUK', s); if (UK) UK.onchange = () => { p.useK = UK.checked ? 1 : 0; draw() };
  $q('#lkDel', s).onclick = () => { blocks = blocks.filter(x => x !== b); wires = wires.filter(w => w.f !== b.id && w.t !== b.id); sel = null; sheet(''); draw() };
  $q('#lkX', s).onclick = () => { sel = null; sheet(''); draw() };
}
function showPalette() {
  const s = sheet(`<h4>${h(SYS[sys].name)} blocks</h4><p style="font-size:12px">Tap a block to add it. Then drag it into place; tap an output pin and then an input pin to connect.</p><div class="pal">${SYS[sys].pal.map(([cat, items]) => `<div class="cat">${h(cat)}</div><div class="items">${items.map(it => `<button data-add="${h(it[0])}">${h(it[0])}</button>`).join('')}</div>`).join('')}</div><button class="ib" id="lkX" style="margin-top:10px">Close</button>`);
  s.onclick = e => { const a = e.target.closest('[data-add]'); if (a) { const svg = $q('svg.ed', el); const cx = (svg.clientWidth / 2 - view.x) / view.k - BW / 2, cy = (svg.clientHeight / 3 - view.y) / view.k; const b = addBlock(a.dataset.add, Math.round(cx / 10) * 10 + (blocks.length % 5) * 12, Math.round(cy / 10) * 10 + (blocks.length % 5) * 12); curEx = null; sel = b.id; draw(); toast(a.dataset.add + ' added') } if (e.target.id === 'lkX') sheet('') };
}
function showExamples() {
  const list = EX[sys] || [];
  const s = sheet(`<h4>Ready-made logics — ${h(SYS[sys].name)}</h4>${list.map((x, i) => `<div style="padding:10px 0;border-bottom:1px solid #2f353b"><b>${h(x.t)}</b><p style="font-size:12.5px">${h(x.d)}</p><button class="ib" data-ex="${i}">Open</button></div>`).join('') || '<p>None yet for this system.</p>'}<button class="ib" id="lkX" style="margin-top:10px">Close</button>`);
  s.onclick = e => { const b = e.target.closest('[data-ex]'); if (b) { stop(); loadEx(list[+b.dataset.ex]) } if (e.target.id === 'lkX') sheet('') };
}
function run() { running = true; blocks.forEach(b => { b.st = {}; b.o = []; b.i = [] }); for (const k in XFER) delete XFER[k]; let last = performance.now(); clearInterval(iv); let dn = 0; iv = setInterval(() => { const now = performance.now(), dt = Math.min(.5, (now - last) / 1000); last = now; step(dt); if (++dn % 2 === 0) draw() }, 100); $q('#lkRun', el).textContent = '■ Stop'; $q('#lkRun', el).classList.add('on'); draw() }
function stop() { running = false; clearInterval(iv); if (el) { $q('#lkRun', el).textContent = '▶ Run'; $q('#lkRun', el).classList.remove('on'); draw() } }
function persist() { const k = T.KB ? T.KB() : null; if (!k) return; k.sims = k.sims || {}; k.sims[sys] = {blocks: blocks.map(b => ({id: b.id, label: b.label, x: b.x, y: b.y, p: b.p})), wires}; save(); toast('Saved') }
function restore() { const k = T.KB ? T.KB() : null; const d = k && k.sims && k.sims[sys]; if (!d) return toast('Nothing saved for ' + SYS[sys].name); stop(); blocks = []; wires = []; curEx = null; d.blocks.forEach(b => addBlock(b.label, b.x, b.y, b.p, b.id)); wires = d.wires.slice(); nid = blocks.length + 10; fit(); draw(); sheet('') }

function open(which) {
  if (el) el.remove(); sys = which || sys;
  el = document.createElement('div'); el.id = 'lsim';
  el.innerHTML = `<div class="bar"><button class="ib" id="lkBack">‹</button><b>Logic simulator</b><button class="ib" id="lkRun">▶ Run</button></div>
   <div class="tabs">${ORDER.map(k => `<button data-sys="${k}" class="${k === sys ? 'on' : ''}">${h(SYS[k].name)}</button>`).join('')}</div>
   <div class="tools"><button class="ib" id="lkPal">＋ Blocks</button><button class="ib" id="lkEx">Examples</button><button class="ib" id="lkFit">Fit</button><button class="ib" id="lkZi">＋</button><button class="ib" id="lkZo">−</button><button class="ib" id="lkNew">New</button><button class="ib" id="lkSave">Save</button><button class="ib" id="lkLoad">My logic</button><button class="ib" id="lkHelp">?</button></div>
   <div class="cv"><svg class="ed"></svg><div class="hint" id="lkHint">${h(SYS[sys].sub)} — open an example or add blocks.</div></div>`;
  document.body.appendChild(el);
  const svg = $q('svg.ed', el), hint = $q('#lkHint', el); setTimeout(() => { hint.style.transition = 'opacity .6s'; hint.style.opacity = '.0' }, 5000); const showHint = t => { hint.textContent = t; hint.style.opacity = '1' };
  setTimeout(() => { if (!blocks.length) loadEx(EX[sys][0]); else { fit(); draw() } }, 30);
  el.addEventListener('click', e => { const t = e.target.closest('[data-sys]'); if (t) { stop(); sys = t.dataset.sys; el.querySelectorAll('[data-sys]').forEach(x => x.classList.toggle('on', x === t)); hint.textContent = SYS[sys].sub; blocks = []; wires = []; loadEx(EX[sys][0]) } });
  $q('#lkBack', el).onclick = () => { stop(); el.remove(); el = null };
  $q('#lkRun', el).onclick = () => running ? stop() : run();
  $q('#lkPal', el).onclick = showPalette; $q('#lkEx', el).onclick = showExamples; $q('#lkFit', el).onclick = () => { fit(); draw() };
  $q('#lkZi', el).onclick = () => { view.k = Math.min(3, view.k * 1.25); draw() }; $q('#lkZo', el).onclick = () => { view.k = Math.max(.25, view.k / 1.25); draw() };
  $q('#lkNew', el).onclick = () => { stop(); blocks = []; wires = []; curEx = null; sheet(''); view = {x: 20, y: 40, k: 1}; draw(); showPalette() };
  $q('#lkSave', el).onclick = persist; $q('#lkLoad', el).onclick = restore;
  $q('#lkHelp', el).onclick = () => sheet(`<h4>How to use</h4><p>• <b>＋ Blocks</b> opens the block library of the selected system.<br>• Drag a block to move it. Drag empty space to pan; use ＋ / − / Fit to zoom.<br>• Tap a small circle on the right of a block (output), then a circle on the left of another block (input) to connect. Tap a wire to delete it.<br>• Tap a block to edit tag, time, compare value, number of inputs, or the expression of a function block.<br>• <b>▶ Run</b>: tap the switch on an input to give it 24 V (1) or 0 V (0); push buttons are 1 while you touch them; select an analog input to slide its value.<br>• Each tab uses that system's own block names and look. ⚠ Items may differ slightly by release — check your system's manual.</p><button class="ib" id="lkX">Close</button>`), el.querySelector('#lkX') && 0;
  el.addEventListener('click', e => { if (e.target.id === 'lkX') sheet('') });
  // pointer handling: drag blocks, pan, pins, toggles, wires
  let drag = null, pan = null, moved = false;
  const toWorld = (cx, cy) => { const r = svg.getBoundingClientRect(); return [(cx - r.left - view.x) / view.k, (cy - r.top - view.y) / view.k] };
  svg.addEventListener('pointerdown', e => {
    moved = false; const tog = e.target.closest('.lk-tog'), pin = e.target.closest('.lk-pin'), blk = e.target.closest('.lk-blk'), wr = e.target.closest('.lk-w');
    if (tog) { const b = blocks.find(x => x.id === tog.dataset.b); if (b.core === 'PB') { b.p.v = 1; const up = () => { b.p.v = 0; draw(); removeEventListener('pointerup', up) }; addEventListener('pointerup', up) } else b.p.v = b.p.v ? 0 : 1; T.tg(6); draw(); e.preventDefault(); return }
    if (pin) { const b = pin.dataset.b, i = +pin.dataset.i; if (pin.dataset.pin === 'out') { wireFrom = {b, i}; showHint('Now tap an input pin (left side of a block)…') } else if (wireFrom) { if (wireFrom.b !== b) { wires = wires.filter(w => !(w.t === b && w.ii === i)); wires.push({f: wireFrom.b, oi: wireFrom.i, t: b, ii: i}); curEx = null } wireFrom = null; hint.textContent = SYS[sys].sub } draw(); e.preventDefault(); return }
    if (wr && !running) { const w = wires[+wr.dataset.w]; if (w && confirm('Delete this wire?')) { wires.splice(+wr.dataset.w, 1); draw() } return }
    if (blk) { const b = blocks.find(x => x.id === blk.dataset.b); const [wx, wy] = toWorld(e.clientX, e.clientY); drag = {b, dx: wx - b.x, dy: wy - b.y}; svg.setPointerCapture(e.pointerId); return }
    pan = {x: e.clientX - view.x, y: e.clientY - view.y}; svg.setPointerCapture(e.pointerId);
  });
  svg.addEventListener('pointermove', e => {
    if (drag) { const [wx, wy] = toWorld(e.clientX, e.clientY); const nx = Math.round((wx - drag.dx) / 10) * 10, ny = Math.round((wy - drag.dy) / 10) * 10; if (nx !== drag.b.x || ny !== drag.b.y) { drag.b.x = nx; drag.b.y = ny; moved = true; if (!running) draw() } }
    else if (pan) { view.x = e.clientX - pan.x; view.y = e.clientY - pan.y; moved = true; draw() }
  });
  svg.addEventListener('pointerup', () => { if (drag && !moved) { sel = drag.b.id; showProps(drag.b); draw() } if (pan && !moved) { sel = null; wireFrom = null; hint.textContent = SYS[sys].sub; draw() } drag = null; pan = null });
  addEventListener('resize', () => { if (el) draw() });
}
window.otSim = open;
window.otSimOpen = (sys2, ex) => { open(sys2); setTimeout(() => { stop(); loadEx(ex) }, 80) };
window.otSimLib = {SYS, CORE, EX, compileExpr};
} catch (err) { window.otErr && otErr('t11: ' + err.message) }
})();
