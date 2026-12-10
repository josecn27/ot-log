/* Control & Safety Toolkit — attendance record (punch in / out) and a separate OT-only list.
   Punch-in is taken from the lock-screen "Punched" button (time recorded by the phone) or entered by hand; punch-out is a button on Home.
   It is your own record: the app cannot check that you were really at the gate. */
(() => {
const T = window.otTools; if (!T) return;
const h = T.h, $q = (s, r = document) => r.querySelector(s), AN = window.Android || null;
const O = () => window.OT || {}, S = () => O().S || {}, X = () => window.OTX || {};
const pad = n => String(n).padStart(2, '0'), dk = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const toast = m => { try { O().toast(m) } catch (e) {} }, save = () => { try { O().saveLocal() } catch (e) {} };
const t2m = t => { const [a, b] = String(t || '').split(':'); return (+a || 0) * 60 + (+b || 0) };
const nowT = () => { const d = new Date(); return pad(d.getHours()) + ':' + pad(d.getMinutes()) };
const fh = v => (Math.round(v * 100) / 100).toString();
const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const att = () => { const s = S(); s.att = s.att || {}; return s.att };
try {
/* ---- bring the lock-screen punch times into the app ---- */
const merge = () => { if (!AN || !AN.punchLog || !O().S) return; let l = {}; try { l = JSON.parse(AN.punchLog()) } catch (e) { return } let ch = false;
  Object.entries(l).forEach(([d, t]) => { const a = att(); if (!a[d]) a[d] = {}; if (!a[d].in) { a[d].in = t; a[d].src = 'phone'; ch = true } });
  if (ch) { save(); refresh(); drawAtt() } };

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
  let wk = ''; if (a.in && a.out) { let m = t2m(a.out) - t2m(a.in); if (m < 0) m += 1440; wk = fh(m / 60) }
  return {k, wd, st, cls, in: a.in || '', out: a.out || '', wk, perm: p ? p.out + (p.back ? '–' + p.back : '–?') + (ph ? ' (' + fh(ph) + ' h)' : '') + (p.why ? ' ' + p.why : '') : '', ot0: fh(ot0), ot1: fh(ot1), cut: ot0 - ot1 > 0.001, call: call ? fh(call) : '', has: ot.length > 0};
};
const monthRows = (y, m) => { const P = X().per; if (!P) return []; const [a, b] = P(y, m), E = O().E || [], today = X().TODAY ? X().TODAY() : dk(new Date()), out = [];
  for (let d = new Date(a + 'T12:00'); dk(d) <= b; d.setDate(d.getDate() + 1)) out.push(dayRow(dk(d), E, today)); return out };

/* ---- small editor ---- */
const css = document.createElement('style');
css.textContent = `.atw{padding:0 0 30px}.atw .tbl{width:100%;border-collapse:collapse;font:13px system-ui}.atw td,.atw th{padding:7px 4px;border-bottom:1px solid #2f353b;text-align:left;vertical-align:top}.atw th{font-size:11px;color:#9aa4ae;font-weight:600}.atw tr.r td{color:#ff9d8a}.atw tr.lv td{color:#8ec5ff}.atw tr.np td:nth-child(2){color:#ffb347}.atw .nav{display:flex;align-items:center;justify-content:space-between;margin:6px 0 10px}.atw .nav b{font-size:16px}.atw button.b{border:0;border-radius:10px;padding:9px 14px;background:#2f353b;color:#e6e8ea;font:600 13px system-ui}.atw .sum{background:#1d2125;border-radius:12px;padding:10px;margin:8px 0;font-size:13px;line-height:1.6}.atw small{color:#9aa4ae}
#atEd{position:fixed;inset:0;z-index:9300;background:rgba(0,0,0,.6);display:flex;align-items:flex-start;justify-content:center;padding-top:max(70px,calc(var(--sat,0px) + 50px))}#atEd .b{width:calc(100% - 20px);max-width:420px;background:#1d2125;color:#e6e8ea;border-radius:16px;padding:16px;font:14px system-ui}#atEd label{display:block;margin:8px 0 3px;font-size:12px;color:#9aa4ae}#atEd input{width:100%;box-sizing:border-box;background:#2a2f34;color:#fff;border:1px solid #444c54;border-radius:10px;padding:10px;font:15px system-ui}#atEd .acts{display:flex;gap:8px;margin-top:14px}#atEd button{flex:1;border:0;border-radius:12px;padding:12px;font:600 14px system-ui;background:#2f353b;color:#e6e8ea}#atEd .pri{background:#c9973b;color:#1b1b1b}
#hAtt{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:6px;font-size:12px}#hAtt button{border:1px solid #444c54;border-radius:999px;background:#2a2f34;color:#ffb347;padding:5px 10px;font:600 12px system-ui}#attBtn{margin:6px 6px 6px 0;padding:6px 12px;border-radius:999px;border:1px solid #444c54;background:#2a2f34;color:#ffb347;font:600 12px system-ui}`;
document.head.appendChild(css);
let ed = null;
const edit = k => {
  const a = att()[k] || {}; ed && ed.remove(); ed = document.createElement('div'); ed.id = 'atEd';
  ed.innerHTML = `<div class="b"><b>${h(k)} · ${DAY[new Date(k + 'T12:00').getDay()]}</b><label>Punch in</label><input type="time" id="atI" value="${h(a.in || '')}"><label>Punch out</label><input type="time" id="atO" value="${h(a.out || '')}"><div class="acts"><button id="atC">Cancel</button><button id="atX">Clear</button><button class="pri" id="atS">Save</button></div></div>`;
  document.body.appendChild(ed);
  $q('#atC', ed).onclick = () => { ed.remove(); ed = null };
  $q('#atX', ed).onclick = () => { delete att()[k]; save(); ed.remove(); ed = null; refresh(); drawAtt() };
  $q('#atS', ed).onclick = () => { const i = $q('#atI', ed).value, o = $q('#atO', ed).value; if (!i && !o) { toast('Enter a time'); return } att()[k] = {in: i, out: o, src: 'manual'}; save(); ed.remove(); ed = null; refresh(); drawAtt() };
};

/* ---- punch buttons ---- */
const today = () => X().TODAY ? X().TODAY() : dk(new Date());
const punch = kind => { const k = today(), a = att(), r = a[k] || (a[k] = {}); r[kind] = nowT(); r.src = r.src || 'manual'; save(); toast(kind === 'in' ? 'Punch in ' + r.in : 'Punch out ' + r.out); refresh(); drawAtt() };

/* ---- Attendance page ---- */
let vy, vm, pg = null;
const csv = (rows, name) => { const head = ['Date', 'Day', 'Status', 'In', 'Out', 'Hours', 'Permission', 'OT before permission', 'OT counted', 'Call-out'];
  const lines = [head].concat(rows.map(r => [r.k, DAY[r.wd], r.st, r.in, r.out, r.wk, r.perm, r.ot0, r.ot1, r.call])); const txt = '﻿' + lines.map(l => l.map(v => '"' + String(v ?? '').replace(/"/g, '""') + '"').join(',')).join('\r\n');
  try { if (AN && AN.saveFile) { const b = btoa(unescape(encodeURIComponent(txt))); const ok = AN.saveFile(name, 'text/csv', b); toast(ok ? 'Saved to Downloads/OT Log: ' + name : 'Could not save'); return } } catch (e) {}
  const u = URL.createObjectURL(new Blob([txt], {type: 'text/csv'})), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 3000) };
const drawAtt = () => { if (!pg || !document.body.contains(pg)) return; const rows = monthRows(vy, vm), MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const pres = rows.filter(r => r.in).length, nop = rows.filter(r => r.st === 'No punch').length, lv = rows.filter(r => /Annual/.test(r.st)).length, ph = rows.reduce((x, r) => x + (r.perm ? 1 : 0), 0), o0 = rows.reduce((x, r) => x + +r.ot0, 0), o1 = rows.reduce((x, r) => x + +r.ot1, 0), cl = rows.reduce((x, r) => x + (+r.call || 0), 0);
  $q('.atw', pg).innerHTML = `<div class="nav"><button class="b" id="atP">‹</button><b>${MON[vm]} ${vy}</b><button class="b" id="atN">›</button></div>
   <div class="sum">Punched in: <b>${pres}</b> days · No punch: <b>${nop}</b> · Annual leave: <b>${lv}</b> · Permission days: <b>${ph}</b><br>OT before permission: <b>${fh(o0)} h</b> · OT counted: <b>${fh(o1)} h</b>${cl ? ' · Call-out: <b>' + fh(cl) + ' h</b>' : ''}</div>
   <table class="tbl"><tr><th>Date</th><th>Status</th><th>In</th><th>Out</th><th>Hrs</th></tr>${rows.map(r => `<tr class="${r.cls}" data-k="${r.k}"><td>${+r.k.slice(8)} ${DAY[r.wd]}</td><td>${h(r.st)}${r.perm ? '<br><small>Perm ' + h(r.perm) + '</small>' : ''}${r.has ? '<br><small>OT ' + r.ot1 + ' h' + (r.cut ? ' (of ' + r.ot0 + ')' : '') + '</small>' : ''}</td><td>${h(r.in) || '–'}</td><td>${h(r.out) || '–'}</td><td>${r.wk || ''}</td></tr>`).join('')}</table>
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

/* ---- Home card ---- */
const refresh = () => { try {
  const hp = document.getElementById('hPm'); if (!hp) return; let el = document.getElementById('hAtt');
  if (!el) { el = document.createElement('div'); el.id = 'hAtt'; hp.after(el); el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.a === 'in') punch('in'); else if (b.dataset.a === 'out') punch('out'); else if (b.dataset.a === 'att') openAtt(); else if (b.dataset.a === 'ot') window.otOtList() }) }
  const a = att()[today()] || {};
  el.innerHTML = `<span>Today: In <b>${h(a.in) || '–'}</b> · Out <b>${h(a.out) || '–'}</b></span><button data-a="in">Punch in</button><button data-a="out">Punch out</button><button data-a="att">Attendance</button><button data-a="ot">OT list</button>`;
} catch (e) {} };
const injectBtn = () => { const g = document.getElementById('grid'); if (!g || document.getElementById('attBtn')) return; const b = document.createElement('button'); b.id = 'attBtn'; b.textContent = 'Attendance'; b.onclick = openAtt; const pb = document.getElementById('permBtn'); (pb ? pb : g).insertAdjacentElement(pb ? 'afterend' : 'beforebegin', b) };
new MutationObserver(() => { injectBtn(); if (!document.getElementById('hAtt')) refresh() }).observe(document.body, {childList: true, subtree: true});
document.addEventListener('visibilitychange', () => { if (!document.hidden) { merge(); refresh() } });
const prevResume = window.otResume; window.otResume = () => { try { prevResume && prevResume() } catch (e) {} merge(); refresh() };
setTimeout(() => { merge(); refresh() }, 1200); setInterval(() => { merge(); refresh() }, 20000);

const prevBack = window.otBack;
window.otBack = () => { if (ed) { ed.remove(); ed = null; return true } return prevBack ? prevBack() : false };
} catch (err) { window.otErr && otErr('t24: ' + err.message) }
})();
