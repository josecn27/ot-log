/* OT Log — trial 3: language switch, read-aloud, memory diary + reminders, on-call assistant,
   case memory, guided procedures, document library. Everything stays encrypted on the phone. */
(() => {
const AN = window.Android || null;
const T = window.otTools; if (!T) return;
const {page, h, KB, saveKB, tg} = T;
const O = () => window.OT || {};
const S = () => O().S || {};
const $q = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const toast = (m) => { try { O().toast(m) } catch (e) {} };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const pad = n => String(n).padStart(2, '0');
const fmtT = ts => { const d = new Date(ts); return d.toLocaleDateString('en-GB', {day: 'numeric', month: 'short'}) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) };
const dayKey = ts => { const d = new Date(ts); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) };
const isML = t => /[ഀ-ൿ]/.test(t || '');
const K = () => { const k = KB(); k.diary = k.diary || []; k.cases = k.cases || []; k.procs = k.procs || {}; k.ctypes = k.ctypes || []; k.versions = k.versions || {}; return k };

/* ---------- language ---------- */
const STR = {
  tools: ['ടൂളുകൾ', 'Tools'], diary: ['ഓർമ്മ ഡയറി', 'Memory diary'], diaryS: ['പറയുന്നതെല്ലാം സമയത്തോടെ', 'Everything you say, with time'],
  oncall: ['പുതിയ കോൾ (On-call)', 'New call (On-call)'], oncallS: ['കോൾ മുതൽ റിപ്പോർട്ട് വരെ', 'From call to report'],
  procs: ['ഗൈഡഡ് പ്രൊസീജർ', 'Guided procedures'], procsS: ['SM / Bently റീസെറ്റ്, ഫോഴ്സ്…', 'SM / Bently reset, force…'],
  cases: ['പഴയ കേസുകൾ', 'Past cases'], casesS: ['മുമ്പ് ചെയ്തതും പരിഹാരങ്ങളും', 'What you did before'],
  docs: ['മാനുവലുകൾ (PDF)', 'Manuals (PDF)'], docsS: ['ഡൗൺലോഡ്, ഓഫ്‌ലൈൻ, പേജ്', 'Download, offline, pages'],
  voice: ['വോയ്സ് OT എൻട്രി', 'Voice OT entry'], voiceS: ['OT പറഞ്ഞാൽ മതി', 'Say your OT'],
  ask: ['Claude-നോട് ചോദിക്കുക', 'Ask Claude'], askS: ['ഡീപ്പ് റിസർച്ച്', 'Deep research'],
  logic: ['ലോജിക് സ്റ്റുഡിയോ', 'Logic studio'], logicS: ['നിയോൺ ലോജിക്', 'Neon logic flow'],
  hb: ['ഹാൻഡ്ബുക്ക്', 'Handbook'], hbS: ['ബ്ലോക്കുകൾ, സിസ്റ്റങ്ങൾ', 'Blocks, systems'],
  tags: ['ടാഗ് ഡീകോഡർ', 'Tag decoder'], tagsS: ['XV, PSHH, XZSO…', 'XV, PSHH, XZSO…'],
  plant: ['പ്ലാന്റ് സഹായി', 'Plant helper'], plantS: ['Ammonia · Urea · Melamine', 'Ammonia · Urea · Melamine'],
  chk: ['ചെക്ക്‌ലിസ്റ്റുകൾ', 'Checklists'], chkS: ['JSA / MOS', 'JSA / MOS'],
  notes: ['പാഠങ്ങൾ', 'My lessons'], notesS: ['സേവ് ചെയ്ത മറുപടികൾ', 'Saved answers'],
  test: ['ടെസ്റ്റ് മോഡ്', 'Test mode'], testS: ['എല്ലാം പരിശോധിക്കുക', 'Check every feature'],
  set: ['സെറ്റിംഗ്സ്', 'Settings'], setS: ['ഭാഷ, വായന, വേർഷനുകൾ', 'Language, reading, versions'],
  read: ['വായിക്കുക', 'Read'], stop: ['നിർത്തുക', 'Stop'], save: ['സേവ്', 'Save'], next: ['അടുത്തത്', 'Next'],
  cantfind: ['കണ്ടില്ല / എവിടെ?', "Can't find it"], edit: ['തിരുത്തുക', 'Edit'], done: ['ചെയ്തു', 'Done'],
  foot: ['എല്ലാം ഫോണിൽ മാത്രം, എൻക്രിപ്റ്റ് ചെയ്ത്. പെർമിറ്റ്, JSA / MOS, ഓപ്പറേറ്റർ, സീനിയർ — ഇവരാണ് അവസാന വാക്ക്.', 'Everything stays encrypted on this phone. Permit, JSA / MOS, operator and seniors always come first.']
};
const L = k => (STR[k] || [k, k])[S().lang !== 'ml' ? 1 : 0];

/* ---------- read aloud ---------- */
const DEFABBR = 'ഉദാ=ഉദാഹരണം\nJSA=ജെ എസ് എ, ജോബ് സേഫ്റ്റി അനാലിസിസ്\nMOS=മെയിന്റനൻസ് ഓവർറൈഡ് സ്വിച്ച്\nPTW=പെർമിറ്റ് ടു വർക്ക്\nSM=സേഫ്റ്റി മാനേജർ\nPO=പി ഓ\ne.g.=for example\ni.e.=that is\nFSC=എഫ് എസ് സി\nSIS=എസ് ഐ എസ്\nDCS=ഡി സി എസ്\nCCS=സി സി എസ്\nESD=ഇ എസ് ഡി\nFLD=എഫ് എൽ ഡി\nSOE=എസ് ഓ ഇ\nOSPS=ഓ എസ് പി എസ്\nASV=എ എസ് വി\nSOV=എസ് ഓ വി\nMCC=എം സി സി\nQPP=ക്യു പി പി\nTMR=ടി എം ആർ';
function expand(t) {
  const lines = (S().abbr || DEFABBR).split('\n').map(l => l.split('=')).filter(x => x.length >= 2);
  lines.forEach(([a, ...b]) => { a = a.trim(); if (!a) return; const v = b.join('=').trim(); const re = new RegExp('(^|[^\\wഀ-ൿ])' + a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ':?(?=$|[^\\wഀ-ൿ])', 'g'); t = t.replace(re, '$1' + v) });
  return t.replace(/[•→⚠✓✗#*_]/g, ' ');
}
let speaking = false;
function speak(t) { return (window.otSpeakG || rawSpeak3)(t) }
function rawSpeak3(text) {
  text = expand(String(text || '')).trim(); if (!text) return;
  const lang = isML(text) ? 'ml' : 'en';
  speaking = true; stopBtn(true);
  if (AN && AN.speak) { const r = AN.speak(text, lang); if (r === 'missing-ml') { speaking = false; stopBtn(false); if (confirm('Malayalam voice is not installed on this phone. Open text-to-speech settings to install "Malayalam" in Google Speech?')) AN.ttsSettings() } return }
  try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = lang === 'ml' ? 'ml-IN' : 'en-IN'; u.rate = .95; u.onend = () => window.otSpeakDone('done'); speechSynthesis.speak(u) } catch (e) { toast('Reading is not available here') }
}
function stopSpeak() { speaking = false; stopBtn(false); if (AN && AN.stopSpeak) AN.stopSpeak(); try { speechSynthesis.cancel() } catch (e) {} }
window.otSpeakDone = st => { speaking = false; stopBtn(false); if (st === 'missing-ml') toast(S().lang !== 'ml' ? 'Malayalam voice not installed — Settings → Read-aloud → TTS settings' : 'മലയാളം ശബ്ദം ഫോണിൽ ഇല്ല — സെറ്റിംഗ്സ് → TTS സെറ്റിംഗ്സ് തുറന്ന് Malayalam ഇൻസ്റ്റാൾ ചെയ്യുക') };
let sb = null;
function stopBtn(on) { if (!sb) { sb = document.createElement('button'); sb.className = 'tbtn warn'; sb.style.cssText = 'position:fixed;z-index:95;left:50%;transform:translateX(-50%);bottom:calc(88px + var(--sab,env(safe-area-inset-bottom)));box-shadow:0 6px 20px rgba(0,0,0,.4)'; sb.onclick = stopSpeak; document.body.appendChild(sb) } sb.textContent = '■ ' + L('stop'); sb.hidden = !on }
const rb = (text) => `<button class="tbtn rd" data-say="${h(text)}" aria-label="${L('read')}">🔊 ${L('read')}</button>`;
document.addEventListener('click', e => { const b = e.target.closest('[data-say]'); if (b) { e.stopPropagation(); tg(8); speaking ? stopSpeak() : speak(b.dataset.say) } }, true);
window.otSpeak = t => speak(t);

/* ---------- hub (replaces the old one) ---------- */
const extraIco = {
  diary: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z M9 8h6M9 12h6M9 16h3"/></svg>',
  phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>',
  steps: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/></svg>',
  cases: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.5-4.5M8 11h6M11 8v6"/></svg>',
  pdf: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z M14 3v6h6 M8 14h8M8 17h5"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>'
};
const ico = Object.assign({}, T.ico, extraIco);
function openHub() {
  const t = (id, i, k) => `<button class="ttile" data-go="${id}">${ico[i]}<b>${L(k)}</b><small>${L(k + 'S')}</small></button>`;
  const open = (K().diary || []).filter(d => d.task && !d.done).length;
  const p = page(L('tools'), `${open ? `<div class="tcard" data-go="diary" style="border-color:#ffb347">📌 ${S().lang !== 'ml' ? 'Open tasks' : 'ബാക്കിയുള്ള ജോലികൾ'}: <b>${open}</b></div>` : ''}<div class="tgrid">
   ${t('oncall', 'phone', 'oncall')}${t('diary', 'diary', 'diary')}${t('procs', 'steps', 'procs')}${t('cases', 'cases', 'cases')}
   ${t('voice', 'mic', 'voice')}${t('ask', 'chat', 'ask')}${t('docs', 'pdf', 'docs')}${t('logic', 'logic', 'logic')}
   ${t('hb', 'book', 'hb')}${t('tags', 'tag', 'tags')}${t('plant', 'plant', 'plant')}${t('chk', 'check', 'chk')}
   ${t('notes', 'note', 'notes')}${t('test', 'test', 'test')}${t('set', 'gear', 'set')}<button class="ttile" data-go="pops"><span style="font-size:26px">🏭</span><b>${S().lang !== 'ml' ? 'Plant process' : 'പ്ലാന്റ് പ്രോസസ്'}</b><small>${S().lang !== 'ml' ? 'How the plant works — animated' : 'പ്ലാന്റ് എങ്ങനെ പ്രവർത്തിക്കുന്നു — ആനിമേഷൻ'}</small></button>
  </div><p class="tsmall" style="margin-top:14px">${L('foot')}</p>`);
  p.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (!b) return; tg(8); go(b.dataset.go) });
}
function go(k) { ({oncall: () => openOnCall(), diary: openDiary, procs: openProcs, cases: openCases, docs: openDocs, voice: () => T.voiceStart('entry'), ask: () => T.openAsk(), logic: T.openLogic, hb: T.openHandbook, tags: T.openTags, plant: T.openPlant, chk: T.openChecklists, notes: T.openNotes, test: T.openTest, set: () => window.otT3.openSettings(), pops: () => window.otPlantOps && otPlantOps()})[k]() }
T.fabH.onclick = () => { tg(10); openHub() };
const prevOpen = window.otOpen;
window.otOpen = k => { if (k === 'diary') return openDiary(); if (k === 'docs') return openDocs(); return prevOpen && prevOpen(k) };

