/* OT Log — tools: test mode, voice entry (Malayalam), Ask Claude, logic studio, handbook, plant helper, checklists, lessons */
(() => {
const AN = window.Android || null;
const $q = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const h = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const O = () => window.OT || {};
const say = (m) => { try { O().toast(m) } catch (e) {} };
const KB = () => { if (!window.KB) window.KB = {}; const k = window.KB; k.notes = k.notes || []; k.logic = k.logic || []; return k };
const saveKB = () => { try { O().saveLocal() } catch (e) {} };
const tg = (n) => { try { navigator.vibrate && navigator.vibrate(n) } catch (e) {} };

/* ---------- styles ---------- */
const css = document.createElement('style');
css.textContent = `
.tfab{position:fixed;z-index:60;bottom:calc(18px + var(--sab,env(safe-area-inset-bottom)));width:58px;height:58px;border-radius:50%;border:0;display:grid;place-items:center;color:#fff;box-shadow:0 6px 22px rgba(0,0,0,.35);-webkit-tap-highlight-color:transparent}
.tfab svg{width:26px;height:26px}
#tMic{right:16px;background:radial-gradient(circle at 35% 30%,#3df0ff,#0a6cff 70%)}
#tMic.on{background:radial-gradient(circle at 35% 30%,#ff7ad9,#e0185a 70%);animation:tpulse 1.4s infinite}
#tHub{left:16px;background:radial-gradient(circle at 35% 30%,#4b5d80,#1a2440 70%)}
@keyframes tpulse{0%{box-shadow:0 0 0 0 rgba(255,60,140,.55)}70%{box-shadow:0 0 0 18px rgba(255,60,140,0)}100%{box-shadow:0 0 0 0 rgba(255,60,140,0)}}
.tpage{position:fixed;inset:0;z-index:80;background:#070d1c;color:#e6eefb;overflow:auto;-webkit-overflow-scrolling:touch;padding:calc(10px + var(--sat,env(safe-area-inset-top))) 14px calc(90px + var(--sab,env(safe-area-inset-bottom)));font:15px/1.5 system-ui,sans-serif}
.tpage h2{font-size:21px;margin:4px 0 12px;font-weight:600;display:flex;align-items:center;gap:10px}
.tpage h3{font-size:16px;margin:18px 0 8px;color:#9fe9ff;font-weight:600}
.tback{background:none;border:0;color:#9fe9ff;font-size:26px;width:40px;height:40px;margin-left:-8px}
.tgrid{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.ttile{background:linear-gradient(160deg,#122040,#0b142b);border:1px solid #1f3460;border-radius:16px;padding:16px 12px;color:#e6eefb;text-align:left;min-height:96px}
.ttile b{display:block;font-size:15px;margin-top:6px}.ttile small{color:#8fa3c6;font-size:12px}
.ttile svg{width:28px;height:28px;color:#3cf2ff;filter:drop-shadow(0 0 6px rgba(60,242,255,.6))}
.tcard{background:#0e1830;border:1px solid #1d2d52;border-radius:14px;padding:12px;margin:8px 0}
.tbtn{background:#15264a;border:1px solid #2a4580;color:#e6eefb;border-radius:12px;padding:10px 14px;font-size:14px;min-height:44px;margin:4px 6px 4px 0}
.tbtn.pri{background:linear-gradient(135deg,#0aa3ff,#0a5cff);border-color:transparent}
.tbtn.warn{background:#4a1630;border-color:#8a2a55}
.tin{width:100%;box-sizing:border-box;background:#0a1328;border:1px solid #2a4580;color:#e6eefb;border-radius:12px;padding:10px;font-size:15px}
textarea.tin{min-height:110px;font-family:inherit}
.tmono{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:13px}
.tres{font-size:13px;margin-top:4px;color:#8fa3c6}.tres.ok{color:#5df2a0}.tres.bad{color:#ff8a9a}
.trow{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 0;border-bottom:1px solid #16264a}
.tchip{display:inline-block;padding:5px 10px;border-radius:999px;background:#13244a;border:1px solid #2a4580;margin:3px 4px 3px 0;font-size:13px}
.tchip.on{background:#0a5cff;border-color:#0a5cff}
.tsec summary{font-weight:600;padding:10px 0;color:#e6eefb}
.tsmall{font-size:12px;color:#8fa3c6}
.tlog{font-family:ui-monospace,monospace;font-size:12px;white-space:pre-wrap;background:#050a16;border-radius:10px;padding:10px;max-height:260px;overflow:auto}
#tVoice{position:fixed;left:10px;right:10px;bottom:calc(86px + var(--sab,env(safe-area-inset-bottom)));z-index:70;background:rgba(8,14,30,.96);border:1px solid #2a4580;border-radius:18px;padding:12px 14px;color:#e6eefb;box-shadow:0 10px 40px rgba(0,0,0,.5)}
#tVoice .vt{min-height:22px;font-size:16px}#tVoice .vi{color:#8fa3c6}
.vbar{display:flex;gap:3px;align-items:flex-end;height:18px;margin:6px 0}.vbar i{width:4px;background:#3cf2ff;border-radius:2px;animation:vb 1s infinite ease-in-out}
@keyframes vb{0%,100%{height:4px}50%{height:18px}}
.lsvg-wrap{overflow:auto;background:radial-gradient(ellipse at top,#0c1a38,#050a16);border:1px solid #1d2d52;border-radius:14px;margin-top:10px;touch-action:pan-x pan-y}
.lw{fill:none;stroke:#2a3a5e;stroke-width:2}
.lw.on{stroke:#3cf2ff;stroke-width:2.6;filter:drop-shadow(0 0 4px #3cf2ff);stroke-dasharray:7 7;animation:lflow .6s linear infinite}
.lw.num{stroke:#ffb347;stroke-width:2}
@keyframes lflow{to{stroke-dashoffset:-14}}
.ln rect,.ln .shape path,.ln circle{fill:#0d1834;stroke:#3a5288;stroke-width:1.4}
.ln.on .shape path,.ln.on circle{stroke:#3cf2ff;fill:#0e2547;filter:drop-shadow(0 0 6px rgba(60,242,255,.8))}
.ln.on rect{stroke:#3cf2ff;filter:drop-shadow(0 0 6px rgba(60,242,255,.8));fill:#0e2547}
.ln text{fill:#e6eefb;font:12px system-ui;pointer-events:none}.ln .sub{fill:#8fa3c6;font-size:10px}
.ln.forced rect{stroke:#ff5ad1;stroke-dasharray:4 3}
.ln.sel rect{stroke-width:3}
.loc-FLD{fill:#3cf2ff}.loc-COM{fill:#ffb347}.loc-FSC{fill:#b48cff}.loc-SYS{fill:#9aa6bd}.loc-INT{fill:#5df2a0}.loc-ANN{fill:#ff8a9a}
`;
document.head.appendChild(css);

/* ---------- page helper ---------- */
/* Pages: only the current page (plus at most one page we cannot re-open) stays in memory.
   Older pages are destroyed; we remember how to re-open them, and Back re-opens them. */
const navStack = [];
window.otNavStack = navStack;
function page(title, html, onBack) {
  const nav = window.__navPending || null; window.__navPending = null;
  const old = [...document.querySelectorAll('body > .tpage')];
  if (!old.length && !window.__navBack) navStack.length = 0; window.__navBack = false;
  old.forEach(o => {
    if (o._nav) { navStack.push({nav: o._nav, title: o._title, onBack: o._onBack, sc: o.scrollTop}); o.remove() }       // destroyed, can be re-opened
    else if (old.indexOf(o) < old.length - 1) { navStack.push({nav: null, title: o._title}); o.remove() } // keep only the last one we cannot re-open
  });
  if (navStack.length > 40) navStack.splice(0, navStack.length - 40);
  const p = document.createElement('div'); p.className = 'tpage'; p._nav = nav; p._title = title; p._onBack = onBack;
  p.innerHTML = `<h2><button class="tback" aria-label="Back">‹</button>${h(title)}</h2>` + html;
  document.body.appendChild(p);
  p.querySelector('.tback').onclick = () => back(p);
  return p;
}
function back(p) {
  if (p._guard && p._guard(p)) return;
  p.remove(); p._onBack && p._onBack();
  if (document.querySelector('body > .tpage')) return;        // a kept page is underneath
  while (navStack.length) { const e = navStack.pop(); const f = e.nav && navFn(e.nav.fn); if (f) { try { window.__navBack = true; window.__navPending = e.nav; f(...e.nav.args); const sc = e.sc; if (sc) { const rs = () => { const l = document.querySelectorAll('body > .tpage'); const t = l[l.length - 1]; if (t && t.scrollTop < sc) t.scrollTop = sc }; rs(); requestAnimationFrame(rs); [120, 400, 900].forEach(ms => setTimeout(rs, ms)) } return } catch (er) { window.__navPending = null; window.__navBack = false } } }
}
window.otPageBack = back;
const navFn = path => path.split('.').reduce((o, k) => o && o[k], window);
window.otNavFn = navFn;
const stack = { get length() { return document.querySelectorAll('body > .tpage').length }, pop() {}, push() {} };
stack[Symbol.iterator] = function* () {};
const topBack = () => { const l = document.querySelectorAll('body > .tpage'); const p = l[l.length - 1]; if (p) back(p) };
const prevBack = window.otBack;
window.otBack = () => { if ($q('#tVoice')) { voiceStop(); return true } if (document.querySelector('body > .tpage')) { topBack(); return true } navStack.length = 0; return prevBack ? prevBack() : false };

/* ---------- floating buttons ---------- */
const ico = {
  mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
  grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="4" width="6" height="6" rx="1.5"/><rect x="14" y="4" width="6" height="6" rx="1.5"/><rect x="4" y="14" width="6" height="6" rx="1.5"/><rect x="14" y="14" width="6" height="6" rx="1.5"/></svg>',
  chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>',
  logic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 7h5M3 17h5M8 4h4a6 6 0 0 1 0 16H8z M18 12h3"/></svg>',
  book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z M4 19V5"/></svg>',
  plant: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 21V11l5 3V9l5 3V5h3l1 16z M19 3v4"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 11l3 3 8-8M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9"/></svg>',
  note: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>',
  test: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 3h6M10 3v6L4 19a2 2 0 0 0 2 3h12a2 2 0 0 0 2-3l-6-10V3"/></svg>',
  tag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 12l-8 8-9-9V3h8z"/><circle cx="7.5" cy="7.5" r="1.5"/></svg>'
};
const fabM = document.createElement('button'); fabM.className = 'tfab'; fabM.id = 'tMic'; fabM.setAttribute('aria-label', 'Voice entry'); fabM.innerHTML = ico.mic;
const fabH = document.createElement('button'); fabH.className = 'tfab'; fabH.id = 'tHub'; fabH.setAttribute('aria-label', 'Tools'); fabH.innerHTML = ico.grid;
document.body.append(fabM, fabH);
fabM.onclick = () => { tg(15); voiceOn ? voiceStop() : voiceStart('entry') };
fabH.onclick = () => { tg(10); openHub() };

/* ---------- hub ---------- */
function openHub() {
  const t = (id, i, n, s) => `<button class="ttile" data-go="${id}">${ico[i]}<b>${n}</b><small>${s}</small></button>`;
  const p = page('Tools', `<div class="tgrid">
   ${t('voice', 'mic', 'Voice entry', 'Say your OT in Malayalam')}
   ${t('ask', 'chat', 'Ask Claude', 'Deep research on an issue')}
   ${t('logic', 'logic', 'Logic studio', 'See logic flow with neon')}
   ${t('hb', 'book', 'Handbook', 'Blocks, systems, how-to')}
   ${t('tags', 'tag', 'Tag decoder', 'XV, PSHH, XZSO…')}
   ${t('plant', 'plant', 'Plant helper', 'Ammonia · Urea · Melamine')}
   ${t('chk', 'check', 'Checklists', 'Card change, forcing…')}
   ${t('notes', 'note', 'My lessons', 'Saved answers and notes')}
   ${t('test', 'test', 'Test mode', 'Check every feature')}
  </div><p class="tsmall" style="margin-top:14px">Everything here works offline and stays encrypted on this phone. Site procedures, permits, JSA/MOS and your seniors always come first.</p>`);
  p.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (!b) return; tg(8); ({voice: () => voiceStart('entry'), ask: openAsk, logic: openLogic, hb: openHandbook, tags: openTags, plant: openPlant, chk: openChecklists, notes: openNotes, test: openTest})[b.dataset.go]() });
}
window.otOpenTest = () => openTest();

