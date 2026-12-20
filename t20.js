/* Control & Safety Toolkit — page memory, animation switch, running-pages monitor.
   - Every page opener is wrapped so a closed page can be re-opened by Back (only one page lives in memory).
   - Flow animations are off unless you press ▶ Animate (or choose "Always animate").
   - A small monitor window shows pages, RAM, CPU, animations, timers, FPS and the last error, with Close per page. */
(() => {
const T = window.otTools; if (!T) return;
const h = T.h, $q = (s, r = document) => r.querySelector(s), AN = window.Android, S = () => (window.OT && OT.S) || {};
const save = () => { try { OT.saveLocal() } catch (e) {} }, toast = m => { try { OT.toast(m) } catch (e) {} };
try {
/* ---------- 1. remember how each page was opened ---------- */
const OPENERS = ['otEquip', 'otUnit', 'otUnits', 'otEquipList', 'otQuiz', 'otQuizRun', 'otMyPlant', 'otPillar', 'otSettings', 'otAbout', 'otBattery', 'otUpdates', 'otBackgrounds', 'otNotif', 'otWiz', 'otCalc', 'otForces', 'otLearn', 'otNet', 'otHrsgTrain', 'otPlantOps', 'otCut', 'otArch', 'otBlocks', 'otDuty', 'otReports', 'otCtl', 'otMon',
  'otTools.openHandbook', 'otTools.openTags', 'otTools.openNotes', 'otTools.openChecklists', 'otTools.openLogic', 'otTools.openTest',
  'otT3.openDiary', 'otT3.openProcs', 'otT3.openCases', 'otT3.openDocs', 'otT3.openSettings', 'otT3.openOnCall', 'otT3.openHub'];
const wrap = path => { const ks = path.split('.'), last = ks.pop(), obj = ks.reduce((o, k) => o && o[k], window); if (!obj || typeof obj[last] !== 'function' || obj[last]._w) return;
  const orig = obj[last]; const w = function (...args) { const n = {fn: path, args: args.map(a => (a && typeof a === 'object' && a.nodeType) ? null : a)}; window.__navPending = n; try { return orig.apply(this, args) } finally { if (window.__navPending === n) window.__navPending = null } };
  w._w = true; obj[last] = w };
const wrapAll = () => OPENERS.forEach(wrap);
wrapAll(); setTimeout(wrapAll, 1500);   // some openers are defined late

/* ---------- 2. animation switch ---------- */
const css = document.createElement('style');
css.textContent = `
body:has(> .tpage,> #sysw,> #lsim) :is(.sunglow,.aurora,.rays,.heat,.cl>i,.fogL>i,.lg .hand){animation-play-state:paused!important}
body:has(> .tpage,> #sysw,> #lsim) .heat::before{animation-play-state:paused!important}
body:not(.anim-on) .tpage svg *,body:not(.anim-on) .tpage svg,body:not(.anim-on) #sysw svg *,body:not(.anim-on) #lsim svg *{animation-play-state:paused!important}
.anim-fab{position:fixed;right:14px;bottom:calc(16px + var(--sab,0px));z-index:120;border:0;border-radius:999px;padding:11px 16px;font:600 14px system-ui;background:#262b30;color:#e6e8ea;box-shadow:0 2px 10px rgba(0,0,0,.45);border:1px solid #3a4148}
body.anim-on .anim-fab{background:#c9973b;color:#1d0e02;border-color:#c9973b}
#monB{position:fixed;left:10px;top:calc(70px + var(--sat,0px));z-index:130;width:44px;height:44px;border-radius:12px;border:1px solid #3a4148;background:#1d2125cc;color:#e6e8ea;font:600 11px system-ui;touch-action:none}
#monW{position:fixed;left:10px;top:calc(120px + var(--sat,0px));z-index:131;width:min(330px,calc(100vw - 20px));max-height:60vh;overflow:auto;background:#161a1e;border:1px solid #3a4148;border-radius:14px;color:#e6e8ea;font:13px system-ui;box-shadow:0 6px 24px rgba(0,0,0,.6);padding:10px}
#monW .g{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:6px 0}#monW .g div{background:#23282d;border-radius:8px;padding:6px 8px}#monW .g small{display:block;color:#98a1aa;font-size:11px}#monW .g b{font-size:15px}
#monW .pg{display:flex;align-items:center;gap:8px;padding:6px 0;border-top:1px solid #2f353b}#monW .pg span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#monW .pg small{color:#98a1aa}
#monW button{background:#2e343a;border:1px solid #3a4148;color:#e6e8ea;border-radius:8px;padding:5px 10px;font:12.5px system-ui}#monW .x{background:#5a1f2a;border-color:#7a2e3a}
#monW .hd{display:flex;align-items:center;gap:8px}#monW .hd b{flex:1}`;
document.head.appendChild(css);
const animOn = () => document.body.classList.contains('anim-on');
const smil = on => document.querySelectorAll('.tpage svg, #sysw svg, #lsim svg').forEach(s => { try { on ? s.unpauseAnimations() : s.pauseAnimations() } catch (e) {} });
const setAnim = on => { document.body.classList.toggle('anim-on', on); smil(on); const b = $q('.anim-fab'); if (b) b.textContent = on ? '■ Stop animation' : '▶ Animate' };
window.otSetAnim = setAnim;
if (S().animAlways) document.body.classList.add('anim-on');
let fab = null;
const refreshFab = () => {
  const l = [...document.querySelectorAll('body > .tpage, #sysw, #lsim')]; const top = l[l.length - 1];
  const has = top && top.querySelector('svg');
  if (!has) { if (fab) fab.hidden = true; return }
  if (!fab) { fab = document.createElement('button'); fab.className = 'anim-fab'; fab.onclick = () => setAnim(!animOn()); document.body.appendChild(fab) }
  fab.hidden = false; fab.textContent = animOn() ? '■ Stop animation' : '▶ Animate'; smil(animOn());
};
new MutationObserver(() => { clearTimeout(refreshFab._t); refreshFab._t = setTimeout(refreshFab, 120) }).observe(document.body, {childList: true, subtree: false});
// tab switches inside a page also add svgs
document.addEventListener('click', () => { clearTimeout(refreshFab._t); refreshFab._t = setTimeout(refreshFab, 250) }, true);

/* ---------- 3. errors + timers registry ---------- */
const ERR = []; const pushErr = m => { ERR.unshift(new Date().toLocaleTimeString() + ' ' + String(m).slice(0, 140)); ERR.length = Math.min(ERR.length, 6) };
window.addEventListener('error', e => pushErr(e.message)); window.addEventListener('unhandledrejection', e => pushErr(e.reason));
const TM = new Set(), _si = window.setInterval, _ci = window.clearInterval;
window.setInterval = function (...a) { const id = _si.apply(window, a); TM.add(id); return id };
window.clearInterval = function (id) { TM.delete(id); return _ci.call(window, id) };

/* ---------- 4. monitor ---------- */
let btn = null, win = null, mt = 0, fps = 0, frames = 0, lastCpu = null;
const fpsLoop = () => { if (!win) return; frames++; requestAnimationFrame(fpsLoop) };
function stats() {
  let m = {}; try { m = JSON.parse(AN.memInfo()) } catch (e) {}
  const heap = performance.memory ? performance.memory.usedJSHeapSize / 1048576 : 0;
  let cpu = '—'; if (m.cpuMs !== undefined) { const now = Date.now(); if (lastCpu) cpu = Math.min(100, (m.cpuMs - lastCpu.c) / Math.max(1, now - lastCpu.t) * 100 / (m.cores || 1)).toFixed(0) + ' %'; lastCpu = {c: m.cpuMs, t: now} }
  let anims = 0; try { anims = document.getAnimations().filter(a => a.playState === 'running').length } catch (e) {}
  return {app: m.pss ? (m.pss / 1024).toFixed(0) + ' MB' : '—', heap: heap ? heap.toFixed(0) + ' MB' : '—', free: m.avail ? (m.avail / 1048576 / 1024).toFixed(1) + ' GB free' : '', low: m.low, cpu, anims, timers: TM.size, crashes: m.crashes || 0, lastCrash: m.lastCrash || ''};
}
function render() {
  if (!win) return;
  const s = stats(); fps = frames; frames = 0;
  const pages = [...document.querySelectorAll('body > .tpage, #sysw, #lsim')];
  const closed = (window.otNavStack || []).slice().reverse();
  win.innerHTML = `<div class="hd"><b>Running pages</b><button id="monX">✕</button></div>
   <div class="g"><div><small>App RAM</small><b>${s.app}</b></div><div><small>Page memory (JS)</small><b>${s.heap}</b></div><div><small>App CPU</small><b>${s.cpu}</b></div><div><small>Smoothness</small><b style="color:${fps < 30 ? '#ff7b8a' : '#5df2a0'}">${fps} fps</b></div><div><small>Animations running</small><b>${s.anims}</b></div><div><small>Timers</small><b>${s.timers}</b></div></div>
   <div style="color:#98a1aa;font-size:12px">${s.free}${s.low ? ' · <b style="color:#ff7b8a">phone low on memory</b>' : ''}</div>
   <div style="margin-top:8px"><b>Open now (${pages.length})</b>${pages.map((p, i) => `<div class="pg"><span>${h(p._title || (p.id === 'sysw' ? 'System practice' : p.id === 'lsim' ? 'Logic simulator' : 'Page'))}</span><small>${p.classList.contains('cs-cov') ? 'paused' : 'active'}</small><button class="x" data-cl="${i}">Close</button></div>`).join('') || '<div class="pg"><span>Home only</span></div>'}</div>
   ${closed.length ? `<div style="margin-top:8px"><b>Closed, re-opens on Back (${closed.length})</b>${closed.slice(0, 8).map(e => `<div class="pg"><span>${h(e.title || '')}</span><small>${e.nav ? 'saved' : '—'}</small></div>`).join('')}<div style="margin-top:6px"><button id="monClr">Forget all</button></div></div>` : ''}
   <div style="margin-top:8px"><b>Last errors</b><div style="color:#98a1aa;font-size:11.5px;white-space:pre-wrap">${s.crashes ? `Recovered from ${s.crashes} crash(es). Last: ${h(s.lastCrash)}\n` : ''}${h(ERR.join('\n')) || 'None'}</div></div>
   <div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap"><button id="monAll">Close all pages</button><button id="monAnim">${animOn() ? 'Stop animations' : 'Start animations'}</button></div>`;
  win.querySelectorAll('[data-cl]').forEach(b => b.onclick = () => { const p = pages[+b.dataset.cl]; if (!p) return; if (p.classList.contains('tpage')) { if (p === pages[pages.length - 1] && window.otPageBack) otPageBack(p); else p.remove() } else { const bk = p.querySelector('#swBack, .lsx, [data-close]'); bk ? bk.click() : p.remove() } render() });
  $q('#monX', win).onclick = toggle;
  const ca = $q('#monAll', win); ca.onclick = () => { if (window.otNavStack) otNavStack.length = 0; document.querySelectorAll('body > .tpage, #sysw, #lsim').forEach(p => p.remove()); window.otHomeAB && otHomeAB.show(); render() };
  const cl = $q('#monClr', win); if (cl) cl.onclick = () => { otNavStack.length = 0; render() };
  $q('#monAnim', win).onclick = () => { setAnim(!animOn()); render() };
}
function toggle() {
  if (win) { win.remove(); win = null; clearTimeout(mt); return }
  win = document.createElement('div'); win.id = 'monW'; document.body.appendChild(win); frames = 0; requestAnimationFrame(fpsLoop);
  const loop = () => { if (!win) return; render(); mt = setTimeout(loop, 1000) }; loop();
}
function showBtn(on) {
  if (!on) { btn && btn.remove(); btn = null; if (win) toggle(); return }
  if (btn) return; btn = document.createElement('button'); btn.id = 'monB'; btn.textContent = 'MON'; document.body.appendChild(btn);
  // drag to move, tap to open
  let sx, sy, ox, oy, moved = false;
  btn.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; const r = btn.getBoundingClientRect(); ox = r.left; oy = r.top; moved = false; btn.setPointerCapture(e.pointerId) });
  btn.addEventListener('pointermove', e => { if (sx === undefined) return; const dx = e.clientX - sx, dy = e.clientY - sy; if (Math.abs(dx) + Math.abs(dy) > 6) moved = true; if (moved) { btn.style.left = Math.max(0, ox + dx) + 'px'; btn.style.top = Math.max(0, oy + dy) + 'px' } });
  btn.addEventListener('pointerup', () => { sx = undefined; if (!moved) toggle() });
}
window.otMonitor = on => { S().perfMon = on; save(); showBtn(on) };
if (S().perfMon) showBtn(true);

/* ---------- 4b. Back button: practice screens go one step back; at home press twice to leave the app ---------- */
const prevOtBack = window.otBack; let lastBack = 0;
window.otBack = () => {
  if (window.otSysBack && document.getElementById('sysw')) return window.otSysBack();
  const ls = document.getElementById('lsim'); if (ls) { const b = ls.querySelector('#lkBack'); if (b) { b.click(); return true } }
  if (prevOtBack && prevOtBack()) return true;
  const now = Date.now();
  if (now - lastBack < 2200) return false;          // second press within 2 s: leave the app
  lastBack = now; toast('Press back again to exit'); return true;
};

/* ---------- 5. settings entries ---------- */
const prevSettings = window.otSettings;
const addRows = () => { const pg = [...document.querySelectorAll('body > .tpage')].pop(); if (!pg || (pg._title !== 'Settings' && pg._title !== 'Plant settings') || pg._t20) return; pg._t20 = 1; const plantPage = pg._title === 'Plant settings';
  const list = pg.querySelector('.cs-list'); if (!list) return;
  const PV = window.otPlantVariants;
  const plantRows = PV ? Object.entries(PV.groups).map(([g, gn]) => { const vs = PV.variants(g); if (vs.length < 2) return ''; const ch = PV.chosen(g);
    return `<h4>${gn} plant — show in Plant tab</h4>` + vs.map(U => `<div class="cs-row" style="--c:${U.color || '#9fb0c0'}"><span><b>${gn} · ${h(U.vr)}</b><small>${h(U.sub || '')}</small></span><button class="cs-sw ${ch.includes(U.vr) ? 'on' : ''}" data-pg="${g}" data-pv="${h(U.vr)}"></button></div>`).join('') }).join('') : '';
  const secPlant = `<h4>My plants</h4><div class="pl-warn" style="padding:0 4px">Choose which licensor design is shown in the Plant tab, search and quiz. At least one stays on.</div>${plantRows || '<div class="pl-warn" style="padding:0 4px">Only one design installed so far.</div>'}`;
  const secGen = `<h4>Lock screen</h4>
   <div class="cs-row" style="--c:#9fb0c0"><span><b>Pure black lock screen</b><small>Black background to match the system fingerprint popup. Applies next time the app starts. The popup itself is drawn by Android; also switch the phone to Dark mode.</small></span><button class="cs-sw ${AN && AN.lockBlack && AN.lockBlack() ? 'on' : ''}" id="stLb"></button></div><div class="cs-row" style="--c:#9fb0c0"><span><b>Ghost flicker on fingerprint</b><small>The fingerprint button fades and flickers like a ghost. Off = calm static ring. Applies next time the app starts.</small></span><button class="cs-sw ${AN && AN.lockGhost && !AN.lockGhost() ? '' : 'on'}" id="stLg"></button></div><h4>Performance</h4>
   <div class="cs-row" style="--c:#9fb0c0"><span><b>Running pages monitor</b><small>Small window: pages open, RAM, CPU, smoothness — close any page</small></span><button class="cs-sw ${S().perfMon ? 'on' : ''}" id="stMon"></button></div>
   <div class="cs-row" style="--c:#9fb0c0"><span><b>Always animate</b><small>Off = drawings are still until you press ▶ Animate (saves battery, smoother)</small></span><button class="cs-sw ${S().animAlways ? 'on' : ''}" id="stAnim"></button></div>`;
  list.insertAdjacentHTML('beforeend', plantPage ? secPlant : secGen);
  pg.querySelectorAll('[data-pg]').forEach(b => b.onclick = () => { const on = !b.classList.contains('on'); if (PV.set(b.dataset.pg, b.dataset.pv, on)) b.classList.toggle('on', on); else toast('At least one design must stay on') });
  const bstLb = pg.querySelector('#stLb'); if (bstLb) bstLb.onclick = e => { const on = !e.target.classList.contains('on'); try { AN.setLockBlack(on) } catch (x) {} e.target.classList.toggle('on', on); toast(on ? 'Black lock screen — restart the app to apply' : 'Graphite lock screen — restart the app to apply') };
  const bstLg = pg.querySelector('#stLg'); if (bstLg) bstLg.onclick = e => { const on = !e.target.classList.contains('on'); try { AN.setLockGhost(on) } catch (x) {} e.target.classList.toggle('on', on); toast('Restart the app to apply') };
  const bstMon = pg.querySelector('#stMon'); if (bstMon) bstMon.onclick = e => { const on = !S().perfMon; otMonitor(on); e.target.classList.toggle('on', on) };
  const bstAnim = pg.querySelector('#stAnim'); if (bstAnim) bstAnim.onclick = e => { S().animAlways = !S().animAlways; save(); e.target.classList.toggle('on', S().animAlways); setAnim(!!S().animAlways) } };
new MutationObserver(addRows).observe(document.body, {childList: true});
} catch (err) { window.otErr && otErr('t20: ' + err.message) }
})();
window.otPlantSettings = () => otTools.page('Plant settings', '<div class="cs-list cs-set"></div>', () => window.otPlantSettings());
