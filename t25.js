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
#tVoice{z-index:8600!important}#lnAsk{z-index:8700!important}`;
document.head.appendChild(css);
const shape = st => st === 'bars' ? `<div class="lsBars">${[.5, .8, 1, .7, .45, .75, .55].map((k, i) => `<i style="--k:${k};animation-delay:${i * .12}s"></i>`).join('')}</div>` : st === 'ring' ? '<div class="lsRing"><i></i><i></i><i></i><b></b></div>' : '<div class="lsO"></div>';
let ls = null, lvT = 0;
const setLv = v => { if (ls) ls.style.setProperty('--lv', Math.max(0, Math.min(1, v)).toFixed(2)) };
const showLs = (style, preview) => { hideLs(); ls = document.createElement('div'); ls.id = 'lnLs';
  ls.innerHTML = `${shape(style || U().style)}<div class="tx">Hi ${h(U().name || 'Jo')}, I am listening</div><div class="sm">${preview ? 'Preview — tap to close' : 'Tap to stop'}</div>`;
  ls.onclick = () => { if (preview) hideLs(); else try { window.otVoiceStop && otVoiceStop() } catch (e) {} };
  document.body.appendChild(ls);
  if (preview) { let t = 0; lvT = setInterval(() => { t += .35; setLv(.35 + .35 * Math.sin(t) + .2 * Math.sin(t * 2.3)) }, 90) } };
const hideLs = () => { clearInterval(lvT); if (ls) { ls.remove(); ls = null } };
const watch = () => { const m = document.getElementById('tMic'); if (!m) return false;
  new MutationObserver(() => { const on = m.classList.contains('on'); if (on && !ls) showLs(); else if (!on && ls && !ls._pv) hideLs() }).observe(m, {attributes: true, attributeFilter: ['class']}); return true };
if (!watch()) { const iv = setInterval(() => { if (watch()) clearInterval(iv) }, 700) }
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
   <div class="tsmall" style="margin-top:6px">Gemini and the phone’s assistant are separate apps: they open and listen, but they do not know your overtime, diary or punches. The animation moves with your voice when the phone reports the sound level; if it does not, it just breathes.</div></div>`);
  const q = s => pg.querySelector(s), sv = () => { const x = U(); x.name = (q('#vuN').value || 'Jo').trim(); x.mic = q('#vuM').value; x.style = q('#vuS').value; save() };
  ['#vuN', '#vuM', '#vuS'].forEach(i => { q(i).onchange = sv; q(i).oninput = sv });
  q('#vuP').onclick = () => { sv(); showLs(q('#vuS').value, true); ls._pv = true } };
new MutationObserver(addCard).observe(document.body, {childList: true});
window.otUserName = () => U().name || 'Jo';
} catch (err) { window.otErr && otErr('t25: ' + err.message) } })();