/* ========== TEST MODE ========== */
function openTest() {
  const x = AN && AN.isXiaomi && AN.isXiaomi();
  const T = (id, n, d, btn) => `<div class="tcard"><div class="trow" style="border:0;padding:0"><div><b>${n}</b><div class="tsmall">${d}</div></div><button class="tbtn pri" data-t="${id}">${btn || 'Test'}</button></div><div class="tres" id="r_${id}"></div></div>`;
  const p = page('Test mode', `
   ${AN ? '' : '<div class="tcard">You are in the web version. Phone tests work only in the installed app.</div>'}
   <h3>1 · Permissions</h3><div class="tcard" id="tPerm">Checking…</div>
   ${x ? `<h3>Xiaomi / Redmi (HyperOS) — do all four</h3><div class="tcard"><p class="tsmall">HyperOS stops background apps to save battery. Without these, reminders and the silent/ring changes may not happen.</p>
     <button class="tbtn" data-x="autostart">1 · Autostart ON</button><button class="tbtn" data-x="battery">2 · Battery: No restrictions</button><button class="tbtn" data-x="other">3 · Other permissions (lock screen, pop-ups)</button><button class="tbtn" data-x="app">4 · App info</button>
     <p class="tsmall">5 · Also open Recent apps, long-press OT Log and tap the lock icon so it is never cleared.</p></div>` : ''}
   <h3>2 · Phone mode</h3>
   ${T('sim630', 'Simulate 06:30', 'Phone should go silent right now', 'Run')}
   ${T('sim1430', 'Simulate 14:30 on-call', 'Ringer ON at your on-call volume', 'Run')}
   ${T('guard', 'Guard test', 'App turns ringer ON, guard must switch it back', 'Run')}
   <h3>3 · Notifications</h3>
   ${T('notify', 'Send notification now', 'Arrives immediately', 'Send')}
   ${T('notify60', 'Notification in 1 minute', 'Press, then close the app and lock the phone', 'Start')}
   <h3>4 · Other features</h3>
   ${T('share', 'Share a file', 'Opens the share menu with a small test file')}
   ${T('save', 'Save a file', 'Saves to Downloads/OT Log')}
   ${T('vib', 'Vibration', 'Short vibration pattern')}
   ${T('voice', 'Voice (Malayalam)', 'Say something for 5 seconds')}
   ${T('glass', 'Rain on glass + shake', 'Adds drops — shake hard once to fling them')}
   ${T('lock', 'Lock screen', 'Locks the app now')}
   <h3>5 · Schedule</h3><div class="tcard" id="tSched">—</div>
   <h3>6 · Log — what the app did</h3><div class="tlog" id="tLog">—</div>
   <button class="tbtn" id="tLogR">Refresh</button><button class="tbtn" id="tLogC">Clear log</button>
  `);
  const res = (id, ok, m) => { const r = $q('#r_' + id, p); r.className = 'tres ' + (ok === true ? 'ok' : ok === false ? 'bad' : ''); r.textContent = (ok === true ? '✓ ' : ok === false ? '✗ ' : '') + m };
  const perm = () => {
    if (!AN) { $q('#tPerm', p).textContent = 'Not available on the web.'; return }
    let s = {}; try { s = JSON.parse(AN.permStatus()) } catch (e) {}
    const row = (k, n, why) => `<div class="trow"><div>${s[k] ? '✓' : '✗'} <b>${n}</b><div class="tsmall">${why}</div></div>${s[k] ? '' : `<button class="tbtn" data-p="${k}">Fix</button>`}</div>`;
    $q('#tPerm', p).innerHTML = row('dnd', 'Do Not Disturb access', 'Needed for full silent and ringer control') + row('notif', 'Notifications', 'Reminders') + row('alarm', 'Exact alarms', 'Changes at exactly 06:30 / 14:30') + row('battery', 'Battery unrestricted', 'Keeps the guard alive') + row('mic', 'Microphone', 'Voice entry');
    $q('#tSched', p).innerHTML = `Next change: <b>${h(s.next || '—')}</b><br>Tonight on-call: <b>${s.oncallTonight ? 'yes' : 'no'}</b><br>Ringer now: <b>${h(AN.ringerMode ? AN.ringerMode() : '?')}</b><br>Background service: <b>none</b> (short timed checks only)`;
  };
  const log = () => { if (!AN || !AN.getLog) return; $q('#tLog', p).textContent = AN.getLog() || '(empty)' };
  perm(); log();
  const poll = setInterval(() => { if (!document.body.contains(p)) { clearInterval(poll); return } perm() }, 3000);
  $q('#tLogR', p).onclick = log; $q('#tLogC', p).onclick = () => { AN && AN.clearLog && AN.clearLog(); log() };
  p.addEventListener('click', async e => {
    const pb = e.target.closest('[data-p]'); if (pb) { AN && AN.perm(pb.dataset.p === 'mic' ? 'mic' : pb.dataset.p); return }
    const xb = e.target.closest('[data-x]'); if (xb) { AN && AN.openXiaomi && AN.openXiaomi(xb.dataset.x); return }
    const b = e.target.closest('[data-t]'); if (!b) return; const id = b.dataset.t; tg(10);
    const need = () => { if (!AN) { res(id, false, 'Only in the installed app'); return false } return true };
    if (id === 'sim630') { if (!need()) return; AN.test('silent'); setTimeout(() => { const m = AN.ringerMode(); res(id, m !== 'normal', 'Ringer is now: ' + m + (AN.permStatus().includes('"dnd":false') ? ' — allow Do Not Disturb access for full silent' : '')); log() }, 900) }
    else if (id === 'sim1430') { if (!need()) return; AN.test('ring'); setTimeout(() => { const m = AN.ringerMode(); res(id, m === 'normal', 'Ringer is now: ' + m + ' · volume ' + AN.ringVolume() + '%'); log() }, 900) }
    else if (id === 'guard') { if (!need()) return; res(id, null, 'Ringer ON… watching'); const t0 = Date.now(); AN.test('guardtest'); let n = 0; const iv = setInterval(() => { const m = AN.ringerMode(); n++; if (m !== 'normal' && n > 1) { clearInterval(iv); res(id, true, 'Guard switched it back to ' + m + ' in ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s'); log() } else if (n > 20) { clearInterval(iv); res(id, false, 'Still ringing after 10 s. Check Do Not Disturb access and Xiaomi Autostart/Battery.'); log() } }, 500) }
    else if (id === 'notify') { if (!need()) return; AN.test('notify'); res(id, null, 'Sent — did it appear at the top? If not: Notifications permission / Xiaomi settings') }
    else if (id === 'notify60') { if (!need()) return; AN.notifyIn(60); res(id, null, 'Scheduled. Close the app now and wait 1 minute.') }
    else if (id === 'share') { try { await O().shareFile(new Blob(['OT Log share test ' + new Date()], {type: 'application/pdf'}), 'OT test.pdf', 'pdf', 'OT Log test'); res(id, true, 'Share menu opened') } catch (er) { res(id, false, String(er)) } }
    else if (id === 'save') { try { const ok = await O().saveFile(new Blob(['OT Log save test ' + new Date()], {type: 'text/plain'}), 'OT test.txt'); res(id, !!ok, ok ? 'Look in Downloads/OT Log' : 'Could not save') } catch (er) { res(id, false, String(er)) } }
    else if (id === 'vib') { tg([80, 60, 80, 60, 200]); res(id, null, 'Did it vibrate?') }
    else if (id === 'voice') { res(id, null, 'Listening… say something'); voiceStart('test', t => res(id, !!t, t ? 'Heard: ' + t : 'Nothing heard — check microphone permission')) }
    else if (id === 'glass') { try { O().glassTest(); res(id, true, 'Drops added. Close this page and shake hard once.') } catch (er) { res(id, false, String(er)) } }
    else if (id === 'lock') { if (!need()) return; AN.test('lock') }
  });
}