/* ---------- settings ---------- */
function openSettings() {
  const s = S(); const V = K().versions;
  const p = page(L('set'), `
   <div class="tcard"><b>ഭാഷ / Language</b><div><span class="tchip ${s.lang === 'ml' ? 'on' : ''}" data-l="ml">മലയാളം</span><span class="tchip ${s.lang !== 'ml' ? 'on' : ''}" data-l="en">English</span></div></div>
   <div class="tcard"><b>${s.lang !== 'ml' ? 'Read-aloud: short forms' : 'വായിക്കുമ്പോൾ ചുരുക്കെഴുത്തുകൾ'}</b><div class="tsmall">${s.lang !== 'ml' ? 'One per line: SHORT=what to say' : 'ഓരോ വരിയിലും: ചുരുക്കം=വായിക്കേണ്ടത്'}</div><textarea class="tin" id="stAbbr">${h(s.abbr || DEFABBR)}</textarea>${rb('ഉദാ: ഇത് ഒരു ടെസ്റ്റ് ആണ്. JSA, MOS.')}<button class="tbtn" id="stTts">Text-to-speech settings</button></div>
   <div class="tcard"><b>Assistant</b><label class="chk"><input type="checkbox" id="stHV" ${s.holmesVoice !== false ? 'checked' : ''}> ${s.lang !== 'ml' ? 'Assistant voice replies (never on its own during duty hours)' : 'Assistant ശബ്ദത്തിൽ മറുപടി (ഡ്യൂട്ടി സമയത്ത് സ്വയം സംസാരിക്കില്ല)'}</label><label class="chk"><input type="checkbox" id="stHB" ${s.hudBg === 'sky' ? 'checked' : ''}> ${s.lang !== 'ml' ? 'Show weather / live-sky background behind the HUD' : 'HUD-ന് പിന്നിൽ കാലാവസ്ഥ / വീഡിയോ പശ്ചാത്തലം'}</label></div>
   <div class="tcard"><label class="chk"><input type="checkbox" id="stAR" ${s.autoRead ? 'checked' : ''}> ${s.lang !== 'ml' ? 'Read each procedure step aloud automatically' : 'പ്രൊസീജർ സ്റ്റെപ്പുകൾ താനേ ഉറക്കെ വായിക്കുക'}</label></div>
   <div class="tcard"><label class="chk"><input type="checkbox" id="stGr" ${s.grammar !== false ? 'checked' : ''}> ${s.lang !== 'ml' ? 'Correct English grammar in diary notes (LanguageTool, online; numbers and tags are hidden before sending)' : 'ഡയറിയിലെ ഇംഗ്ലീഷ് ഗ്രാമർ ശരിയാക്കുക (LanguageTool, ഓൺലൈൻ; നമ്പറുകളും ടാഗുകളും മറച്ചിട്ടേ അയക്കൂ)'}</label></div>
   <div class="tcard"><b>${s.lang !== 'ml' ? 'My system versions (used in "Can\'t find" questions)' : 'എന്റെ സിസ്റ്റം വേർഷനുകൾ ("കണ്ടില്ല" ചോദ്യങ്ങളിൽ ചേർക്കും)'}</b>
    ${['Safety Builder / Safety Manager', 'FSC Navigator', 'Experion PKS', 'TPS / Native Window', 'TriStation 1131', 'GE Mark V HMI', 'GE ToolboxST (Mark VI / VIe)', 'Woodward (model / software)', 'Jaquet (model)', 'Bently 3500 Rack Config', 'Orbit Studio / System 1', 'CCC (Series 5 / Prodigy)'].map(n => `<label class="tsmall" style="display:block;margin-top:6px">${h(n)}<input class="tin" data-v="${h(n)}" value="${h(V[n] || '')}" placeholder="R162.x / v4.9 …"></label>`).join('')}</div>
   <div class="tcard"><b>${s.lang !== 'ml' ? 'Reminder hours' : 'ഓർമ്മപ്പെടുത്തൽ സമയം'}</b><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><label class="tsmall">From<input class="tin" type="time" id="stQ1" value="${s.remFrom || '07:00'}"></label><label class="tsmall">Until<input class="tin" type="time" id="stQ2" value="${s.remTo || '21:00'}"></label></div></div>`);
  const sv = () => { try { O().saveLocal() } catch (e) {} };
  p.addEventListener('click', e => { const hs = e.target.closest('[data-hs]'); if (hs) { window.otSetHome && otSetHome(hs.dataset.hs); $$('[data-hs]', p).forEach(x => x.classList.toggle('on', x === hs)); return } const c = e.target.closest('[data-l]'); if (c) { S().lang = c.dataset.l; sv(); p.querySelector('.tback').click(); openSettings() } });
  $q('#stAbbr', p).onchange = e => { S().abbr = e.target.value; sv() };
  $q('#stTts', p).onclick = () => AN && AN.ttsSettings ? AN.ttsSettings() : toast('Only in the app');
  $q('#stGr', p).onchange = e => { S().grammar = e.target.checked; sv() };
  $q('#stAR', p).onchange = e => { S().autoRead = e.target.checked; sv() };
  $q('#stHV', p).onchange = e => { S().holmesVoice = e.target.checked; sv() };
  $q('#stHB', p).onchange = e => { S().hudBg = e.target.checked ? 'sky' : 'hud'; sv(); window.otHudBg && otHudBg() };
  $q('#stQ1', p).onchange = e => { S().remFrom = e.target.value; sv(); planReminders() };
  $q('#stQ2', p).onchange = e => { S().remTo = e.target.value; sv(); planReminders() };
  $$('[data-v]', p).forEach(i => i.onchange = () => { K().versions[i.dataset.v] = i.value.trim(); saveKB() });
}

