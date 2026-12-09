/* Control & Safety Toolkit — keyboard behaviour.
   - When the keyboard opens, the whole sheet / card moves up so the field you type in stays visible.
   - Swipe down (or sideways) on the screen above the keyboard hides the keyboard.
   - Back: first press hides only the keyboard; with no keyboard it cancels an open card. */
(() => {
const $q = (s, r = document) => r.querySelector(s);
try {
const vv = window.visualViewport; let kb = false, hideAt = 0;
const css = document.createElement('style');
css.textContent = `body.kb .modal{place-items:start center;padding-top:calc(var(--sat,0px) + 8px)}
body.kb #mbox{max-height:calc(var(--asvh,100vh) - 20px);overflow-y:auto;-webkit-overflow-scrolling:touch}
body.kb .tpage{padding-bottom:40vh}`;
document.head.appendChild(css);
const isField = el => el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) && !/^(checkbox|radio|button|range|date|time)$/.test(el.type || '');
const measure = () => {
  const h = vv ? vv.height : innerHeight; document.documentElement.style.setProperty('--asvh', h + 'px');
  const open = h < (window.__fullH || h) - 150;
  if (open !== kb) { kb = open; document.body.classList.toggle('kb', kb); if (!kb) hideAt = Date.now(); else setTimeout(lift, 120) }
};
window.__fullH = Math.max(innerHeight, vv ? vv.height : 0);
addEventListener('resize', () => { window.__fullH = Math.max(window.__fullH || 0, innerHeight); measure() });
vv && vv.addEventListener('resize', measure);
const lift = () => { const a = document.activeElement; if (!isField(a)) return; try { a.scrollIntoView({block: 'center', behavior: 'smooth'}) } catch (e) {} };
document.addEventListener('focusin', e => { if (isField(e.target)) { setTimeout(measure, 150); setTimeout(lift, 350); setTimeout(lift, 700) } });
document.addEventListener('focusout', () => setTimeout(() => { if (!isField(document.activeElement)) { if (kb) hideAt = Date.now(); kb = false; document.body.classList.remove('kb') } }, 120));

/* swipe to hide the keyboard (quick vertical or sideways flick) */
let sx = 0, sy = 0, st = 0;
document.addEventListener('touchstart', e => { const t = e.touches[0]; sx = t.clientX; sy = t.clientY; st = Date.now() }, {passive: true});
document.addEventListener('touchend', e => {
  if (!isField(document.activeElement)) return; const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy, dt = Date.now() - st;
  if (dt < 400 && ((dy > 70 && Math.abs(dx) < dy) || (Math.abs(dx) > 100 && Math.abs(dy) < Math.abs(dx) / 2))) { try { document.activeElement.blur() } catch (x) {} hideAt = Date.now() }
}, {passive: true});

/* Back */
const prev = window.otBack;
window.otBack = () => {
  if (isField(document.activeElement)) { try { document.activeElement.blur() } catch (e) {} hideAt = Date.now(); return true }
  if (Date.now() - hideAt < 700) return true;                 // the keyboard was closing with this very Back press — swallow it
  if (window.otCardClose && otCardClose()) return true;
  return prev ? prev() : false;
};
window.otKbOpen = () => kb;
} catch (e) { window.otErr && otErr('t22: ' + e.message) }
})();
