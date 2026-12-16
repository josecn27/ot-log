/* Control & Safety Toolkit — attendance record (punch in / out) and a separate OT-only list.
   Punch-in is taken from the lock-screen "Punched" button (time recorded by the phone) or entered by hand; punch-out is a button on Home.
   It is your own record: the app cannot check that you were really at the gate. */
(() => {
const T = window.otTools; if (!T) return;
const h = T.h, $q = (s, r = document) => r.querySelector(s), AN = window.Android || null;
const O = () => window.OT || {}, S = () => O().S || {}, X = () => window.OTX || {};
const pad = n => String(n).padStart(2, '0'), dk = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const toast = m => { try { O().toast(m) } catch (e) {} }, save = () => { try { O().saveLocal() } catch (e) {} setTimeout(() => { try { pushPlan() } catch (e) {} }, 50) };
const m2t = m => pad(Math.floor(m / 60) % 24) + ':' + pad(m % 60);
const t2m = t => { const [a, b] = String(t || '').split(':'); return (+a || 0) * 60 + (+b || 0) };
const nowT = () => { const d = new Date(); return pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()) };
const T6 = t => !t ? '' : t.length === 5 ? t + ':00' : t;
const t2s = t => { const [a, b, c] = String(t || '').split(':'); return (+a || 0) * 3600 + (+b || 0) * 60 + (+c || 0) };
const durS = (i, o) => { let d = t2s(o) - t2s(i); if (d < 0) d += 86400; return d };
const fmtD = d => Math.floor(d / 3600) + ' h ' + pad(Math.floor(d % 3600 / 60)) + ' min ' + pad(d % 60) + ' s';
const fh = v => (Math.round(v * 100) / 100).toString();
const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const today = () => (window.OTX && OTX.TODAY) ? OTX.TODAY() : (() => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') })();
const att = () => { const s = S(); s.att = s.att || {}; return s.att };
try {
/* ---- bring the lock-screen punch times into the app ---- */
const merge = () => { if (!AN || !AN.punchLog || !O().S) return; let l = {}; try { l = JSON.parse(AN.punchLog()) } catch (e) { return } let ch = false;
  Object.entries(l).forEach(([d, v]) => { if (typeof v === 'string') v = {in: v}; const a = att(); if (!a[d]) a[d] = {}; ['in', 'out'].forEach(k => { if (v[k] && !a[d][k]) { a[d][k] = v[k]; a[d].src = a[d].src || 'phone'; ch = true } }) });
  if (ch) { save(); refresh(); drawAtt(); drawPunch() } };
/* a punch time can never be later than "now" */
const maxFor = d => d === today() ? nowT() : '23:59:59';
const okTime = (d, t) => d && t && d <= today() && T6(t) <= T6(maxFor(d));
/* duty plan for a day: required hours and leaving time */
const dayPlan = k => { const S0 = S(), wd = new Date(k + 'T12:00').getDay(); if ((S0.rest || []).includes(wd) || (S0.leave || []).includes(k)) return null;
  const sd = (O().E || []).some(e => e.date === k && e.mode === 'shutdown' && !e.call);
  const st = sd ? S0.sS || '06:00' : S0.nS || '06:30', en = sd ? S0.sEnd || '18:00' : S0.nE || '14:30'; const hrs = (t2m(en) - t2m(st)) / 60, ai = (att()[k] || {}).in; let lv = en; if (ai) { const g = +(S0.punchGrace ?? 5), by = Math.round(t2s(ai) / 60 + hrs * 60), fl = t2m(en) - g; lv = m2t(Math.max(by, fl)) } return {sd, st, en, hrs, lv, late: ai ? Math.max(0, Math.round(t2s(ai) / 60) - t2m(st)) : 0} };
const pushPlan = () => { if (!AN || !AN.punchPlan || !O().S) return; const o = {}, d = new Date(); for (let i = 0; i < 8; i++) { const k = dk(d), p = dayPlan(k); if (p) o[k] = {en: p.en, hrs: p.hrs, in: (att()[k] || {}).in || ''}; d.setDate(d.getDate() + 1) } try { AN.punchPlan(JSON.stringify(o)) } catch (e) {} };

/* ---- day by day ---- */
const dayRow = (k, E, today) => {
  const S0 = S(), a = att()[k] || {}, d = new Date(k + 'T12:00'), wd = d.getDay(), es = X().cutE ? X().cutE(E.filter(e => e.date === k)) : E.filter(e => e.date === k);
  const ot = es.filter(e => !e.call), ot0 = ot.reduce((x, e) => x + (e.hours0 !== undefined ? e.hours0 : e.hours), 0), ot1 = ot.reduce((x, e) => x + e.hours, 0), call = es.filter(e => e.call).reduce((x, e) => x + e.hours, 0);
  const rest = (S0.rest || []).includes(wd), leave = (S0.leave || []).includes(k), hol = es.some(e => e.hol), sd = es.some(e => e.mode === 'shutdown');
  const p = (S0.perm || {})[k], ph = X().permHrs ? X().permHrs(k) : 0;
  let st = '', cls = '';
  if (leave) { st = 'Annual leave'; cls = 'lv' } else if (hol) { st = 'Holiday'; cls = 'r' } else if (rest) { st = 'Rest day'; cls = 'r' }
  else if (a.in) st = 'Present'; else if (k < today) { st = 'No punch'; cls = 'np' } else if (k === today) st = 'Today'; else st = '—';
  if (a.in && (leave || rest || hol)) st += ' · worked';
  if (sd) st += ' · shutdown';
  let wk = ''; if (a.in && a.out) wk = fmtD(durS(a.in, a.out))
  return {k, wd, st, cls, in: a.in || '', out: a.out || '', wk, perm: p ? p.out + (p.back ? '–' + p.back : '–?') + (ph ? ' (' + fh(ph) + ' h)' : '') + (p.why ? ' ' + p.why : '') : '', ot0: fh(ot0), ot1: fh(ot1), cut: ot0 - ot1 > 0.001, call: call ? fh(call) : '', has: ot.length > 0};
};
const monthRows = (y, m) => { const P = X().per; if (!P) return []; const [a, b] = P(y, m), E = O().E || [], today = X().TODAY ? X().TODAY() : dk(new Date()), out = [];
  for (let d = new Date(a + 'T12:00'); dk(d) <= b; d.setDate(d.getDate() + 1)) out.push(dayRow(dk(d), E, today)); return out };

/* ---- small editor ---- */
const css = document.createElement('style');
css.textContent = `.atw{padding:0 0 30px}.atw .tbl{width:100%;border-collapse:collapse;font:13px system-ui}.atw td,.atw th{padding:7px 4px;border-bottom:1px solid #2f353b;text-align:left;vertical-align:top}.atw th{font-size:11px;color:#9aa4ae;font-weight:600;background:transparent!important}.atw td{color:inherit;background:transparent}.atw tr{background:transparent}.atw tr.r td{color:#ff9d8a}.atw tr.lv td{color:#8ec5ff}.atw tr.np td:nth-child(2){color:#ffb347}.atw .nav{display:flex;align-items:center;justify-content:space-between;margin:6px 0 10px}.atw .nav b{font-size:16px}.atw button.b{border:0;border-radius:10px;padding:9px 14px;background:#2f353b;color:#e6e8ea;font:600 13px system-ui}.atw .sum{background:#1d2125;border-radius:12px;padding:10px;margin:8px 0;font-size:13px;line-height:1.6}.atw small{color:#9aa4ae}
#atEd{position:fixed;inset:0;z-index:9300;background:rgba(0,0,0,.6);display:flex;align-items:flex-start;justify-content:center;padding-top:max(70px,calc(var(--sat,0px) + 50px))}#atEd .b{width:calc(100% - 20px);max-width:420px;background:#1d2125;color:#e6e8ea;border-radius:16px;padding:16px;font:14px system-ui}#atEd label{display:block;margin:8px 0 3px;font-size:12px;color:#9aa4ae}#atEd input{width:100%;box-sizing:border-box;background:#2a2f34;color:#fff;border:1px solid #444c54;border-radius:10px;padding:10px;font:15px system-ui}#atEd .acts{display:flex;gap:8px;margin-top:14px}#atEd button{flex:1;border:0;border-radius:12px;padding:12px;font:600 14px system-ui;background:#2f353b;color:#e6e8ea}#atEd .pri{background:#c9973b;color:#1b1b1b}
#hAtt{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:6px;font-size:12px}#hAtt button{border:1px solid #444c54;border-radius:999px;background:#2a2f34;color:#ffb347;padding:5px 10px;font:600 12px system-ui}#attBtn{margin:6px 6px 6px 0;padding:6px 12px;border-radius:999px;border:1px solid #444c54;background:#2a2f34;color:#ffb347;font:600 12px system-ui}`;
document.head.appendChild(css);
let ed = null;
const edit = k0 => {
  ed && ed.remove(); ed = document.createElement('div'); ed.id = 'atEd'; let k = k0 || today();
  ed.innerHTML = `<div class="b"><b>Punch times</b><label>Date</label><input type="date" id="atD" value="${k}" max="${today()}"><label>Punch in</label><input type="time" step="1" id="atI"><label>Punch out</label><input type="time" step="1" id="atO"><p id="atT" style="font-size:13px;color:#9aa4ae"></p><div class="acts"><button id="atC">Cancel</button><button id="atX">Clear</button><button class="pri" id="atS">Save</button></div></div>`;
  document.body.appendChild(ed);
  const load = () => { k = $q('#atD', ed).value || today(); if (k > today()) { k = today(); $q('#atD', ed).value = k } const a = att()[k] || {}; $q('#atI', ed).value = a.in || ''; $q('#atO', ed).value = a.out || ''; $q('#atI', ed).max = $q('#atO', ed).max = maxFor(k); tot() };
  const tot = () => { const i = $q('#atI', ed).value, o = $q('#atO', ed).value; $q('#atT', ed).textContent = i && o ? 'Total: ' + fmtD(durS(i, o)) : '' };
  $q('#atD', ed).onchange = load; $q('#atI', ed).oninput = $q('#atO', ed).oninput = tot; load();
  $q('#atC', ed).onclick = () => { ed.remove(); ed = null };
  $q('#atX', ed).onclick = () => { delete att()[k]; save(); ed.remove(); ed = null; refresh(); drawAtt(); drawPunch() };
  $q('#atS', ed).onclick = () => { const i = $q('#atI', ed).value, o = $q('#atO', ed).value; if (!i && !o) { toast('Enter a time'); return }
    if ((i && !okTime(k, i)) || (o && !okTime(k, o))) { toast(k > today() ? 'A future day cannot be punched' : 'The time cannot be later than now (' + nowT() + ')'); return }
    att()[k] = {in: T6(i), out: T6(o), src: 'manual'}; save(); ed.remove(); ed = null; refresh(); drawAtt(); drawPunch() };
};

/* ---- punch buttons (always ask first, so a stray tap never records a time) ---- */
let cf = null;
const confirmPunch = (kind, date) => {
  cf && cf.remove(); const k0 = date || today();
  cf = document.createElement('div'); cf.id = 'atEd';
  cf.innerHTML = `<div class="b"><b>Punch ${kind === 'in' ? 'in' : 'out'}?</b><label>Date (today or earlier)</label><input type="date" id="pcD" value="${k0}" max="${today()}"><label>Time (not later than now)</label><input type="time" step="1" id="pcT" value="${k0 === today() ? nowT() : ((att()[k0] || {})[kind] || '')}" max="${maxFor(k0)}"><p id="pcW" style="color:#ffb347;font-size:13px"></p><div class="acts"><button id="pcC">Cancel</button><button class="pri" id="pcY">Yes, punch ${kind === 'in' ? 'in' : 'out'}</button></div></div>`;
  document.body.appendChild(cf);
  const warn = () => { const d = $q('#pcD', cf).value, had = ((att()[d] || {})[kind]); $q('#pcT', cf).max = maxFor(d); $q('#pcW', cf).textContent = had ? 'Already recorded ' + had + ' — saving replaces it.' : '' };
  $q('#pcD', cf).onchange = () => { const d = $q('#pcD', cf).value; if (d > today()) $q('#pcD', cf).value = today(); const t = $q('#pcT', cf); if ($q('#pcD', cf).value === today() && (!t.value || T6(t.value) > nowT())) t.value = nowT(); warn() }; warn();
  $q('#pcC', cf).onclick = () => { cf.remove(); cf = null };
  $q('#pcY', cf).onclick = () => { const d = $q('#pcD', cf).value, t = $q('#pcT', cf).value; if (!okTime(d, t)) { toast(d > today() ? 'A future date cannot be punched' : 'The time cannot be later than now (' + nowT() + ')'); return }
    const r = att()[d] || (att()[d] = {}); r[kind] = T6(t); r.src = r.src === 'phone' ? 'phone' : 'manual'; save(); cf.remove(); cf = null; toast('Punch ' + kind + ' ' + t + ' · ' + d.slice(5)); refresh(); drawPunch(); drawAtt(); pushPlan() };
};
const punch = confirmPunch;
/* ---- Punch page ---- */
let ppg = null;
const drawPunch = () => { if (!ppg || !document.body.contains(ppg)) return; const k = today(), a = att()[k] || {}, pl = dayPlan(k);
  const days = Object.keys(att()).filter(d => att()[d].in || att()[d].out).sort().reverse().slice(0, 31);
  const tot = d => { const r = att()[d] || {}; return r.in && r.out ? fmtD(durS(r.in, r.out)) : '' };
  const live = a.in && !a.out ? 'so far ' + fmtD(durS(a.in, nowT())) : tot(k);
  $q('.atw', ppg).innerHTML = `<table class="tbl"><tr><th>Date</th><th>In</th><th>Out</th><th>Total</th></tr>
   <tr><td><b>Today</b></td><td>${h(a.in) || '–'}</td><td>${h(a.out) || '–'}</td><td>${h(live) || '–'}</td></tr></table>
   ${pl ? `<p style="margin:8px 0">Duty today ${fh(pl.hrs)} h · leave at ${h(pl.lv)}${pl.late > 0 ? ' (' + pl.late + ' min late)' : ''} · reminder 3 min before</p>` : '<p style="margin:8px 0">No duty today.</p>'}
   <div style="display:flex;gap:10px;margin:8px 0"><button class="b" id="ppI" style="flex:1;padding:14px;font-size:16px">Punch in</button><button class="b" id="ppO" style="flex:1;padding:14px;font-size:16px">Punch out</button></div>
   <div style="display:flex;gap:8px"><button class="b" id="ppE">Add / edit another day</button><button class="b" id="ppA">Month</button><button class="b" id="ppL">OT list</button></div>
   <table class="tbl" style="margin-top:14px"><tr><th>Date</th><th>In</th><th>Out</th><th>Total</th></tr>${days.map(d => `<tr data-k="${d}"><td>${h(d.slice(5))}</td><td>${h(att()[d].in) || '–'}</td><td>${h(att()[d].out) || '–'}</td><td>${h(tot(d)) || '–'}</td></tr>`).join('') || '<tr><td colspan="4">Nothing yet.</td></tr>'}</table>
   <p><small>Tap a day to edit. A time can never be later than now. Reminder settings: Settings → Punch reminder.</small></p>`;
  $q('#ppI', ppg).onclick = () => confirmPunch('in'); $q('#ppO', ppg).onclick = () => confirmPunch('out'); $q('#ppE', ppg).onclick = () => edit(); $q('#ppA', ppg).onclick = () => openAtt(); $q('#ppL', ppg).onclick = () => window.otOtList();
  ppg.querySelectorAll('tr[data-k]').forEach(t => t.onclick = () => edit(t.dataset.k));
};
const openPunch = () => { merge(); ppg = T.page('Punch', '<div class="atw"></div>'); drawPunch() };
window.otPunchPage = openPunch;

/* ---- Attendance page ---- */
let vy, vm, pg = null;
const csv = (rows, name) => { const head = ['Date', 'Day', 'Status', 'In', 'Out', 'Hours', 'Permission', 'OT before permission', 'OT counted', 'Call-out'];
  const lines = [head].concat(rows.map(r => [r.k, DAY[r.wd], r.st, r.in, r.out, r.wk.replace(/ /g, ''), r.perm, r.ot0, r.ot1, r.call])); const txt = '﻿' + lines.map(l => l.map(v => '"' + String(v ?? '').replace(/"/g, '""') + '"').join(',')).join('\r\n');
  try { if (AN && AN.saveFile) { const b = btoa(unescape(encodeURIComponent(txt))); const ok = AN.saveFile(name, 'text/csv', b); toast(ok ? 'Saved to Downloads/OT Log: ' + name : 'Could not save'); return } } catch (e) {}
  const u = URL.createObjectURL(new Blob([txt], {type: 'text/csv'})), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 3000) };
const drawAtt = () => { if (!pg || !document.body.contains(pg)) return; const rows = monthRows(vy, vm), MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const pres = rows.filter(r => r.in).length, nop = rows.filter(r => r.st === 'No punch').length, lv = rows.filter(r => /Annual/.test(r.st)).length, ph = rows.reduce((x, r) => x + (r.perm ? 1 : 0), 0), o0 = rows.reduce((x, r) => x + +r.ot0, 0), o1 = rows.reduce((x, r) => x + +r.ot1, 0), cl = rows.reduce((x, r) => x + (+r.call || 0), 0);
  $q('.atw', pg).innerHTML = `<div class="nav"><button class="b" id="atP">‹</button><b>${MON[vm]} ${vy}</b><button class="b" id="atN">›</button></div>
   <div class="sum">Punched in: <b>${pres}</b> days · No punch: <b>${nop}</b> · Annual leave: <b>${lv}</b> · Permission days: <b>${ph}</b><br>OT before permission: <b>${fh(o0)} h</b> · OT counted: <b>${fh(o1)} h</b>${cl ? ' · Call-out: <b>' + fh(cl) + ' h</b>' : ''}</div>
   <table class="tbl"><tr><th>Date</th><th>Status</th><th>In</th><th>Out</th><th>Total</th></tr>${rows.map(r => `<tr class="${r.cls}" data-k="${r.k}"><td>${+r.k.slice(8)} ${DAY[r.wd]}</td><td>${h(r.st)}${r.perm ? '<br><small>Perm ' + h(r.perm) + '</small>' : ''}${r.has ? '<br><small>OT ' + r.ot1 + ' h' + (r.cut ? ' (of ' + r.ot0 + ')' : '') + '</small>' : ''}</td><td>${h(r.in) || '–'}</td><td>${h(r.out) || '–'}</td><td>${r.wk || ''}</td></tr>`).join('')}</table>
   <div style="display:flex;gap:8px;margin-top:12px"><button class="b" id="atCsv">Save as Excel/CSV</button><button class="b" id="atOl">OT list</button></div><p><small>Tap a day to edit its punch times. In = lock-screen “Punched” button or typed by you; the app cannot verify you were at the gate.</small></p>`;
  $q('#atP', pg).onclick = () => { vm--; if (vm < 0) { vm = 11; vy-- } drawAtt() }; $q('#atN', pg).onclick = () => { vm++; if (vm > 11) { vm = 0; vy++ } drawAtt() };
  pg.querySelectorAll('tr[data-k]').forEach(t => t.onclick = () => edit(t.dataset.k));
  $q('#atCsv', pg).onclick = () => csv(rows, 'Attendance ' + vy + '-' + pad(vm + 1) + '.csv'); $q('#atOl', pg).onclick = () => openOtList(vy, vm);
};
const openAtt = () => { const d = new Date(); vy = vy ?? d.getFullYear(); vm = vm ?? d.getMonth(); merge(); pg = T.page('Attendance', '<div class="atw"></div>'); drawAtt() };
window.otAttend = openAtt;

/* ---- OT-only list ---- */
let opg = null, oy, om;
const openOtList = (y, m) => { oy = y; om = m; opg = T.page('OT list', '<div class="atw"></div>'); drawOt() };
const drawOt = () => { if (!opg || !document.body.contains(opg)) return; const P = X().monthE; if (!P) return; const es = P(oy, om).filter(e => !e.call), MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const calls = P(oy, om).filter(e => e.call), t0 = es.reduce((x, e) => x + (e.hours0 !== undefined ? e.hours0 : e.hours), 0), t1 = es.reduce((x, e) => x + e.hours, 0);
  const row = e => { const d = new Date(e.date + 'T12:00'); return `<tr><td>${+e.date.slice(8)} ${DAY[d.getDay()]}</td><td>${h(e.start)}–${h(e.end)}${e.mode === 'shutdown' ? '<br><small>Shutdown</small>' : ''}${e.hol ? '<br><small>Holiday</small>' : ''}${e.note ? '<br><small>' + h(e.note) + '</small>' : ''}</td><td>${fh(e.hours)}${e.cut ? '<br><small>of ' + fh(e.hours0) + ', permission ' + fh(e.cut) + '</small>' : ''}</td></tr>` };
  $q('.atw', opg).innerHTML = `<div class="nav"><button class="b" id="olP">‹</button><b>OT · ${MON[om]} ${oy}</b><button class="b" id="olN">›</button></div>
   <div class="sum">OT counted: <b>${fh(t1)} h</b>${t0 - t1 > 0.001 ? ' · before permission cut: <b>' + fh(t0) + ' h</b>' : ''} · entries: <b>${es.length}</b>${calls.length ? '<br>Call-outs: <b>' + fh(calls.reduce((x, e) => x + e.hours, 0)) + ' h</b> (' + calls.length + ')' : ''}</div>
   <table class="tbl"><tr><th>Date</th><th>Time</th><th>Hours</th></tr>${es.length ? es.map(row).join('') : '<tr><td colspan="3">No overtime logged in this period.</td></tr>'}${calls.length ? '<tr><th colspan="3">Call-outs</th></tr>' + calls.map(row).join('') : ''}</table>`;
  $q('#olP', opg).onclick = () => { om--; if (om < 0) { om = 11; oy-- } drawOt() }; $q('#olN', opg).onclick = () => { om++; if (om > 11) { om = 0; oy++ } drawOt() };
};
window.otOtList = () => { const d = new Date(); openOtList(d.getFullYear(), d.getMonth()) };

/* ---- Home: two cards like Plant / Learn ---- */
const TILE = (x, c, ic, t, sm) => `<button class="cs-p" data-x="${x}" style="--c:${c}"><span class="k"><svg viewBox="0 0 24 24" class="csi" style="width:24px;height:24px">${ic}</svg></span><b>${t}</b><small>${sm}</small></button>`;
const refresh = () => { try {
  const g = document.querySelector('#csh .cs-grid'); if (!g) return;
  const a = att()[today()] || {}, sub = 'In ' + ((a.in || '–').slice(0, 5)) + ' · Out ' + ((a.out || '–').slice(0, 5));
  let pt = g.querySelector('[data-x=punch]');
  if (!pt) { g.insertAdjacentHTML('beforeend', TILE('otlog', '#c9973b', '<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>', 'OT log', 'Overtime entries, totals · OT list') + TILE('punch', '#5df2a0', '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', 'Punch', sub)); pt = g.querySelector('[data-x=punch]') }
  pt.querySelector('small').textContent = sub;
} catch (e) {} };
document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('#csh [data-x]'); if (!t) return; e.preventDefault(); if (t.dataset.x === 'punch') openPunch(); else if (window.otGoOT) otGoOT() });
const injectBtn = () => { const g = document.getElementById('grid'); if (!g || document.getElementById('attBtn')) return; const b = document.createElement('button'); b.id = 'attBtn'; b.textContent = 'Attendance'; b.onclick = openAtt; const pb = document.getElementById('permBtn'); (pb ? pb : g).insertAdjacentElement(pb ? 'afterend' : 'beforebegin', b) };
new MutationObserver(() => { injectBtn(); if (!document.querySelector('#csh [data-x=punch]')) refresh() }).observe(document.body, {childList: true, subtree: true});
document.addEventListener('visibilitychange', () => { if (!document.hidden) { merge(); refresh() } });
const prevResume = window.otResume; window.otResume = () => { try { prevResume && prevResume() } catch (e) {} merge(); refresh() };
window.otPushPlan = pushPlan; setTimeout(() => { merge(); refresh(); pushPlan() }, 1200); setInterval(() => { merge(); refresh(); pushPlan(); if (!cf && !ed) drawPunch() }, 10000);

const prevBack = window.otBack;
window.otBack = () => { if (cf) { cf.remove(); cf = null; return true } if (ed) { ed.remove(); ed = null; return true } return prevBack ? prevBack() : false };
} catch (err) { window.otErr && otErr('t24: ' + err.message) }
})();
