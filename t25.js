/* Control & Safety Toolkit — microphone: what the mic button opens, the "Listening" screen animation, your name (Jo).
   - Mic button opens Linda (this app), the Gemini app, or the phone's own voice assistant.
   - While listening, a see-through screen with an animation shows (orb / bars / rings) that moves with your voice when the phone reports the level.
   - Settings card "Voice and microphone". All on the phone. */
(() => { try {
const T = window.otTools; if (!T) return;
const AN = window.Android || null, O = () => window.OT || {}, S = () => O().S || {}, h = T.h, $q = (s, r = document) => r.querySelector(s);
const U = () => { const s = S(); s.voiceUi = Object.assign({mic: 'linda', style: 'orb', name: 'Jo'}, s.voiceUi || {}); return s.voiceUi };
const save = () => { try { O().saveLocal() } catch (e) {} };
const toast = m => { try { O().toast(m) } catch (e) {} };

/* ---------- listening screen ---------- */
const css = document.createElement('style');
css.textContent = `#lnLs{position:fixed;left:0;right:0;top:0;bottom:0;z-index:8500;background:rgba(4,9,24,.42);display:flex;flex-direction:column;align-items:center;justify-content:flex-start;padding-top:max(110px,calc(var(--sat,0px) + 90px));pointer-events:auto;--lv:0}
#lnLs .tx{color:#fff;font:600 20px system-ui;margin-top:26px;text-shadow:0 1px 8px #000;text-align:center;padding:0 24px}#lnLs .sm{color:#cfe0ff;font:14px system-ui;margin-top:6px;text-shadow:0 1px 6px #000}
#lnLs .lsO{width:170px;height:170px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#bff6ff,#3df0ff 28%,#0a6cff 62%,#6a2cff);box-shadow:0 0 60px 14px rgba(61,240,255,.45),inset 0 0 40px rgba(255,255,255,.35);transform:scale(calc(1 + var(--lv) * .45));transition:transform .09s linear;animation:lsB 2.6s ease-in-out infinite}
@keyframes lsB{0%,100%{filter:hue-rotate(0)}50%{filter:hue-rotate(40deg) brightness(1.15)}}
#lnLs .lsBars{display:flex;align-items:center;gap:9px;height:150px}#lnLs .lsBars i{display:block;width:16px;border-radius:9px;background:linear-gradient(#8fe9ff,#3a6bff);height:calc(26px + var(--lv) * 110px * var(--k));transition:height .09s linear;animation:lsBar 1.1s ease-in-out infinite}
@keyframes lsBar{0%,100%{opacity:.75}50%{opacity:1}}
#lnLs .lsRing{position:relative;width:190px;height:190px}#lnLs .lsRing i{position:absolute;inset:0;border-radius:50%;border:3px solid rgba(120,230,255,.8);animation:lsR 2.4s ease-out infinite;transform:scale(calc(.55 + var(--lv) * .3))}#lnLs .lsRing i:nth-child(2){animation-delay:.8s}#lnLs .lsRing i:nth-child(3){animation-delay:1.6s}
@keyframes lsR{0%{opacity:.95;transform:scale(.5)}100%{opacity:0;transform:scale(1.25)}}
#lnLs .lsRing b{position:absolute;left:50%;top:50%;width:70px;height:70px;margin:-35px 0 0 -35px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,#3df0ff 40%,#0a6cff);transform:scale(calc(1 + var(--lv) * .5));transition:transform .09s linear}
body.lsOn #asLive{display:none!important}body.lsOn #tVoice>div:first-child,body.lsOn #tVoice>.tsmall:last-child,body.lsOn #tVoice .vi{display:none!important}#tVoice{z-index:8600!important}#lnAsk{z-index:8700!important}`;
document.head.appendChild(css);
const shape = st => st === 'bars' ? `<div class="lsBars">${[.5, .8, 1, .7, .45, .75, .55].map((k, i) => `<i style="--k:${k};animation-delay:${i * .12}s"></i>`).join('')}</div>` : st === 'ring' ? '<div class="lsRing"><i></i><i></i><i></i><b></b></div>' : '<div class="lsO"></div>';
let ls = null, lvT = 0;
const setLv = v => { if (ls) ls.style.setProperty('--lv', Math.max(0, Math.min(1, v)).toFixed(2)) };
const showLs = (style, preview) => { hideLs(); ls = document.createElement('div'); ls.id = 'lnLs';
  ls.innerHTML = shape(style || U().style);
  ls.onclick = () => { if (preview) hideLs(); else try { window.otVoiceStop && otVoiceStop() } catch (e) {} };
  document.body.appendChild(ls);
  if (preview) { let t = 0; lvT = setInterval(() => { t += .35; setLv(.35 + .35 * Math.sin(t) + .2 * Math.sin(t * 2.3)) }, 90) } };
const hideLs = () => { clearInterval(lvT); document.body.classList.remove('lsOn'); if (ls) { ls.remove(); ls = null } };
setInterval(() => { let on = false; try { on = !!T.isVoiceOn() } catch (e) {} if (on && !ls) { showLs(); document.body.classList.add('lsOn') } else if (!on && ls && !ls._pv) { hideLs(); document.body.classList.remove('lsOn') } }, 200);
/* level events from the phone must not count as speech */
const prevV = window.otVoice;
window.otVoice = ev => { if (ev && ev.type === 'level') { setLv(+ev.text || 0); return } return prevV && prevV(ev) };

/* ---------- what the mic button opens ---------- */
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('#tMic'); if (!b) return; const m = U().mic; if (m === 'linda') return;
  e.stopImmediatePropagation(); e.preventDefault(); let ok = false; try { ok = AN && AN.openAssistant && AN.openAssistant(m) } catch (x) {} if (!ok) toast('Could not open it. Choose Linda in Settings → Voice and microphone.') }, true);
const prevOpen = window.otOpen; window.otOpen = k => { if (k === 'linda') { try { T.voiceStart('entry') } catch (e) {} return } return prevOpen && prevOpen(k) };

/* ---------- settings card ---------- */
const addCard = () => { const pg = [...document.querySelectorAll('body > .tpage')].pop(); if (!pg || pg._title !== 'Settings' || pg.querySelector('#stVu')) return; const list = pg.querySelector('.cs-list'); if (!list) return;
  const u = U(), sel = (id, lab, opts, v) => `<label class="tsmall">${lab}<select class="tin" id="${id}">${opts.map(o => `<option value="${o[0]}" ${o[0] === v ? 'selected' : ''}>${h(o[1])}</option>`).join('')}</select></label>`;
  list.insertAdjacentHTML('beforeend', `<h4>Voice and microphone</h4><div class="tcard" id="stVu">
   <label class="tsmall">Your name (Linda calls you this)<input class="tin" type="text" id="vuN" value="${h(u.name)}" autocomplete="off"></label>
   ${sel('vuM', 'The microphone button opens', [['linda', 'Linda (in this app, knows your OT, diary and punches)'], ['gemini', 'Gemini app'], ['assistant', 'The phone’s own voice assistant']], u.mic)}
   ${sel('vuS', 'Listening animation', [['orb', 'Glowing orb'], ['bars', 'Sound bars'], ['ring', 'Pulsing rings']], u.style)}
   <div style="display:flex;gap:8px;margin-top:8px"><button class="tbtn" id="vuP">Preview animation</button></div>
   <label class="tsmall">Stop listening after silence (seconds)<input class="tin" type="text" inputmode="decimal" id="vuSil" value="${S().vSil || 8}"></label>
   <label class="tsmall">Never listen longer than (minutes)<input class="tin" type="text" inputmode="decimal" id="vuMax" value="${S().vMax || 3}"></label>
   <div style="margin-top:8px"><button class="tbtn" id="vuRc">Reset home card order</button></div>
   <div class="tsmall" style="margin-top:6px">Gemini and the phone’s assistant are separate apps: they open and listen, but they do not know your overtime, diary or punches. The animation moves with your voice when the phone reports the sound level; if it does not, it just breathes.</div></div>`);
  const q = s => pg.querySelector(s), sv = () => { const x = U(); const sl = parseFloat(String(q('#vuSil').value).replace(',', '.')), mx = parseFloat(String(q('#vuMax').value).replace(',', '.')); if (sl >= 1 && sl <= 120) S().vSil = sl; if (mx >= 0.5 && mx <= 30) S().vMax = mx; x.name = (q('#vuN').value || 'Jo').trim(); x.mic = q('#vuM').value; x.style = q('#vuS').value; save() };
  q('#vuRc').onclick = () => window.otResetCards(); ['#vuN', '#vuM', '#vuS', '#vuSil', '#vuMax'].forEach(i => { q(i).onchange = sv; q(i).oninput = sv });
  q('#vuP').onclick = () => { sv(); showLs(q('#vuS').value, true); ls._pv = true } };
new MutationObserver(addCard).observe(document.body, {childList: true});

/* ---------- logs (plain language, on the phone) ---------- */
const DAYN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const readLog = kind => { let raw = ''; try { raw = AN && AN.actGet ? AN.actGet(kind) : '' } catch (e) {} return raw.split('\n').filter(Boolean).map(l => { const i = l.indexOf('|'); return {d: l.slice(0, 10), t: l.slice(11, i), x: l.slice(i + 1), k: kind} }) };
const dayTitle = d => { const x = new Date(d + 'T12:00'); return DAYN[x.getDay()] + ' ' + x.getDate() + ' ' + MON[x.getMonth()] };
const actText = rows => { let out = '', last = ''; rows.forEach(r => { if (r.d !== last) { last = r.d; out += (out ? '\n' : '') + dayTitle(r.d) + '\n' } out += r.t + '  ' + (r.k === 'steps' ? '[steps] ' : '') + r.x + '\n' }); return out };
const cfgGet = () => { try { return Object.assign({on: true, sec: 5, days: 10}, JSON.parse(AN.actCfgGet())) } catch (e) { return {on: true, sec: 5, days: 10} } };
window.otActivity = () => { const c0 = cfgGet(); const p = T.page('Log', `<div class="tcard" style="margin-bottom:8px"><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="lgOn" ${c0.on ? 'checked' : ''}><b>Log is on</b></label>
  <div class="tsmall" style="margin:4px 0 8px">Off = nothing is written and no phone memory is used.</div>
  <label class="tsmall">Step log: one line every<select class="tin" id="lgSec">${[1, 5, 10, 30, 60].map(v => `<option value="${v}" ${v === c0.sec ? 'selected' : ''}>${v === 60 ? '1 minute' : v + ' second' + (v > 1 ? 's' : '')}</option>`).join('')}</select></label>
  <label class="tsmall">Delete lines older than<select class="tin" id="lgDays">${[3, 10, 30].map(v => `<option value="${v}" ${v === c0.days ? 'selected' : ''}>${v} days</option>`).join('')}</select></label></div>
  <div style="display:flex;gap:6px;flex-wrap:wrap;margin:6px 0"><button class="tbtn pri" id="lgA">What happened</button><button class="tbtn" id="lgS">Steps</button><button class="tbtn" id="lgB">Both together</button></div>
  <div style="display:flex;gap:6px;flex-wrap:wrap;margin:6px 0"><button class="tbtn" id="lgT">Today only: on</button><button class="tbtn" id="acR">Refresh</button><button class="tbtn" id="acC">Copy</button><button class="tbtn" id="acS">Save as file</button><button class="tbtn" id="acX">Clear</button></div>
  <div id="acL" style="font:13px/1.5 system-ui;white-space:pre-wrap"></div>`);
  let view = 'a', today = true; const q = s => p.querySelector(s);
  const rows = () => { let r = view === 'a' ? readLog('activity') : view === 's' ? readLog('steps') : readLog('activity').concat(readLog('steps')); if (view === 'b') r.sort((x, y) => (x.d + x.t) < (y.d + y.t) ? -1 : 1);
    const td = new Date(), key = td.getFullYear() + '-' + String(td.getMonth() + 1).padStart(2, '0') + '-' + String(td.getDate()).padStart(2, '0'); return today ? r.filter(x => x.d === key) : r };
  const draw = () => { const r = rows().slice().reverse().slice(0, 3000); let html = '', last = ''; r.forEach(x => { if (x.d !== last) { last = x.d; html += `<div style="margin:14px 0 4px;color:#ffb347;font-weight:700">${h(dayTitle(x.d))}</div>` } html += `<div style="padding:3px 0;border-bottom:1px solid #2f353b"><span style="color:#9aa4ae">${h(x.t)}</span>  ${x.k === 'steps' ? '<span style="color:#7ee0ff">[steps]</span> ' : ''}${h(x.x)}</div>` });
    q('#acL').innerHTML = html || '<div style="color:#9aa4ae;margin-top:10px">Nothing logged' + (today ? ' today.' : '.') + '</div>';
    ['a', 's', 'b'].forEach(v => q('#lg' + v.toUpperCase()).className = 'tbtn' + (view === v ? ' pri' : '')); q('#lgT').textContent = today ? 'Today only: on' : 'All days' };
  q('#lgA').onclick = () => { view = 'a'; draw() }; q('#lgS').onclick = () => { view = 's'; draw() }; q('#lgB').onclick = () => { view = 'b'; draw() }; q('#lgT').onclick = () => { today = !today; draw() }; q('#acR').onclick = draw;
  const sv = () => { try { AN.actCfgSet(JSON.stringify({on: q('#lgOn').checked, sec: +q('#lgSec').value, days: +q('#lgDays').value})) } catch (e) {} toast('Saved') };
  ['#lgOn', '#lgSec', '#lgDays'].forEach(i => q(i).onchange = sv);
  q('#acC').onclick = () => { try { navigator.clipboard.writeText(actText(rows())); toast('Log copied') } catch (e) { toast('Could not copy') } };
  q('#acS').onclick = () => { try { O().shareFile(new Blob([actText(rows())], {type: 'text/plain'}), 'log.txt', 'txt', '') } catch (e) { toast('Could not save') } };
  q('#acX').onclick = () => { if (confirm('Clear ' + (view === 'a' ? 'the activity log' : view === 's' ? 'the step log' : 'both logs') + '?')) { try { if (view === 'b') AN.actClear('all'); else AN.actClear(view === 'a' ? 'activity' : 'steps') } catch (e) {} draw() } };
  draw() };

/* ---------- bell: notifications the phone sent ---------- */
const css2 = document.createElement('style');
css2.textContent = `.bellB{position:relative}.bellB .bn{position:absolute;top:-4px;right:-4px;min-width:17px;height:17px;border-radius:9px;background:#e53935;color:#fff;font:700 11px/17px system-ui;text-align:center;padding:0 4px;box-sizing:border-box}.bellB .bn[hidden]{display:none}
.nfc{border:1px solid #2f353b;border-radius:12px;padding:10px 12px;margin:8px 0;background:rgba(255,255,255,.04)}.nfc.un{border-color:#e53935}.nfc b{display:block;font-size:14px}.nfc small{color:#9aa4ae}.nfc p{margin:4px 0 8px;font-size:13px}`;
document.head.appendChild(css2);
const BELL = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0"/></svg><span class="bn" hidden></span>';
const readN = () => { let a = []; try { a = JSON.parse(AN.notifGet()) } catch (e) {} return a };
const unreadN = () => { try { return AN && AN.notifUnread ? AN.notifUnread() : 0 } catch (e) { return 0 } };
const paintBadge = () => { const n = unreadN(); document.querySelectorAll('.bellB .bn').forEach(b => { b.textContent = n > 99 ? '99+' : n; b.hidden = !n }) };
const goTarget = t => { try { if (t === 'ot') { window.otGoOT && otGoOT() } else if (t === 'diary') { window.otOpen && otOpen('diary') } else { window.otOpen && otOpen('punch') } } catch (e) {} };
window.otNotifs = () => { const p = T.page('Notifications', `<div style="display:flex;gap:6px;flex-wrap:wrap;margin:6px 0"><button class="tbtn pri" id="nbN">New</button><button class="tbtn" id="nbH">History</button><button class="tbtn" id="nbA">Mark all read</button><button class="tbtn" id="nbC">Clear history</button></div><div id="nbL"></div>`);
  let tab = 'n'; const q = s => p.querySelector(s);
  const draw = () => { let r = readN().reverse(); if (tab === 'n') r = r.filter(x => x.unread); r = r.slice(0, 300);
    q('#nbL').innerHTML = r.map(x => `<div class="nfc ${x.unread ? 'un' : ''}" data-id="${h(x.id)}" data-t="${h(x.target)}"><small>${h(x.t.slice(5, 16))}</small><b>${h(x.title)}</b><p>${h(x.text)}</p><div style="display:flex;gap:6px"><button class="tbtn pri" data-go>Open</button>${x.unread ? '<button class="tbtn" data-rd>Mark read</button>' : ''}</div></div>`).join('') || `<div style="color:#9aa4ae;margin-top:14px">${tab === 'n' ? 'No new notifications.' : 'No history yet.'}</div>`;
    q('#nbN').className = 'tbtn' + (tab === 'n' ? ' pri' : ''); q('#nbH').className = 'tbtn' + (tab === 'h' ? ' pri' : ''); q('#nbA').hidden = tab !== 'n'; q('#nbC').hidden = tab !== 'h'; paintBadge() };
  q('#nbN').onclick = () => { tab = 'n'; draw() }; q('#nbH').onclick = () => { tab = 'h'; draw() };
  q('#nbA').onclick = () => { try { AN.notifReadAll() } catch (e) {} draw() };
  q('#nbC').onclick = () => { if (confirm('Clear the notification history?')) { try { AN.notifClear() } catch (e) {} draw() } };
  q('#nbL').onclick = e => { const c = e.target.closest('.nfc'); if (!c) return; const id = c.dataset.id;
    if (e.target.closest('[data-rd]')) { try { AN.notifRead(id) } catch (x) {} draw() }
    else if (e.target.closest('[data-go]')) { try { AN.notifRead(id) } catch (x) {} paintBadge(); const t = c.dataset.t; try { const pg = p; pg.remove && pg.remove() } catch (x) {} goTarget(t) } };
  draw() };
const ensureBell = () => { const tgt = [['#csSet', 'cs-ib'], ['header.top [data-eng]', 'ib']]; tgt.forEach(([sel, cls]) => { const ref = document.querySelector(sel); if (!ref || ref.parentNode.querySelector('.bellB')) return; const b = document.createElement('button'); b.className = cls + ' bellB'; b.setAttribute('aria-label', 'Notifications'); b.innerHTML = BELL; b.onclick = e => { e.stopPropagation(); window.otNotifs() }; ref.parentNode.insertBefore(b, ref) }); paintBadge() };
setInterval(ensureBell, 2500); document.addEventListener('visibilitychange', paintBadge); window.addEventListener('focus', paintBadge); setTimeout(ensureBell, 800);

/* ---------- home screen: long-press a card to rearrange (like the phone's home screen) ---------- */
const css3 = document.createElement('style');
css3.textContent = `.cs-grid.cardEdit>*{animation:cdW .32s ease-in-out infinite alternate;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}.cs-grid>*{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}
@keyframes cdW{from{transform:rotate(-.9deg)}to{transform:rotate(.9deg)}}.cs-grid.cardEdit>.cdDrag{animation:none;opacity:.25}
#cdBar{position:fixed;left:0;right:0;top:0;z-index:8400;display:flex;align-items:center;gap:10px;padding:calc(12px + var(--sat,env(safe-area-inset-top))) 14px 12px;background:rgba(10,16,30,.98);color:#e6eefb;font:600 14px system-ui}#cdBar span{flex:1}#cdBar button{background:#ffb347;color:#1a1200;border:0;border-radius:10px;padding:8px 18px;font:700 14px system-ui}
.cdClone{position:fixed;z-index:8450;pointer-events:none;opacity:.92;transform:scale(1.05);box-shadow:0 14px 40px rgba(0,0,0,.55);border-radius:18px}`;
document.head.appendChild(css3);
const gridEl = () => document.querySelector('#csh .cs-grid'), keyOf = e => e.dataset.pil || e.dataset.x || '';
const applyOrder = () => { const g = gridEl(); if (!g) return; const ord = S().cardOrder; if (!Array.isArray(ord) || !ord.length || g._busy) return; const kids = [...g.children];
  const rank = e => { const i = ord.indexOf(keyOf(e)); return i < 0 ? 1000 + kids.indexOf(e) : i };
  const sorted = kids.slice().sort((a, b) => rank(a) - rank(b)); if (sorted.every((e, i) => e === kids[i])) return; g._busy = 1; sorted.forEach(e => g.appendChild(e)); g._busy = 0 };
const saveOrder = () => { const g = gridEl(); if (!g) return; S().cardOrder = [...g.children].map(keyOf).filter(Boolean); save() };
let editing = false, bar = null;
const exitEdit = () => { editing = false; const g = gridEl(); g && g.classList.remove('cardEdit'); bar && bar.remove(); bar = null; saveOrder() };
const enterEdit = () => { const g = gridEl(); if (!g || editing) return; editing = true; g.classList.add('cardEdit'); try { navigator.vibrate && navigator.vibrate(25) } catch (e) {}
  bar = document.createElement('div'); bar.id = 'cdBar'; bar.innerHTML = '<span>Drag a card to move it</span><button>Done</button>'; bar.querySelector('button').onclick = exitEdit; document.body.appendChild(bar) };
{ let timer = 0, sx = 0, sy = 0, drag = null, scroller = null, scrollV = 0, scrollT = 0;
  const startDrag = (el, x, y) => { const r = el.getBoundingClientRect(); const clone = el.cloneNode(true); clone.classList.add('cdClone'); clone.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`; document.body.appendChild(clone); el.classList.add('cdDrag'); drag = {el, clone, ox: x - r.left, oy: y - r.top};
    scroller = el.closest('.cs-sc') || document.scrollingElement; clearInterval(scrollT); scrollT = setInterval(() => { if (scrollV && scroller) scroller.scrollTop += scrollV }, 16) };
  const moveDrag = (x, y) => { if (!drag) return; drag.clone.style.left = x - drag.ox + 'px'; drag.clone.style.top = y - drag.oy + 'px'; scrollV = y < 120 ? -9 : y > innerHeight - 110 ? 9 : 0;
    const g = gridEl(); drag.clone.style.display = 'none'; const under = document.elementFromPoint(x, y); drag.clone.style.display = ''; const tgt = under && under.closest && under.closest('.cs-grid>*'); if (!tgt || tgt === drag.el || tgt.parentNode !== g) return;
    const kids = [...g.children], a = kids.indexOf(drag.el), b = kids.indexOf(tgt); g._busy = 1; if (a < b) tgt.after(drag.el); else tgt.before(drag.el); g._busy = 0 };
  const endDrag = () => { if (!drag) return; drag.clone.remove(); drag.el.classList.remove('cdDrag'); drag = null; scrollV = 0; clearInterval(scrollT); saveOrder() };
  document.addEventListener('pointerdown', e => { const el = e.target.closest && e.target.closest('#csh .cs-grid>*'); if (!el) return; sx = e.clientX; sy = e.clientY;
    if (editing) { startDrag(el, e.clientX, e.clientY); return } clearTimeout(timer); timer = setTimeout(() => { enterEdit(); startDrag(el, sx, sy) }, 520) }, true);
  document.addEventListener('pointermove', e => { if (drag) { moveDrag(e.clientX, e.clientY); return } if (timer && Math.hypot(e.clientX - sx, e.clientY - sy) > 10) { clearTimeout(timer); timer = 0 } }, true);
  const up = () => { clearTimeout(timer); timer = 0; endDrag() }; document.addEventListener('pointerup', up, true); document.addEventListener('pointercancel', up, true);
  document.addEventListener('touchmove', e => { if (drag) e.preventDefault() }, {passive: false, capture: true});
  document.addEventListener('contextmenu', e => { if (e.target.closest && e.target.closest('#csh .cs-grid')) e.preventDefault() }, true);
  document.addEventListener('click', e => { if ((editing || drag) && e.target.closest && e.target.closest('#csh .cs-grid>*')) { e.stopImmediatePropagation(); e.preventDefault() } }, true);
  setInterval(applyOrder, 700); }
const prevBack25 = window.otBack; window.otBack = () => { if (editing) { exitEdit(); return true } return prevBack25 ? prevBack25() : false };
window.otResetCards = () => { delete S().cardOrder; save(); toast('Card order reset — reopening home'); setTimeout(() => location.reload(), 600) };

/* ---------- small Save button in the header of every settings page (only shown after a change) ---------- */
const css4 = document.createElement('style');
css4.textContent = `.hdSv{margin-left:auto;padding:7px 16px;border-radius:999px;border:0;background:#ffb347;color:#1a1200;font:700 14px system-ui;display:none}.hdSv.on{display:block}`;
document.head.appendChild(css4);
const SETP = ['Settings', 'Punch settings', 'OT settings', 'Plant settings'];
const snap = pg => [...pg.querySelectorAll('input,select,textarea')].map(e => e.type === 'checkbox' || e.type === 'radio' ? (e.checked ? 1 : 0) : e.value).join('\u0001');
const saveSet = pg => { const p = pg.querySelector('#pnSv'); if (p) p.click(); try { O().saveLocal() } catch (e) {} pg._snap = snap(pg) };
new MutationObserver(() => { const pg = [...document.querySelectorAll('body > .tpage')].pop(); if (!pg || !SETP.includes(pg._title) || pg._bar || !pg.querySelector('.cs-list')) return; pg._bar = 1;
  setTimeout(() => { const h2 = pg.querySelector('h2'); if (!h2 || h2.querySelector('.hdSv')) return; h2.style.display = 'flex'; h2.style.alignItems = 'center';
    const sb = document.createElement('button'); sb.className = 'hdSv'; sb.textContent = 'Save'; h2.appendChild(sb); pg._snap = snap(pg);
    const upd = () => { if (!pg.isConnected) { clearInterval(iv); return } sb.classList.toggle('on', snap(pg) !== pg._snap) }; const iv = setInterval(upd, 400); pg.addEventListener('input', upd); pg.addEventListener('change', upd);
    pg._guard = () => { if (pg._ok || snap(pg) === pg._snap) return false;
      const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:24px';
      d.innerHTML = '<div style="background:#1b2536;color:#e6eefb;border-radius:16px;padding:20px;max-width:340px;width:100%;font:15px system-ui"><b style="font-size:17px">Save changes?</b><p style="margin:10px 0 16px;opacity:.8">You changed some settings. Leave without saving?</p><div style="display:flex;flex-direction:column;gap:8px"><button class="dS" style="padding:12px;border:0;border-radius:10px;background:#ffb347;color:#1a1200;font:700 15px system-ui">Save</button><button class="dD" style="padding:12px;border:0;border-radius:10px;background:#3a2530;color:#ffb4b4;font:700 15px system-ui">Discard</button><button class="dK" style="padding:12px;border:0;border-radius:10px;background:#2a3547;color:#e6eefb;font:700 15px system-ui">Keep editing</button></div></div>';
      document.body.appendChild(d); window.__setDlg = d;
      d.querySelector('.dS').onclick = () => { saveSet(pg); toast('Saved'); d.remove(); window.__setDlg = null; pg._ok = 1; window.otPageBack(pg) };
      d.querySelector('.dD').onclick = () => { d.remove(); window.__setDlg = null; pg._ok = 1; window.otPageBack(pg) };
      d.querySelector('.dK').onclick = () => { d.remove(); window.__setDlg = null };
      return true };
    sb.onclick = () => { saveSet(pg); toast('Saved'); pg._ok = 1; window.otPageBack(pg) } }, 250) }).observe(document.body, {childList: true});
const prevB4 = window.otBack;
window.otBack = () => { if (window.__setDlg) { window.__setDlg.querySelector('.dK').click(); return true } return prevB4 ? prevB4() : false };
window.otUserName = () => U().name || 'Jo';
} catch (err) { window.otErr && otErr('t25: ' + err.message) } })();