/* ========== MEMORY DIARY ========== */
const MLDAYS = ['ഞായർ', 'തിങ്കൾ', 'ചൊവ്വ', 'ബുധൻ', 'വ്യാഴം', 'വെള്ളി', 'ശനി'], ENDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
function parseWhen(t) {
  const s = ' ' + t.toLowerCase() + ' ';
  let d = new Date(); let explicit = false;
  if (/(ഇന്നലെ|yesterday)/.test(s)) { d.setDate(d.getDate() - 1); explicit = true }
  else if (/(മിനിഞ്ഞാന്ന്|മിനിയാന്ന്|day before yesterday)/.test(s)) { d.setDate(d.getDate() - 2); explicit = true }
  let due = null;
  const tom = /(നാളെ|tomorrow)/.test(s);
  let wd = -1; MLDAYS.forEach((n, i) => { if (s.includes(n)) wd = i }); ENDAYS.forEach((n, i) => { if (s.includes(n)) wd = i });
  const tm = s.match(/(\d{1,2})(?:[:.](\d{2}))?\s*(?:മണിക്ക്|മണി|o'?clock|am|pm|\s(?=ന്))/) || s.match(/\bat\s(\d{1,2})(?:[:.](\d{2}))?/);
  let H = null, M = 0; if (tm) { H = +tm[1]; M = tm[2] ? +tm[2] : 0; if (/(വൈകുന്നേരം|വൈകിട്ട്|ഉച്ച|evening|afternoon|pm|രാത്രി|night)/.test(s) && H < 12) H += 12; else if (!/(രാവിലെ|morning|am)/.test(s) && H >= 1 && H <= 6) H += 12 }
  const task = /(പറഞ്ഞു|ഏൽപ്പിച്ചു|ചെയ്യാൻ|ചെയ്യണം|വെരിഫൈ|verify|asked|told|remind|ഓർമ്മിപ്പിക്ക|need to|have to|must|to do|കൊണ്ടുവെക്കാൻ|കൊണ്ടുപോകാൻ|അയക്കാൻ|send|check|നോക്കണം|വിളിക്കണം|call )/.test(s) && !/(ചെയ്തു|done|completed|finished|did )/.test(s);
  if (task && (tom || wd >= 0 || H != null)) { const x = new Date(); x.setSeconds(0, 0); if (tom) x.setDate(x.getDate() + 1); else if (wd >= 0) { let n = (wd - x.getDay() + 7) % 7; if (n === 0 && H == null) n = 7; x.setDate(x.getDate() + n) } if (H != null) x.setHours(H, M); else x.setHours(9, 0); if (x < new Date() && !tom && wd < 0) x.setDate(x.getDate() + 1); due = x.getTime() }
  if (!task && H != null) { d.setHours(H, M, 0, 0); explicit = true }
  return {ts: explicit ? d.getTime() : Date.now(), due, task};
}
function extract(t) {
  const nums = [...new Set((t.match(/\b\d{4,}\b/g) || []).concat(t.match(/\b[A-Z]{1,5}[-_]?\d{2,5}[A-Z]?\b/gi) || []))];
  let who = ''; let m = t.match(/([ഀ-ൿA-Za-z]+)\s+(?:പറഞ്ഞു|ഏൽപ്പിച്ചു|told|asked|said)/); if (m && !/^(ഞാൻ|i|he|she|അയാൾ|അവർ)$/i.test(m[1])) who = m[1];
  m = t.match(/(?:asked by|told by|from)\s+([A-Za-z]+)/i); if (m) who = m[1];
  return {nums, who};
}
const MASKRE = /\b\d{3,}\b|\b[A-Z]{1,5}[-_]?\d{2,5}[A-Z]?\b/gi;
async function grammarFix(t) {
  if (S().grammar === false || isML(t) || t.length < 8) return t;
  const keep = []; const masked = t.replace(MASKRE, x => { keep.push(x); return 'X' + (keep.length - 1) + 'Q' }).replace(/q\W*a\W*f\W*c\W*o/gi, 'company');
  /* long notes: cut at sentence ends into ~2500-character parts, check each part, join them back (a part that fails is kept as typed) */
  const parts = []; let cur = '';
  (masked.match(/[^.!?\n]+[.!?\n]*\s*/g) || [masked]).forEach(sn => { if (cur.length + sn.length > 2500 && cur) { parts.push(cur); cur = '' } while (sn.length > 2500) { parts.push(sn.slice(0, 2500)); sn = sn.slice(2500) } cur += sn });
  if (cur) parts.push(cur);
  const one = async m => { try {
    const r = await fetch('https://api.languagetool.org/v2/check', {method: 'POST', headers: {'Content-Type': 'application/x-www-form-urlencoded'}, body: 'language=en-GB&text=' + encodeURIComponent(m)});
    if (!r.ok) return m; const j = await r.json(); let out = m;
    (j.matches || []).filter(x => x.replacements && x.replacements[0]).sort((a, b) => b.offset - a.offset).forEach(x => { out = out.slice(0, x.offset) + x.replacements[0].value + out.slice(x.offset + x.length) });
    return out } catch (e) { return m } };
  let out = ''; for (const pt of parts) out += await one(pt);
  out = out.replace(/X(\d+)Q/g, (_, i) => keep[+i] ?? '');
  return out.charAt(0).toUpperCase() + out.slice(1);
}
async function addDiary(text, extra) {
  text = text.trim(); if (!text) return;
  const w = parseWhen(text), x = extract(text);
  const fixed = await grammarFix(text);
  const e = Object.assign({id: uid(), ts: w.ts, txt: fixed, orig: fixed !== text ? text : '', task: w.task, due: w.due, done: false, who: x.who, nums: x.nums}, extra || {});
  K().diary.unshift(e); saveKB(); planReminders(); return e;
}
window.otDiaryAdd = addDiary;
function planReminders() {
  if (!AN || !AN.setReminders) return;
  const s = S(), from = s.remFrom || '07:00', to = s.remTo || '21:00';
  const fit = (d) => { const x = new Date(d); const [fh, fm] = from.split(':').map(Number), [th, tmn] = to.split(':').map(Number); const m = x.getHours() * 60 + x.getMinutes(); if (m < fh * 60 + fm) x.setHours(fh, fm, 0, 0); if (m > th * 60 + tmn) { x.setDate(x.getDate() + 1); x.setHours(fh, fm, 0, 0) } return x.getTime() };
  const L2 = [], now = Date.now();
  K().diary.filter(d => d.task && !d.done).forEach(d => {
    const short = d.txt.length > 120 ? d.txt.slice(0, 117) + '…' : d.txt;
    if (d.due) {
      const due = new Date(d.due); const hasTime = !(due.getHours() === 9 && due.getMinutes() === 0);
      const eve = new Date(due); eve.setDate(eve.getDate() - 1); eve.setHours(19, 0, 0, 0);
      if (eve > now) L2.push({id: d.id + 'e', at: fit(eve), title: (s.lang !== 'ml' ? 'Tomorrow: ' : 'നാളെ: ') + (d.who ? d.who + ' — ' : ''), text: short});
      const mor = new Date(due); mor.setHours(8, 0, 0, 0); if (mor > now) L2.push({id: d.id + 'm', at: fit(mor), title: (s.lang !== 'ml' ? 'Today: ' : 'ഇന്ന്: ') + (d.who ? d.who + ' — ' : ''), text: short});
      if (hasTime) { const b = d.due - 15 * 60000; if (b > now) L2.push({id: d.id + 't', at: fit(b), title: (s.lang !== 'ml' ? 'In 15 min' : '15 മിനിറ്റിനുള്ളിൽ'), text: short}) }
    }
  });
  K().diary.filter(d => d.rem && !d.done && d.rem > now).forEach(d => L2.push({id: d.id + 'r', at: d.rem, title: s.lang !== 'ml' ? 'Reminder' : 'ഓർമ്മപ്പെടുത്തൽ', text: d.txt.length > 120 ? d.txt.slice(0, 117) + '…' : d.txt}));
  const open = K().diary.filter(d => d.task && !d.done).length;
  if (open) for (let i = 1; i <= 7; i++) { const x = new Date(); x.setDate(x.getDate() + i); const [fh, fm] = from.split(':').map(Number); x.setHours(fh, fm + 15, 0, 0); L2.push({id: 'daily' + i, at: x.getTime(), title: s.lang !== 'ml' ? 'Open tasks' : 'ബാക്കിയുള്ള ജോലികൾ', text: open + (s.lang !== 'ml' ? ' task(s) not done yet — open the diary.' : ' ജോലികൾ ബാക്കിയുണ്ട് — ഡയറി തുറക്കുക.')}) }
  AN.setReminders(JSON.stringify(L2.slice(0, 200)));
}
function searchDiary(q) {
  const k = K(); q = (q || '').toLowerCase().trim(); if (!q) return k.diary;
  const stop = new Set(['എന്താ', 'എന്ത്', 'എന്തായി', 'എപ്പോൾ', 'ആരാ', 'ഞാൻ', 'എന്നോട്', 'the', 'what', 'when', 'did', 'who', 'about', 'is', 'was', 'a', 'to', 'me', 'my', 'i']);
  const words = q.split(/[\s,?.]+/).filter(w => w.length > 1 && !stop.has(w));
  const nums = q.match(/\d{3,}/g) || [];
  return k.diary.map(d => { const tx = (d.txt + ' ' + (d.orig || '') + ' ' + (d.who || '') + ' ' + (d.nums || []).join(' ')).toLowerCase(); let sc = 0; words.forEach(w => { if (tx.includes(w)) sc += 2 }); nums.forEach(n => { if (tx.includes(n)) sc += 6 }); return [sc, d] }).filter(x => x[0] > 0).sort((a, b) => b[0] - a[0] || b[1].ts - a[1].ts).map(x => x[1]);
}
function openDiary() {
  const en = S().lang !== 'ml';
  const p = page(L('diary'), `
   <div class="tcard"><textarea class="tin" id="dyT" placeholder="${en ? 'Say or type: e.g. ”Raju asked me to verify PO 4500123 by tomorrow”' : 'പറയുക / ടൈപ്പ് ചെയ്യുക: ഉദാ: ”രാജു പറഞ്ഞു PO 4500123 നാളെക്കുള്ളിൽ വെരിഫൈ ചെയ്യാൻ”'}"></textarea>
    <button class="tbtn" id="dyMic">🎤 ${en ? 'Speak' : 'പറയുക'}</button><button class="tbtn pri" id="dySave">${L('save')}</button><button class="tbtn" id="dyPol">${en ? 'Polish with Claude' : 'Claude ഉപയോഗിച്ച് മിനുക്കുക'}</button>
    <div class="tsmall">${en ? 'Time is added automatically. Say a time ("at 3", "yesterday 4 pm") to use that time. Things people ask you to do become tasks with reminders.' : 'സമയം താനേ ചേരും. സമയം പറഞ്ഞാൽ ("3 മണിക്ക്", "ഇന്നലെ വൈകുന്നേരം 4 മണിക്ക്") ആ സമയം എടുക്കും. ആരെങ്കിലും ഏൽപ്പിച്ച ജോലി ഓർമ്മപ്പെടുത്തലോടെ ജോലിയായി സേവ് ആകും.'}</div></div>
   <div class="tcard"><input class="tin" id="dyQ" placeholder="${en ? 'Ask / search: ”PO 4500123”, ”what did Raju say”, ”unit 2 last week”' : 'ചോദിക്കുക / തിരയുക: ”PO 4500123”, ”രാജു എന്താ പറഞ്ഞത്”'}"><button class="tbtn" id="dyQm">🎤</button>
    <div><span class="tchip on" data-f="all">${en ? 'All' : 'എല്ലാം'}</span><span class="tchip" data-f="open">📌 ${en ? 'To do' : 'ചെയ്യാനുള്ളവ'}</span><span class="tchip" data-f="today">${en ? 'Today' : 'ഇന്ന്'}</span><span class="tchip" data-f="week">${en ? 'This week' : 'ഈ ആഴ്ച'}</span></div>
    <button class="tbtn" id="dySum">${en ? 'Read today\'s summary' : 'ഇന്നത്തെ ചുരുക്കം വായിക്കുക'}</button></div>
   <div id="dyL"></div>`);
  let f = 'all';
  const draw = () => {
    const q = $q('#dyQ', p).value; let list = searchDiary(q); const now = Date.now();
    if (f === 'open') list = list.filter(d => d.task && !d.done);
    if (f === 'today') list = list.filter(d => dayKey(d.ts) === dayKey(now));
    if (f === 'week') list = list.filter(d => now - d.ts < 7 * 864e5);
    let last = ''; $q('#dyL', p).innerHTML = list.slice(0, 300).map(d => { const dk = dayKey(d.ts); const hd = dk !== last && !q ? `<h3>${new Date(d.ts).toLocaleDateString('en-GB', {weekday: 'long', day: 'numeric', month: 'long'})}</h3>` : ''; last = dk;
      return hd + `<div class="tcard" style="${d.task && !d.done ? 'border-color:#ffb347' : ''}"><div class="tsmall">${fmtT(d.ts)}${d.who ? ' · 👤 ' + h(d.who) : ''}${d.due ? ' · ⏰ ' + fmtT(d.due) : ''}${(d.nums || []).length ? ' · # ' + h(d.nums.join(', ')) : ''}</div><div style="white-space:pre-wrap;margin:4px 0">${d.task ? (d.done ? '✅ ' : '📌 ') : ''}${h(d.txt)}</div>${d.orig ? `<div class="tsmall">(${h(d.orig)})</div>` : ''}${rb(d.txt)}${d.task ? `<button class="tbtn" data-done="${d.id}">${d.done ? '↩' : '✓ ' + L('done')}</button>` : `<button class="tbtn" data-mk="${d.id}">📌 ${en ? 'Make task' : 'ജോലിയാക്കുക'}</button>`}<button class="tbtn" data-ed="${d.id}">${L('edit')}</button><button class="tbtn warn" data-del="${d.id}">✕</button></div>` }).join('') || `<p class="tsmall">${en ? 'Nothing yet.' : 'ഒന്നുമില്ല.'}</p>`;
  };
  draw();
  const ta = $q('#dyT', p);
  $q('#dyMic', p).onclick = () => { window._dictTarget = ta; T.isVoiceOn() ? T.voiceStop() : T.voiceStart('dict', () => {}) };
  $q('#dyQm', p).onclick = () => { window._dictTarget = $q('#dyQ', p); T.isVoiceOn() ? T.voiceStop() : T.voiceStart('dict', () => { draw() }) };
  $q('#dySave', p).onclick = async () => { const v = ta.value; if (!v.trim()) return; T.isVoiceOn() && T.voiceStop(); const e = await addDiary(v); ta.value = ''; draw(); tg([10, 30, 10]); toast(e.task ? (en ? 'Saved as a task' : 'ജോലിയായി സേവ് ചെയ്തു') + (e.due ? ' — ⏰ ' + fmtT(e.due) : '') : (en ? 'Saved' : 'സേവ് ചെയ്തു')) };
  $q('#dyPol', p).onclick = () => { const v = ta.value.trim() || K().diary.filter(d => dayKey(d.ts) === dayKey(Date.now())).map(d => fmtT(d.ts) + ' — ' + d.txt).join('\n'); if (!v) return; T.openAsk('Please rewrite these work notes as clear, correct, professional English. Keep every number, name, time and date exactly. Return one line per note.\n\n' + v) };
  $q('#dyQ', p).oninput = draw;
  $q('#dySum', p).onclick = () => { const td = K().diary.filter(d => dayKey(d.ts) === dayKey(Date.now())); const op = K().diary.filter(d => d.task && !d.done); speak((en ? 'Today. ' : 'ഇന്ന്. ') + td.map(d => pad(new Date(d.ts).getHours()) + ':' + pad(new Date(d.ts).getMinutes()) + ', ' + d.txt).join('. ') + (op.length ? (en ? '. Open tasks: ' : '. ബാക്കിയുള്ള ജോലികൾ: ') + op.map(d => d.txt).join('. ') : '')) };
  p.addEventListener('click', e => {
    const c = e.target.closest('[data-f]'); if (c) { f = c.dataset.f; $$('[data-f]', p).forEach(x => x.classList.toggle('on', x === c)); draw(); return }
    const k = K(); const id = (e.target.closest('[data-done],[data-del],[data-ed],[data-mk]') || {}).dataset || {};
    if (id.done) { const d = k.diary.find(x => x.id === id.done); d.done = !d.done; saveKB(); planReminders(); draw() }
    if (id.del && confirm(en ? 'Delete this note?' : 'ഈ കുറിപ്പ് മായ്ക്കട്ടെ?')) { k.diary = k.diary.filter(x => x.id !== id.del); saveKB(); planReminders(); draw() }
    if (id.ed) { const d = k.diary.find(x => x.id === id.ed); const v = prompt(en ? 'Edit' : 'തിരുത്തുക', d.txt); if (v != null) { d.txt = v; const w = parseWhen(v); if (d.task && w.due) d.due = w.due; saveKB(); planReminders(); draw() } }
    if (id.mk) { const d = k.diary.find(x => x.id === id.mk); d.task = true; const v = prompt(en ? 'When? e.g. tomorrow 10:00 / 2026-12-07 09:00 (empty = no reminder)' : 'എപ്പോൾ? ഉദാ: നാളെ 10 മണിക്ക് / 2026-12-07 09:00 (ഒഴിവാക്കിയാൽ ഓർമ്മപ്പെടുത്തൽ ഇല്ല)', ''); if (v) { const dt = Date.parse(v.replace(' ', 'T')); d.due = isNaN(dt) ? parseWhen('ചെയ്യാൻ ' + v).due : dt } saveKB(); planReminders(); draw() }
  });
}

/* ========== CASE MEMORY ========== */
function similar(c, limit = 5) {
  const words = ((c.complaint || '') + ' ' + (c.tag || '') + ' ' + (c.plant || '') + ' ' + (c.sys || '')).toLowerCase().split(/[\s,./-]+/).filter(w => w.length > 2);
  const out = K().cases.filter(x => x.id !== c.id && x.closed).map(x => { const tx = ((x.complaint || '') + ' ' + (x.tag || '') + ' ' + (x.plant || '') + ' ' + (x.sys || '') + ' ' + (x.root || '') + ' ' + (x.result || '')).toLowerCase(); let s = 0; if (c.tag && x.tag && c.tag.toLowerCase() === x.tag.toLowerCase()) s += 10; if (c.type && c.type === x.type) s += 4; if (c.plant && x.plant === c.plant) s += 2; words.forEach(w => { if (tx.includes(w)) s += 1 }); return [s, x] }).filter(x => x[0] >= 4).sort((a, b) => b[0] - a[0]).slice(0, limit).map(x => x[1]);
  const diary = c.tag ? K().diary.filter(d => (d.txt + ' ' + (d.nums || []).join(' ')).toLowerCase().includes(c.tag.toLowerCase())).slice(0, 3) : [];
  return {cases: out, diary};
}
function caseCard(x) { return `<div class="tcard"><div class="tsmall">${fmtT(x.ts)} · ${h(x.plant || '')} ${h(x.tag || '')} · ${h(typeName(x.type))}</div><div><b>${h(x.complaint || '')}</b></div>${x.root ? `<div>🔎 ${h(x.root)}</div>` : ''}${x.result ? `<div>✅ ${h(x.result)}</div>` : ''}${x.minutes ? `<div class="tsmall">⏱ ${x.minutes} min</div>` : ''}${rb((x.complaint || '') + '. ' + (x.root || '') + '. ' + (x.result || ''))}<button class="tbtn" data-oc="${x.id}">${S().lang !== 'ml' ? 'Open' : 'തുറക്കുക'}</button></div>` }
function openCases() {
  const en = S().lang !== 'ml';
  const p = page(L('cases'), `<input class="tin" id="csQ" placeholder="${en ? 'Search tag, plant, complaint…' : 'ടാഗ്, പ്ലാന്റ്, കംപ്ലയിന്റ് തിരയുക…'}"><div id="csSt" class="tcard"></div><div id="csL"></div>`);
  const draw = () => {
    const q = $q('#csQ', p).value.toLowerCase(); const all = K().cases;
    const L2 = all.filter(x => !q || JSON.stringify(x).toLowerCase().includes(q)).sort((a, b) => b.ts - a.ts);
    const byType = {}, byTag = {}; all.forEach(x => { byType[typeName(x.type)] = (byType[typeName(x.type)] || 0) + 1; if (x.tag) byTag[x.tag] = (byTag[x.tag] || 0) + 1 });
    const rep = Object.entries(byTag).filter(x => x[1] > 1).sort((a, b) => b[1] - a[1]).slice(0, 5);
    $q('#csSt', p).innerHTML = `<b>${all.length}</b> ${en ? 'cases' : 'കേസുകൾ'} · ${Object.entries(byType).map(([k, v]) => h(k) + ': ' + v).join(' · ')}${rep.length ? `<div style="color:#ffb347;margin-top:6px">⚠ ${en ? 'Repeating tags (consider a permanent fix)' : 'ആവർത്തിക്കുന്ന ടാഗുകൾ (സ്ഥിരം പരിഹാരം നിർദ്ദേശിക്കാൻ സമയമായി)'}: ${rep.map(([t, n]) => h(t) + ' ×' + n).join(', ')}</div>` : ''}`;
    $q('#csL', p).innerHTML = L2.map(caseCard).join('') || `<p class="tsmall">${en ? 'Cases are saved automatically from "New call".' : '"പുതിയ കോൾ" വഴി ചെയ്യുന്ന ഓരോ ജോലിയും ഇവിടെ താനേ സേവ് ആകും.'}</p>`;
  };
  draw(); $q('#csQ', p).oninput = draw;
  p.addEventListener('click', e => { const b = e.target.closest('[data-oc]'); if (b) openOnCall(b.dataset.oc) });
}

/* ========== ON-CALL ASSISTANT ========== */
const M = (ml, en) => ({ml, en});
const tx = o => typeof o === 'string' ? o : (S().lang !== 'ml' ? o.en : o.ml);
const INTAKE = [
  ['caller', M('വിളിച്ചയാളുടെ പേര് / സ്ഥാനം / നമ്പർ', 'Caller name / position / number')],
  ['plant', M('പ്ലാന്റ് / യൂണിറ്റ് / ഏരിയ', 'Plant / unit / area')],
  ['tag', M('ഉപകരണം / ടാഗ്', 'Equipment / tag')],
  ['sys', M('സിസ്റ്റം (SM / DCS / Bently / CCS…)', 'System (SM / DCS / Bently / CCS…)')],
  ['complaint', M('പ്രശ്നം — അവരുടെ വാക്കുകളിൽ', 'Complaint — in their words')],
  ['alarm', M('DCS-ലെ അലാറം മെസേജ് (കൃത്യമായി) + ആദ്യം വന്ന സമയം', 'Exact alarm text on DCS + first time')],
  ['status', M('പ്ലാന്റ് ഇപ്പോൾ: ഓടുന്നു / ട്രിപ്പ് / ലോഡ് കുറച്ചു?', 'Plant now: running / tripped / reduced?')],
  ['impact', M('സുരക്ഷ / പ്രൊഡക്ഷൻ — എത്ര അടിയന്തരം?', 'Safety / production — how urgent?')],
  ['recent', M('അടുത്തിടെ ജോലി / മാറ്റം / ഫോഴ്സ് / പവർ ഡിപ്പ്?', 'Recent work / change / force / power dip?')],
  ['opdone', M('ഓപ്പറേറ്റർ ഇതുവരെ ചെയ്തത് (റീസെറ്റ്, MAN, ബൈപ്പാസ്)', 'What operations already did (reset, MAN, bypass)')],
  ['meet', M('സൈറ്റിൽ ആരെ കാണണം / പെർമിറ്റ് ആര് / താക്കോൽ എവിടെ', 'Who to meet / who issues permit / where are keys')]
];
const PREP = M(['താക്കോൽ (BKM / കാബിനറ്റ്)', 'ഗേറ്റ് പാസ്', 'PPE + NH3 ഗ്യാസ് ഡിറ്റക്ടർ', 'മൾട്ടിമീറ്റർ / ലൂപ്പ് കാലിബ്രേറ്റർ', 'എഞ്ചിനീയറിംഗ് സ്റ്റേഷൻ ലോഗിൻ', 'ടോർച്ച്, ഫോൺ ചാർജ്'], ['Keys (BKM / cabinet)', 'Gate pass', 'PPE + NH3 gas detector', 'Multimeter / loop calibrator', 'Engineering station login', 'Torch, phone charged']);
const OPQ = M(['എപ്പോൾ തുടങ്ങി? ആദ്യം എന്ത് കണ്ടു?', 'ഇതിന് മുമ്പും വന്നിട്ടുണ്ടോ?', 'ഒരുമിച്ച് വേറെ അലാറങ്ങൾ? Trend-ൽ എന്ത്?', 'ഫീൽഡിൽ ആരെങ്കിലും ജോലി ചെയ്യുന്നുണ്ടോ?', 'ഞാൻ എന്തെങ്കിലും ചെയ്താൽ പ്ലാന്റിനെ എങ്ങനെ ബാധിക്കും? ലൂപ്പ് MAN-ൽ ഇടാമോ?', 'റീസെറ്റ് / അൺഫോഴ്സ് ചെയ്താൽ എന്തെങ്കിലും നീങ്ങുമോ / സ്റ്റാർട്ട് ആകുമോ?'], ['When did it start? What did you see first?', 'Has it happened before?', 'Other alarms at the same time? What does the trend show?', 'Anyone working in the field?', 'How will my actions affect the plant? Can the loop go to MAN?', 'Will anything move / start on reset or unforce?']);
const CTYPES = [
  {id: 'smreset', n: M('SM റീസെറ്റ്', 'SM reset'), proc: 'sm-reset',
   checks: [
    M('Safety Builder-ൽ കൺട്രോളറിലേക്ക് ഓൺലൈനായി കണക്ട് ചെയ്യുക (SM1 / SM2 ശരിയാണോ?)', 'Connect online to the controller in Safety Builder (right SM1 / SM2?)'),
    M('ഡയഗ്നോസ്റ്റിക്സ് / അലാറങ്ങൾ എഴുതിവെക്കുക — ഏത് മൊഡ്യൂൾ, ഏത് മെസേജ്, സമയം', 'Write down diagnostics — module, message, time'),
    M('first-up / ട്രിപ്പ് കാരണം നോക്കുക; കാരണം ഇപ്പോഴും ഉണ്ടോ?', 'Check first-up / trip cause; is it still present?'),
    M('കാബിനറ്റ്: QPP ഡിസ്‌പ്ലേ, BKM LED, I/O മൊഡ്യൂൾ LED-കൾ, പവർ സപ്ലൈ', 'Cabinet: QPP display, BKM LED, I/O module LEDs, power supplies'),
    M('ഫോഴ്സുകൾ ഉണ്ടോ? (Forces active)', 'Any forces active?'),
    M('ഓപ്പറേറ്ററോട്: റീസെറ്റ് ചെയ്താൽ വാൽവ് / പമ്പ് നീങ്ങുമോ? സമ്മതം + പേര്', 'Ask operator: will valves / pumps move on reset? consent + name'),
    M('കാരണം പരിഹരിച്ച ശേഷം റീസെറ്റ് (Reset key അല്ലെങ്കിൽ remote reset)', 'Reset only after the cause is fixed (Reset key or remote reset)'),
    M('റീസെറ്റിന് ശേഷം ഡയഗ്നോസ്റ്റിക്സ് വീണ്ടും; key OFF, ഊരിയെടുത്തു', 'Re-check diagnostics; key OFF and removed')],
   doc: ['EP-SM.MAN.6284', 'Reset key switch'],
   next: M(['ഫോൾട്ട് മായുന്നില്ല → കാരണം ഇപ്പോഴും ഉണ്ട് (ഫീൽഡ് സിഗ്നൽ, ലൂപ്പ് ഫോൾട്ട്)', 'മൊഡ്യൂൾ ഫോൾട്ട് തിരിച്ചുവരുന്നു → മൊഡ്യൂൾ മാറ്റൽ വേണ്ടിവരും (പെർമിറ്റ്)', 'Remote reset പ്രവർത്തിക്കുന്നില്ല → കോൺഫിഗറേഷനിൽ enable ആയിരിക്കില്ല; BKM key ഉപയോഗിക്കുക', 'കമ്മ്യൂണിക്കേഷൻ ഫോൾട്ട് (USI / SafeNet) → നെറ്റ്‌വർക്ക് / കേബിൾ'], ['Fault does not clear → cause still present (field signal, loop fault)', 'Module fault returns → module replacement (permit)', 'Remote reset not working → maybe not enabled in configuration; use BKM key', 'Communication fault (USI / SafeNet) → network / cable'])},
  {id: 'bnreset', n: M('Bently റാക്ക് റീസെറ്റ്', 'Bently rack reset'), proc: 'bn-reset',
   checks: [
    M('ഏത് മെഷീൻ / ചാനൽ? Alert ആണോ Danger ആണോ? മെഷീൻ ഓടുന്നുണ്ടോ?', 'Which machine / channel? Alert or Danger? Machine running?'),
    M('ചാനൽ വാല്യൂ ഇപ്പോൾ സെറ്റ്പോയിന്റിന് താഴെയാണോ?', 'Is the channel value now below setpoint?'),
    M('Not OK ആണോ? ഗ്യാപ് വോൾട്ടേജ് നോക്കുക (സാധാരണ ഏകദേശം −2 മുതൽ −18 V)', 'Not OK? Check gap voltage (typically about −2 to −18 V)'),
    M('മൊഡ്യൂൾ LED-കൾ (OK, TX/RX, Bypass, Alarm) എഴുതിവെക്കുക', 'Note module LEDs (OK, TX/RX, Bypass, Alarm)'),
    M('ചാനൽ, വാല്യൂ, സമയം എഴുതിവെക്കുക (തെളിവ്)', 'Write down channel, value, time (evidence)'),
    M('ഓപ്പറേറ്ററുടെ സമ്മതത്തോടെ Reset (റാക്ക് മുന്നിലെ ബട്ടൺ / റിമോട്ട്)', 'Reset with operator consent (front button / remote)'),
    M('LED ഓഫായി, DCS-ൽ ക്ലിയർ ആയി എന്ന് ഉറപ്പാക്കുക', 'Confirm LEDs off and alarm cleared on DCS')],
   doc: ['141526', ''],
   next: M(['റീസെറ്റ് ചെയ്തിട്ടും വരുന്നു → വാല്യൂ ഇപ്പോഴും ഹൈ (യഥാർത്ഥ വൈബ്രേഷൻ) — മെക്കാനിക്കൽ ടീം', 'Not OK മാറുന്നില്ല → പ്രോബ് / എക്സ്റ്റൻഷൻ കേബിൾ / പ്രോക്സിമിറ്റർ', 'ഒരു ചാനൽ മാത്രം ചാടുന്നു → ലൂസ് കണക്ഷൻ / നോയ്സ്', 'റാക്ക് ലെവൽ ഫോൾട്ട് → പവർ സപ്ലൈ / TDI'], ['Comes back after reset → value still high (real vibration) — mechanical team', 'Not OK persists → probe / extension cable / proximitor', 'Only one channel jumps → loose connection / noise', 'Rack-level fault → power supply / TDI'])},
  {id: 'dcsval', n: M('DCS-ൽ വാല്യൂ വരുന്നില്ല / ഔട്ട്പുട്ട് പോകുന്നില്ല', 'No value on DCS / output not working'), proc: 'dcs-chain',
   checks: [
    M('DCS: ബ്ലോക്ക് സ്റ്റാറ്റസ് (BAD / IOP / OOS), അലാറം സമയം, trend', 'DCS: block status (BAD / IOP / OOS), alarm time, trend'),
    M('കാർഡ്: LED, ചാനൽ ഡയഗ്നോസ്റ്റിക്സ്; അതേ കാർഡിലെ മറ്റ് ചാനലുകൾ ശരിയാണോ?', 'Card: LED, channel diagnostics; other channels on same card OK?'),
    M('മാർഷലിംഗ്: ലൂപ്പ് കറന്റ് mA (0 = ഓപ്പൺ, >20 = ഷോർട്ട് / ഫോൾട്ട്), ഫ്യൂസ്', 'Marshalling: loop current mA (0 = open, >20 = short / fault), fuse'),
    M('ഫീൽഡ്: ട്രാൻസ്മിറ്റർ ഡിസ്‌പ്ലേ, JB, വെള്ളം, ഇംപൾസ് ലൈൻ (യൂറിയ ക്രിസ്റ്റൽ)', 'Field: transmitter display, JB, water ingress, impulse line (urea crystals)'),
    M('ഔട്ട്പുട്ട് ആണെങ്കിൽ: കാർഡ് ഔട്ട്പുട്ട്, സോളിനോയ്ഡ് / പൊസിഷനർ, എയർ സപ്ലൈ', 'If output: card output, solenoid / positioner, air supply'),
    M('ലൂപ്പ് ട്രിപ്പിൽ ഉണ്ടോ? (2oo3 / interlock) — ബൈപ്പാസ് വേണോ?', 'Is the loop in a trip (2oo3 / interlock)? Bypass needed?')],
   doc: ['EP03-490-520', ''],
   next: M(['ലൂപ്പ് ഓപ്പൺ → JB / മാർഷലിംഗ് ടെർമിനൽ, കേബിൾ', 'കാർഡിലെ എല്ലാ ചാനലും പോയി → കാർഡ് / പവർ / IOTA', 'കറന്റ് ശരി, DCS-ൽ BAD → കോൺഫിഗറേഷൻ / റേഞ്ച് / ചാനൽ', 'ട്രാൻസ്മിറ്റർ ഫോൾട്ട് → മാറ്റൽ (ബൈപ്പാസ് + പെർമിറ്റ്)'], ['Loop open → JB / marshalling terminal, cable', 'All channels on card lost → card / power / IOTA', 'Current OK but BAD on DCS → configuration / range / channel', 'Transmitter fault → replace (bypass + permit)'])},
  {id: 'force', n: M('പമ്പ് സ്റ്റാർട്ടിന് ഫോഴ്സ്', 'Force to start a pump'), proc: 'sm-force',
   checks: [
    M('എന്തുകൊണ്ടാണ് permissive വരാത്തത്? യഥാർത്ഥ പ്രശ്നമോ സെൻസർ ഫോൾട്ടോ?', 'Why is the permissive missing? Real condition or sensor fault?'),
    M('ബൈപ്പാസ് അനുമതി — ആര്, എത്ര സമയം (സൈറ്റ് നടപടിക്രമം)', 'Bypass approval — who, how long (site procedure)'),
    M('പകരം സംരക്ഷണം (ഓപ്പറേറ്റർ ഫീൽഡിൽ നിരീക്ഷിക്കും…)', 'Compensating measures (operator watching in field…)'),
    M('ശരിയായ പോയിന്റ് — ടാഗ് + മൊഡ്യൂൾ / ചാനൽ — രണ്ട് തവണ', 'Correct point — tag + module / channel — twice'),
    M('ആ പോയിന്റ് വേറെ ഏതൊക്കെ ലോജിക്കിൽ (മറ്റ് FLD പേജുകൾ)?', 'Where else is this point used (other FLD sheets)?'),
    M('ഫോഴ്സ് ലോഗ് + ഷിഫ്റ്റ് കൈമാറ്റം + റിമൈൻഡർ', 'Force log + shift handover + reminder'),
    M('⚠ വേറെ ഫോഴ്സുകൾ ഉണ്ടെങ്കിൽ Force Enable key ഓഫാക്കരുത് (എല്ലാ ഫോഴ്സും മാറും)', '⚠ If other forces exist, do NOT turn the Force Enable key off (clears all forces)')],
   doc: ['EP-SM.MAN.6284', 'Force Enable key switch'],
   next: M(['Safety Builder ഫോഴ്സ് അനുവദിക്കുന്നില്ല → key ഓൺ ആണോ? ആ പോയിന്റിന് force enable "Yes" ആണോ?', 'ഫോഴ്സ് ഇട്ടിട്ടും പമ്പ് സ്റ്റാർട്ട് ആകുന്നില്ല → വേറെ permissive / MCC / DCS DEVCTL interlock', 'ഫോഴ്സ് ആവശ്യം ദീർഘകാലം → MOC / ശരിയായ റിപ്പയർ'], ['Safety Builder refuses force → key ON? point force-enable flag "Yes"?', 'Pump still won\'t start → other permissive / MCC / DCS DEVCTL interlock', 'Long-term need → MOC / proper repair'])},
  {id: 'other', n: M('മറ്റുള്ളവ', 'Other'), checks: [M('DCS / SIS അലാറം + ഡയഗ്നോസ്റ്റിക്സ്', 'DCS / SIS alarms + diagnostics'), M('കാബിനറ്റ് LED / പവർ', 'Cabinet LEDs / power'), M('മാർഷലിംഗ് / ഫീൽഡ്', 'Marshalling / field')], next: M([], [])}
];
const ctypeAll = () => CTYPES.concat(K().ctypes || []);
const typeName = id => { const t = ctypeAll().find(x => x.id === id); return t ? tx(t.n) : (id || '') };

function briefing(c) {
  const en = S().lang !== 'ml'; const I = c.intake || {};
  const checked = (c.checks || []).filter(x => x && (x.r || x.note)).map(x => `${x.t} → ${x.r === 'ok' ? 'OK' : x.r === 'bad' ? (en ? 'NOT OK' : 'ശരിയല്ല') : ''}${x.note ? ' (' + x.note + ')' : ''}`);
  const st = new Date(c.ts);
  if (en) return `Situation: at ${pad(st.getHours())}:${pad(st.getMinutes())} ${I.caller || 'the shift'} called about ${I.tag || 'the equipment'}${I.plant ? ' in ' + I.plant : ''}: ${I.complaint || ''}. Plant status: ${I.status || 'not given'}.${I.alarm ? ' Alarm: ' + I.alarm + '.' : ''}\nBackground: ${I.recent ? 'Recent work/changes: ' + I.recent + '. ' : ''}${I.opdone ? 'Operations already did: ' + I.opdone + '.' : ''}\nWhat I checked: ${checked.length ? checked.join('; ') : 'not yet'}.\nMy assessment: ${c.assess || '…'}\nMy proposal: ${c.propose || '…'} — I need your approval.`;
  return `സാഹചര്യം: ${pad(st.getHours())}:${pad(st.getMinutes())}-ന് ${I.caller || 'ഷിഫ്റ്റ്'} വിളിച്ചു. ${I.plant || ''} ${I.tag || ''}: ${I.complaint || ''}. പ്ലാന്റ് ഇപ്പോൾ: ${I.status || 'പറഞ്ഞിട്ടില്ല'}.${I.alarm ? ' അലാറം: ' + I.alarm + '.' : ''}\nപശ്ചാത്തലം: ${I.recent ? 'അടുത്തിടെ: ' + I.recent + '. ' : ''}${I.opdone ? 'ഓപ്പറേറ്റർ ചെയ്തത്: ' + I.opdone + '.' : ''}\nഞാൻ നോക്കിയവ: ${checked.length ? checked.join('; ') : 'ഇതുവരെ ഇല്ല'}.\nഎന്റെ വിലയിരുത്തൽ: ${c.assess || '…'}\nനിർദ്ദേശം: ${c.propose || '…'} — നിങ്ങളുടെ അനുമതി വേണം.`;
}
function callbackText(c, step) {
  const en = S().lang !== 'ml'; const t = ctypeAll().find(x => x.id === c.type) || {}; const nx = t.next ? tx(t.next) : [];
  return en ? `I did: ${step.t}. Result: ${step.res || 'did not work'}. Other possible causes: ${nx.join('; ') || '—'}. Shall I try the next check? It may need a bypass / permit.` : `ഞാൻ ചെയ്തു: ${step.t}. ഫലം: ${step.res || 'ശരിയായില്ല'}. ഇനി സാധ്യതയുള്ള കാരണങ്ങൾ: ${nx.join('; ') || '—'}. അടുത്തത് നോക്കട്ടെ? അതിന് ബൈപ്പാസ് / പെർമിറ്റ് വേണ്ടിവരാം.`;
}
function openOnCall(caseId) {
  const en = S().lang !== 'ml'; const k = K();
  let c = caseId ? k.cases.find(x => x.id === caseId) : null;
  if (!c) { c = {id: uid(), ts: Date.now(), type: '', intake: {}, prep: [], opq: [], checks: [], steps: [], closed: false}; k.cases.unshift(c) }
  const sv = () => { c.complaint = c.intake.complaint || ''; c.tag = c.intake.tag || ''; c.plant = c.intake.plant || ''; c.sys = c.intake.sys || ''; saveKB() };
  const p = page(L('oncall'), `<div id="ocV"></div>`, () => { if (!c.closed && !c.type && !c.intake.complaint) { k.cases = k.cases.filter(x => x !== c); saveKB() } if (AN && AN.stepNotify) AN.stepNotify('', '') });
  const sec = (n, title, body, open) => `<details class="tcard tsec" ${open ? 'open' : ''}><summary>${n}. ${title}</summary>${body}</details>`;
  const draw = () => {
    const t = ctypeAll().find(x => x.id === c.type);
    const types = ctypeAll().map(x => `<span class="tchip ${c.type === x.id ? 'on' : ''}" data-ty="${x.id}">${h(tx(x.n))}</span>`).join('');
    const intake = INTAKE.map(([key, lab]) => `<label class="tsmall" style="display:block;margin-top:6px">${h(tx(lab))}<input class="tin" data-in="${key}" value="${h(c.intake[key] || '')}"></label>`).join('');
    const sim = similar(c);
    const simH = (sim.cases.length || sim.diary.length) ? `<div class="tcard" style="border-color:#5df2a0"><b>🧠 ${en ? 'Similar before' : 'ഇതുപോലെ മുമ്പ്'}</b>${sim.cases.map(caseCard).join('')}${sim.diary.map(d => `<div class="tsmall">📓 ${fmtT(d.ts)} — ${h(d.txt)}</div>`).join('')}</div>` : '';
    const prep = tx(PREP).map((s, i) => `<label class="chk"><input type="checkbox" data-pr="${i}" ${c.prep[i] ? 'checked' : ''}> ${h(s)}</label>`).join('');
    const opq = tx(OPQ).map((s, i) => `<div style="margin:6px 0"><div>${h(s)} ${rb(s)}</div><input class="tin" data-oq="${i}" value="${h(c.opq[i] || '')}" placeholder="${en ? 'answer' : 'മറുപടി'}"></div>`).join('');
    const checks = t ? t.checks.map((m, i) => { const s = tx(m); const r = c.checks[i] || {}; return `<div class="tcard" style="border-color:${r.r === 'ok' ? '#5df2a0' : r.r === 'bad' ? '#ff8a9a' : '#1d2d52'}"><div>${i + 1}. ${h(s)}</div><div><button class="tbtn" data-ck="${i}" data-r="ok">✓ OK</button><button class="tbtn" data-ck="${i}" data-r="bad">✗ ${en ? 'Not OK' : 'ശരിയല്ല'}</button>${rb(s)}<button class="tbtn" data-cf="${i}">${L('cantfind')}</button></div><input class="tin" data-cn="${i}" value="${h(r.note || '')}" placeholder="${en ? 'what I saw' : 'കണ്ടത്'}"></div>` }).join('') + (t.doc ? `<button class="tbtn" data-doc="${h(t.doc[0])}" data-ref="${h(t.doc[1])}">📄 ${en ? 'Manual' : 'മാനുവൽ'}: ${h(t.doc[0])} ${h(t.doc[1])}</button>` : '') + (t.proc ? `<button class="tbtn" data-proc="${t.proc}">🪜 ${L('procs')}</button>` : '') : `<p class="tsmall">${en ? 'Choose the complaint type above.' : 'മുകളിൽ കംപ്ലയിന്റ് തരം തിരഞ്ഞെടുക്കുക.'}</p>`;
    const steps = (c.steps || []).map((s, i) => `<div class="tcard" style="border-color:${s.ok === true ? '#5df2a0' : s.ok === false ? '#ff8a9a' : '#1d2d52'}"><div>${i + 1}. ${h(s.t)}</div><input class="tin" data-sr="${i}" value="${h(s.res || '')}" placeholder="${en ? 'result' : 'ഫലം'}"><button class="tbtn" data-so="${i}" data-v="1">✓ ${en ? 'Worked' : 'ശരിയായി'}</button><button class="tbtn" data-so="${i}" data-v="0">✗ ${en ? 'Did not work' : 'ശരിയായില്ല'}</button>${s.ok === false ? `<div class="tcard" style="border-color:#ffb347"><b>${en ? 'Call back with' : 'തിരിച്ച് വിളിക്കുമ്പോൾ പറയേണ്ടത്'}</b><div style="white-space:pre-wrap">${h(callbackText(c, s))}</div>${rb(callbackText(c, s))}<button class="tbtn" data-ask2="${i}">${L('ask')}</button></div>` : ''}</div>`).join('');
    $q('#ocV', p).innerHTML = `
      <div class="tsmall">${fmtT(c.ts)} ${c.closed ? '· ✅ ' + (en ? 'closed' : 'പൂർത്തിയായി') : ''}</div>
      ${sec(1, en ? 'Complaint type' : 'കംപ്ലയിന്റ് തരം', `<div>${types}</div>`, !c.type)}
      ${sec(2, en ? 'Ask the supervisor (before hanging up)' : 'സൂപ്പർവൈസറിൽ നിന്ന് വാങ്ങേണ്ടവ (ഫോൺ വെക്കുന്നതിന് മുമ്പ്)', `<button class="tbtn" id="ocMic">🎤 ${en ? 'Dictate into the selected box' : 'തിരഞ്ഞെടുത്ത ബോക്സിലേക്ക് പറയുക'}</button>${intake}`, !!c.type && !c.intake.complaint)}
      ${simH}
      ${sec(3, en ? 'Before leaving' : 'പുറപ്പെടുന്നതിന് മുമ്പ്', prep)}
      ${sec(4, en ? 'Ask the operator' : 'ഓപ്പറേറ്ററോട് ചോദിക്കേണ്ടവ', opq)}
      ${sec(5, en ? 'Checks — where and what' : 'എവിടെ, എന്ത് നോക്കണം', checks, !!c.type)}
      ${sec(6, en ? 'Briefing for the on-call coordinator' : 'കോർഡിനേറ്ററിനുള്ള ബ്രീഫിംഗ്', `<label class="tsmall">${en ? 'My assessment' : 'എന്റെ വിലയിരുത്തൽ'}<input class="tin" id="ocAs" value="${h(c.assess || '')}"></label><label class="tsmall">${en ? 'My proposal' : 'എന്റെ നിർദ്ദേശം'}<input class="tin" id="ocPr" value="${h(c.propose || '')}"></label><div class="tcard tmono" id="ocBr" style="white-space:pre-wrap">${h(briefing(c))}</div>${rb(briefing(c))}<button class="tbtn" id="ocCopy">${en ? 'Copy' : 'കോപ്പി'}</button><button class="tbtn" id="ocAsk">${L('ask')}</button>`)}
      ${sec(7, en ? 'Coordinator instructions — run them' : 'കോർഡിനേറ്ററുടെ നിർദ്ദേശങ്ങൾ — ചെയ്ത് നോക്കുക', `<input class="tin" id="ocNs" placeholder="${en ? 'Type or speak an instruction, then Add' : 'നിർദ്ദേശം ടൈപ്പ് ചെയ്യുക / പറയുക, പിന്നെ ചേർക്കുക'}"><button class="tbtn" id="ocNsM">🎤</button><button class="tbtn pri" id="ocNsA">+ ${en ? 'Add' : 'ചേർക്കുക'}</button>${steps}`)}
      ${sec(8, en ? 'Close the job' : 'ജോലി തീർക്കുക', `<label class="tsmall">${en ? 'Root cause' : 'യഥാർത്ഥ കാരണം'}<input class="tin" id="ocRc" value="${h(c.root || '')}"></label><label class="tsmall">${en ? 'Result / current status' : 'ഫലം / ഇപ്പോഴത്തെ അവസ്ഥ'}<input class="tin" id="ocRs" value="${h(c.result || '')}"></label><label class="tsmall">${en ? 'Minutes spent' : 'എടുത്ത സമയം (മിനിറ്റ്)'}<input class="tin" type="text" inputmode="decimal" id="ocMn" value="${h(c.minutes || '')}"></label>
        <button class="tbtn pri" id="ocClose">✅ ${en ? 'Close & save case' : 'പൂർത്തിയാക്കി സേവ് ചെയ്യുക'}</button><button class="tbtn" id="ocSap">${en ? 'SAP report (Claude)' : 'SAP റിപ്പോർട്ട് (Claude)'}</button><button class="tbtn" id="ocOt">${en ? 'Log OT' : 'OT ചേർക്കുക'}</button><button class="tbtn" id="ocNewT">${en ? 'Save as new complaint type' : 'പുതിയ കംപ്ലയിന്റ് തരമായി സേവ്'}</button><button class="tbtn warn" id="ocDel">${en ? 'Delete case' : 'കേസ് മായ്ക്കുക'}</button>`)}`;
  };
  draw();
  let focus = null;
  p.addEventListener('focusin', e => { if (e.target.matches('input.tin,textarea.tin')) focus = e.target });
  p.addEventListener('input', e => {
    const d = e.target.dataset; if (d.in) { c.intake[d.in] = e.target.value; sv() } if (d.oq) { c.opq[+d.oq] = e.target.value; sv() } if (d.cn) { c.checks[+d.cn] = Object.assign(c.checks[+d.cn] || {}, {note: e.target.value, t: tx(ctypeAll().find(x => x.id === c.type).checks[+d.cn])}); sv() } if (d.sr) { c.steps[+d.sr].res = e.target.value; sv() }
    if (e.target.id === 'ocAs') { c.assess = e.target.value; sv(); $q('#ocBr', p).textContent = briefing(c) } if (e.target.id === 'ocPr') { c.propose = e.target.value; sv(); $q('#ocBr', p).textContent = briefing(c) }
    if (e.target.id === 'ocRc') { c.root = e.target.value; sv() } if (e.target.id === 'ocRs') { c.result = e.target.value; sv() } if (e.target.id === 'ocMn') { c.minutes = +e.target.value; sv() }
  });
  p.addEventListener('change', e => { const d = e.target.dataset; if (d.pr != null && d.pr !== undefined && e.target.type === 'checkbox') { c.prep[+d.pr] = e.target.checked; sv() } });
  p.addEventListener('click', async e => {
    const b = e.target.closest('button,.tchip'); if (!b) return; const d = b.dataset;
    if (d.ty) { c.type = d.ty; sv(); draw(); return }
    if (d.ck) { const t = ctypeAll().find(x => x.id === c.type); c.checks[+d.ck] = Object.assign(c.checks[+d.ck] || {}, {r: d.r, t: tx(t.checks[+d.ck])}); sv(); tg(10); draw(); if (AN && AN.stepNotify) { const nx = t.checks.findIndex((_, i) => !(c.checks[i] || {}).r); AN.stepNotify(nx >= 0 ? typeName(c.type) + ' — ' + (nx + 1) + '/' + t.checks.length : '', nx >= 0 ? tx(t.checks[nx]) : '') } return }
    if (d.cf) { cantFind(tx(ctypeAll().find(x => x.id === c.type).checks[+d.cf]), c.intake.sys); return }
    if (d.doc) { openDocs(d.doc, d.ref); return }
    if (d.proc) { runProc(d.proc, c); return }
    if (d.so) { c.steps[+d.so].ok = d.v === '1'; sv(); draw(); return }
    if (d.ask2) { const s = c.steps[+d.ask2]; T.openAsk(`On-call case. Complaint type: ${typeName(c.type)}. ${briefing(c)}\nInstruction tried: ${s.t}. Result: ${s.res || 'did not work'}. What else could cause this, and what should I check next, step by step, safely?`); return }
    if (b.id === 'ocMic') { if (!focus) { toast(en ? 'Tap a box first' : 'ആദ്യം ഒരു ബോക്സിൽ തൊടുക'); return } window._dictTarget = focus; const f = focus; T.isVoiceOn() ? T.voiceStop() : T.voiceStart('dict', () => { f.dispatchEvent(new Event('input', {bubbles: true})) }); return }
    if (b.id === 'ocNsM') { window._dictTarget = $q('#ocNs', p); T.isVoiceOn() ? T.voiceStop() : T.voiceStart('dict', () => {}); return }
    if (b.id === 'ocNsA') { const v = $q('#ocNs', p).value.trim(); if (!v) return; c.steps.push({t: v}); sv(); draw(); return }
    if (b.id === 'ocCopy') { try { await navigator.clipboard.writeText(briefing(c)); toast(en ? 'Copied' : 'കോപ്പി ചെയ്തു') } catch (x) {} return }
    if (b.id === 'ocAsk') { T.openAsk(`On-call case (${typeName(c.type)}). ${briefing(c)}\nPlease analyse: most likely causes first, what else I should check, and what to propose to my coordinator.`); return }
    if (b.id === 'ocClose') { c.closed = true; sv(); addDiary((en ? 'On-call: ' : 'On-call: ') + typeName(c.type) + ' — ' + (c.intake.tag || '') + ' ' + (c.intake.plant || '') + '. ' + (c.result || ''), {case: c.id}); toast(en ? 'Case saved' : 'കേസ് സേവ് ചെയ്തു'); draw(); return }
    if (b.id === 'ocSap') { T.openAsk(`Please write a professional, crisp and complete SAP on-call / maintenance notification report in English. Sections: Date/Time, Called by, Equipment / Tag, Problem reported, Investigation / Findings, Root cause (probable), Action taken, Current status, Follow-up / Recommendations.\n\nCall time: ${new Date(c.ts).toString()}\n${briefing(Object.assign({}, c, {}))}\nInstructions done: ${(c.steps || []).map(s => s.t + ' → ' + (s.res || (s.ok ? 'worked' : s.ok === false ? 'did not work' : ''))).join('; ')}\nRoot cause: ${c.root || ''}\nResult: ${c.result || ''}\nTime spent: ${c.minutes || ''} min`); return }
    if (b.id === 'ocOt') { try { const o = O(); const F = o.newForm(dayKey(c.ts)); o.F = F; F.call = true; const st = new Date(c.ts); F.start = pad(st.getHours()) + ':' + pad(st.getMinutes()); const m = st.getHours() * 60 + st.getMinutes() + (c.minutes || 60); F.end = pad(Math.floor(m / 60) % 24) + ':' + pad(m % 60); F.hours = Math.round((c.minutes || 60) / 60 * 100) / 100; F.note = typeName(c.type) + ' ' + (c.intake.tag || ''); o.renderAll(); while (document.querySelector('.tpage')) document.querySelector('.tpage .tback').click(); document.querySelector('#form').scrollIntoView({behavior: 'smooth'}); toast(en ? 'Check the OT form and Save' : 'OT ഫോം നോക്കി സേവ് ചെയ്യുക') } catch (x) { toast(String(x)) } return }
    if (b.id === 'ocNewT') { const n = prompt(en ? 'Name for this complaint type' : 'ഈ കംപ്ലയിന്റ് തരത്തിന് പേര്', c.intake.complaint || ''); if (!n) return; const checks = (c.checks || []).filter(Boolean).map(x => x.t).concat((c.steps || []).map(s => s.t)).filter(Boolean).map(s => M(s, s)); k.ctypes.push({id: 'u' + uid(), n: M(n, n), checks: checks.length ? checks : [M('—', '—')], next: M([], [])}); saveKB(); toast(en ? 'New complaint type saved' : 'പുതിയ കംപ്ലയിന്റ് തരം സേവ് ചെയ്തു'); draw(); return }
    if (b.id === 'ocDel' && confirm(en ? 'Delete this case?' : 'ഈ കേസ് മായ്ക്കട്ടെ?')) { k.cases = k.cases.filter(x => x !== c); saveKB(); p.querySelector('.tback').click() }
  });
}
window.otOnCall = openOnCall;
function cantFind(what, sys) {
  const V = K().versions; const vers = Object.entries(V).filter(x => x[1]).map(([a, b]) => a + ': ' + b).join('; ');
  const seen = prompt(S().lang !== 'ml' ? 'What do you see on the screen now? (optional)' : 'ഇപ്പോൾ സ്ക്രീനിൽ എന്താണ് കാണുന്നത്? (ഒഴിവാക്കാം)', '') || '';
  T.openAsk(`I cannot find this step / menu: "${what}". System: ${sys || 'not sure'}. My versions: ${vers || 'unknown'}. What I see now: ${seen || '—'}.\nPlease search the vendor's public documentation and forums for this version and tell me exactly where it is (menu path, button names, any renamed options), with the manual name and page if possible. If there are public pictures of that screen, show them.`);
}

/* ========== GUIDED PROCEDURES ========== */
const V = ' ⚠';
const PROCS = [
  {id: 'sm-reset', sys: 'Safety Manager', n: M('SM ഫോൾട്ട് റീസെറ്റ്', 'SM fault reset'), doc: ['EP-SM.MAN.6284', 'Reset key switch'], steps: [
    M('പെർമിറ്റ് / അനുമതി, ഓപ്പറേറ്ററെ അറിയിച്ചു', 'Permit / approval, operator informed'),
    M('Safety Builder തുറക്കുക → പ്രോജക്റ്റ് → Controller Management' + V, 'Open Safety Builder → project → Controller Management' + V),
    M('ശരിയായ കൺട്രോളർ (SM1 / SM2) തിരഞ്ഞെടുത്ത് ഓൺലൈനായി കണക്ട് ചെയ്യുക; പേര് ഉറപ്പാക്കുക' + V, 'Select the right controller (SM1 / SM2) and connect online; confirm the name' + V),
    M('ഡയഗ്നോസ്റ്റിക്സ് തുറന്ന് എല്ലാ മെസേജുകളും എഴുതിവെക്കുക (മൊഡ്യൂൾ, മെസേജ്, സമയം)' + V, 'Open diagnostics; write down every message (module, text, time)' + V),
    M('കാരണം കണ്ടെത്തി പരിഹരിക്കുക — കാരണം ഉള്ളപ്പോൾ ഫോൾട്ട് മായില്ല', 'Find and fix the cause — the fault will not clear while the cause is present'),
    M('ഓപ്പറേറ്റർ: റീസെറ്റ് ചെയ്താൽ എന്തെങ്കിലും നീങ്ങുമോ? സമ്മതവും പേരും', 'Operator: will anything move on reset? consent and name'),
    M('BKM-ലെ Reset key തിരിച്ച് വിടുക, അല്ലെങ്കിൽ remote reset (enable ആണെങ്കിൽ). ⚠ On-Line Modification നടക്കുമ്പോൾ ചെയ്യരുത്', 'Turn and release the Reset key on the BKM, or remote reset (if enabled). ⚠ Not during On-Line Modification'),
    M('ഡയഗ്നോസ്റ്റിക്സ് വീണ്ടും നോക്കുക — ഫോൾട്ട് മാഞ്ഞോ?', 'Check diagnostics again — cleared?'),
    M('Key OFF സ്ഥാനത്ത്, ഊരിയെടുത്തു; കാബിനറ്റ് പൂട്ടി', 'Key in OFF and removed; cabinet locked'),
    M('ഓപ്പറേറ്റർ, കോർഡിനേറ്റർ എന്നിവരെ അറിയിച്ചു; ഡയറിയിൽ / കേസിൽ രേഖപ്പെടുത്തി', 'Informed operator and coordinator; recorded in diary / case')]},
  {id: 'sm-force', sys: 'Safety Manager', n: M('SM ഫോഴ്സ് ഇടൽ', 'SM apply a force'), doc: ['EP-SM.MAN.6284', 'Force Enable key switch'], steps: [
    M('ബൈപ്പാസ് അനുമതി (ആര്, എത്ര സമയം), പെർമിറ്റ്, JSA / MOS', 'Bypass approval (who, how long), permit, JSA / MOS'),
    M('പകരം സംരക്ഷണം ഓപ്പറേറ്ററുമായി ഉറപ്പാക്കി', 'Compensating measures agreed with operator'),
    M('പോയിന്റ് ഉറപ്പാക്കുക: ടാഗ് + മൊഡ്യൂൾ / ചാനൽ — രണ്ട് തവണ, രണ്ടാമതൊരാളുമായി', 'Identify the point: tag + module / channel — twice, with a second person'),
    M('ആ പോയിന്റ് ഉപയോഗിക്കുന്ന മറ്റ് FLD പേജുകൾ നോക്കുക', 'Check other FLD sheets that use this point'),
    M('Force Enable key ON (അനുമതിക്ക് ശേഷം)', 'Force Enable key ON (after approval)'),
    M('Safety Builder → Controller Management → ഓൺലൈൻ → പോയിന്റ് തിരഞ്ഞെടുത്ത് ഫോഴ്സ് (പാസ്‌വേഡ്)' + V, 'Safety Builder → Controller Management → online → select point → force (password)' + V),
    M('Safety Builder ചെക്ക് ചെയ്യുന്നത്: key ON ആണോ, പോയിന്റിന് force enable "Yes" ആണോ — ഇല്ലെങ്കിൽ ഫോഴ്സ് പോകില്ല', 'Safety Builder checks: key ON and point force-enable "Yes" — otherwise the force is refused'),
    M('സിസ്റ്റത്തിലും DCS-ലും ഫോഴ്സ് കാണുന്നുണ്ടോ ഉറപ്പാക്കുക', 'Confirm the force on the system and the DCS'),
    M('ഫോഴ്സ് ലോഗ്, ഷിഫ്റ്റ് കൈമാറ്റം; ആപ്പിൽ റിമൈൻഡർ ചേർക്കുക', 'Force log, shift handover; add a reminder in the app')]},
  {id: 'sm-unforce', sys: 'Safety Manager', n: M('SM ഫോഴ്സ് മാറ്റൽ (അൺഫോഴ്സ്)', 'SM remove a force'), doc: ['EP-SM.MAN.6284', 'Force Enable key switch'], steps: [
    M('ഓപ്പറേറ്റർ: ഫോഴ്സ് മാറ്റിയാൽ ട്രിപ്പ് / നീക്കം ഉണ്ടാകുമോ? യഥാർത്ഥ സിഗ്നൽ ഇപ്പോൾ ശരിയാണോ?', 'Operator: will removing the force trip or move anything? Is the real signal healthy now?'),
    M('ശരിയായ പോയിന്റ് — ലോഗിൽ നിന്ന് ഒത്തുനോക്കുക', 'Correct point — match with the force log'),
    M('Safety Builder-ൽ ആ പോയിന്റ് മാത്രം അൺഫോഴ്സ് ചെയ്യുക' + V, 'Unforce only that point in Safety Builder' + V),
    M('⚠ വേറെ ഫോഴ്സുകൾ ഉണ്ടെങ്കിൽ Force Enable key ഓഫാക്കരുത് — key ഓഫാക്കിയാൽ എല്ലാ ഫോഴ്സും ഒരുമിച്ച് മാറും', '⚠ If other forces exist, do NOT turn the Force Enable key off — turning it off clears all forces'),
    M('വേറെ ഫോഴ്സ് ഇല്ലെങ്കിൽ: key OFF, ഊരിയെടുക്കുക (ഫോഴ്സ് ആവശ്യമില്ലാത്തപ്പോൾ key disabled ആയിരിക്കണം)', 'If no other forces: key OFF and removed (keep it disabled when forcing is not needed)'),
    M('"Forces active" ഇല്ലെന്ന് സിസ്റ്റത്തിലും DCS-ലും ഉറപ്പാക്കുക', 'Confirm no "forces active" on system and DCS'),
    M('ലോഗ് അടയ്ക്കുക, ഓപ്പറേറ്ററെ അറിയിക്കുക; ആപ്പിലെ റിമൈൻഡർ ✓ ചെയ്യുക', 'Close the log, inform operator; tick the reminder in the app')]},
  {id: 'bn-reset', sys: 'Bently Nevada 3500', n: M('Bently 3500 റാക്ക് റീസെറ്റ്', 'Bently 3500 rack reset'), doc: ['141526', ''], steps: [
    M('ഏത് മെഷീൻ, ഏത് ചാനൽ, Alert / Danger / Not OK — എഴുതിവെക്കുക', 'Which machine, which channel, Alert / Danger / Not OK — write it down'),
    M('ചാനൽ വാല്യൂ ഇപ്പോൾ സെറ്റ്പോയിന്റിന് താഴെയാണോ? (ഹൈ ആണെങ്കിൽ റീസെറ്റ് ചെയ്താലും വരും)', 'Is the value now below setpoint? (if still high it will return)'),
    M('Not OK ആണെങ്കിൽ ഗ്യാപ് വോൾട്ടേജ് (Rack Configuration Software / മോണിറ്റർ)' + V, 'If Not OK, check gap voltage (Rack Configuration Software / monitor)' + V),
    M('ഓപ്പറേറ്ററുടെ സമ്മതം; മെഷീൻ ഓടുന്നുണ്ടെങ്കിൽ ട്രിപ്പ് വോട്ടിംഗ് ഉറപ്പാക്കുക', 'Operator consent; if machine running, confirm trip voting'),
    M('റാക്ക് മുന്നിലെ Reset ബട്ടൺ (TDI / RIM) അല്ലെങ്കിൽ DCS / പിന്നിലെ remote reset കോൺടാക്ട്' + V, 'Front Reset button (TDI / RIM) or DCS / rear remote reset contact' + V),
    M('അലാറം LED ഓഫായോ, DCS-ൽ ക്ലിയർ ആയോ', 'Alarm LEDs off and alarm cleared on DCS?'),
    M('ഓപ്പറേറ്ററെ അറിയിച്ചു; ഡയറി / കേസിൽ രേഖപ്പെടുത്തി', 'Operator informed; recorded in diary / case')]},
  {id: 'dcs-chain', sys: 'Experion PKS', n: M('DCS: വാല്യൂ വരുന്നില്ല — ചെയിൻ പരിശോധന', 'DCS no value — signal chain check'), doc: ['EP03-490-520', ''], steps: [
    M('DCS: ബ്ലോക്ക് സ്റ്റാറ്റസ് (BAD / IOP / OOS), അലാറം സമയം, trend', 'DCS: block status (BAD / IOP / OOS), alarm time, trend'),
    M('ലൂപ്പ് കൺട്രോളിൽ ആണെങ്കിൽ ഓപ്പറേറ്ററുമായി MAN-ൽ', 'If in control, MAN with operator'),
    M('കാർഡ് / IOM LED, ചാനൽ ഡയഗ്നോസ്റ്റിക്സ്; മറ്റ് ചാനലുകൾ', 'Card / IOM LEDs, channel diagnostics; other channels'),
    M('മാർഷലിംഗിൽ ലൂപ്പ് കറന്റ് mA, ഫ്യൂസ്', 'Loop current mA at marshalling, fuse'),
    M('ഫീൽഡ്: ട്രാൻസ്മിറ്റർ, JB, കേബിൾ, ഇംപൾസ് ലൈൻ', 'Field: transmitter, JB, cable, impulse line'),
    M('ട്രിപ്പ് ലോജിക്കിൽ ഉണ്ടെങ്കിൽ ജോലിക്ക് മുമ്പ് ബൈപ്പാസ് അനുമതി', 'If part of trip logic, bypass approval before work'),
    M('ശരിയാക്കിയ ശേഷം വാല്യൂ ഒത്തുനോക്കുക (redundant / ഫീൽഡ് ഗേജ്), AUTO തിരികെ', 'After the fix compare with redundant / field gauge, back to AUTO')]}
];
function procById(id) { const base = PROCS.find(x => x.id === id); if (!base) return null; const ov = K().procs[id]; return ov ? Object.assign({}, base, {steps: ov.steps.map(s => M(s, s))}) : base }
function openProcs() {
  const en = S().lang !== 'ml';
  const p = page(L('procs'), `<p class="tsmall">${en ? '⚠ = menu names may differ on your version. Use "Can\'t find" and correct the step — it is saved for next time.' : '⚠ = മെനു പേരുകൾ നിങ്ങളുടെ വേർഷനിൽ മാറാം. "കണ്ടില്ല" ഉപയോഗിക്കുക, ശരിയായത് സ്റ്റെപ്പിൽ തിരുത്തുക — അടുത്ത തവണ അത് കിട്ടും.'}</p>` + PROCS.map(x => `<button class="tbtn" style="display:block;width:100%;text-align:left" data-pr="${x.id}">🪜 ${h(tx(x.n))} <span class="tsmall">· ${h(x.sys)}${K().procs[x.id] ? ' · ✎' : ''}</span></button>`).join(''));
  p.addEventListener('click', e => { const b = e.target.closest('[data-pr]'); if (b) runProc(b.dataset.pr) });
}
function runProc(id, kase) {
  const en = S().lang !== 'ml'; const P = procById(id); if (!P) return;
  let i = 0; const res = []; const t0 = Date.now();
  const p = page(tx(P.n), `<div id="prV"></div>`, () => { AN && AN.stepNotify && AN.stepNotify('', '') });
  const draw = () => {
    const steps = P.steps.map(tx);
    $q('#prV', p).innerHTML = steps.map((s, k) => `<div class="tcard" style="opacity:${k > i ? .45 : 1};border-color:${k < i ? '#5df2a0' : k === i ? '#3cf2ff' : '#1d2d52'}"><div style="font-size:${k === i ? 18 : 15}px">${k + 1}. ${h(s)}</div>${k === i ? `<div><button class="tbtn pri" data-ok="1">✓ ${L('done')}</button>${rb(s)}<button class="tbtn" data-cf="${k}">${L('cantfind')}</button><button class="tbtn" data-ed="${k}">✎ ${L('edit')}</button></div>` : ''}${res[k] ? `<div class="tsmall">✓ ${fmtT(res[k])}</div>` : ''}</div>`).join('') +
      (P.doc ? `<button class="tbtn" data-doc="${h(P.doc[0])}" data-ref="${h(P.doc[1])}">📄 ${h(P.doc[0])} ${h(P.doc[1])}</button>` : '') +
      (i >= steps.length ? `<div class="tcard" style="border-color:#5df2a0">✅ ${en ? 'All steps done' : 'എല്ലാ സ്റ്റെപ്പും പൂർത്തിയായി'} (${Math.round((Date.now() - t0) / 60000)} min)</div>` : '');
    if (AN && AN.stepNotify) AN.stepNotify(i < steps.length ? tx(P.n) + ' — ' + (i + 1) + '/' + steps.length : '', i < steps.length ? steps[i] : '');
    if (i < steps.length && S().autoRead && !(window.otInWorkHours && otInWorkHours())) rawSpeak3(steps[i]);
  };
  draw();
  p.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.ok) { res[i] = Date.now(); i++; tg(12); draw(); if (i >= P.steps.length) { addDiary((en ? 'Procedure done: ' : 'പ്രൊസീജർ പൂർത്തിയാക്കി: ') + tx(P.n) + (kase && kase.intake.tag ? ' — ' + kase.intake.tag : '')); if (kase) { kase.steps.push({t: tx(P.n), ok: true, res: 'procedure completed'}); saveKB() } } return }
    if (d.cf) { cantFind(tx(P.steps[+d.cf]), P.sys); return }
    if (d.ed) { const k2 = +d.ed; const cur = tx(P.steps[k2]); const v = prompt(en ? 'Correct this step for your site (saved for next time)' : 'നിങ്ങളുടെ സൈറ്റിന് ശരിയായ രീതിയിൽ തിരുത്തുക (അടുത്ത തവണയ്ക്ക് സേവ് ആകും)', cur); if (v && v !== cur) { const steps = P.steps.map(tx); steps[k2] = v; K().procs[id] = {steps}; saveKB(); P.steps = steps.map(s => M(s, s)); draw() } return }
    if (d.doc) openDocs(d.doc, d.ref);
  });
}

