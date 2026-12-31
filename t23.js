/* Control & Safety Toolkit — Linda (voice assistant inside the app) + punch reminder settings + walk test.
   - Linda asks follow-up questions (leave time, coming back?, return time) and fills the permission card for you.
   - "Any appointments?" / "OT today 2:30 to 4" are understood. Answers are shown; spoken only when allowed (default: not during work hours).
   - Voice, speed and pitch of Linda are chosen in Settings. All of it runs on the phone; only your voice goes to the speech service you chose (if any). */
(() => {
const T = window.otTools, X = window.otT3; if (!T || !X) return;
const h = T.h, $q = (s, r = document) => r.querySelector(s), AN = window.Android || null;
const O = () => window.OT || {}, S = () => O().S || {}, K = () => X.K();
const pad = n => String(n).padStart(2, '0'), dk = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const toast = m => { try { O().toast(m) } catch (e) {} }, save = () => { try { O().saveLocal() } catch (e) {} };
const t2m = t => { const [a, b] = String(t || '0:0').split(':'); return (+a || 0) * 60 + (+b || 0) }, m2t = m => pad(Math.floor(m / 60) % 24) + ':' + pad(m % 60);
try {
/* ---------- Linda settings ---------- */
const LD = () => { const s = S(); s.linda = Object.assign({reply: 'asked', voiceFrom: '14:30', voice: '', rate: 1, pitch: 1, lang: 'en'}, s.linda || {}); return s.linda };
const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes() };
/* voice replies are allowed only from "voiceFrom" (default 14:30) until 06:30 next morning, never in work hours, unless asked ("read it aloud") */
const voiceAllowed = force => { if (force) return true; const rp = LD().reply; if (rp === 'text') return false; if (rp === 'asked' && Date.now() - (window.__voiceAt || 0) > 120000) return false; const n = nowMin(), f = t2m(LD().voiceFrom || '14:30'); return n >= f || n < t2m('06:30') };
let speakRes = null; const prevDone = window.otSpeakDone;
window.otSpeakDone = st => { try { prevDone && prevDone(st) } catch (e) {} if (speakRes) { const r = speakRes; speakRes = null; r() } };
const say = (text, force) => new Promise(res => {
  if (!voiceAllowed(force) || !AN || !AN.speakV) return res();
  const l = LD(); speakRes = res; setTimeout(() => { if (speakRes === res) { speakRes = null; res() } }, Math.max(3500, text.length * 85));
  try { const r = AN.speakV(text, l.voice || '', +l.rate || 1, +l.pitch || 1, l.lang === 'ml' ? 'ml' : 'en'); if (r) { speakRes = null; res() } } catch (e) { speakRes = null; res() }
});
window.otLindaSay = say;

/* ---------- small question bar (Linda asks, you answer by voice or type) ---------- */
const css = document.createElement('style');
css.textContent = `#lnAsk{position:fixed;left:8px;right:8px;top:max(76px,calc(var(--sat,0px) + 56px));z-index:9200;background:#1b2530;color:#fff;border:1px solid #c9973b;border-radius:16px;padding:12px;font:15px system-ui;box-shadow:0 6px 24px rgba(0,0,0,.6)}
#lnAsk b{display:block;margin-bottom:8px;font-size:16px}#lnAsk .r{display:flex;gap:8px;margin-top:8px}#lnAsk input{flex:1;min-width:0;background:#2a2f34;color:#fff;border:1px solid #444c54;border-radius:10px;padding:10px;font:15px system-ui}#lnAsk button{border:0;border-radius:10px;padding:10px 14px;font:600 14px system-ui;background:#2f353b;color:#e6e8ea}#lnAsk .go{background:#c9973b;color:#1b1b1b}#lnAsk .h{font-size:12px;color:#9aa4ae;margin-top:6px}
#lnList{position:fixed;inset:0;z-index:9150;background:rgba(0,0,0,.55);display:flex;align-items:flex-start;justify-content:center;padding-top:max(70px,calc(var(--sat,0px) + 50px))}
#lnList .b{width:calc(100% - 16px);max-width:520px;background:#1d2125;color:#e6e8ea;border-radius:18px;padding:16px;font:14px system-ui;max-height:calc(var(--asvh,100vh) - 90px);overflow:auto}#lnList h3{margin:0 0 8px;font-size:17px}#lnList .it{padding:8px 0;border-top:1px solid #2f353b}#lnList .it small{color:#9aa4ae;display:block}#lnList .acts{display:flex;gap:10px;margin-top:12px}#lnList button{flex:1;border:0;border-radius:12px;padding:12px;font:600 15px system-ui;background:#2f353b;color:#e6e8ea}#lnList .pri{background:#c9973b;color:#1b1b1b}`;
document.head.appendChild(css);
let askEl = null, askRes = null;
const closeAsk = v => { try { window.otVoiceStop && otVoiceStop() } catch (e) {} if (askEl) { askEl.remove(); askEl = null } const r = askRes; askRes = null; r && r(v) };
window.otLindaCancel = () => { if (askEl) { closeAsk(null); return true } return false };
const ask = (q, hint) => new Promise(async res => {
  closeAsk(null); askRes = res;
  askEl = document.createElement('div'); askEl.id = 'lnAsk';
  askEl.innerHTML = `<b>${h(q)}</b><div class="r"><input id="lnIn" placeholder="${h(hint || 'Speak, or type here')}" autocomplete="off"><button class="go" id="lnGo">OK</button></div><div class="r"><button id="lnMic">Speak again</button><button id="lnX">Cancel</button></div><div class="h" id="lnH"></div>`;
  document.body.appendChild(askEl);
  const fin = v => { if (askEl) closeAsk(v) };
  $q('#lnGo', askEl).onclick = () => { const v = $q('#lnIn', askEl).value.trim(); if (v) fin(v) };
  $q('#lnIn', askEl).onkeydown = e => { if (e.key === 'Enter') $q('#lnGo', askEl).click() };
  $q('#lnX', askEl).onclick = () => fin(null);
  const listen = () => { if (!askEl) return; window._dictTarget = null; $q('#lnH', askEl).textContent = ''; try { T.voiceStart('dict', txt => { if (!askEl) return; txt = (txt || '').trim(); if (txt) fin(txt); else $q('#lnH', askEl).textContent = 'Did not hear anything — press Speak again, or type' }) } catch (e) { $q('#lnH', askEl).textContent = 'Type the answer' } };
  $q('#lnMic', askEl).onclick = () => { try { window.otVoiceStop && otVoiceStop() } catch (e) {} setTimeout(listen, 150) };
  await say(q); listen();
});
const YES = /\b(yes|yeah|yep|yup|sure|ok|okay|will|coming back|return|returning|back)\b|അതെ|ഉണ്ട്|വരും/i, NO = /\b(no|nope|not|won't|will not|never|not coming|no return)\b|ഇല്ല|വരില്ല/i;
const timeOf = txt => { const p = window.otAssistParse && otAssistParse('leaving early at ' + txt); return p && p.time ? p.time : null };

/* ---------- permission dialogue ---------- */
async function permDialogue(raw, P) {
  let time = P.time, back = '', why = P.why || '';
  for (let k = 0; !time && k < 2; k++) { const a = await ask(k ? 'Sorry, what time are you leaving? For example 2:30 pm.' : 'What time are you leaving?'); if (a === null) return; time = timeOf(a) }
  if (!time) { toast('No time understood — fill it in on the card') }
  const r = time ? await ask('Are you coming back today? Say yes or no.', 'yes / no') : null;
  if (r === null && time) { /* cancelled the follow-up only: open the card with what we have */ }
  else if (r && YES.test(r) && !NO.test(r)) { for (let k = 0; !back && k < 2; k++) { const a = await ask(k ? 'Sorry, what time are you coming back?' : 'What time are you coming back?'); if (a === null) break; back = timeOf(a) || '' } }
  if (back && time && back <= time) { toast('Return time is before leaving time — check the card'); back = '' }
  window.otPermCard(P.date, raw, why, time || '', back);
}

/* ---------- OT by voice: "OT today 2:30 to 4" ---------- */
const RE_OT = /\b(o\.?t\.?|over\s?time)\b/i, RE_RANGE = /(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm|a\.m\.|p\.m\.)?\s*(?:to|till|until|-|–)\s*(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm|a\.m\.|p\.m\.)?/i;
function otParse(raw) {
  if (!RE_OT.test(raw) || /remind|permission|leav/i.test(raw)) return null;
  const m = raw.match(RE_RANGE); if (!m) return null;
  let sh = +m[1], sm = +(m[2] || 0), eh = +m[4], em = +(m[5] || 0); const sa = (m[3] || '').toLowerCase()[0], ea = (m[6] || '').toLowerCase()[0];
  if (sh > 24 || eh > 24 || sm > 59 || em > 59) return null;
  if (sa === 'p' && sh < 12) sh += 12; if (sa === 'a' && sh === 12) sh = 0;
  if (!sa && sh < 7 && !/shut\s?down/i.test(raw)) sh += 12;     // "2:30" for an OT means 14:30 (a shutdown day starts in the morning)
  if (ea === 'p' && eh < 12) eh += 12; if (ea === 'a' && eh === 12) eh = 0;
  let s = sh * 60 + sm, e = eh * 60 + em;
  if (!ea) { while (e <= s && e + 720 <= 1440 + 360) e += 720; if (e <= s) e += 1440 }
  const w = window.otAssistParse ? otAssistParse('permission ' + raw) : null, shut = /shut\s?down/i.test(raw);
  return {date: (w && w.date) || dk(new Date()), start: m2t(s), end: m2t(e), mins: e - s, shut};
}
function otCard(raw, P) {
  const U = window.otCardUi; if (!U) return;
  U.open('Save overtime?', raw, `<div class="row"><div><label>Date</label><input type="date" id="asD" value="${P.date}"></div><div><label>Type</label><select id="asM"><option value="normal" ${P.shut ? '' : 'selected'}>Normal OT</option><option value="shutdown" ${P.shut ? 'selected' : ''}>Shutdown</option></select></div></div>
     <div class="row"><div><label>Start</label><input type="time" id="asS" value="${P.start}"></div><div><label>End</label><input type="time" id="asE" value="${P.end}"></div></div>
     <label>Remarks (optional)</label><input id="asN" placeholder="">`,
    () => { const d = U.val('asD'), st = U.val('asS'), en = U.val('asE'), mode = U.val('asM'); let mins = t2m(en) - t2m(st); if (mins <= 0) mins += 1440;
      if (!d || !st || !en || mins <= 0 || mins > 1080) { toast('Check date and times'); return false }
      const E = O().E; if (!E) { toast('Not ready'); return false }
      const sx = S(); E.push({id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), date: d, mode, hours: Math.round(mins / 60 * 100) / 100, start: st, end: en, hol: false, note: (U.val('asN') || '').trim(), dept: sx.dept || (sx.depts || [])[0] || '', call: false, plant: sx.plant || '', unit: sx.unit || '', job: ''});
      save(); try { O().renderAll() } catch (e) {} toast('Overtime saved: ' + (mins / 60).toFixed(2).replace(/\.?0+$/, '') + ' h'); say('Done. ' + (mins / 60).toFixed(1).replace('.0', '') + ' hours of overtime saved.') });
}

/* ---------- "what is on today?" ---------- */
const RE_Q = /\b(appointments?|agenda|meetings?)\b|\b(any|have|check|what)\b[^.]*\b(reminders?|tasks?|schedule|planned|pending)\b|\bwhat('?s| is)\s+on\b/i;
function agenda(raw) {
  const low = raw.toLowerCase(), now = new Date(); let a = new Date(now); a.setHours(0, 0, 0, 0); let b = new Date(a); b.setDate(b.getDate() + 1); let label = 'today';
  if (/tomorrow/.test(low)) { a.setDate(a.getDate() + 1); b.setDate(b.getDate() + 1); label = 'tomorrow' }
  else if (/(this week|next 7|week)/.test(low)) { b = new Date(a); b.setDate(b.getDate() + 7); label = 'the next 7 days' }
  const A = a.getTime(), B = b.getTime(), items = [];
  (K().diary || []).forEach(d => { const t = d.rem || (typeof d.due === 'number' ? d.due : 0); if (t && t >= A && t < B && !d.done) items.push({t, txt: d.txt, kind: d.rem ? 'Reminder' : 'Task'}) });
  Object.entries(S().perm || {}).forEach(([k, p]) => { const t = new Date(k + 'T' + (p.out || '00:00')).getTime(); if (t >= A && t < B) items.push({t, txt: 'Permission from ' + p.out + (p.back ? ' to ' + p.back : '') + (p.why ? ' — ' + p.why : ''), kind: 'Permission'}) });
  (S().leave || []).forEach(k => { const t = new Date(k + 'T00:00').getTime(); if (t >= A && t < B) items.push({t, txt: (O().LVN || {})[(O().lvType || (() => 'annual'))(k)] || 'Annual leave', kind: 'Leave'}) });
  items.sort((x, y) => x.t - y.t); return {items, label};
}
function showAgenda(raw) {
  const {items, label} = agenda(raw), aloud = /(aloud|read|say|speak|tell)/i.test(raw);
  const fmt = t => new Date(t).toLocaleString('en-GB', {weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'});
  const spoken = items.length ? 'You have ' + items.length + (items.length > 1 ? ' items ' : ' item ') + label + '. ' + items.map(i => new Date(i.t).toLocaleTimeString('en-GB', {hour: 'numeric', minute: '2-digit'}) + ', ' + i.txt).join('. ') : 'Nothing is planned for ' + label + '.';
  const el = document.createElement('div'); el.id = 'lnList';
  el.innerHTML = `<div class="b"><h3>Plan for ${h(label)}</h3>${items.length ? items.map(i => `<div class="it"><b>${h(i.kind)}</b> · ${h(fmt(i.t))}<small>${h(i.txt)}</small></div>`).join('') : '<div class="it">Nothing planned.</div>'}<div class="acts"><button id="lnRd">Read aloud</button><button class="pri" id="lnCl">Close</button></div></div>`;
  document.body.appendChild(el); $q('#lnCl', el).onclick = () => { try { AN && AN.ttsStop && AN.ttsStop() } catch (e) {} el.remove() }; $q('#lnRd', el).onclick = () => say(spoken, true);
  say(spoken, aloud);
}

/* ---------- hook into the assistant (runs before the diary / reminder rules) ---------- */
const prevAssist = window.otAssist, prevLooks = window.otLooksMine;
const mineNew = raw => (RE_OT.test(raw) && !!otParse(raw)) || (RE_Q.test(raw) && !/\bremind me\b|\bset (an? )?(alarm|reminder)\b/i.test(raw));
window.otLooksMine = raw => mineNew(raw) || (prevLooks ? prevLooks(raw) : false);
window.otAssist = raw => {
  if (window.__noAssist) return prevAssist ? prevAssist(raw) : false;
  if (askEl) return true;                                                // an answer is being collected by the question bar
  const o = otParse(raw); if (o) { otCard(raw, o); return true }
  if (RE_Q.test(raw) && !/\bremind me\b|\bset (an? )?(alarm|reminder)\b/i.test(raw) && !(window.otAssistParse && /permission/.test((otAssistParse(raw) || {}).intent || '') && /leav|permission/i.test(raw))) { showAgenda(raw); return true }
  const P = window.otAssistParse ? otAssistParse(raw) : null;
  if (P && P.intent === 'permission' && !P.time && !/\b(yesterday|last)\b/i.test(raw)) { permDialogue(raw, P); return true }
  return prevAssist ? prevAssist(raw) : false;
};

/* ---------- Back also closes Linda's bar / list ---------- */
const prevBack = window.otBack;
window.otBack = () => { const l = $q('#lnList'); if (l) { l.remove(); return true } if (window.otLindaCancel()) return true; return prevBack ? prevBack() : false };

/* ================= settings card ================= */
const PUNCH = () => { try { return JSON.parse(AN.punchGet()) } catch (e) { return {cfg: {}, patterns: []} } };
const AREAS = {'Settings': 'general', 'Punch settings': 'punch', 'OT settings': 'ot'};
const addCard = () => {
  const pg = [...document.querySelectorAll('body > .tpage')].pop(); const area = pg && AREAS[pg._title]; if (!area || pg._t23) return; const list = pg.querySelector('.cs-list'); if (!list) return; pg._t23 = 1;
  const l = LD(), pu = PUNCH(), c = pu.cfg || {}, pats = pu.patterns || [];
  const rr = c.r || {};
  const num = (id, lab, v, mn, mx) => `<label class="tsmall">${lab}<input class="tin" type="text" inputmode="decimal" id="${id}" value="${v}" min="${mn}" max="${mx}"></label>`;
  const secOT = `<h4>Overtime and permission</h4><div class="tcard"><label class="tsmall" style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="lnCut" ${S().permCut !== false ? 'checked' : ''}>On a shutdown day (12 h duty) a permission is taken off that day’s OT. On a normal day OT is never reduced; the reports only carry a note.</label></div>
  <h4>Monthly overtime limit</h4><div class="tcard"><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">${num('otCap', 'Max overtime per month (hours)', S().otCap ?? 60, 1, 300)}${num('otWarn', 'Warn me when this many hours are left', S().otWarn ?? 3.5, 0, 30)}</div><div class="tsmall" style="margin-top:6px">The OT page shows the hours left this month. When you plan more overtime than is left, or only the warning hours are left, I tell you. The month is the one shown on the OT page (your month setting).</div>
  <label class="tsmall" style="display:flex;gap:8px;align-items:center;margin-top:8px"><input type="checkbox" id="otRing" ${S().otRing !== false ? 'checked' : ''}>Big ring shows the % of the limit used (green → dark red) with the text on the ring</label>
  <label class="tsmall" style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="otBal" ${S().otBal !== false ? 'checked' : ''}>Balance line under the three boxes (hours left, big; limit and logged small)</label>
  <label class="tsmall" style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="otCard" ${S().otCard !== false ? 'checked' : ''}>Extra card with its own small ring</label>
  <div class="tsmall">Tip: pinch the big ring on the OT page with two fingers to make it bigger or smaller.</div><button class="tbtn" id="otRs" type="button" style="margin-top:6px">Reset ring size</button><button id="pnSv" hidden></button></div>`;
  const secLinda = `<h4>Linda (voice assistant)</h4><div class="tcard" id="stLn">
   <label class="tsmall">Linda’s replies<select class="tin" id="lnR"><option value="asked" ${(l.reply || 'asked') === 'asked' ? 'selected' : ''}>Voice only when I asked by voice (text otherwise)</option><option value="voice" ${l.reply === 'voice' ? 'selected' : ''}>Always voice when allowed</option><option value="text" ${l.reply === 'text' ? 'selected' : ''}>Text only</option></select></label>
   <label class="tsmall">Voice allowed from (until 06:30 next morning; never in work hours unless you say “read it aloud”)<input class="tin" type="time" id="lnF" value="${h(l.voiceFrom)}"></label>
   <label class="tsmall">Language<select class="tin" id="lnL"><option value="en" ${l.lang !== 'ml' ? 'selected' : ''}>English (default)</option><option value="ml" ${l.lang === 'ml' ? 'selected' : ''}>Malayalam</option></select></label>
   <label class="tsmall">Voice<select class="tin" id="lnV"><option value="">Automatic (phone default)</option></select></label>
   <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><label class="tsmall">Speed <span id="lnRv">${l.rate}</span><input type="range" id="lnRt" min="0.6" max="1.5" step="0.05" value="${l.rate}"></label><label class="tsmall">Pitch <span id="lnPv">${l.pitch}</span><input type="range" id="lnPt" min="0.6" max="1.5" step="0.05" value="${l.pitch}"></label></div>
   <div style="display:flex;gap:8px;margin-top:8px"><button class="tbtn" id="lnT">Test voice</button><button class="tbtn" id="lnDl">Add / download voices</button></div>
   <div class="tsmall" id="lnMsg" style="margin-top:6px">Downloading a voice is free: the button opens the phone’s own text-to-speech screen (Google Speech Services). Pick English (India / UK / US / Canada) or Malayalam there, download it, come back and press Test. Male or female cannot be read from the phone; try the voices with Test.</div></div>`;
  const secPunch = `<h4>Punch reminder</h4><div class="tcard" id="stPn">
   <label class="tsmall" style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="pnOn" ${c.on !== false ? 'checked' : ''}>Remind me to punch</label>
   <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><label class="tsmall">From<input class="tin" type="time" id="pnF" value="${h(c.from || '06:20')}"></label><label class="tsmall">Until<input class="tin" type="time" id="pnT" value="${h(c.to || '06:40')}"></label></div>
   <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">${num('pnE', 'Repeat every (seconds)', c.every || 30, 10, 600)}${num('pnW', 'After leaving home Wi-Fi, wait (min)', c.waitMin ?? 22, 0, 90)}</div>
   <label class="tsmall">Vibration pattern<select class="tin" id="pnP"><option value="-1" ${(c.pattern ?? -1) < 0 ? 'selected' : ''}>Change every time (hard to ignore)</option>${pats.map((p, i) => `<option value="${i}" ${c.pattern === i ? 'selected' : ''}>${h(p)}</option>`).join('')}</select></label>
   <div style="display:flex;flex-wrap:wrap;gap:6px;margin:6px 0">${pats.map((p, i) => `<button class="tbtn" data-v="${i}">Feel: ${h(p)}</button>`).join('')}</div>
   <label class="tsmall" style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="pnTm" ${c.timeOn !== false ? 'checked' : ''}>Time window (duty days): inside it, the phone buzzes only after a walk (steps, phone upright) stops</label>
   <label class="tsmall" style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="pnTb" ${c.timeBuzz ? 'checked' : ''}>Also vibrate by the clock even if I am not walking (not recommended — it buzzes while the phone lies flat or is in the car)</label>
   <label class="tsmall" style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="pnWf" ${c.wifiOn !== false ? 'checked' : ''}>Watch for the walk to the gate after leaving the home Wi-Fi (steps + phone upright)</label>
   <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">${num('pnTi', 'Phone upright within (degrees)', c.tilt || 20, 5, 60)}${num('pnSt', 'Steps that count as a walk', c.minSteps || 20, 5, 200)}${num('pnSs', 'Stopped for (seconds, e.g. 0.8)', c.stopSec || 0.8, 0.1, 60)}${num('pnPm', 'Keep asking for (min)', c.promptMin || 10, 1, 60)}</div>
   <label class="tsmall" style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="pnUp" ${c.needUpright !== false ? 'checked' : ''}>Phone must be upright (either way up) to count as walking</label>
   <label class="tsmall" style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="pnBig" ${c.big !== false ? 'checked' : ''}>Big alert screen over the lock screen (large countdown and Punch out button)</label>
   <label class="tsmall" style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="pnLk" ${c.lockAsk ? 'checked' : ''}>“Ask Linda” button on the lock screen (the phone asks you to unlock first)</label>
   <div class="tsmall" style="margin-top:10px"><b>Punch-out rules</b> — every time and number here is yours to change. Times are worked out from your real punch-in, never fixed clock times.</div>
   <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">${num('rLead', 'First alarm before punch-out time (min)', rr.lead ?? 5, 0, 60)}${num('rGr', 'Early leave allowed (min)', rr.grace ?? 5, 0, 30)}${num('rN', 'Alarms from punch-out time (how many)', rr.repN ?? 4, 0, 20)}${num('rEv', 'Gap between them (min)', rr.repEvery ?? 5, 1, 60)}${num('rAsk', 'Ask “Overtime today?” after (min past punch-out time)', rr.askAfter ?? 30, 5, 240)}${num('rAskN', 'That question: how many times', rr.askN ?? 2, 1, 10)}${num('rAskEv', 'Gap (min)', rr.askEvery ?? 5, 1, 60)}${num('rMq', 'Ask “Overtime today?” after punch-in (min, 0 = off)', (rr.mqDelay == 2 ? 30 : rr.mqDelay) ?? 30, 0, 240)}${num('rMl', 'Later = ask again after (min)', rr.mqLater ?? 15, 1, 120)}${num('rWm', 'Walking this long after a cancelled alert brings it back (min)', rr.walkMin ?? 1, 0.1, 30)}${num('rLm', 'After “I will punch”: keep watching at most (min)', rr.leaveMax ?? 120, 10, 480)}${num('rOl', 'Planned overtime: alert before end (min)', (rr.otLead == 10 ? 5 : rr.otLead) ?? 5, 0, 60)}${num('rOn', 'Alerts at planned end (how many)', rr.otN ?? 2, 0, 10)}${num('rOe', 'Gap (min)', rr.otEvery ?? 5, 1, 60)}${num('rLh', 'Duty limit (hours)', rr.limH ?? 12, 8, 16)}${num('rLa', 'Limit alert: minutes before', rr.limA ?? 30, 1, 120)}${num('rLb', 'Limit alarm: minutes before', rr.limB ?? 15, 1, 120)}${num('rLc', 'Strong alarm from: minutes before', rr.limC ?? 10, 1, 120)}${num('rLe', 'Strong alarm repeats every (min)', rr.limEvery ?? 1, 1, 10)}${num('rCh', 'Call-out limit (hours)', rr.callH ?? 4, 1, 12)}${num('rGt', 'Gate warning: start watching this many min before the earliest punch-out (0 = off)', rr.gateMin ?? 40, 0, 120)}</div>
   <div class="tsmall">The “Punched” button is on the lock-screen notification, no unlock needed. Not active on annual leave. On rest days you are asked “Going to work?” when you leave the home Wi-Fi. No location is used, so the app cannot know you are really at the gate; it uses steps and posture.</div>
   <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px"><button class="tbtn" id="pnSv">Save</button><button class="tbtn" id="pnTs">Test now (1 min)</button><button class="tbtn" id="pnWt">Walk test</button><button class="tbtn" id="pnPr">Allow step counting</button></div>
   <div class="tcard" id="stLn" style="margin-top:12px"><b>What I learned about your walk</b><div class="tsmall" id="lrMsg" style="margin:6px 0"></div><button class="tbtn" id="lrApply" style="display:none">Use the suggested value</button></div>
   <div class="tcard" id="stAl" style="margin-top:12px"><b>Alert screens (full screen over the lock screen)</b>
   <label class="tsmall">Screen<select class="tin" id="alS"><option value="in">Punch in (morning)</option><option value="out">Punch out at the gate</option><option value="pre">“I will punch” (before OT end)</option><option value="dec">OK / Overtime (before punch-out)</option><option value="lim">12-hour limit / other alarms</option></select></label>
   <label class="tsmall">Title (empty = default)<input class="tin" type="text" id="alT"></label>
   <label class="tsmall">Text (empty = default)<input class="tin" type="text" id="alX"></label>
   <label class="tsmall">Main button text (empty = default)<input class="tin" type="text" id="alL"></label>
   <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px"><label class="tsmall">Background<input type="color" id="alB" value="#101a30" style="width:100%;height:36px"></label><label class="tsmall">Button<input type="color" id="alC" value="#12a45b" style="width:100%;height:36px"></label><label class="tsmall">Other background<input type="color" id="alB2" value="#7a0d0d" style="width:100%;height:36px"></label></div>
   <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px"><label class="tsmall">Colour code<input class="tin" type="text" id="alBh" placeholder="#101A30"></label><label class="tsmall">Colour code<input class="tin" type="text" id="alCh" placeholder="#12A45B"></label><label class="tsmall">Colour code<input class="tin" type="text" id="alB2h" placeholder="#7A0D0D"></label></div>
   <label class="tsmall">Animation behind the buttons (all screens)<select class="tin" id="alA"><option value="pulse">Pulse (rings)</option><option value="aurora">Aurora (soft colour clouds)</option><option value="embers">Embers (rising sparks)</option><option value="bubbles">Bubbles</option><option value="waves">Waves</option><option value="radar">Radar sweep</option><option value="warp">Warp (stars)</option><option value="shine">Shine (light sweep)</option><option value="rain">Light rain</option><option value="breathe">Breathe (glow)</option><option value="off">No animation</option></select></label>
   <label class="tsmall">Use the other background from this time of day (empty = never)<input class="tin" type="time" id="alT2"></label>
   <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px"><button class="tbtn" id="alR">Reset this screen</button><button class="tbtn" id="alTi">Test: Punch in</button><button class="tbtn" id="alTo">Test: Punch out</button><button class="tbtn" id="alTp">Test: I will punch</button><button class="tbtn" id="alTd">Test: OK / Overtime</button><button class="tbtn" id="alTl">Test: 12-hour alarm</button></div>
   <div class="tsmall">Tests open the real screen but punch nothing. On the test screen touch “🎨 Colours and animation” to try palettes, colour codes and animations live.</div></div>
   <div class="tsmall" id="pnFs" style="margin-top:10px"></div><button class="tbtn" id="pnFb" style="margin-top:6px">Lock-screen permission</button>
   <div class="tsmall" id="pnMsg" style="margin-top:6px">${pu.stepPerm ? 'Step sensor allowed.' : 'Step sensor not allowed yet; steps are counted from the accelerometer (less accurate). Press “Allow step counting”.'}</div></div>`;
  list.insertAdjacentHTML('beforeend', area === 'general' ? secLinda : area === 'punch' ? secPunch : secOT);
  const q = s => pg.querySelector(s) || {}, lm = m => { q('#lnMsg').textContent = m }, pm = m => { q('#pnMsg').textContent = m };
  try { if (q('#pnFs').textContent !== undefined && AN && AN.fsiOk) { q('#pnFs').textContent = AN.fsiOk() ? 'Big lock-screen screen: allowed. (If it still does not appear, also allow “Show on lock screen” and “Display pop-up windows while running in the background” for this app in the phone settings, if your phone has them.)' : 'Big lock-screen screen: NOT allowed. Press the button below and allow it.'; q('#pnFb').onclick = () => AN.fsiOpen() } } catch (e) {}
  try { if (q('#lrMsg').textContent !== undefined && AN && AN.learnGet) { const L = JSON.parse(AN.learnGet()); q('#lrMsg').textContent = L.msg; if (L.suggest != null) { const b = q('#lrApply'); b.style.display = ''; b.textContent = 'Use ' + L.suggest + ' s for “Stopped for”'; b.onclick = () => { const f = q('#pnSs'); f.value = L.suggest; f.dispatchEvent(new Event('input', {bubbles: true})); toast('Now press Save') } } } } catch (e) {}
  q('#lnCut').onchange = e => { S().permCut = e.target.checked; save(); try { O().renderAll() } catch (x) {} };
  const sv = () => { const x = LD(); x.reply = q('#lnR').value; x.voiceFrom = q('#lnF').value || '14:30'; x.lang = q('#lnL').value; x.voice = q('#lnV').value; x.rate = +q('#lnRt').value; x.pitch = +q('#lnPt').value; q('#lnRv').textContent = x.rate; q('#lnPv').textContent = x.pitch; save() };
  ['#lnR', '#lnF', '#lnL', '#lnV', '#lnRt', '#lnPt'].forEach(i => { q(i).onchange = sv; q(i).oninput = i === '#lnRt' || i === '#lnPt' ? sv : null });
  const loadV = () => { if (!AN || !AN.ttsVoices) return; let v = []; try { v = JSON.parse(AN.ttsVoices()) } catch (e) {} const want = /^(en-IN|en-GB|en-US|en-CA|ml-IN)/;
    const names = {'en-IN': 'English (India)', 'en-GB': 'English (UK)', 'en-US': 'English (US)', 'en-CA': 'English (Canada)', 'ml-IN': 'Malayalam'};
    q('#lnV').innerHTML = '<option value="">Automatic (phone default)</option>' + v.filter(x => want.test(x.lang) && x.inst !== false).map(x => `<option value="${h(x.name)}" ${x.name === LD().voice ? 'selected' : ''}>${h(names[x.lang] || x.lang)} — ${h(x.name)}${x.net ? ' (online)' : ''}</option>`).join('');
    if (!v.length) lm('No voices listed yet — the phone’s speech engine may still be starting. Press Add / download voices, or reopen this page.') };
  loadV(); setTimeout(loadV, 1500);
  q('#lnT').onclick = () => { sv(); const old = LD().reply; say(LD().lang === 'ml' ? 'ഹലോ, ഞാൻ ലിൻഡയാണ്.' : 'Hi ' + (window.otUserName ? otUserName() : 'Jo') + ', I am Linda. How can I help you today?', true) };
  q('#lnDl').onclick = () => { try { AN.ttsInstall() } catch (e) { lm('Only works in the app') } };
  const nv = (id, d) => { const v = parseFloat(q(id).value); return isNaN(v) ? d : v };
  const collectR = () => ({lead: nv('#rLead', 5), grace: nv('#rGr', 5), repN: nv('#rN', 4), repEvery: nv('#rEv', 5), askAfter: nv('#rAsk', 30), askN: nv('#rAskN', 2), askEvery: nv('#rAskEv', 5), otLead: nv('#rOl', 5), mqDelay: nv('#rMq', 30), mqLater: nv('#rMl', 15), leaveMax: nv('#rLm', 120), walkMin: nv('#rWm', 1), otN: nv('#rOn', 2), otEvery: nv('#rOe', 5), limH: nv('#rLh', 12), limA: nv('#rLa', 30), limB: nv('#rLb', 15), limC: nv('#rLc', 10), limEvery: nv('#rLe', 1), callH: nv('#rCh', 4), gateMin: nv('#rGt', 40)});
  const collect = () => ({on: q('#pnOn').checked, from: q('#pnF').value || '06:20', to: q('#pnT').value || '06:40', every: +q('#pnE').value || 30, waitMin: +q('#pnW').value, pattern: +q('#pnP').value, timeOn: q('#pnTm').checked, wifiOn: q('#pnWf').checked, tilt: +q('#pnTi').value || 20, minSteps: +q('#pnSt').value || 20, stopSec: parseFloat(String(q('#pnSs').value).replace(',', '.')) || 0.8, promptMin: +q('#pnPm').value || 10, needUpright: q('#pnUp').checked, timeBuzz: q('#pnTb').checked, watchMin: 45, big: q('#pnBig').checked, lockAsk: q('#pnLk').checked, r: collectR(), al: collectAl(), anim: (q('#alA').value || c.anim || 'pulse')});
  const put = () => { try { AN.punchSet(JSON.stringify(collect())); return true } catch (e) { pm('Only works in the app'); return false } };
  q('#pnSv').onclick = () => { if (put()) pm('Saved. ' + (q('#pnOn').checked ? 'Punch reminder is ON.' : 'Punch reminder is OFF.')) };
  pg.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { try { AN.punchVib(+b.dataset.v) } catch (e) { pm('Only works in the app') } });
  q('#pnTs').onclick = () => { if (put()) try { AN.punchTest(); pm('Test started: vibration every ' + (q('#pnE').value || 30) + ' s for one minute. Look at the lock screen for the Punched button.') } catch (e) {} };
  q('#pnPr').onclick = () => { try { AN.punchPerm() } catch (e) { pm('Only works in the app') } };
  q('#pnWt').onclick = () => walkTest(+q('#pnTi').value || 20, q('#pnUp').checked);
  /* alert screen customisation */
  const AL = JSON.parse(JSON.stringify(c.al || {})); let alCur = 'in';
  let alLoad = k => { const a = AL[k] || {}; q('#alT').value = a.title || ''; q('#alX').value = a.text || ''; q('#alL').value = a.label || ''; q('#alB').value = a.bg || '#101a30'; q('#alC').value = a.btn || '#12a45b'; q('#alB2').value = a.bg2 || '#7a0d0d'; q('#alT2').value = a.t2 || ''; q('#alB').dataset.s = a.bg ? 1 : ''; q('#alC').dataset.s = a.btn ? 1 : ''; q('#alB2').dataset.s = a.bg2 ? 1 : '' };
  const alFlush = () => { const a = {}; if (q('#alT').value.trim()) a.title = q('#alT').value.trim(); if (q('#alX').value.trim()) a.text = q('#alX').value.trim(); if (q('#alL').value.trim()) a.label = q('#alL').value.trim(); if (q('#alB').dataset.s) a.bg = q('#alB').value; if (q('#alC').dataset.s) a.btn = q('#alC').value; if (q('#alB2').dataset.s) a.bg2 = q('#alB2').value; if (q('#alT2').value) a.t2 = q('#alT2').value; if (Object.keys(a).length) AL[alCur] = a; else delete AL[alCur] };
  const collectAl = () => { if (q('#alS').value !== undefined && q('#alS').addEventListener) alFlush(); return AL };
  if (q('#alS').addEventListener) {
    q('#alA').value = c.anim || 'pulse';
    const hxs = [['#alB', '#alBh'], ['#alC', '#alCh'], ['#alB2', '#alB2h']];
    const syncH = () => hxs.forEach(([p, x]) => { q(x).value = q(p).dataset.s ? q(p).value.toUpperCase() : '' });
    hxs.forEach(([p, x]) => { q(p).addEventListener('input', syncH); q(x).addEventListener('input', () => { const v = q(x).value.trim(), m = /^#?([0-9a-fA-F]{6})$/.exec(v); if (m) { q(p).value = '#' + m[1].toLowerCase(); q(p).dataset.s = 1 } else if (!v) q(p).dataset.s = '' }) });
    const alLoad0 = alLoad; alLoad = k => { alLoad0(k); syncH() };
    alLoad('in');
    document.addEventListener('visibilitychange', () => { if (document.hidden || !pg.isConnected) return; const n = PUNCH().cfg || {}; Object.keys(AL).forEach(k => delete AL[k]); Object.assign(AL, JSON.parse(JSON.stringify(n.al || {}))); q('#alA').value = n.anim || 'pulse'; alLoad(alCur) });
    ['#alB', '#alC', '#alB2'].forEach(i => q(i).addEventListener('input', () => { q(i).dataset.s = 1 }));
    q('#alS').onchange = () => { alFlush(); alCur = q('#alS').value; alLoad(alCur) };
    q('#alR').onclick = () => { delete AL[alCur]; alLoad(alCur) };
    const tst = k => () => { try { put(); AN.testAlert(k) } catch (e) { pm('Only works in the app') } };
    q('#alTi').onclick = tst('in'); q('#alTl').onclick = tst('lim'); q('#alTo').onclick = tst('out'); q('#alTp').onclick = tst('pre'); q('#alTd').onclick = tst('dec');
  }
  /* − / + buttons on number fields */
  pg.querySelectorAll('input.tin[inputmode="decimal"]').forEach(inp => {
    const mn = parseFloat(inp.min), mx = parseFloat(inp.max), st = inp.id === 'pnSs' || (mx - mn) <= 3 ? 0.1 : (inp.id === 'otCap' || inp.id === 'otWarn' ? 0.5 : 1);
    const w = document.createElement('span'); w.style.cssText = 'display:flex;gap:4px;align-items:center'; inp.parentNode.insertBefore(w, inp);
    const mk = (t, d) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.className = 'tbtn'; b.style.cssText = 'min-width:38px;padding:6px 0'; b.onclick = () => { let v = parseFloat(String(inp.value).replace(',', '.')); if (isNaN(v)) v = mn || 0; v = Math.min(mx, Math.max(mn, Math.round((v + d * st) * 100) / 100)); inp.value = v; inp.dispatchEvent(new Event('input', {bubbles: true})) }; return b };
    w.appendChild(mk('−', -1)); w.appendChild(inp); w.appendChild(mk('+', 1)); inp.style.flex = '1'; inp.style.minWidth = '0';
  });
  if (area === 'ot' && q('#otRs').addEventListener) q('#otRs').onclick = () => { S().ringScale = 1; save(); try { window.otRingApply && otRingApply() } catch (x) {} };
  if (area === 'ot') { const b = pg.querySelector('#pnSv'); if (b) b.onclick = () => { S().otCap = nv('#otCap', 60); S().otWarn = nv('#otWarn', 3.5); S().otRing = q('#otRing').checked; S().otBal = q('#otBal').checked; S().otCard = q('#otCard').checked; save(); try { O().renderAll() } catch (x) {} } }
};
new MutationObserver(addCard).observe(document.body, {childList: true});

/* ================= walk test (live tilt / steps) ================= */
function walkTest(tilt, up) {
  const p = T.page('Walk test', `<div class="tcard"><div class="tsmall">Put the phone in your pocket, wait a few seconds and walk. Come back and read the numbers. Upright means the phone’s long edge is within the chosen degrees of vertical, speaker up or down.</div>
   <div id="wtB" style="font:600 26px system-ui;margin:12px 0">…</div><div class="tsmall" id="wtS"></div>
   <div class="tsmall" style="margin-top:8px">Tilt 0° = standing straight up or upside-down, 90° = lying flat. Walking = at least 5 steps in the last 5 seconds.</div></div>`);
  try { AN.liveStart(tilt, up) } catch (e) { $q('#wtB', p).textContent = 'Only works in the app'; return }
  const iv = setInterval(() => { if (!document.body.contains(p)) { clearInterval(iv); try { AN.liveStop() } catch (e) {} return }
    let j = {}; try { j = JSON.parse(AN.liveGet()) } catch (e) {} if (j.tilt === undefined) return;
    $q('#wtB', p).innerHTML = (j.walking ? 'Walking' : 'Not walking') + ' · ' + (j.upright ? 'upright' : 'not upright') + '<br>Tilt ' + j.tilt + '°';
    $q('#wtS', p).textContent = 'Steps ' + j.steps + ' · counted in walk ' + j.walkSteps + ' · ' + j.cadence + ' steps/s · source: ' + j.source + (j.stepPerm ? '' : ' (step sensor not allowed)') }, 400);
}
window.otWalkTest = walkTest;
} catch (err) { window.otErr && otErr('t23: ' + err.message) }
})();
/* settings pages that belong to one card */
window.otPunchSettings = () => window.otTools.page('Punch settings', '<div class="cs-list cs-set"></div>');
window.otOtSettings = () => window.otTools.page('OT settings', '<div class="cs-list cs-set"></div>');
