/* Control & Safety Toolkit — HUD home (optional), Assistant voice assistant, OT as a module.
   Assistant never speaks on its own during work hours; voice can be muted with one tap. */
(() => { try {
const AN = window.Android || null;
const T = window.otTools, X = window.otT3; if (!T || !X) return;
const O = () => window.OT || {}, S = () => O().S || {};
const $q = (s, r = document) => r.querySelector(s);
const h = T.h, en = () => S().lang !== 'ml';
const pad = n => String(n).padStart(2, '0');
const toast = m => { try { O().toast(m) } catch (e) {} };
const save = () => { try { O().saveLocal() } catch (e) {} };

/* ---------- work hours (from phone-mode settings) ---------- */
function cfg() { try { return JSON.parse(AN && AN.getCfg ? AN.getCfg() : '{}') } catch (e) { return {} } }
function inWorkHours(d = new Date()) {
  const c = cfg(); const ws = c.workS || '06:30', we = c.workE || '14:30';
  if ((S().rest || [5, 6]).includes(d.getDay())) return false;
  if ((S().leave || []).includes(d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()))) return false;
  const m = d.getHours() * 60 + d.getMinutes(), a = +ws.slice(0, 2) * 60 + +ws.slice(3), b = +we.slice(0, 2) * 60 + +we.slice(3);
  return m >= a && m < b;
}
window.otInWorkHours = inWorkHours;
const voiceOn = () => S().holmesVoice !== false;
// guard every read-aloud: during work hours ask first (prevents an accidental sound on duty)
const rawSpeak = X.speak;
function guardedSpeak(text, auto) {
  if (auto) { if (!voiceOn() || inWorkHours()) return; return rawSpeak(text) }
  if (inWorkHours() && !confirm(en() ? 'Work hours — read aloud anyway?' : 'ഇപ്പോൾ ഡ്യൂട്ടി സമയമാണ് — എന്നിട്ടും ഉറക്കെ വായിക്കട്ടെ?')) return;
  rawSpeak(text);
}
window.otSpeakG = t => guardedSpeak(t, false);

/* ---------- status ---------- */
function status() {
  const k = X.K(); const now = new Date(); const ym = now.getFullYear() + '-' + pad(now.getMonth() + 1);
  const open = k.diary.filter(d => d.task && !d.done);
  const next = open.filter(d => d.due && d.due > Date.now()).sort((a, b) => a.due - b.due)[0];
  let onc = null; try { onc = JSON.parse(AN.permStatus()).oncallTonight } catch (e) {}
  const ot = (O().E || []).filter(e => (e.date || '').startsWith(ym)).reduce((a, e) => a + (+e.hours || 0), 0);
  let ring = '—'; try { ring = AN.ringerMode() } catch (e) {}
  return {open, next, onc, ot: Math.round(ot * 10) / 10, ring, work: inWorkHours()};
}
function greetingText(st) {
  const H = new Date().getHours(); const E = en();
  const g = E ? (H < 12 ? 'Good morning' : H < 17 ? 'Good afternoon' : 'Good evening') : (H < 12 ? 'ഗുഡ് മോണിംഗ്' : H < 17 ? 'ഗുഡ് ആഫ്റ്റർനൂൺ' : 'ഗുഡ് ഈവനിംഗ്');
  const parts = [g + '.'];
  if (st.onc) parts.push(E ? 'You are on call tonight.' : 'ഇന്ന് രാത്രി നിങ്ങൾക്ക് On-call ഉണ്ട്.');
  if (st.open.length) parts.push(E ? `${st.open.length} task${st.open.length > 1 ? 's' : ''} open: ${st.open.slice(0, 2).map(d => d.txt).join('; ')}.` : `${st.open.length} ജോലികൾ ബാക്കിയുണ്ട്: ${st.open.slice(0, 2).map(d => d.txt).join('; ')}.`);
  else parts.push(E ? 'No open tasks.' : 'ബാക്കിയുള്ള ജോലികളില്ല.');
  return parts.join(' ');
}

/* ---------- HUD ---------- */
const css = document.createElement('style');
css.textContent = `
#hud{position:fixed;inset:0;z-index:65;color:#e6eefb;font:15px/1.4 system-ui,sans-serif;overflow:hidden;background:#02060f}
#hud.sky{background:rgba(2,6,15,.58)}
#hud canvas{position:absolute;inset:0;width:100%;height:100%}
#hud .hw{position:relative;height:100%;display:flex;flex-direction:column;overflow-y:auto;overscroll-behavior:contain;padding:calc(14px + var(--sat,env(safe-area-inset-top))) 14px calc(14px + var(--sab,env(safe-area-inset-bottom)))}
#hud .hh{text-align:center}
#hud .hh b{display:block;letter-spacing:.22em;font-size:17px;text-shadow:0 0 12px rgba(60,242,255,.6)}
#hud .hh i{color:#3cf2ff;font-family:Georgia,serif;font-size:12px}
#hud .ht{position:absolute;top:calc(14px + var(--sat,env(safe-area-inset-top)));left:14px;font-size:12px;color:#8fa3c6;text-align:left}
#hud .hm{position:absolute;top:calc(10px + var(--sat,env(safe-area-inset-top)));right:10px;background:rgba(10,30,60,.7);border:1px solid #1d4c66;color:#e6eefb;border-radius:999px;width:42px;height:42px;font-size:18px}
#hud .hc{flex:1;position:relative;min-height:300px}
#hud .core{position:absolute;left:50%;top:50%;width:132px;height:132px;margin:-66px 0 0 -66px;border-radius:50%;border:2px solid #3cf2ff;background:radial-gradient(circle,#0e3a5c 0%,#071a2e 70%);box-shadow:0 0 28px rgba(60,242,255,.45),inset 0 0 22px rgba(60,242,255,.35);display:grid;place-items:center;color:#e8fdff;-webkit-tap-highlight-color:transparent}
#hud .core svg{width:58px;height:58px;filter:drop-shadow(0 0 6px #3cf2ff)}
#hud .core.on{border-color:#ff4fd8;box-shadow:0 0 40px rgba(255,79,216,.7),inset 0 0 26px rgba(255,79,216,.45);animation:hpulse 1.2s infinite}
@keyframes hpulse{50%{transform:scale(1.05)}}
#hud .pn{position:absolute;width:42%;max-width:170px;background:rgba(8,24,46,.82);border:1px solid #1d4c66;border-radius:12px;padding:8px 10px;font-size:11px;color:#8fa3c6;letter-spacing:.08em}
#hud .pn b{display:block;color:#e6eefb;font-size:15px;letter-spacing:0;margin-top:2px}
#hud .say{min-height:40px;margin:6px 0 10px;text-align:center;font-size:14px;color:#cfe9ff;background:rgba(8,24,46,.75);border:1px solid #3cf2ff55;border-radius:12px;padding:8px 10px}
#hud .mg{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
#hud .mg button{background:rgba(14,37,71,.88);border:1px solid #1d4c66;color:#e6eefb;border-radius:12px;min-height:64px;font-size:13px;padding:6px}
#hud .mg button.k{border-color:#3cf2ff;box-shadow:0 0 10px rgba(60,242,255,.25)}
#hud .mg button span{display:block;font-size:20px;margin-bottom:2px}
body.hud-on .tfab{display:none}
#hHome{position:fixed;z-index:61;left:50%;transform:translateX(-50%);bottom:calc(24px + var(--sab,env(safe-area-inset-bottom)));background:rgba(8,24,46,.9);border:1px solid #3cf2ff;color:#e6eefb;border-radius:999px;padding:10px 16px;font-size:13px;box-shadow:0 0 14px rgba(60,242,255,.35)}
body.hud-on #hHome{display:none}`;
document.head.appendChild(css);

const hud = document.createElement('div'); hud.id = 'hud';
hud.innerHTML = `<canvas></canvas><div class="hw">
 <div class="ht" id="hClock"></div><button class="hm" id="hMute" aria-label="Assistant voice"></button>
 <div class="hh"><b>INTERLOCK HOLMES</b><i>Instrumentation · Control · Safety</i></div>
 <div class="hc"><button class="core" id="hCore" aria-label="Talk to Assistant"><svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2.4"><rect x="11" y="9" width="18" height="22" rx="2"/><text x="20" y="25" text-anchor="middle" fill="currentColor" stroke="none" style="font:700 13px sans-serif">&amp;</text></svg></button>
  <div class="pn" id="pOn" style="left:0;top:4%"></div><div class="pn" id="pTask" style="right:0;top:4%"></div>
  <div class="pn" id="pOt" style="left:0;bottom:4%"></div><div class="pn" id="pPh" style="right:0;bottom:4%"></div></div>
 <div class="say" id="hSay"></div>
 <div class="mg">
  <button class="k" data-m="oncall"><span>📞</span><t data-l="oncall"></t></button><button data-m="diary"><span>🎙️</span><t data-l="diary"></t></button><button data-m="ot"><span>⏱</span>OT log</button>
  <button data-m="procs"><span>🪜</span><t data-l="procs"></t></button><button data-m="docs"><span>📄</span><t data-l="docs"></t></button><button data-m="more"><span>⊞</span><t data-l="more"></t></button>
 </div></div>`;
document.body.appendChild(hud);
const homeBtn = document.createElement('button'); homeBtn.id = 'hHome'; homeBtn.textContent = '◉ Assistant'; document.body.appendChild(homeBtn);
homeBtn.onclick = () => (window.otGoHome ? otGoHome() : showHud());

const LBL = {oncall: ['പുതിയ കോൾ', 'New call'], diary: ['ഡയറി', 'Diary'], procs: ['പ്രൊസീജർ', 'Procedures'], docs: ['മാനുവലുകൾ', 'Manuals'], more: ['കൂടുതൽ', 'More']};
function labels() { hud.querySelectorAll('[data-l]').forEach(t => t.textContent = LBL[t.dataset.l][en() ? 1 : 0]) }
function refresh() {
  const st = status(), E = en();
  $q('#pOn', hud).innerHTML = `ON-CALL<b style="color:${st.onc ? '#ffb347' : '#e6eefb'}">${st.onc ? (E ? 'Tonight' : 'ഇന്ന് രാത്രി') : (E ? 'Not tonight' : 'ഇന്നില്ല')}</b>`;
  $q('#pTask', hud).innerHTML = `${E ? 'TASKS' : 'ജോലികൾ'}<b>${st.open.length} ${E ? 'open' : 'ബാക്കി'}</b>${st.next ? `<span style="font-size:10px;letter-spacing:0">⏰ ${X.fmtT(st.next.due)}</span>` : ''}`;
  $q('#pOt', hud).innerHTML = `OT · ${new Date().toLocaleDateString('en-GB', {month: 'short'}).toUpperCase()}<b style="color:#5df2a0">${st.ot} h</b>`;
  $q('#pPh', hud).innerHTML = `${E ? 'PHONE' : 'ഫോൺ'}<b>${({silent: E ? 'Silent' : 'സൈലന്റ്', vibrate: E ? 'Vibrate' : 'വൈബ്രേറ്റ്', normal: E ? 'Ringing' : 'റിങ്'})[st.ring] || '—'}</b>${st.work ? `<span style="font-size:10px;letter-spacing:0">${E ? 'work hours' : 'ഡ്യൂട്ടി സമയം'}</span>` : ''}`;
  $q('#hMute', hud).textContent = voiceOn() ? '🔊' : '🔇';
  const d = new Date(); $q('#hClock', hud).innerHTML = `<b style="font-size:20px;color:#e6eefb">${pad(d.getHours())}:${pad(d.getMinutes())}</b><br>${d.toLocaleDateString('en-GB', {weekday: 'short', day: 'numeric', month: 'short'})}`;
  if (!$q('#hSay', hud).dataset.busy) $q('#hSay', hud).textContent = greetingText(st);
  labels();
}
function bg() { hud.classList.toggle('sky', S().hudBg === 'sky') }
window.otHudBg = bg;
const homeStyle = () => S().homeStyle || 'a';
function bgMedia(on) { document.querySelectorAll('.vbg').forEach(v => { try { on ? (v.src && v.play().catch(() => {})) : v.pause() } catch (e) {} }) }
function showHud() { if (homeStyle() !== 'hud') return; hud.hidden = false; if (S().hudBg !== 'sky') bgMedia(false); document.body.classList.add('hud-on'); bg(); refresh(); startAnim() }
function showOT() { hud.hidden = true; bgMedia(true); document.body.classList.remove('hud-on'); stopAnim(); window.scrollTo(0, 0) }
window.otShowHud = showHud; window.otShowOT = showOT;
const goOT = () => (window.otGoOT ? otGoOT() : showOT());

/* ---------- canvas animation: circuit traces, rings around the core, pulses ---------- */
const cv = hud.querySelector('canvas'), g = cv.getContext('2d'); let W = 0, H = 0, dpr = 1, traces = [], raf = 0, last = 0, pulses = [];
function layout() {
  dpr = Math.min(1.5, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr;
  traces = []; let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 22; i++) { const y = rnd() * H, x0 = rnd() < .5 ? 0 : W, dir = x0 ? -1 : 1, l1 = 30 + rnd() * 90, b = (rnd() < .5 ? -1 : 1) * (14 + rnd() * 30), l2 = 40 + rnd() * 120; traces.push([[x0, y], [x0 + dir * l1, y], [x0 + dir * (l1 + Math.abs(b)), y + b], [x0 + dir * (l1 + Math.abs(b) + l2), y + b]]) }
  pulses = Array.from({length: 12}, (_, i) => ({t: i % traces.length, p: Math.random(), s: .12 + Math.random() * .25}));
}
function coreXY() { const c = $q('#hCore', hud).getBoundingClientRect(); return [c.left + c.width / 2, c.top + c.height / 2] }
function frame(ts) {
  raf = requestAnimationFrame(frame); if (ts - last < 33) return; const dt = Math.min(.1, (ts - last) / 1000); last = ts;
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
  if (S().hudBg !== 'sky') { g.fillStyle = 'rgba(255,255,255,.05)'; for (let y = 10; y < H; y += 22) for (let x = 10; x < W; x += 22) g.fillRect(x, y, 1, 1) }
  g.lineWidth = 1.2; g.strokeStyle = 'rgba(31,169,196,.35)';
  traces.forEach(t => { g.beginPath(); g.moveTo(t[0][0], t[0][1]); t.slice(1).forEach(p => g.lineTo(p[0], p[1])); g.stroke(); const e = t[t.length - 1]; g.beginPath(); g.arc(e[0], e[1], 2.5, 0, 7); g.stroke() });
  pulses.forEach(pu => { const t = traces[pu.t]; pu.p += pu.s * dt; if (pu.p > 1) { pu.p = 0; pu.t = Math.floor(Math.random() * traces.length) }
    let L = 0; const seg = []; for (let i = 1; i < t.length; i++) { const l = Math.hypot(t[i][0] - t[i - 1][0], t[i][1] - t[i - 1][1]); seg.push(l); L += l }
    let d = pu.p * L; for (let i = 0; i < seg.length; i++) { if (d <= seg[i]) { const f = d / seg[i], x = t[i][0] + (t[i + 1][0] - t[i][0]) * f, y = t[i][1] + (t[i + 1][1] - t[i][1]) * f; const gr = g.createRadialGradient(x, y, 0, x, y, 9); gr.addColorStop(0, 'rgba(232,253,255,1)'); gr.addColorStop(.3, 'rgba(60,242,255,.8)'); gr.addColorStop(1, 'rgba(60,242,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); break } d -= seg[i] } });
  const [cx, cy] = coreXY(), tt = ts / 1000, listening = $q('#hCore', hud).classList.contains('on');
  const rings = [[86, '#3cf2ff', 3, [120, 40, 60, 40], .25], [104, '#ff4fd8', 1.6, [30, 14], -.18], [122, '#1d6c8c', 1.2, [4, 8], .08]];
  rings.forEach(([r, c, w, dash, sp]) => { g.save(); g.translate(cx, cy); g.rotate(tt * sp * (listening ? 3 : 1)); g.setLineDash(dash); g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); g.restore() });
  g.setLineDash([]);
  for (let i = 0; i < 3; i++) { const ph = (tt * .45 + i / 3) % 1; g.strokeStyle = `rgba(60,242,255,${(1 - ph) * .35})`; g.lineWidth = 1.5; g.beginPath(); g.arc(cx, cy, 70 + ph * 90, 0, 7); g.stroke() }
}
function startAnim() { if (!raf) { layout(); raf = requestAnimationFrame(frame) } }
function stopAnim() { cancelAnimationFrame(raf); raf = 0 }
addEventListener('resize', () => { if (raf) layout() });
document.addEventListener('visibilitychange', () => { if (document.hidden) stopAnim(); else if (!hud.hidden) startAnim() });
setInterval(() => { if (!hud.hidden) refresh() }, 30000);

/* ---------- voice commands ---------- */
let cmdOn = false;
const core = $q('#hCore', hud), sayEl = $q('#hSay', hud);
function say(t, speakIt) { window.otHolmesSayHook && otHolmesSayHook(t); sayEl.dataset.busy = '1'; sayEl.textContent = t; clearTimeout(say.t); say.t = setTimeout(() => { delete sayEl.dataset.busy; refresh() }, 12000); if (speakIt) guardedSpeak(t, true) }
function listen() {
  if (cmdOn) { T.voiceStop(); return }
  cmdOn = true; core.classList.add('on'); window.otHolmesListening && otHolmesListening(true); say(en() ? 'Listening… e.g. "new call", "open diary", "SM reset", "today 2:30 to 3:30 OT"' : 'കേൾക്കുന്നു… ഉദാ: "പുതിയ കോൾ", "ഡയറി", "SM റീസെറ്റ്", "ഇന്ന് 2:30 മുതൽ 3:30 വരെ OT"');
  T.voiceStart('cmd', () => { cmdOn = false; core.classList.remove('on'); window.otHolmesListening && otHolmesListening(false) });
}
const prevVoice = window.otVoice;
window.otVoice = ev => {
  if (cmdOn && ev.type === 'partial' && ev.text) say('🎙 ' + ev.text);
  if (cmdOn && ev.type === 'final' && ev.text) { const t = ev.text; T.voiceStop(); cmdOn = false; core.classList.remove('on'); window.otHolmesListening && otHolmesListening(false); handle(t); return }
  prevVoice && prevVoice(ev);
};
function handle(raw) {
  if (window.otAssist && otAssist(raw)) return;
  const s = ' ' + raw.toLowerCase() + ' ', E = en(); const has = (...w) => w.some(x => s.includes(x));
  say('🎙 ' + raw);
  // OT entry with time/hours
  const P = window.otParseVoice ? window.otParseVoice(raw) : null;
  if (P && P.ok && has('ot', 'ഓവർടൈം', 'ഓടി', 'overtime', 'മുതൽ', ' to ', 'മണിക്കൂർ', 'hour')) { goOT(); window.otApplyVoice(raw, false); return }
  if (has('പുതിയ കോൾ', 'new call', 'കോൾ വന്നു', 'on call', 'ഓൺ കോൾ')) return X.openOnCall();
  if (has('റീസെറ്റ്', 'reset')) { if (has('bently', 'ബെൻലി', 'ബെന്റ്ലി', 'ബെൻറ്ലി', 'rack', 'റാക്ക്')) return X.runProc('bn-reset'); return X.runProc('sm-reset') }
  if (has('ഫോഴ്സ്', 'force')) return X.runProc(has('അൺ', 'മാറ്റ', 'remove', 'un', 'നീക്ക') ? 'sm-unforce' : 'sm-force');
  if (has('വാല്യൂ', 'value', 'reading', 'റീഡിംഗ്')) return X.runProc('dcs-chain');
  if (has('ചുരുക്കം', 'summary', 'ഇന്ന് എന്ത്', 'what\'s today', 'status')) { const st = status(); const k = X.K(); const today = k.diary.filter(d => X.dayKey(d.ts) === X.dayKey(Date.now())); const t = greetingText(st) + ' ' + (today.length ? (E ? 'Today you noted: ' : 'ഇന്ന് എഴുതിയത്: ') + today.map(d => d.txt).join('. ') : ''); say(t); guardedSpeak(t, false); return }
  if (has('ഓർമ്മിപ്പിക്ക', 'remind', 'പറഞ്ഞു', 'asked', 'told', 'ചെയ്യാൻ', 'ഡയറിയിൽ', 'note ', 'കുറിച്ച്', 'എഴുത്')) { X.addDiary(raw.replace(/^(ഡയറിയിൽ|note)\s*/i, '')).then(e => say((e && e.task ? (E ? 'Saved as a task' : 'ജോലിയായി സേവ് ചെയ്തു') + (e.due ? ' — ⏰ ' + X.fmtT(e.due) : '') : (E ? 'Saved to diary' : 'ഡയറിയിൽ സേവ് ചെയ്തു')), true)); return }
  if (has('ഡയറി', 'diary', 'ജോലികൾ', 'tasks')) return X.openDiary();
  if (has('പ്ലാന്റ്', 'plant', 'process', 'പ്രോസസ്')) return window.otPlantOps && otPlantOps();
  if (has('ot', 'ഓവർടൈം', 'overtime', 'കലണ്ടർ')) return goOT();
  if (has('മാനുവൽ', 'manual', 'pdf', 'ഡോക്യുമെന്റ്')) return X.openDocs();
  if (has('പ്രൊസീജർ', 'procedure')) return X.openProcs();
  if (has('ലോജിക്', 'logic')) return T.openLogic();
  if (has('ഹാൻഡ്ബുക്ക്', 'handbook', 'ബ്ലോക്ക്')) return T.openHandbook();
  if (has('കേസ്', 'case')) return X.openCases();
  if (has('ടെസ്റ്റ്', 'test')) return T.openTest();
  if (has('സെറ്റിംഗ്', 'setting')) return X.openSettings();
  if (has('claude', 'ക്ലോഡ്', 'ചോദിക്ക്', 'research')) return T.openAsk(raw);
  // question about something remembered (PO numbers, names…)
  const hits = X.searchDiary(raw); if (hits.length) { const t = (E ? 'I found: ' : 'കണ്ടെത്തി: ') + hits.slice(0, 2).map(d => X.fmtT(d.ts) + ' — ' + d.txt).join('. '); say(t); guardedSpeak(t, false); return }
  say(E ? 'Sorry, I did not get that. Try "new call", "diary", "SM reset", "summary".' : 'ക്ഷമിക്കണം, മനസ്സിലായില്ല. "പുതിയ കോൾ", "ഡയറി", "SM റീസെറ്റ്", "ചുരുക്കം" എന്ന് പറഞ്ഞുനോക്കൂ.');
}
core.onclick = () => { T.tg(15); listen() };
$q('#hMute', hud).onclick = () => { S().holmesVoice = !voiceOn(); save(); if (!voiceOn()) X.stopSpeak(); refresh(); toast(voiceOn() ? (en() ? 'Assistant voice ON (silent during work hours)' : 'Assistant ശബ്ദം ഓൺ (ഡ്യൂട്ടി സമയത്ത് മിണ്ടില്ല)') : (en() ? 'Assistant voice OFF' : 'Assistant ശബ്ദം ഓഫ്')) };
hud.querySelector('.mg').onclick = e => { const b = e.target.closest('[data-m]'); if (!b) return; T.tg(8); const m = b.dataset.m;
  if (m === 'ot') return goOT(); if (m === 'oncall') return X.openOnCall(); if (m === 'diary') return X.openDiary(); if (m === 'procs') return X.openProcs(); if (m === 'docs') return X.openDocs(); if (m === 'more') return X.openHub() };

/* ---------- navigation: Android back returns to the HUD from OT ---------- */
const prevBack = window.otBack;
window.otBack = () => { if (prevBack && prevBack()) return true; if (homeStyle() === 'hud' && hud.hidden) { showHud(); return true } return false };
window.otHolmesListen = () => listen(); window.otHolmesStatus = status; window.otHolmesGreeting = greetingText; window.otHolmesHandle = t => handle(t);
const prevOpen = window.otOpen;
window.otOpen = k => { if (k === 'add') goOT(); return prevOpen && prevOpen(k) };

/* ---------- greeting after unlock (never during work hours, only if voice is on) ---------- */
let lastGreet = 0;
window.otUnlocked = () => { if (!hud.hidden) refresh(); lastGreet = Date.now() };
const prevResume = window.otResume;
window.otResume = () => { prevResume && prevResume(); if (!hud.hidden) refresh() };

/* ---------- home style option ---------- */
window.otSetHome = st => { S().homeStyle = st; save(); if (st === 'hud') { homeBtn.hidden = false } else { homeBtn.hidden = true; showOT() } };
if (homeStyle() === 'hud') showHud(); else { hud.hidden = true; homeBtn.hidden = true }
} catch (err) { const x = document.getElementById('hud'); if (x) x.remove(); document.body.classList.remove('hud-on'); window.otErr && otErr('HUD: ' + err.message) }
})();