/* ========== DOCUMENT LIBRARY ========== */
let local = {};
const refreshLocal = () => { try { local = JSON.parse(AN && AN.docList ? AN.docList() : '{}') } catch (e) { local = {} } };
const fid = id => id.replace(/[^A-Za-z0-9._-]/g, '_');
function viewerUrl(id, pg) { return `pdfjs/web/viewer.html?file=${encodeURIComponent('/local-docs/' + fid(id) + '.pdf')}#page=${parseInt(pg) || 1}` }
function openPdf(doc, pg) {
  refreshLocal();
  if (local[fid(doc.id)]) {
    const v = page(doc.id + (pg ? ' · p.' + pg : ''), `<iframe src="${viewerUrl(doc.id, pg)}" style="width:100%;height:calc(100vh - 90px);border:0;border-radius:12px;background:#fff"></iframe>`);
    v.style.paddingBottom = '8px';
  } else if (doc.url) { const u = doc.url + (pg ? '#page=' + parseInt(pg) : ''); AN && AN.openUrl ? AN.openUrl(u) : window.open(u, '_blank') }
  else toast(S().lang !== 'ml' ? 'Add this PDF from your phone first (Add my copy)' : 'ആദ്യം ഈ PDF ഫോണിൽ നിന്ന് ചേർക്കുക (എന്റെ കോപ്പി ചേർക്കുക)');
}
let docPage = null;
window.otDoc = (j) => { if (!docPage || !document.body.contains(docPage)) return; const el = $q(`[data-st="${CSS.escape(j.id)}"]`, docPage); if (!el) return; el.textContent = j.err ? '✗ ' + j.err : j.done ? '✓ ' + (S().lang !== 'ml' ? 'saved offline' : 'ഓഫ്‌ലൈനായി സേവ് ചെയ്തു') : (j.pct >= 0 ? j.pct + '%' : Math.round((j.got || 0) / 1e6) + ' MB'); if (j.done || j.err) { refreshLocal(); queueNext() } };
let queue = [];
function queueNext() { const n = queue.shift(); if (n && AN) AN.docDownload(n.id, n.url) }
function openDocs(focusId, focusRef) {
  const en = S().lang !== 'ml'; const D = window.DOCS || []; refreshLocal();
  let changed = []; try { changed = JSON.parse(AN && AN.docChanged ? AN.docChanged() : '[]') } catch (e) {}
  if (AN && AN.docWatch) AN.docWatch(JSON.stringify(D.filter(d => d.kind === 'public' && d.url).map(d => ({id: d.id, url: d.url}))));
  const brands = [...new Set(D.map(d => d.brand))];
  const badge = k => k === 'public' ? `<span class="tchip" style="border-color:#5df2a0">${en ? 'free download' : 'സൗജന്യം'}</span>` : k === 'portal' ? `<span class="tchip" style="border-color:#ffb347">${en ? 'vendor login' : 'ലോഗിൻ വേണം'}</span>` : `<span class="tchip">${en ? 'plant records' : 'പ്ലാന്റ് രേഖ'}</span>`;
  const p = page(L('docs'), `
   <div class="tcard"><input class="tin" id="dcQ" placeholder="${en ? 'Search manuals and topics (e.g. force, overspeed test, reset)' : 'മാനുവലുകളും വിഷയങ്ങളും തിരയുക (ഉദാ: force, overspeed test, reset)'}">
    <button class="tbtn pri" id="dcAll">⬇ ${en ? 'Download all free manuals' : 'എല്ലാ സൗജന്യ മാനുവലുകളും ഡൗൺലോഡ് ചെയ്യുക'}</button><button class="tbtn" id="dcChk">${en ? 'Check for new versions now' : 'പുതിയ പതിപ്പ് ഇപ്പോൾ നോക്കുക'}</button>
    <div class="tsmall">${en ? 'Official sources only. Downloaded PDFs stay inside the app and open offline at the right page. Every Saturday the app checks for newer versions and asks before downloading.' : 'ഔദ്യോഗിക സ്ഥലങ്ങളിൽ നിന്ന് മാത്രം. ഡൗൺലോഡ് ചെയ്ത PDF ആപ്പിനുള്ളിൽ തന്നെ, ഓഫ്‌ലൈനായി ശരിയായ പേജിൽ തുറക്കും. എല്ലാ ശനിയാഴ്ചയും പുതിയ പതിപ്പ് നോക്കി, ഡൗൺലോഡ് ചെയ്യട്ടെ എന്ന് ചോദിക്കും.'}</div>
    ${changed.length ? `<div class="tcard" style="border-color:#ffb347">🆕 ${en ? 'May have newer versions' : 'പുതിയ പതിപ്പ് ഉണ്ടാകാം'}: ${changed.map(h).join(', ')} <button class="tbtn" id="dcUpd">${en ? 'Download again' : 'വീണ്ടും ഡൗൺലോഡ് ചെയ്യുക'}</button></div>` : ''}</div>
   <div id="dcL"></div>`);
  docPage = p;
  const draw = () => {
    const q = $q('#dcQ', p).value.toLowerCase();
    $q('#dcL', p).innerHTML = brands.map(b => { const L2 = D.filter(d => d.brand === b && (!q || (d.title + ' ' + d.id + ' ' + d.refs.map(r => r[0]).join(' ')).toLowerCase().includes(q))); if (!L2.length) return ''; return `<h3>${h(b)}</h3>` + L2.map(d => { const have = !!local[fid(d.id)]; const refs = d.refs.filter(r => !q || r[0].toLowerCase().includes(q) || d.title.toLowerCase().includes(q)); return `<details class="tcard tsec" ${focusId === d.id || (q && refs.length) ? 'open' : ''}><summary>${have ? '📗' : '📄'} <span class="tmono">${h(d.id)}</span> — ${h(d.title)}</summary><div class="tsmall">${en ? 'Revision' : 'പതിപ്പ്'}: ${h(d.rev)} ${badge(d.kind)} <span data-st="${h(d.id)}">${have ? '✓ ' + (en ? 'offline' : 'ഓഫ്‌ലൈൻ') + ' · ' + Math.round(local[fid(d.id)].size / 1e5) / 10 + ' MB' : ''}</span></div>${d.note ? `<div class="tsmall">ℹ ${h(d.note)}</div>` : ''}
        <div>${have ? `<button class="tbtn pri" data-op="${h(d.id)}">📖 ${en ? 'Open' : 'തുറക്കുക'}</button>` : ''}${d.url && d.kind === 'public' ? `<button class="tbtn" data-dl="${h(d.id)}">⬇ ${have ? (en ? 'Update' : 'പുതുക്കുക') : (en ? 'Download' : 'ഡൗൺലോഡ്')}</button>` : ''}${d.url && d.kind !== 'public' ? `<button class="tbtn" data-web="${h(d.id)}">🌐 ${en ? 'Vendor portal' : 'വെണ്ടർ പോർട്ടൽ'}</button>` : ''}<button class="tbtn" data-add="${h(d.id)}">📥 ${en ? 'Add my copy' : 'എന്റെ കോപ്പി ചേർക്കുക'}</button>${have ? `<button class="tbtn warn" data-rm="${h(d.id)}">✕</button>` : ''}</div>
        ${refs.length ? `<div style="margin-top:6px">${refs.map(r => `<div class="trow" data-pg="${h(d.id)}" data-p="${h(String(r[1]).split(/[^\d]/)[0])}" style="cursor:pointer"><span>${h(r[0])}${r[2] ? ' <span class="tsmall">' + h(r[2]) + '</span>' : ''}</span><b class="tmono">p. ${h(r[1])}</b></div>`).join('')}</div>` : ''}
        ${d.kind !== 'public' ? `<div class="tsmall">${en ? 'Found the page in your copy? Add it:' : 'നിങ്ങളുടെ കോപ്പിയിൽ പേജ് കണ്ടെത്തിയോ? ചേർക്കുക:'} <button class="tbtn" data-addref="${h(d.id)}">+ ${en ? 'page reference' : 'പേജ് റഫറൻസ്'}</button></div>` : ''}</details>` }).join('') }).join('');
  };
  // user page refs stored in KB.docrefs
  const kb = KB(); kb.docrefs = kb.docrefs || {}; D.forEach(d => { (kb.docrefs[d.id] || []).forEach(r => { if (!d.refs.some(x => x[0] === r[0] && x[1] === r[1])) d.refs.push(r) }) });
  draw(); $q('#dcQ', p).oninput = draw;
  if (focusRef) { $q('#dcQ', p).value = focusRef; draw() }
  const byId = id => D.find(d => d.id === id);
  $q('#dcAll', p).onclick = () => { if (!AN) { toast('Only in the app'); return } queue = D.filter(d => d.kind === 'public' && d.url && !local[fid(d.id)]); toast((en ? 'Downloading ' : 'ഡൗൺലോഡ് ചെയ്യുന്നു: ') + queue.length); queueNext() };
  $q('#dcChk', p).onclick = () => { if (!AN) return; toast(en ? 'Checking…' : 'നോക്കുന്നു…'); window.otDocCheck = r => { toast((r.length ? r.length : 0) + (en ? ' changed' : ' മാറ്റം')); p.querySelector('.tback').click(); openDocs() }; AN.docCheckNow() };
  const up = $q('#dcUpd', p); if (up) up.onclick = () => { queue = changed.map(byId).filter(Boolean); queueNext() };
  p.addEventListener('click', e => {
    const el = e.target.closest('[data-op],[data-dl],[data-web],[data-add],[data-rm],[data-pg],[data-addref]'); if (!el) return; const d = el.dataset;
    if (d.op) openPdf(byId(d.op));
    if (d.dl) { if (!AN) { window.open(byId(d.dl).url, '_blank'); return } queue.unshift(byId(d.dl)); queueNext() }
    if (d.web) { const u = byId(d.web).url; AN && AN.openUrl ? AN.openUrl(u) : window.open(u, '_blank') }
    if (d.add) { if (AN && AN.docPick) AN.docPick(d.add) }
    if (d.rm && confirm(en ? 'Remove the offline copy?' : 'ഓഫ്‌ലൈൻ കോപ്പി മായ്ക്കട്ടെ?')) { AN.docDelete(d.rm); refreshLocal(); draw() }
    if (d.pg) openPdf(byId(d.pg), d.p);
    if (d.addref) { const t = prompt(en ? 'Topic (e.g. Force Enable key switch)' : 'വിഷയം (ഉദാ: Force Enable key switch)'); if (!t) return; const pg = prompt(en ? 'Page number' : 'പേജ് നമ്പർ'); if (!pg) return; (kb.docrefs[d.addref] = kb.docrefs[d.addref] || []).push([t, pg, 'my copy']); byId(d.addref).refs.push([t, pg, 'my copy']); saveKB(); draw() }
  });
}
window.otDocs = openDocs;

planReminders();
window.otT3 = {PROCS, procById, openHub, go, openDiary, openProcs, runProc, openCases, openSettings, openDocs, openOnCall, addDiary, searchDiary, speak: rawSpeak3, stopSpeak, L, K, planReminders, fmtT, dayKey};
})();
