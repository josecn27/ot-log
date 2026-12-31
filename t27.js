/* Control & Safety Toolkit — leave / holiday bridge: takes leave marked from the notification into the app's data,
   and marks Qatar's fixed public holidays (National Day, Sports Day). Eid dates move with the moon, so they are marked by you. */
(() => { try {
const O = () => window.OT || {}, S = () => O().S || {}, AN = window.Android || null;
const pad = n => String(n).padStart(2, '0'), key = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const apply = list => {
  const s = S(); if (!s || !list.length) return false; s.lvType = s.lvType || {}; const L = new Set(s.leave || []); let ch = false;
  list.forEach(x => { if (!x.d) return; if (!L.has(x.d) || s.lvType[x.d] !== x.type) { L.add(x.d); s.lvType[x.d] = x.type; ch = true } if (s.holOff && x.type !== 'hol') s.holOff = s.holOff.filter(h => h !== x.d) });
  if (ch) { s.leave = [...L].sort(); try { O().saveLocal() } catch (e) {} try { window.otLeaveChanged && otLeaveChanged() } catch (e) {} try { O().renderAll() } catch (e) {} }
  return ch };
const take = () => { try { if (!AN || !AN.leaveTake) return; const a = JSON.parse(AN.leaveTake() || '[]'); if (a.length) apply(a.map(x => ({d: x.d, type: x.type}))) } catch (e) {} };
const fixed = () => { const s = S(); if (!s || !s.rest) return; const t0 = new Date(), out = [];
  for (let y = t0.getFullYear(); y <= t0.getFullYear() + 1; y++) {
    out.push(y + '-12-18'); let d = new Date(y, 1, 1), n = 0; while (true) { if (d.getDay() === 2 && ++n === 2) break; d.setDate(d.getDate() + 1) } out.push(key(d)) }
  const today = key(t0), off = s.holOff || [];
  const add = out.filter(k => k >= today && !off.includes(k) && !(s.leave || []).includes(k) && !s.rest.includes(new Date(k + 'T12:00').getDay()));
  if (add.length) apply(add.map(d => ({d, type: 'hol'}))) };
setTimeout(() => { take(); fixed() }, 2500);
document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(take, 400) });
setInterval(take, 60000);
} catch (e) { console.error('t27', e) } })();