/* ========== VOICE ========== */
let voiceOn = false, vMode = 'entry', vCb = null, vFinal = '', vLast = 0, vTimer = 0, webRec = null;
const vSil = () => (O().S.vSil || 8), vMax = () => (O().S.vMax || 3);
function voicePanel() {
  let v = $q('#tVoice'); if (v) return v;
  v = document.createElement('div'); v.id = 'tVoice';
  v.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center"><b>Listening…</b><div class="vbar"><i></i><i style="animation-delay:.15s"></i><i style="animation-delay:.3s"></i><i style="animation-delay:.45s"></i><i style="animation-delay:.6s"></i></div></div>
  <div class="vt"></div><div class="vi tsmall"></div><div id="vPrev"></div>
  <div><button class="tbtn pri" id="vSave" hidden>Save</button><button class="tbtn" id="vFill" hidden>Put in form</button><button class="tbtn warn" id="vStop">Stop</button></div>
  <div class="tsmall">Try: "ഇന്ന് 2:30 മുതൽ 3:30 വരെ ഓവർടൈം, DCS, patch update" · say "സേവ്" to save · stops after ${vSil()} s of silence</div>`;
  document.body.appendChild(v);
  $q('#vStop', v).onclick = voiceStop; $q('#vSave', v).onclick = () => applyVoice(true); $q('#vFill', v).onclick = () => applyVoice(false);
  return v;
}
let lastParse = null;
function voiceStart(mode, cb) {
  vMode = mode; vCb = cb || null; vFinal = ''; lastParse = null;
  if (AN && AN.cloudStart && window.otCloudOn && otCloudOn()) { AN.cloudStart() }
  else if (AN && AN.voiceStart) { AN.voiceStart('auto', vSil(), vMax()) }
  else {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (!SR) { say('Voice is not available here'); return }
    webRec = new SR(); webRec.lang = 'en-IN'; webRec.continuous = true; webRec.interimResults = true;
    webRec.onresult = e => { let fin = '', tmp = ''; for (let i = e.resultIndex; i < e.results.length; i++) { const r = e.results[i]; r.isFinal ? fin += r[0].transcript : tmp += r[0].transcript } window.otVoice({type: fin ? 'final' : 'partial', text: fin || tmp}) };
    webRec.onend = () => { if (voiceOn) try { webRec.start() } catch (e) {} };
    try { webRec.start() } catch (e) {}
  }
  voiceOn = true; fabM.classList.add('on'); if (mode === 'entry') voicePanel(); vLast = Date.now();
  clearInterval(vTimer); vTimer = setInterval(() => { if (Date.now() - vLast > vSil() * 1000 || Date.now() - vLast > vMax() * 60000) voiceStop() }, 1000);
  if (mode === 'test') setTimeout(() => { if (vMode === 'test') voiceStop() }, 6000);
}
function voiceStop() {
  if (!voiceOn) { $q('#tVoice') && $q('#tVoice').remove(); return }
  voiceOn = false; fabM.classList.remove('on'); clearInterval(vTimer);
  if (AN && AN.voiceStop) AN.voiceStop(); if (AN && AN.cloudStop) AN.cloudStop(); if (webRec) { try { webRec.stop() } catch (e) {} webRec = null }
  const v = $q('#tVoice'); if (v) v.remove();
  if (vCb) { const c = vCb; vCb = null; c(vFinal.trim()) }
}
window.otVoiceStop = voiceStop;
window.otVoice = (ev) => {
  if (!voiceOn) return; vLast = Date.now();
  if (ev.type === 'error') { const v = $q('#tVoice'); if (v) $q('.vi', v).textContent = ev.text; return }
  if (ev.type === 'final' && ev.text) { vFinal += ' ' + ev.text; window.__voiceAt = Date.now() }
  const full = (vFinal + (ev.type === 'partial' ? ' ' + ev.text : '')).trim();
  if (vMode === 'dict' && vCb && ev.type === 'final') { const ta = window._dictTarget; if (ta) { ta.value = (ta.value + ' ' + ev.text).trim() } }
  if (vMode !== 'entry') return;
  const v = voicePanel(); $q('.vt', v).textContent = full || '…';
  const P = parseVoice(full); lastParse = P;
  $q('#vPrev', v).innerHTML = P.summary.map(s => `<span class="tchip on">${h(s)}</span>`).join('') || '<span class="tsmall">I will fill the date, times, hours, department, plant and job from what you say.</span>';
  $q('#vSave', v).hidden = $q('#vFill', v).hidden = !P.ok;
  if (ev.type === 'final') {
    if (window.otLooksMine && otLooksMine(full) && window.otAssist) { const vp = $q('#tVoice'); vp && vp.remove(); voiceStop(); otAssist(full); return }
    if (P.cmd === 'save' && P.ok) applyVoice(true);
    else if (P.cmd === 'cancel') { vFinal = ''; lastParse = null; $q('.vt', v).textContent = 'Cleared'; $q('#vPrev', v).innerHTML = '' }
    else if (P.cmd === 'stop') voiceStop();
  }
};

/* Malayalam + English parser */
const NUMW = [['പതിനൊന്നര', '11½'], ['പന്ത്രണ്ടര', '12½'], ['ഒന്നര', '1½'], ['രണ്ടര', '2½'], ['മൂന്നര', '3½'], ['നാലര', '4½'], ['അഞ്ചര', '5½'], ['ആറര', '6½'], ['ഏഴര', '7½'], ['എട്ടര', '8½'], ['ഒമ്പതര', '9½'], ['ഒൻപതര', '9½'], ['പത്തര', '10½'],
  ['പതിനൊന്ന്', '11'], ['പന്ത്രണ്ട്', '12'], ['ഒന്ന്', '1'], ['രണ്ട്', '2'], ['മൂന്ന്', '3'], ['നാല്', '4'], ['അഞ്ച്', '5'], ['ആറ്', '6'], ['ഏഴ്', '7'], ['എട്ട്', '8'], ['ഒമ്പത്', '9'], ['ഒൻപത്', '9'], ['പത്ത്', '10'],
  ['half', '½'], ['അര മണിക്കൂർ', '½ മണിക്കൂർ'], ['one', '1'], ['two', '2'], ['three', '3'], ['four', '4'], ['five', '5'], ['six', '6'], ['seven', '7'], ['eight', '8'], ['nine', '9'], ['ten', '10'], ['eleven', '11'], ['twelve', '12']];
function hm(n, ctx) {
  let H, M = 0; const m = String(n).match(/^(\d{1,2})(?:[:.](\d{2}))?(½)?$/); if (!m) return null;
  H = +m[1]; if (m[2]) M = +m[2]; if (m[3]) M = 30; if (H > 23 || M > 59) return null;
  if (ctx === 'am') { if (H === 12) H = 0 } else if (ctx === 'pm') { if (H < 12) H += 12 } else if (ctx === 'night') { if (H >= 6 && H < 12) H += 12 } else { if (H >= 1 && H <= 6) H += 12 }
  return String(H).padStart(2, '0') + ':' + String(M).padStart(2, '0');
}
function parseVoice(raw) {
  let s = ' ' + raw.toLowerCase().replace(/[,?!]/g, ' ') + ' ';
  NUMW.forEach(([a, b]) => { s = s.split(a).join(b) });
  s = s.replace(/(\d)\s*½/g, '$1½').replace(/(\d{1,2})\s*[:.]\s*(\d{2})/g, '$1:$2');
  const out = {ok: false, summary: [], cmd: null};
  if (/(സേവ്|save|സേവ്‌|സേവ് ചെയ്യ)/.test(s)) out.cmd = 'save';
  if (/(ക്യാൻസൽ|cancel|വേണ്ട|clear)/.test(s)) out.cmd = 'cancel';
  if (/(നിർത്ത്|stop listening|^ stop $)/.test(s)) out.cmd = 'stop';
  // date
  let d = new Date(); d.setHours(12, 0, 0, 0);
  if (/(ഇന്നലെ|yesterday)/.test(s)) d.setDate(d.getDate() - 1);
  else if (/(മിനിഞ്ഞാന്ന്|മിനിയാന്ന്|day before yesterday)/.test(s)) d.setDate(d.getDate() - 2);
  else if (/(നാളെ|tomorrow)/.test(s)) d.setDate(d.getDate() + 1);
  const dm = s.match(/(\d{1,2})\s*(?:ാം|-?ആം|th|st|nd|rd)?\s*(?:തീയതി|തിയതി|date)/); if (dm) { const n = +dm[1]; if (n >= 1 && n <= 31) { if (n > d.getDate() + 1) d.setMonth(d.getMonth() - 1); d.setDate(n) } }
  out.date = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const ctx = /(രാവിലെ|morning|\bam\b)/.test(s) ? 'am' : /(രാത്രി|night)/.test(s) ? 'night' : /(വൈകുന്നേരം|വൈകിട്ട്|ഉച്ച|evening|afternoon|\bpm\b)/.test(s) ? 'pm' : '';
  // range
  const T = '(\\d{1,2}(?::\\d{2})?½?)';
  let r = s.match(new RegExp(T + '\\s*(?:മണി)?\\s*(?:മുതൽ|തൊട്ട്|from)?\\s*(?:to|-|–|മുതൽ)\\s*' + T)) || s.match(new RegExp(T + '\\s*(?:മണി)?\\s*(?:മുതൽ|തൊട്ട്)\\s*' + T + '\\s*(?:മണി)?\\s*(?:വരെ)')) || s.match(new RegExp('from\\s*' + T + '\\s*(?:to|till|until)\\s*' + T));
  if (r) { out.start = hm(r[1], ctx); out.end = hm(r[2], ctx) }
  const hr = s.match(/(\d{1,2}(?:\.\d)?½?|½)\s*(?:മണിക്കൂർ|മണിക്കൂറ്|hours?|hrs?)/);
  if (hr) { const v = hr[1] === '½' ? .5 : parseFloat(hr[1]) + (hr[1].includes('½') ? .5 : 0); if (v > 0 && v <= 24) out.hours = v }
  if (out.start && out.end) { let a = +out.start.slice(0, 2) * 60 + +out.start.slice(3), b = +out.end.slice(0, 2) * 60 + +out.end.slice(3); if (b <= a) b += 1440; out.hours = Math.round((b - a) / 60 * 100) / 100 }
  if (/(on ?call|ഓൺ ?കോൾ|കോൾ ഡ്യൂട്ടി|call duty|കോൾ)/.test(s)) out.call = true;
  if (/(shutdown|ഷട്ട് ?ഡൗൺ)/.test(s)) out.mode = 'shutdown';
  const dep = s.match(/\b(sis|ccs|dcs)\b/) || (s.includes('എസ്ഐഎസ്') ? [0, 'sis'] : s.includes('സിസിഎസ്') ? [0, 'ccs'] : s.includes('ഡിസിഎസ്') ? [0, 'dcs'] : null);
  if (dep) { const D = dep[1].toUpperCase(); const list = (O().S.depts || []); out.dept = list.find(x => x.toUpperCase() === D) || D }
  try { const pl = O().plants(); const f = pl.find(p => p.n && s.includes(p.n.toLowerCase())); if (f) { out.plant = f.n; const u = f.u.find(u => s.includes(u.toLowerCase())); if (u) out.unit = u } } catch (e) {}
  const JK = [[/patch|പാച്ച്/, 'patch'], [/antivirus|anti virus|ആന്റി ?വൈറസ്/, 'antivirus'], [/backup|ബാക്കപ്പ്/, 'backup'], [/forcing|force|ഫോഴ്സ്|ഫോഴ്‌സ്/, 'forcing'], [/health|ഹെൽത്ത്/, 'health'], [/hardware|ഹാർഡ്‌വെയർ|ഹാർഡ്വെയർ/, 'hardware'], [/\blog\b|ലോഗ്/, 'log']];
  try { const all = O().jobs(); const hit = []; JK.forEach(([re, k]) => { if (re.test(s)) { const j = all.find(x => x.toLowerCase().includes(k)); if (j && !hit.includes(j)) hit.push(j) } }); if (hit.length) out.jobs = hit } catch (e) {}
  if (out.hours || (out.start && out.end)) out.ok = true;
  const sm = []; const dd = new Date(out.date + 'T12:00'); sm.push(dd.toLocaleDateString('en-GB', {weekday: 'short', day: 'numeric', month: 'short'}));
  if (out.start) sm.push(out.start + '–' + out.end); if (out.hours) sm.push(out.hours + ' h'); if (out.dept) sm.push(out.dept); if (out.plant) sm.push(out.plant + (out.unit ? ' / ' + out.unit : '')); if (out.jobs) sm.push(...out.jobs); if (out.call) sm.push('On-call'); if (out.mode) sm.push('Shutdown');
  out.summary = out.ok ? sm : [];
  return out;
}
window.otParseVoice = parseVoice;
window.otApplyVoice = (text, save) => { lastParse = parseVoice(text); applyVoice(save) };
function applyVoice(save) {
  const P = lastParse; if (!P || !P.ok) { say('I did not get the hours yet'); return }
  try {
    const o = O(); if (!$q('#eng').hidden) o.closeEng();
    const F = o.newForm(P.date); o.F = F;
    if (P.mode) F.mode = P.mode;
    const st = P.start || (P.mode === 'shutdown' ? o.S.sE : o.S.nE) || '14:30';
    let en = P.end; if (!en) { const m = +st.slice(0, 2) * 60 + +st.slice(3) + Math.round(P.hours * 60); en = String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0') }
    F.start = st; F.end = en; F.hours = P.hours;
    if (P.dept) F.dept = P.dept; if (P.call) F.call = true; if (P.plant) { F.plant = P.plant; F.unit = P.unit || '' }
    if (P.jobs) { try { o.setJobs(P.jobs, '') } catch (e) { F.job = P.jobs.join(', ') } }
    try { o.vy = +P.date.slice(0, 4); o.vm = +P.date.slice(5, 7) - 1 } catch (e) {}
    o.renderAll();
    const fm = $q('#form'); fm && fm.scrollIntoView({behavior: 'smooth', block: 'start'});
    if (save) { setTimeout(() => { $q('#fSave').click(); tg([20, 40, 20]) }, 350); voiceStop() }
    else { say('Filled — check and press Save'); voiceStop() }
  } catch (e) { say('Could not fill the form: ' + e.message) }
}

/* ========== ASK CLAUDE ========== */
const HASHES = ['1f145b46587bcf8798c697fc1555535dee67b6d51e99eaf910c4e59357376abd'];
async function sha(t) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('') }
async function guard(text) {
  const issues = []; const letters = text.toLowerCase().replace(/[^a-z]/g, ' ');
  const words = letters.split(/\s+/).filter(w => w.length >= 4);
  const seen = new Set(); for (const w of words) { for (let i = 0; i + 5 <= w.length; i++) { const sub = w.slice(i, i + 5); if (seen.has(sub)) continue; seen.add(sub); if (HASHES.includes(await sha(sub))) { issues.push('company name'); break } } if (issues.length) break }
  const tags = text.match(/\b[A-Z]{1,5}[-_ ]?\d{2,5}[A-Z]?\b/g) || [];
  if (tags.length) issues.push('tag numbers: ' + [...new Set(tags)].slice(0, 6).join(', '));
  return {issues, tags: [...new Set(tags)]};
}
function openAsk(prefill) {
  const units = ['General', 'Ammonia', 'Urea', 'Melamine', 'Utilities'], syss = ['Safety Manager (SIS)', 'FSC', 'Experion DCS', 'TPS', 'Triconex / Trident (CCS)', 'GE', 'Bently Nevada 3500', 'Orbit 60', 'HVAC', 'Other'],
    kinds = [['trouble', 'Troubleshoot an issue'], ['logic', 'Explain logic / blocks'], ['proc', 'Safe procedure / checklist'], ['sap', 'Write SAP on-call report']];
  const sel = (id, arr) => `<select class="tin" id="${id}">${arr.map(a => Array.isArray(a) ? `<option value="${a[0]}">${a[1]}</option>` : `<option>${a}</option>`).join('')}</select>`;
  const p = page('Ask Claude', `<p class="tsmall">Uses your Claude subscription in the Claude app — no extra cost. The app writes a strong question for you; Claude researches the internet and answers in Malayalam. Share the answer back to OT Log to keep it in My lessons.</p>
   <div class="tcard"><label class="tsmall">What do you need?</label>${sel('aK', kinds)}<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px"><div><label class="tsmall">Unit</label>${sel('aU', units)}</div><div><label class="tsmall">System</label>${sel('aS', syss)}</div></div>
   <label class="tsmall" style="display:block;margin-top:8px">Describe it (type or use the mic)</label><textarea class="tin" id="aT" placeholder="Example: syngas compressor tripped on high axial displacement during start-up, Bently showed Not OK on one channel"></textarea>
   <button class="tbtn" id="aMic">${'🎤'} Speak</button><button class="tbtn pri" id="aGo">Ask Claude</button><button class="tbtn" id="aCopy">Copy question</button></div>
   <div class="tsmall">Before sending, OT Log checks for the company name and tag numbers and warns you.</div>`);
  if (prefill) $q('#aT', p).value = prefill;
  $q('#aMic', p).onclick = () => { window._dictTarget = $q('#aT', p); voiceOn ? voiceStop() : voiceStart('dict', () => {}) };
  const build = () => {
    const k = $q('#aK', p).value, u = $q('#aU', p).value, sy = $q('#aS', p).value, t = $q('#aT', p).value.trim();
    const base = `I am a beginner instrumentation / control-system engineer in a fertilizer complex (ammonia, urea and melamine plants). Our systems: Honeywell Safety Manager and FSC (SIS), Honeywell Experion PKS and TPS (DCS), Triconex Tricon/Trident and GE (CCS / compressor control), Bently Nevada 3500 and Orbit 60. Unit: ${u}. System: ${sy}.\n\n`;
    const tail = `\n\nPlease answer in simple Malayalam, keeping English technical terms. Remind me that site procedures, permit, JSA/MOS and my seniors come first, and never suggest bypassing a safety function without proper approval.`;
    if (k === 'trouble') return base + `Issue: ${t}\n\nPlease research the internet deeply (vendor documents, AIChE / CSB / Nitrogen+Syngas case studies, forums) and answer in this structure:\n1. What is most likely happening (top causes, most likely first)\n2. Operation side — what the operator sees and should do\n3. Mechanical side\n4. Instrumentation side\n5. Electrical side\n6. Control system side (SIS / DCS / CCS logic, voting, timers, bypasses, diagnostics)\n7. Step-by-step safe checks for me, in order\n8. Lessons from similar real incidents, with sources` + tail;
    if (k === 'logic') return base + `Please explain this logic / these blocks step by step, like a teacher. For each block say what the inputs and outputs mean, when the output becomes 1, and what happens in a trip or a reset. Also show it as a short text logic I can paste into my app in this format:\nin TAG FLD "description"\nname = AND(a, b)\nout TAG FLD "description" = name\n(blocks: AND OR NOT XOR 2oo3 SR RS TON TOF TP GT LT …)\n\nLogic: ${t}` + tail;
    if (k === 'proc') return base + `Job: ${t}\n\nPlease research and give me a safe step-by-step checklist (permit, JSA/MOS, operator information, backup, redundancy checks, correct tag check twice, what can trip, how to restore), plus common mistakes and lessons learned.` + tail;
    return base + `Please write a professional, crisp and complete SAP on-call / maintenance notification report in English from these notes. Use sections: Date/Time, Called by, Equipment / Tag, Problem reported, Investigation / Findings, Root cause (probable), Action taken, Spares used, Current status, Follow-up / Recommendations. Notes: ${t}`;
  };
  const go = async (copyOnly) => {
    let q = build(); const g = await guard(q);
    if (g.issues.length) {
      const ok = confirm('Before sending, I found: ' + g.issues.join('; ') + '.\n\nOK = mask them automatically (TAG-1, TAG-2…, company removed)\nCancel = go back and edit');
      if (!ok) return;
      g.tags.forEach((t, i) => { q = q.split(t).join('TAG-' + (i + 1)) });
      q = q.replace(/\b\w*q\W*a\W*f\W*c\W*o\w*\b/gi, 'the company');
    }
    if (copyOnly) { try { await navigator.clipboard.writeText(q); say('Question copied') } catch (e) { say('Copy failed') } return }
    if (AN && AN.askClaude) { const r = AN.askClaude(q); if (r === 'web') say('Claude app not found — opened claude.ai') }
    else { try { await navigator.clipboard.writeText(q) } catch (e) {} window.open('https://claude.ai/new?q=' + encodeURIComponent(q), '_blank') }
  };
  $q('#aGo', p).onclick = () => go(false); $q('#aCopy', p).onclick = () => go(true);
}
window.otAsk = openAsk;

/* ========== LESSONS / NOTES (incl. shared from Claude) ========== */
window.otIncoming = (text) => {
  const k = KB(); const title = (text.split('\n').find(l => l.trim()) || 'Shared note').slice(0, 80);
  k.notes.unshift({id: Date.now().toString(36), t: title, b: text, d: new Date().toISOString().slice(0, 10), tag: 'Claude'}); saveKB();
  say('Saved to My lessons'); openNotes();
};
function openNotes() {
  const k = KB();
  const p = page('My lessons', `<input class="tin" id="nQ" placeholder="Search"><div><button class="tbtn pri" id="nAdd">Add a lesson</button></div><div id="nL"></div>`);
  const draw = () => {
    const q = $q('#nQ', p).value.toLowerCase();
    $q('#nL', p).innerHTML = k.notes.filter(n => !q || (n.t + n.b).toLowerCase().includes(q)).map(n => `<details class="tcard tsec"><summary>${h(n.t)} <span class="tsmall">· ${h(n.d)} ${n.tag ? '· ' + h(n.tag) : ''}</span></summary><div style="white-space:pre-wrap">${h(n.b)}</div><button class="tbtn warn" data-del="${n.id}">Delete</button></details>`).join('') || '<p class="tsmall">No lessons yet. Write what you learn after each job, or share Claude\'s answers here.</p>';
  };
  draw(); $q('#nQ', p).oninput = draw;
  $q('#nAdd', p).onclick = () => { const t = prompt('Title (e.g. "SM card change — lesson")'); if (!t) return; const b = prompt('What happened and what to remember') || ''; k.notes.unshift({id: Date.now().toString(36), t, b, d: new Date().toISOString().slice(0, 10)}); saveKB(); draw() };
  p.addEventListener('click', e => { const d = e.target.closest('[data-del]'); if (d && confirm('Delete this lesson?')) { k.notes = k.notes.filter(n => n.id !== d.dataset.del); saveKB(); draw() } });
}

/* ========== TAG DECODER ========== */
function decodeTag(tag) {
  const I = HB.isa; const t = tag.toUpperCase().replace(/[^A-Z]/g, ' ').trim().split(/\s+/)[0] || ''; if (!t) return [];
  const c = I.common.find(([k]) => k.split(/\s*\/\s*/).some(x => x.replace(/\s.*/, '') === t)); const out = [];
  if (c) out.push(['Common meaning', c[1]]);
  let i = 0; const f = t[i++]; if (I.first[f]) out.push([f, 'Measured / initiating: ' + I.first[f]]);
  if (t[i] && I.mod[t[i]] && !(t[i] === 'S' && t.length === 2)) { out.push([t[i], 'Modifier: ' + I.mod[t[i]]]); i++ }
  for (; i < t.length; i++) { const L = t[i]; if (L === 'H' && t[i + 1] === 'H') { out.push(['HH', 'High-high (trip level)']); i++; continue } if (L === 'L' && t[i + 1] === 'L') { out.push(['LL', 'Low-low (trip level)']); i++; continue } if (I.next[L]) out.push([L, I.next[L]]) }
  return out;
}
function openTags() {
  const p = page('Tag decoder', `<input class="tin" id="tgQ" placeholder="Type a tag, e.g. XZSO, PSHH, PDT, LALL"><div id="tgR" class="tcard">—</div><h3>Common tags</h3><div id="tgC"></div><p class="tsmall">Based on ISA 5.1 letters. Your site may use its own letters — add them in My lessons.</p>`);
  const I = HB.isa; $q('#tgC', p).innerHTML = I.common.map(([k, v]) => `<div class="trow"><b class="tmono">${h(k)}</b><span style="text-align:right">${h(v)}</span></div>`).join('');
  $q('#tgQ', p).oninput = e => { const r = decodeTag(e.target.value); $q('#tgR', p).innerHTML = r.length ? r.map(([a, b]) => `<div class="trow"><b class="tmono">${h(a)}</b><span style="text-align:right">${h(b)}</span></div>`).join('') : '—' };
}

/* ========== HANDBOOK ========== */
const SYSN = {SM: 'Safety Manager', FSC: 'FSC', EXP: 'Experion', TPS: 'TPS', TRI: 'Triconex', IEC: 'IEC 61131', BN: 'Bently'};
function openHandbook() {
  const p = page('Handbook', `<div><span class="tchip on" data-v="blocks">Blocks</span><span class="tchip" data-v="sys">Systems</span></div><div id="hbV"></div><p class="tsmall">Written from public sources in my own words. ⚠ = check on your system version / site manual.</p>`);
  let view = 'blocks', fs = '', q = '';
  const draw = () => {
    $$('[data-v]', p).forEach(c => c.classList.toggle('on', c.dataset.v === view));
    if (view === 'blocks') {
      const cats = [...new Set(HB.blocks.map(b => b.cat))];
      const list = HB.blocks.filter(b => (!fs || b.sys.split(' ').includes(fs)) && (!q || (b.k + b.n + b.d + b.cat).toLowerCase().includes(q)));
      $q('#hbV', p).innerHTML = `<input class="tin" id="hbQ" placeholder="Search blocks (e.g. flip-flop, timer, DEVCTL)" value="${h(q)}" style="margin-top:8px"><div style="margin:6px 0"><span class="tchip ${fs ? '' : 'on'}" data-s="">All</span>${Object.entries(SYSN).map(([k, v]) => `<span class="tchip ${fs === k ? 'on' : ''}" data-s="${k}">${v}</span>`).join('')}</div>` +
        cats.map(c => { const L = list.filter(b => b.cat === c); return L.length ? `<h3>${h(c)}</h3>` + L.map(b => `<details class="tcard tsec"><summary><span class="tmono">${h(b.k)}</span> — ${h(b.n)}</summary><div class="tsmall">${b.sys.split(' ').map(s => SYSN[s] || s).join(' · ')} · <span class="tmono">${h(b.io)}</span></div><p>${h(b.d)}</p>${b.tip ? `<p class="tsmall">💡 ${h(b.tip)}</p>` : ''}</details>`).join('') : '' }).join('');
      const qi = $q('#hbQ', p); qi.oninput = e => { q = e.target.value.toLowerCase(); const pos = qi.selectionStart; draw(); const n = $q('#hbQ', p); n.focus(); n.setSelectionRange(pos, pos) };
    } else {
      $q('#hbV', p).innerHTML = HB.systems.map(s => `<details class="tcard tsec"><summary>${h(s.n)}</summary>${s.body.map(([a, b]) => `<p><b>${h(a)}</b><br>${h(b)}</p>`).join('')}<button class="tbtn" data-ask="${h(s.n)}">Ask Claude about ${h(s.n.split(' (')[0])}</button></details>`).join('');
    }
  };
  draw();
  p.addEventListener('click', e => { const v = e.target.closest('[data-v]'); if (v) { view = v.dataset.v; draw(); return } const s = e.target.closest('[data-s]'); if (s) { fs = s.dataset.s; draw(); return } const a = e.target.closest('[data-ask]'); if (a) openAsk('Explain how to use ' + a.dataset.ask + ' as a beginner: how to open and read the logic, how to identify field vs communication points, and common tasks.') });
}

/* ========== PLANT HELPER ========== */
function openPlant() {
  const units = [...new Set(HB.plant.map(x => x.unit))]; let u = '';
  const p = page('Plant helper', `<div id="plU"></div><div id="plL"></div><p class="tsmall">General knowledge — your plant procedures and seniors decide. Tap "Ask Claude" for a deep, researched answer on your exact case.</p>`);
  const draw = () => {
    $q('#plU', p).innerHTML = `<span class="tchip ${u ? '' : 'on'}" data-u="">All</span>` + units.map(x => `<span class="tchip ${u === x ? 'on' : ''}" data-u="${x}">${x}</span>`).join('');
    $q('#plL', p).innerHTML = HB.plant.filter(x => !u || x.unit === u).map((x, i) => `<details class="tcard tsec"><summary>${h(x.title)} <span class="tsmall">· ${h(x.unit)}</span></summary>
      <p><b>Operation</b><br>${h(x.op)}</p><p><b>Mechanical</b><br>${h(x.mech)}</p><p><b>Instrumentation</b><br>${h(x.inst)}</p><p><b>Electrical</b><br>${h(x.elec)}</p><p><b>Control system (SIS / DCS / CCS)</b><br>${h(x.ctl)}</p>
      <button class="tbtn" data-pa="${i}">Ask Claude about this</button></details>`).join('');
  };
  draw();
  p.addEventListener('click', e => { const c = e.target.closest('[data-u]'); if (c) { u = c.dataset.u; draw(); return } const a = e.target.closest('[data-pa]'); if (a) { const x = HB.plant[+a.dataset.pa]; openAsk(x.unit + ': ' + x.title) } });
}

/* ========== CHECKLISTS ========== */
function openChecklists() {
  const p = page('Checklists', `<p class="tsmall">Tick every step in order. A notification shows the current step while you work.</p>` + HB.checklists.map(c => `<button class="tbtn" style="display:block;width:100%;text-align:left" data-c="${c.id}">${h(c.n)}</button>`).join(''));
  p.addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (b) runChecklist(HB.checklists.find(c => c.id === b.dataset.c)) });
}
function runChecklist(c) {
  let i = 0; const done = [];
  const p = page(c.n, `<div id="ckS"></div>`, () => { AN && AN.stepNotify && AN.stepNotify('', '') });
  const draw = () => {
    $q('#ckS', p).innerHTML = c.steps.map((s, k) => `<div class="tcard" style="opacity:${k > i ? .45 : 1}"><label style="display:flex;gap:10px;align-items:flex-start"><input type="checkbox" ${done[k] ? 'checked' : ''} ${k !== i ? 'disabled' : ''} data-k="${k}" style="width:24px;height:24px;margin-top:2px"><span>${k + 1}. ${h(s)}</span></label></div>`).join('') + (i >= c.steps.length ? '<div class="tcard" style="border-color:#5df2a0">✓ All steps done. Write a lesson if anything was new.</div><button class="tbtn pri" id="ckL">Write a lesson</button>' : '');
    if (AN && AN.stepNotify) AN.stepNotify(i < c.steps.length ? c.n + ' — step ' + (i + 1) + '/' + c.steps.length : '', i < c.steps.length ? c.steps[i] : '');
    const l = $q('#ckL', p); if (l) l.onclick = () => { const b = prompt('Lesson from this job'); if (b) { KB().notes.unshift({id: Date.now().toString(36), t: c.n, b, d: new Date().toISOString().slice(0, 10), tag: 'Checklist'}); saveKB(); say('Saved') } };
  };
  draw();
  p.addEventListener('change', e => { const k = +e.target.dataset.k; if (k === i && e.target.checked) { done[k] = true; i++; tg(12); draw() } });
}

/* ========== LOGIC STUDIO ========== */
const FN = {
  AND: {n: -1, b: 1}, OR: {n: -1, b: 1}, NOT: {n: 1, b: 1}, NAND: {n: -1, b: 1}, NOR: {n: -1, b: 1}, XOR: {n: 2, b: 1}, XNOR: {n: 2, b: 1},
  '2OO3': {n: 3, b: 1, lbl: '2oo3'}, '1OO2': {n: 2, b: 1, lbl: '1oo2'}, '2OO2': {n: 2, b: 1, lbl: '2oo2'}, NOON: {n: -1, b: 1, lbl: 'nOON'}, QOR: {n: -1, b: 1},
  SR: {n: 2, b: 1, pins: ['S1', 'R']}, RS: {n: 2, b: 1, pins: ['S', 'R1']}, TOGGLE: {n: 1, b: 1}, RTRIG: {n: 1, b: 1}, FTRIG: {n: 1, b: 1}, TRIG: {n: 1, b: 1},
  TON: {n: 2, b: 1, pins: ['IN', 'T']}, TOF: {n: 2, b: 1, pins: ['IN', 'T']}, TP: {n: 2, b: 1, pins: ['IN', 'T']}, PULSER: {n: 2, b: 1, pins: ['IN', 'T']}, MINPULSE: {n: 2, b: 1, pins: ['IN', 'T']}, MAXPULSE: {n: 2, b: 1, pins: ['IN', 'T']},
  GT: {n: 2, b: 1}, GE: {n: 2, b: 1}, LT: {n: 2, b: 1}, LE: {n: 2, b: 1}, EQ: {n: 2, b: 1}, NE: {n: 2, b: 1},
  ADD: {n: -1}, SUB: {n: 2}, MUL: {n: -1}, DIV: {n: 2}, MIN: {n: -1}, MAX: {n: -1}, MID: {n: 3, lbl: 'MIDOF3'}, LIMIT: {n: 3, pins: ['MN', 'IN', 'MX']}, SEL: {n: 3, pins: ['G', 'IN0', 'IN1']},
  BYPASS: {n: 2, b: 1, pins: ['IN', 'BYP']}, CTU: {n: 3, b: 1, pins: ['CU', 'R', 'PV']}
};
function parseTime(s) { const m = String(s).match(/^(\d+(?:\.\d+)?)(ms|s|m|min|h)$/i); if (!m) return null; const v = +m[1], u = m[2].toLowerCase(); return u === 'ms' ? v : u === 's' ? v * 1000 : u === 'h' ? v * 3600000 : v * 60000 }
function splitArgs(s) { const a = []; let d = 0, cur = ''; for (const ch of s) { if (ch === '(') d++; if (ch === ')') d--; if (ch === ',' && d === 0) { a.push(cur.trim()); cur = '' } else cur += ch } if (cur.trim()) a.push(cur.trim()); return a }
function compile(src) {
  const nodes = {}, order = [], errs = []; let anon = 0;
  const add = (n) => { if (nodes[n.id]) { errs.push('Name used twice: ' + n.id); return n } nodes[n.id] = n; order.push(n.id); return n };
  const expr = (e, line) => {
    e = e.trim(); let m;
    if ((m = e.match(/^([A-Za-z0-9_]+)\s*\((.*)\)$/))) {
      const f = m[1].toUpperCase(); if (!FN[f]) { errs.push(`Line ${line}: unknown block ${m[1]}`); return null }
      const args = splitArgs(m[2]).map(a => expr(a, line));
      const id = '_' + f.toLowerCase() + (++anon); add({id, kind: 'fn', f, args, st: {}, line}); return id;
    }
    const t = parseTime(e); if (t != null) return {c: t, time: true, txt: e};
    if (/^-?\d+(\.\d+)?$/.test(e)) return {c: +e, txt: e};
    if (/^(TRUE|FALSE)$/i.test(e)) return {c: /TRUE/i.test(e) ? 1 : 0, txt: e.toUpperCase()};
    if (/^[A-Za-z_][A-Za-z0-9_]*$/.test(e)) return {ref: e};
    errs.push(`Line ${line}: cannot read "${e}"`); return null;
  };
  src.split('\n').forEach((raw, i) => {
    const L = raw.replace(/#.*/, '').trim(); if (!L) return; const ln = i + 1; let m;
    const desc = (L.match(/"([^"]*)"/) || [])[1] || '';
    if ((m = L.match(/^in\s+([A-Za-z0-9_]+)(.*)$/i))) {
      const rest = m[2].replace(/"[^"]*"/, '').trim().split(/\s+/).filter(Boolean); const loc = (rest.find(x => /^(FLD|COM|FSC|SYS|ANN|INT)$/i.test(x)) || 'FLD').toUpperCase();
      const ai = rest.findIndex(x => /^analog$/i.test(x)); const an = ai >= 0 ? {min: +rest[ai + 1] || 0, max: +(rest[ai + 2] ?? 100), init: +(rest[ai + 3] ?? rest[ai + 1] ?? 0)} : null;
      add({id: m[1], kind: 'in', loc, desc, an, v: an ? an.init : 0, force: null, line: ln}); return;
    }
    const Lq = L.replace(/"[^"]*"/, '""');
    if ((m = Lq.match(/^out\s+([A-Za-z0-9_]+)([^=]*)=(.*)$/i))) {
      const rest = m[2].replace(/"[^"]*"/, '').trim().split(/\s+/).filter(Boolean); const loc = (rest.find(x => /^(FLD|COM|FSC|SYS|ANN|INT)$/i.test(x)) || 'FLD').toUpperCase();
      const a = expr(m[3], ln); add({id: m[1], kind: 'out', loc, desc, args: [a], line: ln}); return;
    }
    if ((m = L.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/))) {
      const a = expr(m[2], ln); if (typeof a === 'string' && nodes[a] && a.startsWith('_')) { const n = nodes[a]; delete nodes[a]; order.splice(order.indexOf(a), 1); n.id = m[1]; n.named = true; add(n) } else add({id: m[1], kind: 'fn', f: 'PASS', args: [a], st: {}, line: ln}); return;
    }
    errs.push(`Line ${ln}: cannot read`);
  });
  // resolve refs
  const fix = (a) => a && a.ref ? (nodes[a.ref] ? a.ref : (errs.push('Unknown name: ' + a.ref), {c: 0, txt: a.ref + '?'})) : a;
  Object.values(nodes).forEach(n => { if (n.args) n.args = n.args.map(fix) });
  // topo
  const seen = {}, topo = []; let cyc = false;
  const visit = (id, path) => { if (seen[id] === 2) return; if (seen[id] === 1) { cyc = true; return } seen[id] = 1; (nodes[id].args || []).forEach(a => typeof a === 'string' && visit(a)); seen[id] = 2; topo.push(id) };
  Object.keys(nodes).forEach(id => visit(id));
  if (cyc) errs.push('Loop found (a signal feeds itself). Use a flip-flop instead.');
  return {nodes, topo, errs};
}
function simStep(G, now) {
  const V = (a) => typeof a === 'string' ? (G.nodes[a] ? G.nodes[a].v : 0) : (a ? a.c : 0);
  const b = (x) => x ? 1 : 0;
  for (const id of G.topo) {
    const n = G.nodes[id]; if (n.kind === 'in') { if (n.force != null) n.v = n.force; continue }
    const a = (n.args || []).map(V), st = n.st || (n.st = {});
    let v = 0;
    switch (n.f || 'OUT') {
      case 'OUT': case 'PASS': v = a[0]; break;
      case 'AND': v = b(a.every(Boolean)); break; case 'OR': v = b(a.some(Boolean)); break; case 'NOT': v = b(!a[0]); break;
      case 'NAND': v = b(!a.every(Boolean)); break; case 'NOR': v = b(!a.some(Boolean)); break; case 'XOR': v = b(!!a[0] !== !!a[1]); break; case 'XNOR': v = b(!!a[0] === !!a[1]); break;
      case '2OO3': v = b(a.filter(Boolean).length >= 2); break; case '1OO2': v = b(a.some(Boolean)); break; case '2OO2': v = b(a.every(Boolean)); break;
      case 'NOON': case 'QOR': v = b(a.slice(1).filter(Boolean).length >= a[0]); break;
      case 'SR': st.q = a[0] ? 1 : a[1] ? 0 : (st.q || 0); v = st.q; break;
      case 'RS': st.q = a[1] ? 0 : a[0] ? 1 : (st.q || 0); v = st.q; break;
      case 'TOGGLE': if (a[0] && !st.p) st.q = 1 - (st.q || 0); st.p = a[0]; v = st.q || 0; break;
      case 'RTRIG': v = b(a[0] && !st.p); st.p = a[0]; if (v) st.hold = now + 400; v = b(st.hold > now); break;
      case 'FTRIG': v = b(!a[0] && st.p); st.p = a[0]; if (v) st.hold = now + 400; v = b(st.hold > now); break;
      case 'TRIG': v = b(!!a[0] !== !!st.p && st.init); st.p = a[0]; st.init = 1; if (v) st.hold = now + 400; v = b(st.hold > now); break;
      case 'TON': if (a[0]) { st.t0 = st.t0 || now; st.el = now - st.t0; v = b(st.el >= a[1]) } else { st.t0 = 0; st.el = 0; v = 0 } break;
      case 'TOF': if (a[0]) { st.t1 = 0; st.el = 0; v = 1 } else { if (st.prev) st.t1 = now; st.el = st.t1 ? now - st.t1 : a[1]; v = b(st.t1 && st.el < a[1]) } st.prev = a[0]; break;
      case 'TP': if (a[0] && !st.p && !(st.t0 && now - st.t0 < a[1])) st.t0 = now; st.p = a[0]; st.el = st.t0 ? now - st.t0 : 0; v = b(st.t0 && st.el < a[1]); break;
      case 'PULSER': if (a[0] && !st.p) st.t0 = now; st.p = a[0]; st.el = st.t0 ? now - st.t0 : 0; v = b(st.t0 && st.el < a[1]); break;
      case 'MINPULSE': if (a[0] && !st.p) st.t0 = now; st.p = a[0]; st.el = st.t0 ? now - st.t0 : 0; v = b(a[0] || (st.t0 && st.el < a[1])); break;
      case 'MAXPULSE': if (a[0] && !st.p) st.t0 = now; st.p = a[0]; st.el = a[0] && st.t0 ? now - st.t0 : 0; v = b(a[0] && st.el < a[1]); break;
      case 'GT': v = b(a[0] > a[1]); break; case 'GE': v = b(a[0] >= a[1]); break; case 'LT': v = b(a[0] < a[1]); break; case 'LE': v = b(a[0] <= a[1]); break; case 'EQ': v = b(a[0] === a[1]); break; case 'NE': v = b(a[0] !== a[1]); break;
      case 'ADD': v = a.reduce((x, y) => x + y, 0); break; case 'SUB': v = a[0] - a[1]; break; case 'MUL': v = a.reduce((x, y) => x * y, 1); break; case 'DIV': v = a[1] ? a[0] / a[1] : 0; break;
      case 'MIN': v = Math.min(...a); break; case 'MAX': v = Math.max(...a); break; case 'MID': v = [...a].sort((x, y) => x - y)[1]; break; case 'LIMIT': v = Math.min(a[2], Math.max(a[0], a[1])); break; case 'SEL': v = a[0] ? a[2] : a[1]; break;
      case 'BYPASS': v = a[1] ? 0 : b(a[0]); break;
      case 'CTU': if (a[1]) st.cv = 0; else if (a[0] && !st.p) st.cv = (st.cv || 0) + 1; st.p = a[0]; v = b((st.cv || 0) >= a[2]); break;
    }
    n.v = v;
  }
}
function isBool(n) { return n.kind === 'in' ? !n.an : n.kind === 'out' ? true : !!(FN[n.f] && FN[n.f].b) || n.f === 'PASS' }
function why(G, n) {
  const nm = a => typeof a === 'string' ? a : a.txt; const val = a => typeof a === 'string' ? fmt(G.nodes[a]) : a.txt;
  const ins = (n.args || []).map((a, i) => `${(FN[n.f] && FN[n.f].pins && FN[n.f].pins[i]) || 'IN' + (i + 1)} = ${nm(a)} → ${val(a)}`).join('\n');
  const entry = HB.blocks.find(x => x.k.split(/[ /]+/).some(k => k.toUpperCase() === (n.f || '').toUpperCase()) || (n.f === 'TON' && x.k.startsWith('TON')) || (n.f === 'TOF' && x.k.startsWith('TOF')) || (n.f === 'TP' && x.k.startsWith('TP')));
  let r = '';
  if (n.kind === 'in') r = `${n.loc} input. ${n.desc || ''}\nValue: ${fmt(n)}${n.force != null ? ' (FORCED)' : ''}\n\nTap to change. Long-press to force.`;
  else if (n.kind === 'out') r = `${n.loc} output. ${n.desc || ''}\nValue: ${fmt(n)}\n${ins}`;
  else r = `${n.f} → ${fmt(n)}\n${ins}` + (n.st && n.st.el ? `\nElapsed: ${(n.st.el / 1000).toFixed(1)} s` : '') + (entry ? `\n\n${entry.n}: ${entry.d}` : '');
  return r;
}
function fmt(n) { if (!n) return '?'; return isBool(n) ? (n.v ? '1' : '0') : (Math.round(n.v * 100) / 100).toString() }
function layout(G) {
  const lvl = {}; G.topo.forEach(id => { const n = G.nodes[id]; lvl[id] = n.kind === 'in' ? 0 : 1 + Math.max(0, ...(n.args || []).filter(a => typeof a === 'string').map(a => lvl[a])) });
  const maxL = Math.max(0, ...Object.values(lvl)); Object.values(G.nodes).forEach(n => { if (n.kind === 'out') lvl[n.id] = maxL });
  const cols = []; G.topo.forEach(id => { (cols[lvl[id]] = cols[lvl[id]] || []).push(id) });
  const pos = {}; const CW = 160, RH = 22;
  cols.forEach((c, ci) => {
    if (ci > 0) c.sort((a, b) => { const avg = id => { const ar = (G.nodes[id].args || []).filter(x => typeof x === 'string'); return ar.length ? ar.reduce((s, x) => s + (pos[x] ? pos[x].y : 0), 0) / ar.length : 0 }; return avg(a) - avg(b) });
    let y = 20; c.forEach(id => { const n = G.nodes[id]; const na = (n.args || []).length; const hgt = n.kind === 'fn' ? Math.max(40, 18 + na * RH) : 40; const w = n.kind === 'fn' ? 96 : 128; pos[id] = {x: 14 + ci * CW, y, w, h: hgt}; y += hgt + 22 });
  });
  const W = 14 + cols.length * CW + 20, H = Math.max(...Object.values(pos).map(p => p.y + p.h)) + 30;
  return {pos, W, H};
}

/* ---- symbol styles: 'sm' = Safety Manager / FSC FLD (IEC 60617 boxes), 'iec' = IEC 61131 named blocks (Experion, TriStation, ToolboxST), 'ansi' = classic gate shapes ---- */
const S60617 = {AND: '&', OR: '≥1', NOT: '1', NAND: '&', NOR: '≥1', XOR: '=1', XNOR: '=', '2OO3': '≥2', '1OO2': '≥1', '2OO2': '&', SR: 'SR', RS: 'RS', TOGGLE: 'T', RTRIG: '↑', FTRIG: '↓', TRIG: '↕', TON: 'T ⌐ 0', TOF: '0 ¬ T', TP: '⊓', PULSER: '⊓↻', MINPULSE: '⊓≥', MAXPULSE: '⊓≤', GT: '>', GE: '≥', LT: '<', LE: '≤', EQ: '=', NE: '≠', ADD: '+', SUB: '−', MUL: '×', DIV: '÷', MIN: 'MIN', MAX: 'MAX', MID: 'MID', LIMIT: 'LIM', SEL: 'SEL', BYPASS: 'BYP', CTU: 'CTU', PASS: '→'};
const NEG = {NOT: 1, NAND: 1, NOR: 1};
function symbol(n, q, lab, sty) {
  const pins = FN[n.f] && FN[n.f].pins, na = (n.args || []).length;
  const pinTxt = (i) => { const a = n.args[i]; const c = typeof a === 'string' ? '' : a.txt; return c || '' };
  let s = '';
  if (sty === 'ansi' && /^(AND|NAND|OR|NOR|XOR|XNOR|NOT|1OO2|2OO2)$/.test(n.f)) {
    const x = q.x, y = q.y, w = q.w, hh = q.h, m = y + hh / 2;
    if (n.f === 'NOT') s = `<path d="M${x} ${y + 4} L${x + w - 14} ${m} L${x} ${y + hh - 4} Z"/>`;
    else if (/AND|2OO2/.test(n.f)) s = `<path d="M${x} ${y} H${x + w / 2} A${hh / 2} ${hh / 2} 0 0 1 ${x + w / 2} ${y + hh} H${x} Z"/>`;
    else s = `<path d="M${x} ${y} Q${x + w * .55} ${y} ${x + w - 8} ${m} Q${x + w * .55} ${y + hh} ${x} ${y + hh} Q${x + 14} ${m} ${x} ${y} Z"/>` + (/XOR|XNOR/.test(n.f) ? `<path d="M${x - 6} ${y} Q${x + 8} ${m} ${x - 6} ${y + hh}" class="lw" style="stroke:#3a5288"/>` : '');
    if (/NOT|NAND|NOR|XNOR/.test(n.f)) s += `<circle cx="${x + w - 5}" cy="${m}" r="5"/>`;
    s = `<g class="shape">${s}</g><text x="${x + w / 2 - 6}" y="${m + 4}" text-anchor="middle" class="sub">${n.f === '1OO2' ? '1oo2' : n.f === '2OO2' ? '2oo2' : ''}</text>`;
  } else if (sty === 'sm') {
    let sym = S60617[n.f] || lab; if ((n.f === 'NOON' || n.f === 'QOR') && n.args[0] && !(typeof n.args[0] === 'string')) sym = '≥' + n.args[0].txt;
    s = `<rect x="${q.x}" y="${q.y}" width="${q.w - (NEG[n.f] ? 8 : 0)}" height="${q.h}" rx="2"/>` + (NEG[n.f] ? `<circle cx="${q.x + q.w - 4}" cy="${q.y + q.h / 2}" r="4"/>` : '');
    s += `<text x="${q.x + q.w / 2}" y="${q.y + q.h / 2 + 6}" text-anchor="middle" style="font-weight:700;font-size:16px">${h(sym)}</text>`;
    if (pins) pins.forEach((pn, i) => { s += `<text class="sub" x="${q.x + 4}" y="${q.y + 18 + i * 22 + 8}">${h(pn.replace('IN', ''))}${pinTxt(i) ? ' ' + h(pinTxt(i)) : ''}</text>` });
    else for (let i = 0; i < na; i++) if (pinTxt(i)) s += `<text class="sub" x="${q.x + 4}" y="${q.y + 18 + i * 22 + 8}">${h(pinTxt(i))}</text>`;
  } else {
    s = `<rect x="${q.x}" y="${q.y}" width="${q.w}" height="${q.h}" rx="4"/><text x="${q.x + q.w / 2}" y="${q.y + 16}" text-anchor="middle" style="font-weight:600">${h(lab.length > 10 ? lab.slice(0, 9) + '…' : lab)}</text>`;
    for (let i = 0; i < na; i++) { const pn = (pins && pins[i]) || 'IN' + (i + 1); s += `<text class="sub" x="${q.x + 4}" y="${q.y + 18 + i * 22 + 8}">${h(pn)}${pinTxt(i) ? ' ' + h(pinTxt(i)) : ''}</text>` }
    s += `<text class="sub" x="${q.x + q.w - 4}" y="${q.y + q.h - 6}" text-anchor="end">Q</text>`;
  }
  if (n.named) s += `<text class="sub" x="${q.x + q.w / 2}" y="${q.y + q.h + 12}" text-anchor="middle">${h(n.id)}</text>`;
  return s;
}
function openLogic() {
  const k = KB();
  const p = page('Logic studio', `
  <div class="tcard"><div style="display:flex;gap:6px;flex-wrap:wrap"><select class="tin" id="lgT" style="flex:1"><option value="">Templates and saved logic…</option>${HB.templates.map((t, i) => `<option value="t${i}">${h(t.n)}</option>`).join('')}${k.logic.map((t, i) => `<option value="s${i}">★ ${h(t.name)}</option>`).join('')}</select></div>
  <details style="margin-top:8px"><summary class="tsmall">Edit logic text</summary><textarea class="tin tmono" id="lgSrc" spellcheck="false" style="min-height:200px"></textarea>
   <div class="tsmall">in TAG FLD|COM|FSC|SYS "desc" · in TAG FLD analog 0 100 50 · name = AND(a, b) · out TAG COM "desc" = name<br>Blocks: AND OR NOT NAND NOR XOR XNOR 2oo3 1oo2 2oo2 NOON(n,…) QOR(n,…) SR RS TOGGLE RTRIG FTRIG TRIG TON TOF TP PULSER MINPULSE MAXPULSE GT GE LT LE EQ NE ADD SUB MUL DIV MIN MAX MID LIMIT SEL BYPASS CTU · times: 3s 500ms 2m</div>
   <button class="tbtn pri" id="lgDraw">Draw</button><button class="tbtn" id="lgSave">Save as…</button><button class="tbtn" id="lgAsk">Ask Claude to explain</button></details>
  <div class="tres bad" id="lgErr"></div></div>
  <div class="tsmall"><span class="loc-FLD" style="display:inline-block;width:10px;height:10px;border-radius:2px;background:#3cf2ff"></span> Field &nbsp; <span style="display:inline-block;width:10px;height:10px;border-radius:2px;background:#ffb347"></span> Communication (DCS) &nbsp; <span style="display:inline-block;width:10px;height:10px;border-radius:2px;background:#b48cff"></span> Safety-to-safety &nbsp; <span style="display:inline-block;width:10px;height:10px;border-radius:2px;background:#9aa6bd"></span> System &nbsp; <span style="display:inline-block;width:10px;height:10px;border-radius:2px;background:#5df2a0"></span> Internal<br>Tap an input to switch it. Long-press to force. Tap a block to see why.</div>
  <select class="tin" id="lgSty" style="margin-top:8px"><option value="sm">Symbols: Safety Manager / FSC (FLD, IEC 60617: &amp;, ≥1, =1)</option><option value="iec">Symbols: Experion / TriStation / ToolboxST (IEC 61131 blocks)</option><option value="ansi">Symbols: classic gates (textbook)</option></select><button class="tbtn" id="lgFit">Fit to screen</button><div class="lsvg-wrap" id="lgWrap"></div>
  <div id="lgAn"></div>
  <div class="tcard tmono" id="lgWhy" style="white-space:pre-wrap;min-height:60px">Tap a block.</div>`);
  const src = $q('#lgSrc', p); src.value = HB.templates[0].src;
  let G = null, L = null, sel = null, raf = 0;
  const draw = () => {
    G = compile(src.value); $q('#lgErr', p).textContent = G.errs.join('\n');
    if (!G.topo.length) { $q('#lgWrap', p).innerHTML = ''; return }
    L = layout(G); const P = L.pos; const sty = (O().S && O().S.logicStyle) || 'sm';
    let svg = `<svg width="${L.W}" height="${L.H}" viewBox="0 0 ${L.W} ${L.H}">`;
    Object.values(G.nodes).forEach(n => (n.args || []).forEach((a, i) => { if (typeof a !== 'string' || !P[a]) return; const s = P[a], t = P[n.id]; const x1 = s.x + s.w, y1 = s.y + s.h / 2, x2 = t.x, y2 = n.kind === 'fn' ? t.y + 18 + i * 22 + 4 : t.y + t.h / 2; const mx = (x1 + x2) / 2; svg += `<path class="lw" data-w="${a}" d="M${x1} ${y1} C${mx} ${y1} ${mx} ${y2} ${x2} ${y2}"/>` }));
    Object.values(G.nodes).forEach(n => {
      const q = P[n.id]; if (!q) return;
      const lab = n.kind === 'fn' ? ((FN[n.f] && FN[n.f].lbl) || n.f) : n.id;
      let inner = '';
      if (n.kind !== 'fn') {
        inner = `<rect x="${q.x}" y="${q.y}" width="${q.w}" height="${q.h}" rx="8"/><rect x="${q.x}" y="${q.y}" width="6" height="${q.h}" rx="3" class="loc-${n.loc}" style="stroke:none;filter:none"/>`;
        inner += `<text x="${q.x + 12}" y="${q.y + 16}" style="font-weight:600">${h(lab.length > 15 ? lab.slice(0, 14) + '…' : lab)}</text><text class="sub" x="${q.x + 12}" y="${q.y + 31}">${h(n.loc)} ${h((n.desc || '').slice(0, 16))}</text>`;
      } else inner = symbol(n, q, lab, sty);
      inner += `<text class="val" x="${q.x + q.w - 8}" y="${q.y + 16}" text-anchor="end" style="font-weight:700"></text>`;
      svg += `<g class="ln" data-n="${n.id}">${inner}</g>`;
    });
    svg += '</svg>';
    $q('#lgWrap', p).innerHTML = svg;
    $q('#lgAn', p).innerHTML = Object.values(G.nodes).filter(n => n.kind === 'in' && n.an).map(n => `<div class="tcard"><b class="tmono">${h(n.id)}</b> <span class="tsmall">${h(n.desc)}</span> <b id="av_${n.id}"></b><input type="range" min="${n.an.min}" max="${n.an.max}" step="${(n.an.max - n.an.min) / 200}" value="${n.v}" data-an="${n.id}" style="width:100%"></div>`).join('');
    sel = null; $q('#lgWhy', p).textContent = 'Tap a block.';
  };
  const tick = () => {
    if (!document.body.contains(p)) return; raf = requestAnimationFrame(tick);
    if (window.otCovered && otCovered(p)) return;
    if (!G || !G.topo.length) return; simStep(G, performance.now());
    const svg = $q('#lgWrap svg', p); if (!svg) return;
    $$('.ln', svg).forEach(g => { const n = G.nodes[g.dataset.n]; const on = isBool(n) ? !!n.v : false; g.classList.toggle('on', on); g.classList.toggle('forced', n.force != null); g.classList.toggle('sel', sel === n.id); const t = $q('.val', g); const s = fmt(n); if (t.textContent !== s) t.textContent = s });
    $$('.lw', svg).forEach(w => { const n = G.nodes[w.dataset.w]; const bl = isBool(n); w.classList.toggle('on', bl && !!n.v); w.classList.toggle('num', !bl) });
    Object.values(G.nodes).forEach(n => { if (n.an) { const e = $q('#av_' + n.id, p); if (e) e.textContent = fmt(n) } });
    if (sel && G.nodes[sel]) { const t = why(G, G.nodes[sel]); const w = $q('#lgWhy', p); if (w.textContent !== t) w.textContent = t }
  };
  draw(); tick();
  $q('#lgDraw', p).onclick = draw;
  const ss = $q('#lgSty', p); ss.value = (O().S && O().S.logicStyle) || 'sm'; ss.onchange = () => { O().S.logicStyle = ss.value; O().saveLocal && O().saveLocal(); draw() };
  let fit = false; $q('#lgFit', p).onclick = () => { fit = !fit; const s = $q('#lgWrap svg', p); if (s) { s.style.width = fit ? '100%' : ''; s.style.height = fit ? 'auto' : '' } $q('#lgFit', p).textContent = fit ? 'Actual size' : 'Fit to screen' };
  $q('#lgT', p).onchange = e => { const v = e.target.value; if (!v) return; src.value = v[0] === 't' ? HB.templates[+v.slice(1)].src : k.logic[+v.slice(1)].src; draw() };
  $q('#lgSave', p).onclick = () => { const n = prompt('Name for this logic'); if (!n) return; const i = k.logic.findIndex(x => x.name === n); if (i >= 0) k.logic[i].src = src.value; else k.logic.push({name: n, src: src.value}); saveKB(); say('Saved (encrypted, on this phone only)') };
  $q('#lgAsk', p).onclick = () => openAsk(src.value);
  p.addEventListener('input', e => { const id = e.target.dataset.an; if (id && G.nodes[id]) { G.nodes[id].v = +e.target.value; G.nodes[id].force = null } });
  let lp = 0, lpT = null;
  const wrap = $q('#lgWrap', p);
  wrap.addEventListener('pointerdown', e => { const g = e.target.closest('.ln'); if (!g) return; lp = 0; clearTimeout(lpT); lpT = setTimeout(() => { lp = 1; const n = G.nodes[g.dataset.n]; if (n.kind !== 'in') return; tg(30); const c = prompt(`Force ${n.id}: type 1 or 0 (empty = remove force)`, n.force == null ? '' : String(n.force)); n.force = c === '' || c == null ? null : (n.an ? +c : (+c ? 1 : 0)) }, 600) });
  wrap.addEventListener('pointerup', e => { clearTimeout(lpT); if (lp) return; const g = e.target.closest('.ln'); if (!g) return; const n = G.nodes[g.dataset.n]; sel = n.id; tg(6); if (n.kind === 'in' && !n.an && n.force == null) n.v = n.v ? 0 : 1 });
  wrap.addEventListener('pointercancel', () => clearTimeout(lpT));
}
window.otLogic = openLogic;
window.otTools = {page, openHandbook, openTags, openPlant, openChecklists, openNotes, openTest, openAsk, openLogic, voiceStart, voiceStop, guard, decodeTag, h, KB, saveKB, say, tg, ico, fabH, fabM, isVoiceOn: () => voiceOn, setVoiceTarget: (m) => { vMode = m }};
})();
