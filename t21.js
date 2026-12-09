/* Control & Safety Toolkit — personal assistant.
   - Understands short English / Malayalam notes: "leaving early at 2:30, doctor", "remind me at 5 to ...", "make an entry in my diary ...".
   - Every result is shown on a card first; nothing is saved until you press Save.
   - Privacy: a note containing a tag number, the company name or a long detailed text is dropped (nothing saved, nothing sent to any AI).
   - Optional AI service (free Groq by default): its key is stored encrypted on the phone and never reaches this page. Only the voice / a masked sentence is sent. */
(() => {
const T = window.otTools, X = window.otT3; if (!T || !X) return;
const h = T.h, $q = (s, r = document) => r.querySelector(s), AN = window.Android || null;
const O = () => window.OT || {}, S = () => O().S || {}, K = () => X.K();
const en = () => S().lang !== 'ml';
const pad = n => String(n).padStart(2, '0'), dk = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const toast = m => { try { O().toast(m) } catch (e) {} }, save = () => { try { O().saveLocal() } catch (e) {} };
try {

/* ================= privacy screen ================= */
const HASHES = ['1f145b46587bcf8798c697fc1555535dee67b6d51e99eaf910c4e59357376abd'];
const sha = async t => { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('') };
const TAGRE = /\b[A-Za-z]{2,5}[-_]?\d{2,5}[A-Za-z]?\b|\b[A-Z]{2,5} \d{2,5}\b/g;
async function screen(text) {
  const issues = []; const words = text.toLowerCase().replace(/[^a-z]/g, ' ').split(/\s+/).filter(w => w.length >= 5), seen = new Set();
  outer: for (const w of words) for (let i = 0; i + 5 <= w.length; i++) { const s = w.slice(i, i + 5); if (seen.has(s)) continue; seen.add(s); if (HASHES.includes(await sha(s))) { issues.push('company name'); break outer } }
  const letters = text.toLowerCase().replace(/[^a-z]/g, ''); if (!issues.length) for (let i = 0; i + 5 <= letters.length && i < 400; i++) if (HASHES.includes(await sha(letters.slice(i, i + 5)))) { issues.push('company name'); break }
  const tags = (text.match(TAGRE) || []).filter(x => !/^(am|pm|at|in|on|to|by)[-_ ]?\d/i.test(x));
  if (tags.length) issues.push('tag number');
  if (text.trim().split(/\s+/).length > 35) issues.push('too much detail');
  return issues;
}
const mask = t => t.replace(/\d{4,}/g, '#').replace(TAGRE, m => /^(am|pm|at|in|on|to|by)[-_ ]?\d/i.test(m) ? m : '#');

/* ================= parser (works offline) ================= */
const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'], MLD = ['ഞായർ', 'തിങ്കൾ', 'ചൊവ്വ', 'ബുധൻ', 'വ്യാഴം', 'വെള്ളി', 'ശനി'];
const RE_PERM = /(leav(e|ing)\s+(office\s+|work\s+|plant\s+)?(early|at)|left\s+early|going\s+(home\s+)?early|early\s+(exit|leave|going)|short\s*leave|half[\s-]?day|permission|exit\s+early|നേരത്തെ\s*(പോ|ഇറങ്ങ|വിട)|പെർമിഷൻ|പെർമിഷന്)/i;
const RE_REM = /(remind|reminder|alarm|wake me|alert me|ഓർമ്മിപ്പിക്ക|ഓർമ്മപ്പെടുത്ത|അലാറം|അലാം)/i;
function parseWhen(raw, base = new Date()) {
  const s = ' ' + raw.toLowerCase().replace(/[,;]/g, ' ') + ' ', now = new Date(base), out = {date: dk(now), time: null, rel: null};
  const evening = /(evening|afternoon|\dp\.?m\b|\d\s+p\.?m\b|night|വൈകുന്നേരം|വൈകിട്ട്|ഉച്ച|രാത്രി)/.test(s), morning = /(morning|\d\s*a\.?m\b|രാവിലെ)/.test(s);
  const d = new Date(now);
  if (/(day after tomorrow|മറ്റന്നാൾ)/.test(s)) d.setDate(d.getDate() + 2); else if (/(tomorrow|നാളെ)/.test(s)) d.setDate(d.getDate() + 1); else if (/(yesterday|ഇന്നലെ)/.test(s)) d.setDate(d.getDate() - 1);
  else { let wd = -1; DAYS.forEach((n, i) => { if (s.includes(n)) wd = i }); MLD.forEach((n, i) => { if (s.includes(n)) wd = i }); if (wd >= 0) { let n = (wd - now.getDay() + 7) % 7; d.setDate(d.getDate() + n) } }
  out.date = dk(d);
  let m = s.match(/\bin\s+(\d{1,3}|an?|half an?)\s*(minutes?|mins?|hours?|hrs?)\b/);
  if (m) { const n = /half/.test(m[1]) ? .5 : /^an?$/.test(m[1]) ? 1 : +m[1]; out.rel = n * (/^h/.test(m[2]) ? 3600000 : 60000); const t = new Date(now.getTime() + out.rel); out.date = dk(t); out.time = pad(t.getHours()) + ':' + pad(t.getMinutes()); return out }
  m = s.match(/(\d{1,2})\s*[:.]\s*(\d{2})\s*(am|pm|a\.m|p\.m)?/) || s.match(/(\d{1,2})\s*()(am|pm|a\.m|p\.m)\b/) || s.match(/\b(?:at|by|around|@)\s*(\d{1,2})()()\b/) || s.match(/(\d{1,2})\s*()()\s*(?:മണിക്ക്|മണി|ന്\b|നു\b)/) || s.match(/\b(\d{1,2})()()\s*o'?clock/);
  if (m) {
    let H = +m[1], M = m[2] ? +m[2] : 0; const ap = (m[3] || '').replace(/\./g, '');
    if (H <= 24 && M < 60) {
      if (ap === 'pm' && H < 12) H += 12; else if (ap === 'am' && H === 12) H = 0;
      else if (!ap) { if (evening && H < 12) H += 12; else if (!morning && H >= 1 && H <= 6) H += 12 }
      out.time = pad(H % 24) + ':' + pad(M);
    }
  }
  return out;
}
const cut = (t, res) => res.reduce((a, r) => a.replace(r, ' '), t).replace(/\s+/g, ' ').trim().replace(/^[\s.,:;-]+|[\s.,:;-]+$/g, '').replace(/^(to|about|that|a|an|the)\s+(?=\w)/i, m => /^(a|an|the)\s/i.test(m) ? '' : '');
function reasonOf(raw0) {
  const raw = raw0.replace(/[,.]?\s*(?:so\s+)?(?:it|that)\s+(?:was|is)\s+(?:a\s+)?permission\.?$/i, '').replace(/[,.]?\s*(?:this\s+is\s+)?(?:a\s+)?permission\.?$/i, '');
  let m = raw.match(/\b(?:because(?: of)?|reason(?: is| was)?|due to|for|as I have|as I need|to (?:go|attend|visit|see|take|pick|meet))\s+(.+)$/i); if (m) return cut(m[0].replace(/^(because(?: of)?|reason(?: is| was)?|due to|for)\s+/i, ''), [/\b(?:today|tomorrow|at \d.*)$/i]);
  m = raw.match(/(?:ആവശ്യത്തിന്|കാരണം|അത്യാവശ്യം)\s*(.*)$/); if (m && m[1]) return m[1].trim();
  m = raw.match(/\b(doctor|hospital|appointment|bank|school|family|personal|medical|clinic|dentist|wedding|funeral|visa|passport|emergency|marriage)\b[^,.]*/i); return m ? m[0].trim() : '';
}
const TIMEBITS = [/\b(?:at|by|around|@)\s*\d{1,2}(?:\s*[:.]\s*\d{2})?\s*(?:am|pm|a\.m|p\.m)?/gi, /\d{1,2}\s*[:.]\s*\d{2}\s*(?:am|pm)?/gi, /\bin\s+(?:\d{1,3}|an?|half an?)\s*(?:minutes?|mins?|hours?|hrs?)\b/gi, /\b\d{1,2}\s*(?:am|pm)\b/gi, /\b(?:today|tomorrow|yesterday|day after tomorrow)\b/gi, /\d{1,2}\s*(?:മണിക്ക്|മണി)/g, /(നാളെ|ഇന്ന്|ഇന്നലെ|മറ്റന്നാൾ)/g];
function parse(raw) {
  const w = parseWhen(raw), low = raw.toLowerCase();
  if (RE_PERM.test(raw)) return {intent: 'permission', date: w.date, time: w.time, why: reasonOf(raw)};
  if (RE_REM.test(raw)) {
    let txt = raw.match(/\bremind(?:er)?(?:\s+me)?(?:\s+(?:at|in|by)\s+[^,]*?)?\s+(?:to|about|that)\s+(.+)$/i); txt = txt ? txt[1] : raw.replace(/^.*?\b(?:alarm|reminder|remind me|wake me|alert me)\b(?:\s+for me)?/i, '');
    txt = cut(txt, TIMEBITS.concat([/\b(?:just|please|make|set|an?|for me|me|by this time|this time)\b/gi, /(ഓർമ്മിപ്പിക്ക(ണം)?|ഓർമ്മപ്പെടുത്ത(ണം)?|അലാറം|അലാം|വെക്ക്|വെക്കണം)/g]));
    return {intent: 'reminder', date: w.date, time: w.time, text: txt || ''};
  }
  if (/(diary|make an entry|add an entry|note that|note down|ഡയറി|കുറിച്ചു|കുറിപ്പ്)/i.test(raw)) {
    return {intent: 'diary', text: cut(raw.replace(/^.*?(?:in my diary|to my diary|diary)\s*(?:that|:|-)?\s*/i, ''), [/\b(?:make|add)\s+an?\s+entry\b/gi]) || raw};
  }
  return null;
}
/* sync check: is this sentence one of mine? */
const looksMine = raw => RE_PERM.test(raw) || RE_REM.test(raw) || /(make an entry in my diary|entry in my diary|add to my diary)/i.test(raw);

/* ================= optional AI (key lives on the phone only) ================= */
const aiCfg = () => { try { return JSON.parse(AN && AN.aiGet ? AN.aiGet() : '{}') } catch (e) { return {} } };
const aiReady = () => { const c = aiCfg(); return !!c.hasKey };
const pending = {};
window.otAiRes = r => { const p = pending[r.id]; if (p) { delete pending[r.id]; p(r) } };
const aiChat = (system, user) => new Promise(res => { const id = 'a' + Date.now() + Math.random().toString(36).slice(2, 6); pending[id] = res; setTimeout(() => { if (pending[id]) { delete pending[id]; res({ok: false, text: 'AI timed out'}) } }, 30000); try { AN.aiChat(id, system, user) } catch (e) { delete pending[id]; res({ok: false, text: e.message}) } });
async function aiParse(raw) {
  const n = new Date(), sys = `You turn a short note (English or Malayalam) into JSON. Reply with JSON only: {"intent":"permission"|"reminder"|"diary"|"other","date":"YYYY-MM-DD"|null,"time":"HH:MM"|null}. "permission" = the person is leaving work early or took permission. "reminder" = remind / alarm at a time. "diary" = write a note. Anything else (open a page, run a procedure, ask a question) = "other". Today is ${dk(n)} (${DAYS[n.getDay()]}); now ${pad(n.getHours())}:${pad(n.getMinutes())}. Times without am/pm: 1-6 mean afternoon.`;
  const r = await aiChat(sys, mask(raw)); if (!r.ok) return {err: r.text};
  try { const j = JSON.parse(r.text.replace(/^[^{]*|[^}]*$/g, '')); return ['permission', 'reminder', 'diary', 'other'].includes(j.intent) ? j : {err: 'AI answer not understood'} } catch (e) { return {err: 'AI answer not understood'} }
}

/* ================= saved data ================= */
const perms = () => (S().perm = S().perm || {});
function addPermission(date, out, why, back) {
  perms()[date] = {out, why: why || '', at: Date.now()}; if (back) perms()[date].back = back; save();
  try { X.addDiary((en() ? 'Permission — left early at ' : 'പെർമിഷൻ — നേരത്തെ പോയി ') + out + (why ? (en() ? ' — reason: ' : ' — കാരണം: ') + why : ''), {perm: date}) } catch (e) {}
  try { O().renderAll() } catch (e) { try { O().renderCal() } catch (x) {} }
}
async function addReminder(ts, text) {
  const e = await X.addDiary(text || (en() ? 'Reminder' : 'ഓർമ്മപ്പെടുത്തൽ'), {task: true, rem: ts, due: null}); try { X.planReminders() } catch (x) {} return e;
}
window.otPermTag = k => { const p = (S().perm || {})[k]; return p ? `<em class="pmk">Perm ${h(p.out)}${p.back ? '–' + h(p.back) : ''}</em>` : '' };
window.otPermCard = (d, heard, why, time, back) => permCard(d, null, heard, why, time, back);
window.otPermPick = k => { const p = (S().perm || {})[k]; if (p) permCard(k, p) };

/* ================= confirm card ================= */
let card = null;
const css = document.createElement('style');
css.textContent = `#asLive{position:fixed;left:50%;top:max(76px,calc(var(--sat,0px) + 56px));transform:translateX(-50%);max-width:92vw;z-index:9000;background:#1b2530;color:#fff;border:1px solid #ff4fd8;border-radius:16px;padding:8px 14px;font:600 14px system-ui;box-shadow:0 4px 18px rgba(0,0,0,.5);display:none;text-align:center}
#asLive.on{display:block}#asLive i{display:inline-block;width:10px;height:10px;border-radius:50%;background:#ff4fd8;margin-right:8px;animation:asb 1s infinite}#asLive.ok{border-color:#47d17a}#asLive.ok i{background:#47d17a;animation:none}#asLive.bad{border-color:#ff7a59}#asLive.bad i{background:#ff7a59;animation:none}@keyframes asb{50%{opacity:.25}}
.tfab.on{background:#ff4fd8!important;color:#fff!important;box-shadow:0 0 0 7px rgba(255,79,216,.35)!important;animation:asb 1.2s infinite}
#asCard{position:fixed;inset:0;z-index:9100;background:rgba(0,0,0,.55);display:flex;align-items:flex-start;justify-content:center;padding-top:max(70px,calc(var(--sat,0px) + 50px))}
#asCard .b{width:calc(100% - 16px);max-width:520px;background:#1d2125;color:#e6e8ea;border-radius:18px;padding:16px 16px 18px;font:14px system-ui;max-height:calc(var(--asvh,100vh) - 86px);overflow:auto;-webkit-overflow-scrolling:touch}
#asCard h3{margin:0 0 4px;font-size:17px}#asCard .heard{font-size:12px;color:#9aa4ae;margin-bottom:10px}#asCard label{display:block;font-size:12px;color:#9aa4ae;margin:8px 0 3px}
#asCard input,#asCard select{width:100%;box-sizing:border-box;background:#2a2f34;color:#fff;border:1px solid #444c54;border-radius:10px;padding:10px;font:15px system-ui;min-height:0;height:auto}
#asCard .row{display:flex;gap:8px}#asCard .row>*{flex:1}#asCard .acts{display:flex;gap:10px;margin-top:14px}#asCard button{flex:1;border:0;border-radius:12px;padding:12px;font:600 15px system-ui;min-height:0;height:auto}#asCard .pri{background:#c9973b;color:#1b1b1b}#asCard .gh{background:#2f353b;color:#e6e8ea}#asCard .dg{background:#5a2a2a;color:#fff}
.pmk{display:block;font-style:normal;font-size:9px;line-height:1;color:#ffb347;margin-top:1px}#grid button.pm{box-shadow:inset 0 -3px 0 #ffb347}#permBtn{margin:6px 0;padding:6px 12px;border-radius:999px;border:1px solid #444c54;background:#2a2f34;color:#ffb347;font:600 13px system-ui;min-height:0;height:auto}`;
document.head.appendChild(css);
const live = document.createElement('div'); live.id = 'asLive'; document.body.appendChild(live);
let liveT = 0; const liveSay = (txt, cls, ms) => { clearTimeout(liveT); live.className = 'on ' + (cls || ''); live.innerHTML = (cls ? '' : '<i></i>') + h(txt); if (ms) liveT = setTimeout(() => { live.className = '' }, ms) };
const closeCard = () => { card && card.remove(); card = null }; window.otCardOpen = () => !!card; window.otCardClose = () => { if (!card) return false; closeCard(); return true };
const vv = window.visualViewport; const setVh = () => document.documentElement.style.setProperty('--asvh', (vv ? vv.height : innerHeight) + 'px'); setVh(); vv && vv.addEventListener('resize', setVh);
function openCard(title, heard, body, onSave, extra) {
  closeCard(); card = document.createElement('div'); card.id = 'asCard';
  card.innerHTML = `<div class="b"><h3>${h(title)}</h3>${heard ? `<div class="heard">${en() ? 'Heard' : 'കേട്ടത്'}: “${h(heard)}”</div>` : ''}${body}<div class="acts">${extra || ''}<button class="gh" id="asNo">${en() ? 'Cancel' : 'വേണ്ട'}</button><button class="pri" id="asYes">${en() ? 'Save' : 'സേവ് ചെയ്യുക'}</button></div></div>`;
  document.body.appendChild(card);
  $q('#asNo', card).onclick = closeCard;   /* no tap-outside-to-close: the keyboard used to make taps land outside and wipe the card */
  card.addEventListener('focusin', e => { setTimeout(() => { try { e.target.scrollIntoView({block: 'center', behavior: 'smooth'}) } catch (x) {} }, 250) });
  $q('#asYes', card).onclick = () => { if (onSave(card) !== false) closeCard() };
  return card;
}
const val = id => ($q('#' + id, card) || {}).value;
window.otCardUi = {open: (...a) => openCard(...a), val: id => val(id), close: () => closeCard()};
const TOD = () => pad(new Date().getHours()) + ':' + pad(new Date().getMinutes());
function permCard(date, existing, heard, why, time, back) {
  const p = existing || {};
  openCard(existing ? 'Permission — ' + date : 'Save permission?', heard,
    `<div class="row"><div><label>Date</label><input type="date" id="asD" value="${date}"></div><div><label>Left / leaving at</label><input type="time" id="asT" value="${p.out || time || (existing ? '' : TOD())}"></div></div>
     <label>${en() ? 'Back at (leave empty if not returning)' : 'തിരിച്ചെത്തിയത് (വന്നില്ലെങ്കിൽ ഒഴിവാക്കുക)'}</label><input type="time" id="asB" value="${p.back || back || ''}">
     <label>Reason</label><input id="asW" value="${h(p.why !== undefined ? p.why : why || '')}" placeholder="doctor, family, bank …">
     <p class="heard" style="margin-top:8px">${en() ? 'Shown on the calendar. On a shutdown day (12 h duty) the permission hours are taken off that day’s OT, until the return time or 18:00. On a normal day OT is not reduced; only a note is added to the reports.' : 'കലണ്ടറിൽ കാണിക്കും. ഷട്ട്ഡൗൺ ദിവസം (12 മണിക്കൂർ) പെർമിഷൻ മണിക്കൂർ OT-യിൽ നിന്ന് കുറയും (തിരിച്ചെത്തിയ സമയം വരെ, ഇല്ലെങ്കിൽ 18:00 വരെ). സാധാരണ ദിവസം കുറയ്ക്കില്ല, റിപ്പോർട്ടിൽ കുറിപ്പ് മാത്രം.'}</p>`,
    c => { const d = val('asD'), t = val('asT'); if (!d || !t) { toast(en() ? 'Choose date and time' : 'തീയതിയും സമയവും തിരഞ്ഞെടുക്കുക'); return false } if (existing && d !== date) delete perms()[date]; const bk = val('asB'); if (bk && bk <= t) { toast(en() ? 'Return time must be after the leaving time' : 'തിരിച്ചെത്തിയ സമയം പോയതിന് ശേഷമാകണം'); return false } addPermission(d, t, val('asW').trim(), bk); toast(en() ? 'Permission saved on the calendar' : 'പെർമിഷൻ കലണ്ടറിൽ സേവ് ചെയ്തു') },
    existing ? `<button class="dg" id="asDel">${en() ? 'Remove' : 'നീക്കുക'}</button>` : '');
  const d = $q('#asDel', card); if (d) d.onclick = () => { delete perms()[date]; save(); try { O().renderAll() } catch (e) {} closeCard() };
}
function remCard(P, heard) {
  const dt = new Date(P.date + 'T' + (P.time || '09:00')); const when = pad(dt.getHours()) + ':' + pad(dt.getMinutes());
  openCard('Save reminder?', heard,
    `<label>Remind me about</label><input id="asX" value="${h(P.text || '')}" placeholder="what to remember">
     <div class="row"><div><label>Date</label><input type="date" id="asD" value="${P.date}"></div><div><label>Time</label><input type="time" id="asT" value="${when}"></div></div>
     <p class="heard" style="margin-top:8px">${en() ? 'Work hours 06:30–14:30: vibrates only, no sound. Other times: normal alarm.' : 'ഡ്യൂട്ടി സമയത്ത് (06:30–14:30) വൈബ്രേറ്റ് മാത്രം, ശബ്ദമില്ല. അല്ലെങ്കിൽ സാധാരണ അലാറം.'}</p>`,
    async c => { const d = val('asD'), t = val('asT'); const ts = new Date(d + 'T' + t).getTime(); if (!d || !t || isNaN(ts)) { toast('Choose date and time'); return false } if (ts < Date.now() + 20000) { toast(en() ? 'That time has already passed' : 'ആ സമയം കഴിഞ്ഞു'); return false }
      await addReminder(ts, val('asX').trim()); toast((en() ? 'Reminder set for ' : 'ഓർമ്മപ്പെടുത്തൽ: ') + new Date(ts).toLocaleString('en-GB', {weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'})) });
}
function diaryCard(P, heard) {
  openCard('Save diary note?', heard, `<label>Note</label><input id="asX" value="${h(P.text || '')}">`, async c => { const t = val('asX').trim(); if (!t) return false; await X.addDiary(t); toast(en() ? 'Saved in diary' : 'ഡയറിയിൽ സേവ് ചെയ്തു') });
}

/* ================= the assistant ================= */
async function assist(raw) {
  raw = raw.trim(); const bad = await screen(raw);
  if (bad.length) { liveSay((en() ? 'Not saved: ' : 'സേവ് ചെയ്തില്ല: ') + bad.join(', ') + (en() ? ' — nothing was stored or sent' : ' — ഒന്നും സൂക്ഷിക്കുകയോ അയക്കുകയോ ചെയ്തില്ല'), 'bad', 6000); return }
  let P = parse(raw), note = '';
  if (aiReady()) {
    liveSay(en() ? 'Understanding…' : 'മനസ്സിലാക്കുന്നു…');
    const a = await aiParse(raw);
    if (a.err) note = a.err;
    else if (a.intent === 'other') { liveSay('', '', 1); window.__noAssist = 1; try { window.otHolmesHandle(raw) } finally { window.__noAssist = 0 } return }
    else if (a.intent !== 'other') { const w = parseWhen(raw); P = P && P.intent === a.intent ? P : Object.assign(parse(a.intent === 'permission' ? 'leaving early ' + raw : a.intent === 'reminder' ? 'remind me ' + raw : 'diary ' + raw) || {}, {intent: a.intent}); P.date = a.date || P.date || w.date; P.time = a.time || P.time || w.time }
  }
  if (!P) { window.__noAssist = 1; try { window.otHolmesHandle(raw) } finally { window.__noAssist = 0 } return }
  liveSay('', '', 1); if (note) toast(note + (en() ? ' — used the phone parser' : ''));
  if (P.intent === 'permission') permCard(P.date, null, raw, P.why, P.time);
  else if (P.intent === 'reminder') { if (!P.time) { P.time = '09:00'; toast(en() ? 'No time heard — check the time' : 'സമയം കേട്ടില്ല — സമയം നോക്കുക') } if (new Date(P.date + 'T' + P.time) < new Date() && P.date === dk(new Date())) { const d = new Date(); d.setDate(d.getDate() + 1); P.date = dk(d) } remCard(P, raw) }
  else diaryCard(P, raw);
}
window.otAssist = raw => { if (window.__noAssist) return false; const mine = looksMine(raw); if (!mine && !(aiReady() && raw.trim().split(/\s+/).length >= 5)) return false; assist(raw).catch(e => liveSay('Assistant error: ' + (e && e.message || e), 'bad', 8000)); return true };
window.otLooksMine = looksMine; window.otAssistParse = parse; window.otAssistScreen = screen;

/* ================= permissions on the calendar ================= */
function permList() {
  const all = Object.entries(perms()).sort((a, b) => b[0].localeCompare(a[0])), mo = {};
  all.forEach(([d, p]) => { const k = d.slice(0, 7); (mo[k] = mo[k] || []).push([d, p]) });
  const html = all.length ? Object.entries(mo).map(([k, l]) => `<h4 style="margin:12px 0 4px">${new Date(k + '-01T12:00').toLocaleDateString('en-GB', {month: 'long', year: 'numeric'})} — ${l.length}</h4>` + l.map(([d, p]) => `<div class="tcard" data-pd="${d}" style="cursor:pointer"><b>${new Date(d + 'T12:00').toLocaleDateString('en-GB', {weekday: 'short', day: 'numeric', month: 'short'})}</b> · left ${h(p.out)}<br><span class="tsmall">${h(p.why || (en() ? 'no reason noted' : 'കാരണം രേഖപ്പെടുത്തിയില്ല'))}</span></div>`).join('')).join('') : `<p class="tsmall">${en() ? 'No permissions yet. Say “I am leaving early at 2:30, doctor” to the mic, or add one here.' : 'ഇതുവരെ പെർമിഷൻ ഇല്ല.'}</p>`;
  const p = T.page(en() ? 'Permissions' : 'പെർമിഷനുകൾ', `<button class="tbtn" id="pmAdd" style="width:100%;margin-bottom:8px">+ ${en() ? 'Add permission' : 'പെർമിഷൻ ചേർക്കുക'}</button>${html}`);
  const add = p.querySelector('#pmAdd'); if (add) add.onclick = () => permCard(dk(new Date()), null, '');
  p.addEventListener('click', e => { const c = e.target.closest('[data-pd]'); if (c) permCard(c.dataset.pd, perms()[c.dataset.pd]) });
}
window.otPermList = permList;
const injectBtn = () => { const g = document.getElementById('grid'); if (!g || document.getElementById('permBtn')) return; const b = document.createElement('button'); b.id = 'permBtn'; b.textContent = 'Permissions'; b.onclick = permList; g.parentNode.insertBefore(b, g); };
injectBtn(); setTimeout(injectBtn, 1500);

/* ================= mic feedback: live typing pill ================= */
let cloudOn = false;
const prevVoice = window.otVoice;
window.otVoice = ev => {
  if (ev && ev.type === 'ready') liveSay(en() ? 'Listening… speak now' : 'കേൾക്കുന്നു… പറയൂ');
  else if (ev && (ev.type === 'partial' || ev.type === 'final') && ev.text) {
    if (cloudOn) { screen(ev.text).then(b => { if (b.length) { try { AN.cloudStop() } catch (e) {} cloudOn = false; try { T.voiceStop() } catch (e) {} liveSay((en() ? 'Stopped: ' : 'നിർത്തി: ') + b.join(', ') + (en() ? ' — nothing saved' : ' — ഒന്നും സേവ് ചെയ്തില്ല'), 'bad', 6000) } else { liveSay('“' + ev.text + '”', ev.type === 'final' ? 'ok' : ''); prevVoice && prevVoice(ev) } }); return }
    liveSay('“' + ev.text + '”', ev.type === 'final' ? 'ok' : '');
  } else if (ev && ev.type === 'error') { liveSay(ev.text, 'bad', 5000); if (cloudOn && /key|limit|service|internet|microphone/i.test(ev.text)) { cloudOn = false } }
  prevVoice && prevVoice(ev);
};
document.addEventListener('click', e => { if (e.target.closest('#hCore,#tMic')) { setTimeout(() => { if (T.isVoiceOn()) liveSay(en() ? 'Listening… speak now' : 'കേൾക്കുന്നു… പറയൂ') }, 120) } }, true);
let wasOn = false; setInterval(() => { const on = !!T.isVoiceOn(); if (wasOn && !on) { cloudOn = false; if (!live.classList.contains('ok') && !live.classList.contains('bad')) liveSay(en() ? 'Stopped' : 'നിർത്തി', 'ok', 1200); else { clearTimeout(liveT); liveT = setTimeout(() => { live.className = '' }, 9000) } } wasOn = on }, 400);
window.otCloudOn = () => { const c = aiCfg(); return !!(c.hasKey && c.sttOn && c.kind !== 'anthropic') && (cloudOn = true) };

/* ================= settings card ================= */
const PRE = {groq: {kind: 'openai', url: 'https://api.groq.com/openai/v1', llm: 'openai/gpt-oss-20b', stt: 'whisper-large-v3-turbo'}, claude: {kind: 'anthropic', url: 'https://api.anthropic.com/v1', llm: 'claude-haiku-4-5', stt: ''}, other: {kind: 'openai', url: '', llm: '', stt: ''}};
const provOf = c => c.kind === 'anthropic' ? 'claude' : (!c.url || /groq\.com/.test(c.url)) ? 'groq' : 'other';
const addAi = () => { const pg = [...document.querySelectorAll('body > .tpage')].pop(); if (!pg || pg._title !== 'Settings' || pg.querySelector('#stAi')) return; const list = pg.querySelector('.cs-list'); if (!list) return;
  const c = aiCfg(), pv = provOf(c), d = PRE[pv];
  list.insertAdjacentHTML('beforeend', `<h4>Assistant (AI service)</h4><div class="tcard" id="stAi"><div class="tsmall" style="margin-bottom:8px">Optional. Free Groq key: console.groq.com. The key is stored encrypted on this phone only. Without a key the phone's own parser is used. Do not speak tag numbers or company names — such notes are dropped.</div>
   <label class="tsmall">Provider<select class="tin" id="aiP"><option value="groq" ${pv === 'groq' ? 'selected' : ''}>Groq (free)</option><option value="claude" ${pv === 'claude' ? 'selected' : ''}>Claude (Anthropic, paid key)</option><option value="other" ${pv === 'other' ? 'selected' : ''}>Other (OpenAI-compatible)</option></select></label>
   <label class="tsmall">Address (base URL)<input class="tin" id="aiU" value="${h(c.url || d.url)}"></label>
   <label class="tsmall">API key ${c.hasKey ? '<b style="color:#47d17a">· saved ✓</b>' : ''}<input class="tin" id="aiK" type="password" autocomplete="off" placeholder="${c.hasKey ? 'saved — paste to replace' : 'paste key'}"></label>
   <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><label class="tsmall">Text model<select class="tin" id="aiM"><option>${h(c.llm || d.llm)}</option></select></label><label class="tsmall">Speech model<select class="tin" id="aiS"><option>${h(c.stt || d.stt)}</option></select></label></div>
   <label class="tsmall" style="display:flex;gap:8px;align-items:center;margin-top:8px"><input type="checkbox" id="aiC" ${c.sttOn ? 'checked' : ''}>Cloud speech: live typing, English + Malayalam auto (sends your voice to the service)</label>
   <div style="display:flex;gap:8px;margin-top:10px"><button class="tbtn" id="aiSv">Save</button><button class="tbtn" id="aiTs">Test</button><button class="tbtn" id="aiRm">Remove key</button></div><button class="tbtn" id="aiLm" style="margin-top:8px;width:100%">Load my models</button><div class="tsmall" id="aiMsg" style="margin-top:6px"></div></div>`);
  const q = s => pg.querySelector(s), msg = m => { q('#aiMsg').textContent = m };
  const fill = (sel, ids, cur, pref) => { const l = ids.slice(); if (cur && !l.includes(cur)) l.unshift(cur); sel.innerHTML = l.map(i => `<option ${i === cur ? 'selected' : ''}>${h(i)}</option>`).join('') || '<option></option>' };
  const loadModels = async (silent) => { if (!aiCfg().hasKey) { if (!silent) msg('Save the key first'); return } if (!silent) msg('Loading models…'); const r = await new Promise(res => { const id = 'm' + Date.now(); pending[id] = res; setTimeout(() => { if (pending[id]) { delete pending[id]; res({ok: false, text: 'timed out'}) } }, 20000); try { AN.aiModels(id) } catch (e) { delete pending[id]; res({ok: false, text: 'Only works in the app'}) } }); if (!r.ok) { if (!silent) msg(r.text); return }
    let ids = []; try { ids = JSON.parse(r.text) } catch (e) {} const stt = ids.filter(i => /whisper/i.test(i)), txt = ids.filter(i => !/whisper|orpheus|guard|tts|embed/i.test(i)); const cm = q('#aiM').value, cs = q('#aiS').value; fill(q('#aiM'), txt, txt.includes(cm) ? cm : (txt.find(i => /gpt-oss-20b/.test(i)) || txt[0] || cm)); fill(q('#aiS'), stt, stt.includes(cs) ? cs : (stt.find(i => /turbo/.test(i)) || stt[0] || cs)); try { AN.aiSet(JSON.stringify(collect())) } catch (e) {} msg(txt.length + ' text and ' + stt.length + ' speech models found — choice saved. Press Test.'); if (!stt.length) msg(txt.length + ' text models found. No speech (Whisper) model for this key — Cloud speech will not work.') };
  q('#aiM').onchange = q('#aiS').onchange = () => { try { AN.aiSet(JSON.stringify(collect())); msg('Saved') } catch (e) {} };
  q('#aiLm').onclick = () => { try { AN.aiSet(JSON.stringify(collect())) } catch (e) {} loadModels(false) }; if (c.hasKey) loadModels(true);
  q('#aiP').onchange = e => { const x = PRE[e.target.value]; q('#aiU').value = x.url; fill(q('#aiM'), [], x.llm); fill(q('#aiS'), [], x.stt); if (e.target.value === 'claude') q('#aiC').checked = false };
  const collect = () => { const o = {kind: PRE[q('#aiP').value].kind, url: q('#aiU').value.trim(), llm: q('#aiM').value.trim(), stt: q('#aiS').value.trim(), sttOn: q('#aiC').checked && q('#aiP').value !== 'claude'}; const k = q('#aiK').value.trim(); if (k) o.key = k; return o };
  q('#aiSv').onclick = () => { try { AN.aiSet(JSON.stringify(collect())); q('#aiK').value = ''; msg('Saved' + (q('#aiP').value === 'claude' && q('#aiC').checked ? ' (Claude cannot transcribe speech — phone speech is used)' : '')) } catch (e) { msg('Only works in the app') } };
  q('#aiRm').onclick = () => { try { AN.aiSet(JSON.stringify({clearKey: true, sttOn: false})); msg('Key removed') } catch (e) { msg('Only works in the app') } };
  q('#aiTs').onclick = async () => { try { AN.aiSet(JSON.stringify(collect())) } catch (e) { msg('Only works in the app'); return } msg('Testing…'); const r = await aiChat('Reply with JSON only: {"ok":true}', 'ping'); msg(r.ok ? 'Working ✓' : r.text) };
};
new MutationObserver(addAi).observe(document.body, {childList: true});
} catch (err) { window.otErr && otErr('t21: ' + err.message) }
})();
