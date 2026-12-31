/* Control & Safety Toolkit — duty & reminders: home Wi-Fi, Saturday overtime question, OT-log / report reminders,
   callout reminder, pause-all; daily report log (voice). Native side: Duty.kt. */
(() => {
const AN = window.Android || null;
const T = window.otTools, X = window.otT3; if (!T || !X) return;
const O = () => window.OT || {}, S = () => O().S || {};
const h = T.h, $q = (s, r = document) => r.querySelector(s);
const save = () => { try { O().saveLocal() } catch (e) {} };
const toast = m => { try { O().toast(m) } catch (e) {} };
const pad = n => String(n).padStart(2, '0');
const dkey = (d = new Date()) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
try {
const DEF = {home: ['Abraham'], sat: {on: true, from: '06:30', to: '07:30'}, log: {on: true, times: '13:00,13:30,14:00'}, report: {on: true, times: '13:00,13:30,14:00,14:15'}, callout: {on: true}, lq: {on: true, time: '08:00'}, pauseUntil: 0};
const D = () => { const s = S(); if (!s.duty) s.duty = JSON.parse(JSON.stringify(DEF)); return s.duty };
const push = () => { try { AN && AN.dutySet && AN.dutySet(JSON.stringify(D())) } catch (e) {} save() };
setTimeout(push, 1500);
// add letter-by-letter readings to a customised abbreviation list
setTimeout(() => { const s = S(); if (!s.abbr) return; const add = ['FSC=എഫ് എസ് സി', 'SIS=എസ് ഐ എസ്', 'DCS=ഡി സി എസ്', 'CCS=സി സി എസ്', 'ESD=ഇ എസ് ഡി', 'FLD=എഫ് എൽ ഡി', 'SOE=എസ് ഓ ഇ', 'OSPS=ഓ എസ് പി എസ്', 'ASV=എ എസ് വി', 'SOV=എസ് ഓ വി', 'MCC=എം സി സി', 'QPP=ക്യു പി പി', 'TMR=ടി എം ആർ'].filter(l => !s.abbr.split('\n').some(x => x.split('=')[0].trim() === l.split('=')[0])); if (add.length) { s.abbr += '\n' + add.join('\n'); save() } }, 2500);
const K = () => { const k = X.K(); k.reports = k.reports || []; return k };

const css = document.createElement('style');
css.textContent = `
.dz h3{font-size:14px;font-weight:500;color:#98a1aa;margin:20px 2px 8px}
.dz .grp{background:#23282d;border-radius:14px;overflow:hidden}
.dz .it{display:flex;align-items:center;gap:12px;padding:14px 16px;border-bottom:1px solid #2f353b}
.dz .it:last-child{border:0}.dz .it .t{flex:1;min-width:0}.dz .it small{display:block;color:#8a939c;font-size:12.5px;margin-top:2px}
.dz input[type=text],.dz input[type=time]{background:#1d2125;border:1px solid #3a4148;color:#e6e8ea;border-radius:10px;padding:10px 12px;font:15px system-ui;width:100%}
.dz .sw{position:relative;width:46px;height:28px;flex:none}.dz .sw input{opacity:0;width:0;height:0}
.dz .sw span{position:absolute;inset:0;background:#3a4148;border-radius:14px;transition:.2s}.dz .sw span::after{content:'';position:absolute;left:3px;top:3px;width:22px;height:22px;border-radius:50%;background:#e6e8ea;transition:.2s}
.dz .sw input:checked+span{background:#9fb0c0}.dz .sw input:checked+span::after{transform:translateX(18px)}
.dz .row2{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}
.dz .chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.dz .chip{background:#2e343a;border:1px solid #3a4148;color:#e6e8ea;border-radius:999px;padding:7px 12px;font-size:13px}
.dz .chip.on{background:#e6e8ea;color:#15181b}
.dz .b{background:#2e343a;border:0;color:#e6e8ea;border-radius:12px;padding:12px 14px;font-size:14.5px}
.dz .b.p{background:#e6e8ea;color:#15181b;font-weight:500}
.dz .st{font-size:13px;color:#98a1aa;margin:6px 2px}
.dz .wl label{display:flex;align-items:center;gap:10px;padding:10px 4px;border-bottom:1px solid #2f353b}
.dz textarea{width:100%;min-height:150px;background:#1d2125;border:1px solid #3a4148;color:#e6e8ea;border-radius:12px;padding:12px;font:15.5px/1.5 system-ui}
.dz .rp{background:#23282d;border-radius:14px;padding:14px 16px;margin-bottom:10px}.dz .rp small{color:#8a939c}.dz .rp p{margin:6px 0 0;white-space:pre-wrap;line-height:1.5}`;
document.head.appendChild(css);

/* ---------- Duty & reminders page ---------- */
const sw = (id, on) => `<label class="sw"><input type="checkbox" id="${id}" ${on ? 'checked' : ''}><span></span></label>`;
function openDuty() {
  const d = D();
  const p = T.page('Duty & reminders', `<div class="dz">
   <div class="st" id="dzSt">Checking Wi-Fi…</div>
   <h3>Home Wi-Fi</h3>
   <div class="grp"><div class="it"><div class="t">2.4 GHz network name<input type="text" id="dzW1" value="${h(d.home[0] || '')}" placeholder="e.g. Abraham"></div></div>
    <div class="it"><div class="t">5 GHz network name<input type="text" id="dzW2" value="${h(d.home[1] || '')}" placeholder="e.g. Abraham_5G"></div></div>
    <div class="it"><div class="t">Find networks around you<small>Needs location permission (Android rule for Wi-Fi names). Nothing is stored or sent.</small></div><button class="b" id="dzScan">Scan</button></div>
    <div class="it"><div class="t">Use current Wi-Fi<small>While connected at home: adds the name of this network in one tap.</small></div><button class="b" id="dzCur">Use current</button></div></div>
   <div id="dzList" class="wl"></div>
   <h3>Saturday</h3>
   <div class="grp"><div class="it"><div class="t">Ask "Overtime today?"<small>When you leave home Wi-Fi in this window</small><div class="row2"><input type="time" id="dzSf" value="${d.sat.from}"><input type="time" id="dzSt2" value="${d.sat.to}"></div></div>${sw('dzSat', d.sat.on)}</div>
    <div class="it"><div class="t">Callout reminder<small>On-call week Saturdays: when you come back home, remind me to write the callout report and log OT</small></div>${sw('dzCall', d.callout.on)}</div></div>
   <h3>Leave</h3>
   <div class="grp"><div class="it"><div class="t">Ask “Are you on leave today?”<small>On work days when nothing is punched by this time (Sunday to Thursday). Working / Leave / Holiday. If you do not punch, the OT-log and report reminders are not sent.</small><div class="row2"><input type="time" id="dzLq" value="${(d.lq || {}).time || '08:00'}"></div></div>${sw('dzLqOn', (d.lq || {on: true}).on !== false)}</div></div>
   <h3>Duty days</h3>
   <div class="grp"><div class="it"><div class="t">Log today's OT<small>Stops once you log it or tap Done</small><input type="text" id="dzLt" value="${d.log.times}"></div>${sw('dzLog', d.log.on)}</div>
    <div class="it"><div class="t">Save today's report<small>Stops once a report is saved or you tap Done</small><input type="text" id="dzRt" value="${d.report.times}"></div>${sw('dzRep', d.report.on)}</div></div>
   <div class="st">Times are comma-separated, 24-hour (13:00,13:30). Duty days are your work days plus Saturdays you answer Yes. Leave days are skipped. These notifications never change the ringer.</div>
   <h3>Pause all reminders</h3>
   <div class="chips" id="dzPause"><span class="chip" data-p="0">Off</span><span class="chip" data-p="60">1 hour</span><span class="chip" data-p="day">Rest of today</span><span class="chip" data-p="inf">Until I turn it on</span></div>
   <h3>Test</h3>
   <div class="chips"><button class="b" data-t="sat">Saturday question</button><button class="b" data-t="log">OT log</button><button class="b" data-t="report">Report</button><button class="b" data-t="callout">Callout</button><button class="b" data-t="check">Check Wi-Fi now</button></div>
   <div style="height:14px"></div><button class="b p" id="dzSave" style="width:100%">Save</button></div>`);
  const q = s => $q(s, p);
  const st = () => { try { const j = JSON.parse(AN.dutyStatus()); q('#dzSt').textContent = (j.ssid ? `Connected to “${j.ssid === '?' ? 'Wi-Fi (name hidden — allow location)' : j.ssid}” · ` : 'Not on Wi-Fi · ') + (j.home ? 'at home' : 'away') + (j.dutyToday ? ' · duty day' : ' · rest day') + (j.satDuty ? ' · Saturday overtime: yes' : '') } catch (e) { q('#dzSt').textContent = 'Works in the installed app.' } };
  st();
  const pauseSel = () => { const u = D().pauseUntil || 0; const k = !u || u < Date.now() ? '0' : u > Date.now() + 3e9 ? 'inf' : (u - Date.now() < 3700000 ? '60' : 'day'); p.querySelectorAll('[data-p]').forEach(c => c.classList.toggle('on', c.dataset.p === k)) };
  pauseSel();
  q('#dzPause').onclick = e => { const c = e.target.closest('[data-p]'); if (!c) return; const v = c.dataset.p, now = Date.now(); D().pauseUntil = v === '0' ? 0 : v === '60' ? now + 3600000 : v === 'inf' ? now + 3e10 : new Date(new Date().setHours(23, 59, 0, 0)).getTime(); push(); pauseSel(); toast(v === '0' ? 'Reminders on' : 'Reminders paused') };
  window.otWifiPerm = ok => { if (ok) doScan(); else q('#dzList').innerHTML = '<div class="st">Location permission was not given. Android only shows Wi-Fi names to apps with Location permission (Precise). Open the app settings → Permissions → Location → Allow, then tap Scan.</div>' };
  const state = () => { try { return JSON.parse(AN.wifiState()) } catch (e) { return null } };
  const why = s2 => !s2 ? '' : !s2.wifi ? 'Wi-Fi is switched OFF — turn it on.' : !s2.fine ? 'Location permission (Precise) is missing.' : !s2.nearby ? '"Nearby devices" permission is missing.' : !s2.loc ? 'The phone Location switch is OFF — Android returns an empty list until it is ON.' : '';
  const showList = list => { const cur = [q('#dzW1').value.trim(), q('#dzW2').value.trim()];
    q('#dzList').innerHTML = '<div class="st">Tick your home networks:</div>' + list.map(w => `<label><input type="checkbox" value="${h(w.ssid)}" data-g="${w.ghz}" ${cur.includes(w.ssid) ? 'checked' : ''}> <span style="flex:1">${h(w.ssid)}</span><small style="color:#8a939c">${w.ghz} GHz</small></label>`).join('');
    q('#dzList').onchange = () => { const sel = [...q('#dzList').querySelectorAll('input:checked')]; const g24 = sel.find(x => x.dataset.g === '2.4'), g5 = sel.find(x => x.dataset.g === '5'); q('#dzW1').value = g24 ? g24.value : (sel[0] ? sel[0].value : ''); q('#dzW2').value = g5 ? g5.value : (sel[1] ? sel[1].value : '') } };
  const doScan = (tries = 0) => {
    const s2 = state(), w = why(s2);
    if (w) { q('#dzList').innerHTML = `<div class="st">⚠ ${w}</div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px">${!s2.loc ? '<button class="b" id="dzLoc">Open Location settings</button>' : ''}${!s2.fine || !s2.nearby ? '<button class="b" id="dzPerm">Give permission</button>' : ''}<button class="b" id="dzRe">Scan again</button></div>`;
      const L = q('#dzLoc'); if (L) L.onclick = () => AN.openLocation(); const Pm = q('#dzPerm'); if (Pm) Pm.onclick = () => AN.wifiPerm(); q('#dzRe').onclick = () => doScan(); return }
    let r = {}; try { r = JSON.parse(AN.wifiScan2()) } catch (e) { r = {list: []} }
    const list = r.list || [];
    if (!list.length && tries < 3) { q('#dzList').innerHTML = '<div class="st">Scanning…</div>'; return setTimeout(() => doScan(tries + 1), 2500) }
    if (!list.length) { q('#dzList').innerHTML = `<div class="st">No networks found. ${r.started === false ? 'Android limits scans to 4 every 2 minutes — wait a minute and try again.' : 'Try again in a moment.'} You can also use “Use current Wi-Fi” while connected at home, or type the names.</div>`; return }
    showList(list) };
  q('#dzScan').onclick = () => { if (!AN) return toast('Works in the installed app'); if (!AN.wifiScan2) { try { showList(JSON.parse(AN.wifiScan())) } catch (e) {} return } const s2 = state(); if (s2 && (!s2.fine || !s2.nearby)) AN.wifiPerm(); else doScan() };
  q('#dzCur').onclick = () => { if (!AN) return toast('Works in the installed app'); const s2 = state(); const cur = s2 && s2.current; if (!cur) return toast('Not connected to Wi-Fi'); if (cur === '?') { toast('Name hidden by Android — give Location permission and turn Location ON'); return doScan() } if (!q('#dzW1').value.trim()) q('#dzW1').value = cur; else if (q('#dzW1').value.trim() !== cur) q('#dzW2').value = cur; toast('Added: ' + cur + ' — tap Save') };
  p.addEventListener('click', e => { const t = e.target.closest('[data-t]'); if (!t) return; if (!AN) return toast('Works in the installed app'); AN.dutyTest(t.dataset.t); if (t.dataset.t === 'check') setTimeout(st, 500); else toast('Sent — check your notifications') });
  q('#dzSave').onclick = () => { const d2 = D(); d2.home = [q('#dzW1').value.trim(), q('#dzW2').value.trim()].filter(Boolean);
    d2.sat = {on: q('#dzSat').checked, from: q('#dzSf').value || '06:30', to: q('#dzSt2').value || '07:30'}; d2.callout = {on: q('#dzCall').checked};
    const clean = v => v.split(',').map(x => x.trim()).filter(x => /^\d{1,2}:\d{2}$/.test(x)).map(x => x.padStart(5, '0')).join(',');
    d2.log = {on: q('#dzLog').checked, times: clean(q('#dzLt').value) || DEF.log.times}; d2.report = {on: q('#dzRep').checked, times: clean(q('#dzRt').value) || DEF.report.times};
    d2.lq = {on: q('#dzLqOn').checked, time: q('#dzLq').value || '08:00'};
    push(); st(); toast('Saved') };
}
window.otDuty = openDuty;

/* ---------- Daily report log ---------- */
function openReports(newOne) {
  const p = T.page('Daily reports', `<div class="dz"><div class="st">A short note is enough. Tap the mic and speak — Malayalam stays Malayalam.</div>
   <textarea id="rpT" placeholder="What did you work on today? Tags, faults found, actions, pending items…"></textarea>
   <div class="row2"><button class="b" id="rpMic">🎙 Dictate</button><button class="b p" id="rpSave">Save report</button></div>
   <div class="chips" style="margin-top:10px"><span class="chip" data-k="duty">Duty</span><span class="chip" data-k="callout">Callout</span><span class="chip" data-k="ot">Overtime</span></div>
   <h3>Saved reports</h3><input type="text" id="rpQ" placeholder="Search reports"><div id="rpL" style="margin-top:10px"></div>
   <div class="row2"><button class="b" id="rpShare">Share all as text</button><button class="b" id="rpDay">Share today</button></div></div>`);
  const q = s => $q(s, p); let kind = 'duty';
  const chips = () => p.querySelectorAll('[data-k]').forEach(c => c.classList.toggle('on', c.dataset.k === kind)); chips();
  p.querySelector('.chips').onclick = e => { const c = e.target.closest('[data-k]'); if (c) { kind = c.dataset.k; chips() } };
  const fmt = ts => { const d = new Date(ts); return d.toLocaleDateString('en-GB', {weekday: 'short', day: 'numeric', month: 'short', year: 'numeric'}) + ' · ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) };
  const list = () => { const qq = q('#rpQ').value.trim().toLowerCase(); const r = K().reports.filter(x => !qq || x.txt.toLowerCase().includes(qq));
    q('#rpL').innerHTML = r.length ? r.map(x => `<div class="rp"><small>${fmt(x.ts)} · ${h(x.kind)}</small><p>${h(x.txt)}</p><div class="chips"><button class="b" data-e="${x.id}">Edit</button><button class="b" data-d="${x.id}">Delete</button></div></div>`).join('') : '<div class="st">No reports yet.</div>' };
  list(); q('#rpQ').oninput = list;
  q('#rpMic').onclick = () => { window._dictTarget = q('#rpT'); if (T.isVoiceOn()) { T.voiceStop(); q('#rpMic').textContent = '🎙 Dictate'; return } q('#rpMic').textContent = '■ Stop'; T.voiceStart('dict', () => { q('#rpMic').textContent = '🎙 Dictate' }) };
  let editing = null;
  q('#rpSave').onclick = () => { const txt = q('#rpT').value.trim(); if (!txt) return toast('Write or dictate something first'); const k = K();
    if (editing) { const x = k.reports.find(y => y.id === editing); if (x) { x.txt = txt; x.kind = kind } editing = null } else k.reports.unshift({id: Date.now().toString(36), ts: Date.now(), day: dkey(), kind, txt});
    save(); q('#rpT').value = ''; list(); toast('Report saved'); try { AN && AN.dutyDone('report') } catch (e) {} };
  q('#rpL').onclick = e => { const ed = e.target.closest('[data-e]'), dl = e.target.closest('[data-d]'); const k = K();
    if (ed) { const x = k.reports.find(y => y.id === ed.dataset.e); if (x) { q('#rpT').value = x.txt; kind = x.kind; chips(); editing = x.id; p.scrollTo({top: 0, behavior: 'smooth'}) } }
    if (dl && confirm('Delete this report?')) { k.reports = k.reports.filter(y => y.id !== dl.dataset.d); save(); list() } };
  const share = arr => { const t = arr.map(x => fmt(x.ts) + ' (' + x.kind + ')\n' + x.txt).join('\n\n'); try { O().shareFile(new Blob([t], {type: 'text/plain'}), 'reports-' + dkey() + '.txt', 'txt', '') } catch (e) { try { navigator.clipboard.writeText(t); toast('Copied') } catch (er) {} } };
  q('#rpShare').onclick = () => share(K().reports); q('#rpDay').onclick = () => share(K().reports.filter(x => x.day === dkey()));
  if (newOne) setTimeout(() => q('#rpT').focus(), 300);
}
window.otReports = openReports;

/* open from notifications */
const prevOpen = window.otOpen;
window.otOpen = k => { if (k === 'report') return openReports(true); if (k === 'home') return window.otGoHome && otGoHome(); return prevOpen && prevOpen(k) };
/* OT entry for today saved → stop OT-log reminders */
setInterval(() => { try { const E = O().E || []; if (E.some(e => e.date === dkey()) && AN && AN.dutyDone && S().dutyLogDay !== dkey()) { S().dutyLogDay = dkey(); AN.dutyDone('log'); save() } } catch (e) {} }, 15000);
} catch (err) { window.otErr && otErr('t10: ' + err.message) }
})();
