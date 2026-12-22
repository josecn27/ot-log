/* Control & Safety Toolkit — simple home (search, call, 4 pillars), pillar pages, global search,
   settings hub (appearance + glow per area, notifications, battery, updates, screenshots & recording),
   battery report, in-app updates, pause when hidden. */
(() => {
const T = window.otTools, X = window.otT3; if (!T || !X) return;
const AN = window.Android, O = () => window.OT || {}, S = () => O().S || {};
const h = T.h, $q = (s, r = document) => r.querySelector(s), pad = n => String(n).padStart(2, '0');
const save = () => { try { O().saveLocal() } catch (e) {} };
const toast = m => { try { O().toast(m) } catch (e) {} };
const E = () => S().lang !== 'ml', tr = (en, ml) => E() ? en : ml;
try {
/* ---------- migration: only Premium and Petrochemical remain ---------- */
if (O().S) { if (S().homeStyle === 'petro' && !S().csTheme) S().csTheme = 'petro'; S().homeStyle = 'p'; if (!S().csTheme) S().csTheme = 'premium'; save() }
const GLOW = [['home', 'Home'], ['plant', 'Plant drawings'], ['cut', 'Equipment inside views'], ['diag', 'Architecture & network diagrams'], ['sys', 'System screens & simulator']];
const glowOn = k => !(S().glow && S().glow[k] === false);

const I = {
 search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>', mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
 phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
 gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1 7 17M17 7l2.1-2.1"/>',
 work: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/>',
 plant: '<path d="M3 21V10l5 3V10l5 3V6l8 4v11z"/><path d="M7 21v-3M12 21v-3M17 21v-3"/>',
 sys: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4M7 10h2l1.5-3 2 6 1.5-3h3"/>',
 learn: '<path d="M4 5h6a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4zM20 5h-6a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h6z"/>',
 chev: '<path d="m9 6 6 6-6 6"/>', warn: '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17v.5"/>', up: '<path d="M12 19V5M5 12l7-7 7 7"/>',
 bat: '<rect x="3" y="7" width="16" height="10" rx="2"/><path d="M21 10v4M6 10v4M9 10v4"/>', bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
 eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', pal: '<circle cx="12" cy="12" r="9"/><circle cx="8" cy="10" r="1.3"/><circle cx="12" cy="7.5" r="1.3"/><circle cx="16" cy="10" r="1.3"/><path d="M12 21c-1.5 0-2-1-2-2s1-2 2-2h2a3 3 0 0 0 3-3"/>',
 lang: '<path d="M4 5h9M8.5 3v2M6 5c0 4 3 7 6 8M11 5c0 4-3 7-6 8M13 20l4-9 4 9M14.5 17h5"/>', test: '<path d="M9 3h6M10 3v6L4 19a1.5 1.5 0 0 0 1.3 2h13.4A1.5 1.5 0 0 0 20 19l-6-10V3"/>',
 info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8v.5"/>', more: '<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>',
 shield: '<path d="M12 3 4 6v6c0 4.5 3.4 8 8 9 4.6-1 8-4.5 8-9V6z"/>', flask: '<path d="M9 3h6M10 3v6L4 19a1.5 1.5 0 0 0 1.3 2h13.4A1.5 1.5 0 0 0 20 19l-6-10V3"/>'};
const ic = (k, s = 22) => `<svg viewBox="0 0 24 24" class="csi" style="width:${s}px;height:${s}px">${I[k] || I.more}</svg>`;
const LOGO = `<svg viewBox="0 0 108 108" class="cslogo"><path d="M54,27 L75,34.5 V52.5 C75,67.5 65.25,76.5 54,81 C42.75,76.5 33,67.5 33,52.5 V34.5 Z" fill="none" stroke="#e6e8ea" stroke-width="4" stroke-linejoin="round"/><path d="M37.5 48H70.5" stroke="#c9973b" stroke-width="3.4" stroke-dasharray="3 2.25"/><path d="M37.5,60 L45,60 L49.5,51 L55.5,67.5 L60,57 L70.5,57" fill="none" stroke="#9fb0c0" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

const css = document.createElement('style');
css.textContent = `
#hab,#hud,#hHome,#h5{display:none!important}
#csh{position:fixed;inset:0;z-index:64;background:#1d2125;color:#e6e8ea;font:15px/1.4 system-ui,sans-serif}
#csh .csi,.cs-row .csi,.cs-set .csi{stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
#csh .cs-sc{position:absolute;inset:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:calc(12px + var(--sat,env(safe-area-inset-top))) 16px calc(28px + var(--sab,env(safe-area-inset-bottom)))}
#csh .cs-in{max-width:620px;margin:0 auto;position:relative}
#csh .cs-top{display:flex;align-items:center;gap:8px}#csh .cs-tm b{font-size:26px;font-weight:600}#csh .cs-tm span{display:block;font-size:12px;color:#98a1aa;margin-top:-2px}
#csh .sp{flex:1}#csh .cs-pill{display:flex;align-items:center;gap:6px;font-size:12.5px;padding:7px 11px;border-radius:999px;background:#262b30;border:1px solid #2f353b;color:#e6e8ea}
#csh .cs-dot{width:8px;height:8px;border-radius:50%;background:#5df2a0}#csh .cs-ib{width:40px;height:40px;border-radius:12px;background:#262b30;border:1px solid #2f353b;color:#cfd4d9;display:grid;place-items:center}
#csh .cs-brand{display:flex;align-items:center;gap:10px;margin:18px 0 12px}#csh .cslogo{width:40px;height:40px;background:#262b30;border-radius:11px}#csh .cs-brand b{font-size:17px;font-weight:600;letter-spacing:.01em}#csh .cs-brand small{display:block;font-size:12px;color:#98a1aa}
#csh .cs-search{display:flex;align-items:center;gap:8px;background:#262b30;border-radius:14px;padding:0 6px 0 12px;border:1px solid #2f353b;color:#98a1aa}
#csh .cs-search input{flex:1;background:none;border:0;outline:0;color:#e6e8ea;font:15px system-ui;padding:13px 0;min-width:0}#csh .cs-search input::placeholder{color:#98a1aa}
#csh .cs-search button{background:none;border:0;color:#e6e8ea;padding:8px}
#csh .cs-res{margin-top:8px;background:#23282d;border:1px solid #2f353b;border-radius:14px;overflow:hidden}#csh .cs-res:empty{display:none}
#csh .cs-res h5{margin:0;padding:8px 12px 2px;font:500 12px system-ui;color:#98a1aa}
#csh .cs-res button{display:flex;width:100%;text-align:left;gap:10px;align-items:center;padding:9px 12px;background:none;border:0;border-top:1px solid #2a3036;color:#e6e8ea;font:14px system-ui}
#csh .cs-res button small{display:block;color:#98a1aa;font-size:12px}#csh .cs-res .q{color:#c9973b}
#csh .cs-alert{margin-top:12px;display:flex;gap:10px;align-items:center;padding:12px 14px;border-radius:14px;background:#2a1c1f;border:1px solid #7a2e3a;color:#ffd9de;width:100%;text-align:left;font:14px system-ui}
#csh .cs-alert.up{background:#1f2a22;border-color:#2e6b45;color:#d6f5e0}#csh .cs-alert:empty{display:none}
#csh .cs-call{margin-top:14px;display:flex;align-items:center;gap:14px;padding:16px;border-radius:16px;background:#e6e8ea;color:#15181b;width:100%;border:0;text-align:left}
#csh .cs-call b{font-size:18px;display:block}#csh .cs-call small{font-size:12.5px;color:#3a4148}#csh .cs-call .cs-ar{margin-left:auto}
#csh .cs-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:14px}
#csh .cs-p{position:relative;text-align:left;background:#262b30;border:1px solid #2f353b;border-radius:16px;padding:14px;color:#e6e8ea;min-height:122px;display:flex;flex-direction:column;gap:6px}
#csh .cs-p .k{width:42px;height:42px;border-radius:12px;display:grid;place-items:center;color:var(--c);background:color-mix(in srgb,var(--c) 14%,transparent)}
#csh .cs-p b{font-size:16px;font-weight:600;margin-top:4px}#csh .cs-p small{font-size:12px;color:#98a1aa;line-height:1.35}
#csh .cs-p .bd{position:absolute;top:12px;right:12px;background:#ff4f6b;color:#fff;font:600 11.5px system-ui;border-radius:999px;padding:2px 8px}
#csh .cs-rec{margin-top:16px}#csh .cs-rec h6{margin:0 0 6px;font:500 12.5px system-ui;color:#98a1aa}#csh .cs-rec div{display:flex;gap:6px;flex-wrap:wrap}
#csh .cs-rec button{background:#23282d;border:1px solid #2f353b;color:#cfd4d9;border-radius:999px;padding:6px 11px;font:13px system-ui}
#csh.glow .cs-p .k{box-shadow:0 0 14px color-mix(in srgb,var(--c) 45%,transparent),inset 0 0 8px color-mix(in srgb,var(--c) 25%,transparent);text-shadow:0 0 8px var(--c)}
#csh.glow .cs-p .k svg{filter:drop-shadow(0 0 4px var(--c))}#csh.glow .cslogo{box-shadow:0 0 16px rgba(159,176,192,.35)}
#csh.glow .cs-p{box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--c) 18%,transparent)}
/* petrochemical theme */
#csh.petro{background:#14171b}#csh.petro .cs-plant{position:absolute;left:0;right:0;bottom:0;height:200px;pointer-events:none;opacity:.55}
#csh .cs-plant{display:none}#csh.petro .cs-plant{display:block}
#csh.petro .cs-p,#csh.petro .cs-search,#csh.petro .cs-pill,#csh.petro .cs-ib{background:#1c2026;border-color:#2c323a}
#csh.petro .cs-call{background:#ff8c2a;color:#1d0e02}#csh.petro .cs-call small{color:#4a2a0c}
#csh.petro.glow .cs-call{box-shadow:0 0 22px rgba(255,140,42,.45)}#csh.petro.glow .cs-plant path{filter:drop-shadow(0 0 3px #ff8c2a)}
/* lists on pillar / settings pages */
.cs-crumb{font-size:12.5px;color:#98a1aa;margin:-6px 0 10px}.cs-crumb a{color:#c9973b;text-decoration:none}
.cs-list h4{margin:16px 2px 6px;font:500 13px system-ui;color:#98a1aa}
.cs-row{display:flex;width:100%;align-items:center;gap:12px;text-align:left;background:#262b30;border:1px solid #2f353b;color:#e6e8ea;padding:12px;border-radius:14px;margin-bottom:8px;font:15px system-ui}
.cs-row .ri{width:38px;height:38px;flex:none;border-radius:11px;display:grid;place-items:center;color:var(--c,#9fb0c0);background:color-mix(in srgb,var(--c,#9fb0c0) 14%,transparent)}
.cs-row b{font-weight:500;display:block}.cs-row small{display:block;color:#98a1aa;font-size:12.5px;line-height:1.35}.cs-row .ch{margin-left:auto;color:#6b747d}.cs-row .bd{margin-left:auto;background:#ff4f6b;color:#fff;font:600 11.5px system-ui;border-radius:999px;padding:2px 8px}
.cs-sw{margin-left:auto;width:46px;height:28px;border-radius:999px;background:#3a4148;position:relative;flex:none;border:0}.cs-sw::after{content:'';position:absolute;top:3px;left:3px;width:22px;height:22px;border-radius:50%;background:#e6e8ea;transition:left .15s}.cs-sw.on{background:#2e8b57}.cs-sw.on::after{left:21px}
.cs-chips{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}.cs-card{background:#262b30;border:1px solid #2f353b;border-radius:14px;padding:12px;margin-bottom:8px}
.cs-card p{margin:6px 0;color:#cfd4d9;font-size:14px}.cs-kv{display:grid;grid-template-columns:1fr 1fr;gap:8px}.cs-kv div{background:#23282d;border-radius:12px;padding:10px}.cs-kv small{display:block;color:#98a1aa;font-size:12px}.cs-kv b{font-size:18px;font-weight:600}
.cs-tbl{width:100%;border-collapse:collapse;font-size:12.5px}.cs-tbl th,.cs-tbl td{padding:6px 4px;border-bottom:1px solid #2f353b;text-align:right}.cs-tbl th:first-child,.cs-tbl td:first-child{text-align:left}.cs-tbl th{color:#98a1aa;font-weight:500}
.cs-bar{height:8px;background:#23282d;border-radius:4px;overflow:hidden;margin-top:8px}.cs-bar i{display:block;height:100%;width:0;background:#5df2a0;transition:width .3s}
.cs-in2{width:100%;box-sizing:border-box;background:#1d2125;border:1px solid #3a4148;color:#e6e8ea;border-radius:10px;padding:10px;font:14px system-ui;margin-top:6px}
body.cs-paused *{animation-play-state:paused!important}
/* glow switches per area */
body.ng-plant .tpage:has(#pTabs) *,body.ng-cut .tpage:has(#cTabs) *,body.ng-diag .tpage:has(.ar) *,body.ng-sys #sysw *,body.ng-sys #lsim *{filter:none!important;text-shadow:none!important;box-shadow:none!important}`;
document.head.appendChild(css);

/* ---------- home ---------- */
const PIL = [['work', 'work', '#ffb347', 'Work', 'ജോലി', 'Call · OT · reports · forces · wizards'],
             ['plant', 'plant', '#ff7ad9', 'Plant', 'പ്ലാന്റ്', 'Every unit and equipment · quiz'],
             ['sys', 'sys', '#3ce6ff', 'Systems', 'സിസ്റ്റംസ്', 'SM · FSC · Experion · Triconex · network'],
             ['learn', 'learn', '#5df2a0', 'Learn', 'പഠനം', 'A–Z · handbook · library · progress']];
const el = document.createElement('div'); el.id = 'csh'; el.hidden = true;
el.innerHTML = `<svg class="cs-plant" viewBox="0 0 400 200" preserveAspectRatio="xMidYMax slice"><g fill="none" stroke="#ff8c2a" stroke-width="1.4" opacity=".7"><path d="M10 200V120h18v80M40 200V70h14v130M47 70V40M70 200v-60h40v60M120 200V90a14 14 0 0 1 28 0v110M170 200v-40h60v40M180 160v-30h12v30M250 200V60h10v140M255 60V30l6-8M290 200v-80h22v80M330 200v-50a20 20 0 0 1 40 0v50M0 200h400"/><path d="M54 110h16M148 140h22M230 170h20M260 130h30M312 160h18" stroke-dasharray="4 4"/></g></svg>
 <div class="cs-sc"><div class="cs-in">
  <div class="cs-top"><div class="cs-tm"><b id="csT"></b><span id="csD"></span></div><span class="sp"></span><button class="cs-pill" id="csPh"><i class="cs-dot"></i><span></span></button><button class="cs-ib" id="csSet" aria-label="Settings">${ic('gear')}</button></div>
  <div class="cs-brand">${LOGO}<div><b>Control &amp; Safety Toolkit</b><small>Instrumentation · Control · Safety</small></div></div>
  <form class="cs-search" id="csF">${ic('search', 20)}<input id="csQ" autocomplete="off" placeholder="Search tag, equipment, procedure…"><button type="button" id="csMic" aria-label="Voice">${ic('mic', 20)}</button></form>
  <div class="cs-res" id="csRes"></div>
  <button class="cs-alert" id="csAl"></button><button class="cs-alert up" id="csUp"></button>
  <button class="cs-call" id="csCall">${ic('phone', 26)}<span><b>Call came in</b><small>Guided questions → checks → report</small></span><span class="cs-ar">${ic("chev")}</span></button>
  <div class="cs-grid">${PIL.map(p => `<button class="cs-p" data-pil="${p[0]}" style="--c:${p[2]}"><span class="k">${ic(p[1], 24)}</span><b data-t="${p[3]}|${p[4]}"></b><small>${p[5]}</small><span class="bd" hidden></span></button>`).join('')}</div>
  <div class="cs-rec" id="csRec"></div>
 </div></div>`;
document.body.appendChild(el);

function phoneState() {
  let ring = '—'; try { ring = AN.ringerMode() } catch (e) {}
  let onc = false; try { onc = !!JSON.parse(AN.permStatus()).oncallTonight } catch (e) {}
  const d = new Date(), m = d.getHours() * 60 + d.getMinutes(), work = m >= 390 && m < 870;
  return {ring, onc, work};
}
function render() {
  const d = new Date();
  $q('#csT', el).textContent = pad(d.getHours()) + ':' + pad(d.getMinutes());
  $q('#csD', el).textContent = d.toLocaleDateString(E() ? 'en-GB' : 'ml-IN', {weekday: 'short', day: 'numeric', month: 'short'});
  const st = phoneState(), pill = $q('#csPh', el);
  pill.querySelector('span').textContent = st.ring === 'normal' ? (st.onc ? 'On-call · ring' : 'Ring') : st.ring === 'vibrate' ? 'Vibrate' : st.ring === 'silent' ? (st.work ? 'Silent · duty' : 'Silent') : 'Phone';
  pill.querySelector('.cs-dot').style.background = st.ring === 'normal' ? '#ffb347' : '#5df2a0';
  el.querySelectorAll('[data-t]').forEach(s => { const [a, b] = s.dataset.t.split('|'); s.textContent = tr(a, b) });
  el.classList.toggle('petro', S().csTheme === 'petro'); el.classList.toggle('glow', glowOn('home'));
  const fo = (window.otForcesOpen ? otForcesOpen() : []).length, al = $q('#csAl', el);
  al.innerHTML = fo ? `${ic('warn')}<span><b>${fo} force${fo > 1 ? 's' : ''} / bypass${fo > 1 ? 'es' : ''} still in place</b><br><small>Tap to review — remove before you leave</small></span>` : '';
  const wb = el.querySelector('[data-pil=work] .bd'); wb.hidden = !fo; wb.textContent = fo;
  const up = S().updAvail, ub = $q('#csUp', el); ub.innerHTML = up && up > (AN && AN.versionCode ? AN.versionCode() : 0) ? `${ic('up')}<span><b>Update available — build ${up}</b><br><small>Tap to download and install</small></span>` : '';
  const rec = (S().csRecent || []).filter(k => ITEMS[k]).slice(0, 5);
  $q('#csRec', el).innerHTML = rec.length ? `<h6>Recent</h6><div>${rec.map(k => `<button data-go="${k}">${h(ITEMS[k][1])}</button>`).join('')}</div>` : '';
}
function show() { el.hidden = false; document.body.classList.add('h5-on'); render() }
function hide() { el.hidden = true }
window.otHomeAB = {show, hide, visible: () => !el.hidden, refresh: () => { if (!el.hidden) render() }};
window.otGoHome = () => { if (window.otNavStack) otNavStack.length = 0; document.querySelectorAll('.tpage').forEach(p => p.remove()); show() };
window.otSetHome = () => { S().homeStyle = 'p'; save(); show() };
setInterval(() => { if (!el.hidden && !document.hidden && document.activeElement !== $q('#csQ', el)) render() }, 30000);

/* ---------- everything the app can open (used by pillars, recent and search) ---------- */
const go = (fn) => () => { try { fn() } catch (e) { toast('Not available: ' + e.message) } };
const ITEMS = {
 call: ['phone', 'Call came in', 'Guided questions, checks and report', go(() => X.openOnCall()), '#ffb347'],
 wiz: ['work', 'Troubleshooting wizards', 'Step-by-step: value missing, valve, motor, reset…', go(() => otWiz()), '#ffb347'],
 forces: ['warn', 'Open forces & bypasses', 'Never forget a force after a call', go(() => otForces()), '#ff4f6b'],
 calc: ['flask', 'Calculators', 'mA ↔ %, DP flow, thermocouple, RTD, units', go(() => otCalc()), '#9fb0c0'],
 ot: ['more', 'OT log', 'Overtime entries and totals', go(() => otGoOT()), '#c9973b'],
 report: ['learn', 'Daily reports', 'Dictate and keep duty / callout reports', go(() => otReports()), '#c9973b'],
 diary: ['learn', 'Diary & tasks', 'Notes and reminders', go(() => X.openDiary()), '#c9973b'],
 duty: ['bell', 'Duty reminders', 'Home Wi-Fi, Saturday OT, report times', go(() => otDuty()), '#c9973b'],
 procs: ['shield', 'Procedures', 'SM reset, force, Bently reset…', go(() => X.openProcs()), '#9fb0c0'],
 chk: ['shield', 'Checklists', 'Card replacement, loop check…', go(() => T.openChecklists()), '#9fb0c0'],
 cases: ['more', 'Cases', 'Past problems and fixes', go(() => X.openCases()), '#9fb0c0'],
 overview: ['plant', 'Plant overview', 'All units on one drawing', go(() => otPlantOps()), '#ff7ad9'],
 story: ['plant', 'From natural gas to urea', 'Step-by-step animation', go(() => otPlantOps('story')), '#ff7ad9'],
 units: ['plant', 'Units', 'Ammonia, urea, melamine, HRSG, utilities…', go(() => otUnits()), '#ff7ad9'],
 equip: ['plant', 'All equipment A–Z', 'Every pump, vessel, machine', go(() => otEquipList()), '#ff7ad9'],
 quiz: ['learn', 'Plant quiz', 'Test yourself, unit by unit', go(() => otQuiz()), '#5df2a0'],
 myplant: ['learn', 'My plant notes', 'Your verified tags, values and job history', go(() => otMyPlant()), '#ff7ad9'],
 practice: ['sys', 'System practice', 'Experion, Native Window, Safety Builder, FSC, TriStation, Bently', go(() => otSys()), '#3ce6ff'],
 sim: ['sys', 'Logic simulator', 'Build and run SM / FSC / Experion / Triconex logic', go(() => otSim()), '#3ce6ff'],
 arch: ['sys', 'Control architecture', 'Field → marshalling → controller → server', go(() => otArch()), '#3ce6ff'],
 blocks: ['sys', 'Experion blocks', 'Block explorer with signal tracing', go(() => otBlocks()), '#3ce6ff'],
 logic: ['sys', 'Logic library', 'Saved logics and templates', go(() => T.openLogic()), '#3ce6ff'],
 net: ['sys', 'Network & security', 'Purdue levels, firewalls, servers', go(() => otNet()), '#ffd166'],
 learnaz: ['learn', 'Learn A–Z', 'Instrumentation, automation, mechanical, electrical, SIS, safety', go(() => otLearn()), '#5df2a0'],
 hb: ['learn', 'Handbook', 'Blocks, systems, ISA symbols', go(() => T.openHandbook()), '#5df2a0'],
 docs: ['learn', 'Library', 'Manuals and documents', go(() => X.openDocs()), '#5df2a0'],
 tags: ['learn', 'Tag decoder', 'What PDIC, LSHH, XV mean', go(() => T.openTags()), '#5df2a0'],
 notes: ['learn', 'My lessons', 'Saved notes', go(() => T.openNotes()), '#5df2a0'],
 progress: ['learn', 'My progress', 'Quiz scores per unit', go(() => otQuiz('progress')), '#5df2a0'],
 settings: ['gear', 'Settings', 'Appearance, notifications, battery, updates', go(() => openSettings()), '#9fb0c0']};
window.otItems = ITEMS;
function run(k) { const it = ITEMS[k]; if (!it) return; const r = (S().csRecent || []).filter(x => x !== k && x !== 'settings'); if (k !== 'settings' && k !== 'call') r.unshift(k); S().csRecent = r.slice(0, 6); save(); T.tg && T.tg(6); it[3]() }
const row = (k, extra) => { const it = ITEMS[k]; return `<button class="cs-row" data-go="${k}" style="--c:${it[4]}"><span class="ri">${ic(it[0])}</span><span><b>${h(it[1])}</b><small>${h(it[2])}</small></span>${extra || `<span class="ch">${ic('chev', 18)}</span>`}</button>` };
window.otRow = row;
document.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (!b || !ITEMS[b.dataset.go]) return; if (b.closest('#csh,.tpage')) { e.stopPropagation(); run(b.dataset.go) } }, true);

const PAGES = {
 work: ['Work', [['On a call', ['call', 'wiz', 'forces', 'calc']], ['My records', ['ot', 'report', 'diary', 'duty']], ['How-to', ['procs', 'chk', 'cases']]]],
 plant: ['Plant', [['See the plant', ['overview', 'story', 'units', 'equip']], ['Your plant', ['myplant', 'quiz']]]],
 sys: ['Systems', [['Practice on real-looking screens', ['practice', 'sim']], ['How it is built', ['arch', 'blocks', 'logic', 'net']]]],
 learn: ['Learn', [['Study', ['learnaz', 'hb', 'tags', 'notes']], ['Test yourself', ['quiz', 'progress']], ['Documents', ['docs']]]]};
function openPillar(k) {
  const [t, groups] = PAGES[k];
  const p = T.page(t, `<div class="cs-crumb"><a href="#" data-home>Home</a> › ${t}</div><div class="cs-list">${groups.map(([g, ks]) => `<h4>${g}</h4>${ks.map(x => row(x, x === 'forces' && window.otForcesOpen && otForcesOpen().length ? `<span class="bd">${otForcesOpen().length}</span>` : '')).join('')}`).join('')}</div>`);
  p.addEventListener('click', e => { if (e.target.closest('[data-home]')) { e.preventDefault(); p.querySelector('.tback').click() } });
  if (k === 'plant') { const cr = p.querySelector('.cs-crumb'); if (cr) { const b = document.createElement('button'); b.className = 'tbtn'; b.style.cssText = 'float:right;margin:-4px 0 0'; b.textContent = '⚙ Settings'; b.onclick = () => window.otPlantSettings && window.otPlantSettings(); cr.appendChild(b) } }
}
window.otPillar = openPillar;
el.addEventListener('click', e => {
  const pl = e.target.closest('[data-pil]'); if (pl) { T.tg && T.tg(6); return window.otPillar(pl.dataset.pil) }
  if (e.target.closest('#csCall')) return run('call');
  if (e.target.closest('#csSet')) return window.otSettings();
  if (e.target.closest('#csAl')) return run('forces');
  if (e.target.closest('#csUp')) return window.otUpdates();
  if (e.target.closest('#csPh')) return window.otNotif && otNotif();
  if (e.target.closest('#csMic')) { window.otHolmesListen ? otHolmesListen() : null; return }
});

/* ---------- global search ---------- */
function index() {
  const L = [];
  Object.entries(ITEMS).forEach(([k, it]) => L.push({g: 'Open', t: it[1], s: it[2], go: () => run(k)}));
  (window.otPlantDB ? otPlantDB.list() : []).forEach(q => L.push({g: 'Equipment', t: q.name + (q.tag ? ' · ' + q.tag : ''), s: q.unitName + ' — ' + q.purpose, x: (q.tags || []).join(' ') + ' ' + (q.kw || ''), go: () => otEquip(q.id)}));
  try { (X.PROCS || []).forEach(pr => L.push({g: 'Procedure', t: pr.n, s: pr.sys, go: () => X.runProc(pr.id)})) } catch (e) {}
  try { (window.HB.blocks || []).forEach(b => L.push({g: 'Block', t: b.n + ' (' + b.k + ')', s: b.sys, x: b.d, go: () => T.openHandbook()})) } catch (e) {}
  try { (window.HB.checklists || []).forEach(c => L.push({g: 'Checklist', t: c.n, s: c.steps.length + ' steps', go: () => T.openChecklists()})) } catch (e) {}
  (window.DOCS || []).forEach(d => L.push({g: 'Document', t: d.title, s: d.brand + ' · ' + d.id, go: () => X.openDocs(d.id)}));
  try { (window.KB.myplant ? Object.entries(window.KB.myplant) : []).forEach(([id, n]) => { const q = window.otPlantDB && otPlantDB.get(id); if (q) L.push({g: 'My notes', t: q.name, s: (n.text || '').slice(0, 80), x: (n.text || '') + ' ' + (n.tags || []).map(t => t.tag).join(' '), go: () => otEquip(q.id, 'mine')}) }) } catch (e) {}
  try { (X.K().diary || []).slice(-300).forEach(d => L.push({g: 'Diary', t: (d.text || '').slice(0, 60), s: new Date(d.t || d.at || Date.now()).toLocaleDateString(), x: d.text, go: () => X.openDiary()})) } catch (e) {}
  try { (window.KB.forces || []).forEach(f => L.push({g: 'Forces', t: f.tag + ' — ' + f.type, s: f.reason || '', go: () => otForces()})) } catch (e) {}
  return L;
}
function search(q) {
  const box = $q('#csRes', el); q = q.trim().toLowerCase(); if (q.length < 2) { box.innerHTML = ''; return }
  const words = q.split(/\s+/);
  const hits = index().map(r => { const hay = (r.t + ' ' + r.s + ' ' + (r.x || '')).toLowerCase(); if (!words.every(w => hay.includes(w))) return null; const sc = (r.t.toLowerCase().startsWith(q) ? 3 : 0) + (r.t.toLowerCase().includes(q) ? 2 : 0) + (r.g === 'Equipment' ? 1 : 0); return {r, sc} }).filter(Boolean).sort((a, b) => b.sc - a.sc).slice(0, 14);
  const groups = {}; hits.forEach(({r}) => (groups[r.g] = groups[r.g] || []).push(r));
  box._hits = []; let html = '';
  Object.entries(groups).forEach(([g, rs]) => { html += `<h5>${g}</h5>` + rs.map(r => { box._hits.push(r); return `<button data-hit="${box._hits.length - 1}"><span><span>${h(r.t)}</span><small>${h((r.s || '').slice(0, 90))}</small></span></button>` }).join('') });
  html += `<button class="q" data-ask="1"><span>Ask the assistant: “${h(q)}”<small>Commands like “SM reset”, “remind me…”, “OT 3 hours”</small></span></button>`;
  box.innerHTML = html;
}
let sT = 0; $q('#csQ', el).addEventListener('input', e => { clearTimeout(sT); sT = setTimeout(() => search(e.target.value), 120) });
$q('#csRes', el).addEventListener('click', e => { const b = e.target.closest('[data-hit],[data-ask]'); if (!b) return; const box = $q('#csRes', el), q = $q('#csQ', el).value;
  if (b.dataset.ask) { window.otHolmesHandle && otHolmesHandle(q) } else box._hits[+b.dataset.hit].go();
  $q('#csQ', el).value = ''; box.innerHTML = ''; $q('#csQ', el).blur() });
$q('#csF', el).onsubmit = e => { e.preventDefault(); const b = $q('#csRes [data-hit="0"]', el); if (b) b.click(); else { const q = $q('#csQ', el).value.trim(); if (q && window.otHolmesHandle) otHolmesHandle(q); $q('#csQ', el).value = '' } };
window.otSearch = q => { show(); $q('#csQ', el).value = q; search(q) };

/* ---------- settings hub ---------- */
const sw = (id, on) => `<button class="cs-sw ${on ? 'on' : ''}" id="${id}" aria-pressed="${on}"></button>`;
const srow = (icon, c, t, s, right, id) => `<div class="cs-row" ${id ? `id="${id}"` : ''} style="--c:${c}"><span class="ri">${ic(icon)}</span><span><b>${t}</b><small>${s}</small></span>${right}</div>`;
const lrow = (icon, c, t, s, act) => `<button class="cs-row" data-act="${act}" style="--c:${c}"><span class="ri">${ic(icon)}</span><span><b>${t}</b><small>${s}</small></span><span class="ch">${ic('chev', 18)}</span></button>`;
function openSettings() {
  const shots = AN && AN.shots ? AN.shots() : 'off';
  const p = T.page('Settings', `<div class="cs-list cs-set">
   <h4>Appearance</h4>
   <div class="cs-card"><b>Theme</b><div class="cs-chips"><span class="tchip ${S().csTheme !== 'petro' ? 'on' : ''}" data-th="premium">Premium</span><span class="tchip ${S().csTheme === 'petro' ? 'on' : ''}" data-th="petro">Petrochemical</span></div></div>
   <div class="cs-card"><b>Neon glow</b><p class="tsmall">Glow helps you recognise units and signals on the drawings. Switch it per area.</p>${GLOW.map(([k, l]) => `<div style="display:flex;align-items:center;padding:7px 0;border-top:1px solid #2f353b"><span>${l}</span>${sw('g_' + k, glowOn(k))}</div>`).join('')}</div>
   ${lrow('pal', '#c9973b', 'Backgrounds (photos & videos)', 'Optional — download only the ones you want', 'bg')}
   <h4>Phone & alerts</h4>
   ${lrow('bell', '#c9973b', 'Notifications', 'Duty reminders, 08:00 OT, diary, voice, vibration', 'notif')}
   ${lrow('phone', '#c9973b', 'Phone mode', 'Silent 06:30–14:30 · ring only on on-call nights', 'phone')}
   <h4>Privacy</h4>
   <div class="cs-card"><b>Screenshots &amp; screen recording</b><p class="tsmall">Blocked by default — a recording shows only a black screen. On Android 15 a recording attempt is detected, logged and you see “Screen recording not allowed”.</p>
    <div class="cs-chips"><span class="tchip ${shots === 'off' ? 'on' : ''}" data-sh="off">Blocked</span><span class="tchip ${shots === '5' ? 'on' : ''}" data-sh="5">Allow 5 min</span><span class="tchip ${shots === 'on' ? 'on' : ''}" data-sh="on">Always allow</span></div></div>
   <h4>App</h4>
   ${lrow('bat', '#5df2a0', 'Battery', 'Hourly battery record, app usage and report', 'batt')}
   ${lrow('up', '#5df2a0', 'Updates', 'Check GitHub for a new build · documents', 'upd')}
   <div class="cs-row" style="--c:#9fb0c0"><span class="ri">${ic('lang')}</span><span><b>Language</b><small>App text language</small></span><span style="margin-left:auto" class="cs-chips"><span class="tchip ${E() ? 'on' : ''}" data-lg="en">English</span><span class="tchip ${E() ? '' : 'on'}" data-lg="ml">മലയാളം</span></span></div>
   ${lrow('test', '#9fb0c0', 'Test & permissions', 'Check notifications, alarms, Do Not Disturb, Xiaomi', 'test')}
   ${lrow('more', '#9fb0c0', 'More settings', 'Abbreviations, voice, data and other options', 'more')}
   ${lrow('info', '#9fb0c0', 'About', 'Version and what the ⚠ marks mean', 'about')}</div>`);
  p.addEventListener('click', e => {
    const th = e.target.closest('[data-th]'); if (th) { S().csTheme = th.dataset.th; save(); p.querySelectorAll('[data-th]').forEach(x => x.classList.toggle('on', x === th)); render(); return }
    const g = e.target.closest('.cs-sw'); if (g && g.id.startsWith('g_')) { const k = g.id.slice(2); S().glow = S().glow || {}; S().glow[k] = !glowOn(k); save(); g.classList.toggle('on', glowOn(k)); applyGlow(); render(); return }
    const lg = e.target.closest('[data-lg]'); if (lg) { S().lang = lg.dataset.lg; save(); toast(lg.dataset.lg === 'ml' ? 'മലയാളം' : 'English'); p.querySelector('.tback').click(); setTimeout(openSettings, 50); render(); return }
    const a = e.target.closest('[data-act]'); if (!a) return;
    ({notif: () => window.otNotif && otNotif(), phone: () => { window.otGoOT(); setTimeout(() => { const c = document.getElementById('appCard'); c && c.scrollIntoView({behavior: 'smooth'}) }, 300) }, batt: () => window.otBattery(), upd: () => window.otUpdates(), bg: () => window.otBackgrounds(), test: () => T.openTest(), more: () => X.openSettings(), about: () => window.otAbout()})[a.dataset.act]();
  });
}
window.otSettings = openSettings; window.otAbout = () => openAbout();
function applyGlow() { GLOW.forEach(([k]) => document.body.classList.toggle('ng-' + k, !glowOn(k))) }
applyGlow();
function openAbout() {
  let v = ''; try { v = AN.version() + ' (build ' + AN.versionCode() + ')' } catch (e) { v = 'browser preview' }
  T.page('About', `<div class="cs-card" style="text-align:center">${LOGO.replace('class="cslogo"', 'style="width:84px;height:84px;background:#262b30;border-radius:20px"')}<h3 style="margin:8px 0 2px">Control &amp; Safety Toolkit</h3><div class="tsmall">Version ${h(v)}</div></div>
   <div class="cs-card"><b>Private, on this phone only</b><p>All data is encrypted on the phone. Nothing is uploaded. Screenshots and screen recording are blocked unless you allow them.</p></div>
   <div class="cs-card"><b>What the marks mean</b><p>⚠ Typical value or general design — check your plant's P&amp;ID, C&amp;E and procedures.</p><p>✓ Verified — you entered it in My plant notes.</p><p>Never bypass or force a safety function without permit, JSA / MOS and approval.</p></div>`);
}

/* ---------- battery report ---------- */
const MOCKB = () => { const s = [], t0 = Date.now() - 48 * 3600e3; let lvl = 96; for (let i = 0; i < 48; i++) { const fg = i % 7 === 3 ? 9 * 60e3 : 0; lvl -= fg ? 3 : .7; if (i === 30) lvl = 100; s.push({t: t0 + i * 3600e3, why: 'hour', lvl, chg: i === 30, temp: 31, ma: -180, cpu: fg ? 9000 : 400, fg, wk: i % 24 === 7 ? {TICK: 2, BATT: 1} : {BATT: 1}, screen: !!fg}) } return {s, now: {lvl, chg: false, temp: 31, ma: -190}} };
function battData() { try { return JSON.parse(AN.battData()) } catch (e) { return MOCKB() } }
function openBattery() {
  let range = 24;
  const p = T.page('Battery', `<div class="cs-crumb">Settings › Battery</div><div id="bN"></div><div class="cs-chips" id="bR"><span class="tchip on" data-r="24">24 hours</span><span class="tchip" data-r="168">7 days</span></div>
   <div class="cs-card" style="margin-top:8px"><b>Phone battery %</b><svg id="bC" viewBox="0 0 340 170" style="width:100%;margin-top:6px"></svg><div class="tsmall"><span style="color:#5df2a0">━</span> battery % &nbsp; <span style="background:rgba(255,179,71,.35);padding:0 6px">&nbsp;</span> app on screen &nbsp; <span style="color:#ff7ad9">▲</span> app woke the phone</div></div>
   <div id="bS"></div><div class="cs-card"><b>Hour by hour</b><div style="overflow-x:auto"><table class="cs-tbl" id="bT"></table></div></div>
   <div class="cs-card"><b>How to read this</b><p>Android does not let an app read its own exact battery share (only system apps can). This page measures what the app itself does: time on screen, CPU time and how often it woke the phone. For the exact % open Android's battery page.</p><p>Healthy background use: under ~5 s CPU per hour and a few wake-ups per day. The app no longer runs any background service; it only wakes for the phone-mode checks, duty reminders, Saturday Wi-Fi and this hourly record.</p></div>
   <div class="cs-chips"><button class="tbtn pri" id="bSys">Open Android battery usage</button><button class="tbtn" id="bShare">Share report</button><button class="tbtn" id="bClr">Clear record</button></div>`);
  const draw = () => {
    const D = battData(), now = Date.now(), from = now - range * 3600e3, s = D.s.filter(x => x.t >= from);
    const n = D.now || {};
    $q('#bN', p).innerHTML = `<div class="cs-kv"><div><small>Battery now</small><b>${n.lvl >= 0 ? Math.round(n.lvl) + ' %' : '—'}</b></div><div><small>State</small><b>${n.chg ? 'Charging' : 'On battery'}</b></div><div><small>Temperature</small><b>${n.temp ? n.temp.toFixed(1) + ' °C' : '—'}</b></div><div><small>Current</small><b>${n.ma ? Math.abs(n.ma) + ' mA' : '—'}</b></div></div>`;
    const X0 = 30, W = 300, Y0 = 10, H = 130, tx = t => X0 + (t - from) / (range * 3600e3) * W, ty = l => Y0 + H - l / 100 * H;
    let svg = `<g stroke="#2f353b">${[0, 25, 50, 75, 100].map(l => `<line x1="${X0}" x2="${X0 + W}" y1="${ty(l)}" y2="${ty(l)}"/><text x="${X0 - 4}" y="${ty(l) + 4}" fill="#98a1aa" font-size="9" text-anchor="end">${l}</text>`).join('')}</g>`;
    // shaded bands: app on screen between open/close samples, or fg minutes in hourly samples
    let openAt = null; s.forEach(x => { if (x.why === 'open') openAt = x.t; else if (x.why === 'close' && openAt) { svg += `<rect x="${tx(openAt)}" y="${Y0}" width="${Math.max(1.5, tx(x.t) - tx(openAt))}" height="${H}" fill="rgba(255,179,71,.35)"/>`; openAt = null } else if (x.why === 'hour' && x.fg > 60e3 && !openAt) svg += `<rect x="${tx(x.t - x.fg)}" y="${Y0}" width="${Math.max(1.5, tx(x.t) - tx(x.t - x.fg))}" height="${H}" fill="rgba(255,179,71,.25)"/>` });
    const pts = s.filter(x => x.lvl >= 0).map(x => `${tx(x.t).toFixed(1)},${ty(x.lvl).toFixed(1)}`).join(' ');
    svg += `<polyline points="${pts}" fill="none" stroke="#5df2a0" stroke-width="2"/>`;
    s.forEach(x => { const w = Object.entries(x.wk || {}).filter(([k]) => k !== 'BATT').reduce((a, [, v]) => a + v, 0); if (w) svg += `<path d="M${tx(x.t)} ${Y0 + H + 4}l3 6h-6z" fill="#ff7ad9"/>` });
    const step = range <= 24 ? 6 : 24; for (let t = Math.ceil(from / 3600e3 / step) * step * 3600e3; t <= now; t += step * 3600e3) { const d = new Date(t); svg += `<text x="${tx(t)}" y="${Y0 + H + 24}" fill="#98a1aa" font-size="9" text-anchor="middle">${range <= 24 ? pad(d.getHours()) + ':00' : d.toLocaleDateString('en-GB', {weekday: 'short'})}</text>` }
    $q('#bC', p).innerHTML = svg;
    // per hour buckets
    const B = {}; let prev = null;
    s.forEach(x => { const k = Math.floor(x.t / 3600e3); const b = B[k] = B[k] || {k, cpu: 0, fg: 0, wk: {}, drop: 0, chg: false, scr: false}; b.cpu += x.cpu || 0; b.fg += x.fg || 0; Object.entries(x.wk || {}).forEach(([a, v]) => b.wk[a] = (b.wk[a] || 0) + v); if (prev && prev.lvl >= 0 && x.lvl >= 0) b.drop += prev.lvl - x.lvl; b.chg = b.chg || x.chg; b.scr = b.scr || x.screen; prev = x });
    const rows = Object.values(B).sort((a, b) => b.k - a.k);
    const tot = rows.reduce((a, b) => ({cpu: a.cpu + b.cpu, fg: a.fg + b.fg, wk: a.wk + Object.entries(b.wk).filter(([k]) => k !== 'BATT').reduce((x, [, v]) => x + v, 0)}), {cpu: 0, fg: 0, wk: 0});
    const dis = rows.filter(b => !b.chg), idle = dis.filter(b => b.fg < 60e3), used = dis.filter(b => b.fg >= 60e3), avg = a => a.length ? (a.reduce((x, b) => x + Math.max(0, b.drop), 0) / a.length).toFixed(1) : '—';
    $q('#bS', p).innerHTML = `<div class="cs-card"><b>Summary — last ${range === 24 ? '24 hours' : '7 days'}</b><div class="cs-kv" style="margin-top:8px"><div><small>App on screen</small><b>${Math.round(tot.fg / 60e3)} min</b></div><div><small>App CPU time</small><b>${(tot.cpu / 1000).toFixed(0)} s</b></div><div><small>Wake-ups by the app</small><b>${tot.wk}</b></div><div><small>CPU per hour (avg)</small><b>${rows.length ? (tot.cpu / 1000 / rows.length).toFixed(1) : '—'} s</b></div><div><small>Drain/h, app closed</small><b>${avg(idle)} %</b></div><div><small>Drain/h, app used</small><b>${avg(used)} %</b></div></div>
     <p class="tsmall">${tot.cpu / 1000 / Math.max(1, rows.length) < 5 ? '✓ Background use is low.' : '⚠ CPU use is higher than expected — mostly while the app is open on heavy animated screens.'}</p></div>`;
    const why = {TICK: 'phone mode', ASK: '08:00 OT', DREM: 'duty reminder', DCHK: 'Saturday check', NET: 'Wi-Fi change', BATT: 'record', REM: 'diary reminder'};
    $q('#bT', p).innerHTML = `<tr><th>Hour</th><th>Battery</th><th>On screen</th><th>CPU</th><th>Woke</th></tr>` + rows.slice(0, range).map(b => { const d = new Date(b.k * 3600e3); const w = Object.entries(b.wk).filter(([k]) => k !== 'BATT'); return `<tr><td>${range > 24 ? d.toLocaleDateString('en-GB', {day: 'numeric', month: 'short'}) + ' ' : ''}${pad(d.getHours())}:00${b.chg ? ' ⚡' : ''}</td><td>${b.drop > 0 ? '−' + b.drop.toFixed(1) : b.drop < 0 ? '+' + (-b.drop).toFixed(1) : '0'} %</td><td>${Math.round(b.fg / 60e3)} min</td><td>${(b.cpu / 1000).toFixed(1)} s</td><td style="text-align:left;padding-left:8px">${w.map(([k, v]) => (why[k] || k) + (v > 1 ? ' ×' + v : '')).join(', ') || '—'}</td></tr>` }).join('');
    p._txt = `Battery report (${range} h)\nApp on screen: ${Math.round(tot.fg / 60e3)} min · CPU ${(tot.cpu / 1000).toFixed(0)} s · wake-ups ${tot.wk}\nDrain/h app closed ${avg(idle)} %, app used ${avg(used)} %\n\n` + rows.slice(0, range).map(b => `${new Date(b.k * 3600e3).toLocaleString('en-GB', {day: 'numeric', month: 'short', hour: '2-digit'})}  ${b.drop.toFixed(1)}%  screen ${Math.round(b.fg / 60e3)}m  cpu ${(b.cpu / 1000).toFixed(1)}s`).join('\n');
  };
  $q('#bR', p).onclick = e => { const c = e.target.closest('[data-r]'); if (!c) return; range = +c.dataset.r; p.querySelectorAll('#bR .tchip').forEach(x => x.classList.toggle('on', x === c)); draw() };
  $q('#bSys', p).onclick = () => { try { AN.battSystem() } catch (e) { toast('Works in the installed app') } };
  $q('#bClr', p).onclick = () => { try { AN.battClear(); draw(); toast('Record cleared') } catch (e) {} };
  $q('#bShare', p).onclick = () => { try { O().shareFile(new Blob([p._txt], {type: 'text/plain'}), 'Battery report.txt', 'txt', '') } catch (e) { toast('Share not available') } };
  draw();
}
window.otBattery = openBattery;

/* ---------- updates ---------- */
let updPage = null;
window.otUpd = r => {
  if (typeof r === 'string') try { r = JSON.parse(r) } catch (e) { return }
  if (r.type === 'check' && r.ok) { S().updLast = Date.now(); S().updAvail = r.newer ? r.remote : 0; save(); render() }
  if (!updPage || !document.body.contains(updPage)) return;
  const st = $q('#uSt', updPage), bar = $q('#uBar i', updPage);
  if (r.type === 'check') {
    if (!r.ok) { st.innerHTML = `<p style="color:#ff9aa8">${h(r.err)}</p>`; return }
    st.innerHTML = r.newer ? `<p><b>New build ${r.remote}</b> is available (you have ${r.local}) · ${(r.size / 1048576).toFixed(1)} MB</p>${r.notes ? `<p class="tsmall" style="white-space:pre-wrap">${h(r.notes.slice(0, 1200))}</p>` : ''}<button class="tbtn pri" id="uDl">Download &amp; install</button><div class="cs-bar" id="uBar"><i></i></div><div class="tsmall" id="uNote"></div><p class="tsmall">Free storage: ${(r.free / 1048576).toFixed(0)} MB. The download continues in the notification bar even if you leave this page.</p>` : `<p>✓ You have the latest build (${r.local}).</p>`;
    const dl = $q('#uDl', updPage); if (dl) dl.onclick = () => { dl.disabled = true; dl.textContent = 'Downloading…'; AN.updDownload(S().ghTok || '') };
  }
  if (r.type === 'prog' && bar) { bar.style.width = r.pct + '%'; const n = $q('#uNote', updPage); if (n) n.textContent = r.note || (r.pct + ' %') }
  if (r.type === 'installing') st.insertAdjacentHTML('beforeend', '<p>Android will ask you to confirm — tap <b>Update</b>. The app restarts with the new build.</p>');
  if (r.type === 'dl') { if (!r.ok) { st.insertAdjacentHTML('beforeend', `<p style="color:#ff9aa8">${h(r.err)}</p><button class="tbtn" id="uRe">Try again</button>`); const re = $q('#uRe', updPage); if (re) re.onclick = () => { re.remove(); AN.updDownload(S().ghTok || '') }; const dl = $q('#uDl', updPage); if (dl) { dl.disabled = false; dl.textContent = 'Download & install' } return } if (bar) bar.style.width = '100%'; st.insertAdjacentHTML('beforeend', `<p>Downloaded. Android will ask to install — tap Update.</p><button class="tbtn pri" id="uIn">Install now</button>`); $q('#uIn', updPage).onclick = () => AN.updInstall(); AN.updInstall() }
  if (r.type === 'perm') st.insertAdjacentHTML('beforeend', `<p>Allow "Install unknown apps" for this app, come back and tap Install now.</p>`);
};
function openUpdates() {
  let v = '—', code = 0; try { v = AN.version(); code = AN.versionCode() } catch (e) {}
  updPage = T.page('Updates', `<div class="cs-crumb">Settings › Updates</div>
   <div class="cs-card"><div class="cs-kv"><div><small>Installed</small><b>${h(v)}</b></div><div><small>Build</small><b>${code || '—'}</b></div></div>
    <p class="tsmall">Last check: ${S().updLast ? new Date(S().updLast).toLocaleString('en-GB') : 'never'}</p><button class="tbtn pri" id="uChk">Check for updates</button><div id="uSt"></div></div>
   <div class="cs-card"><b>Check automatically</b><div style="display:flex;align-items:center"><span class="tsmall">Once when you open the app (at most every 12 h). Never in the background.</span>${sw('uAuto', S().updAuto !== false)}</div></div>
   <div class="cs-card"><b>Private repository token</b><p class="tsmall">Needed only after you make the GitHub repo private. Create it on github.com → Settings → Developer settings → Fine-grained tokens → Generate: Repository access “Only select repositories” → ot-log; Permissions → Contents: <b>Read-only</b>. Paste it here; it is stored encrypted on this phone.</p>
    <input class="cs-in2" id="uTok" type="password" placeholder="github_pat_…" value="${h(S().ghTok || '')}"><div class="cs-chips"><button class="tbtn" id="uSave">Save token</button><button class="tbtn" id="uDel">Remove</button></div></div>
   <div class="cs-card"><b>Make the GitHub repo private</b><p class="tsmall">1) Create the read-only token above first. 2) Tap “Open repo settings”, scroll to the bottom (Danger Zone) → Change visibility → Make private. If the page looks small, switch the browser to “Desktop site”.</p><div class="cs-chips"><button class="tbtn" id="uTokNew">Create token on GitHub</button><button class="tbtn pri" id="uVis">Open repo settings</button></div></div>
   <div class="cs-card"><b>GitHub website (Pages)</b><p class="tsmall">Your repo should never publish a website. Needs the token above with the extra permission <b>Pages: Read and write</b>. The app can only switch it OFF (switching on would publish your files).</p>
    <div class="tsmall" id="gSt" style="margin:6px 0">Not checked yet.</div><div class="cs-chips"><button class="tbtn" id="gChk">Check now</button><button class="tbtn pri" id="gOff">Turn website off</button></div></div>
   <div class="cs-card"><b>Documents</b><p class="tsmall">The library checks public manuals for new revisions once a week.</p><button class="tbtn" id="uDocs">Open library</button> <button class="tbtn" id="uDocChk">Check documents now</button></div>`);
  $q('#uChk', updPage).onclick = () => { if (!AN || !AN.updCheck) return toast('Works in the installed app'); $q('#uSt', updPage).innerHTML = '<p>Checking…</p>'; AN.updCheck(S().ghTok || '') };
  $q('#uAuto', updPage).onclick = e => { S().updAuto = S().updAuto === false; save(); e.target.classList.toggle('on', S().updAuto !== false) };
  $q('#uSave', updPage).onclick = () => { S().ghTok = $q('#uTok', updPage).value.trim(); save(); toast('Token saved') };
  $q('#uDel', updPage).onclick = () => { delete S().ghTok; $q('#uTok', updPage).value = ''; save(); toast('Token removed') };
  window.otGhp = r => { const el = $q('#gSt', updPage); if (!el) return; el.textContent = !r.ok ? '⚠ ' + r.err : (r.deleted ? 'Website switched OFF. ' : '') + 'Website (Pages) is ' + (r.pages ? 'ON — turn it off.' : 'OFF.') + (r.private ? ' Repo is private.' : ' Repo is PUBLIC.') };
  const gh = off => { if (!AN || !AN.ghPages) return toast('Works in the installed app'); if (!S().ghTok) return toast('Save the token above first'); $q('#gSt', updPage).textContent = 'Working…'; AN.ghPages(S().ghTok, off) };
  $q('#gChk', updPage).onclick = () => gh(false); $q('#gOff', updPage).onclick = () => gh(true); if (S().ghTok) gh(false);
  const url = u => { try { AN.openUrl(u) } catch (e) { window.open(u, '_blank') } };
  $q('#uTokNew', updPage).onclick = () => url('https://github.com/settings/personal-access-tokens/new');
  $q('#uVis', updPage).onclick = () => url('https://github.com/josecn27/ot-log/settings');
  $q('#uDocs', updPage).onclick = () => X.openDocs();
  $q('#uDocChk', updPage).onclick = () => { try { AN.docCheckNow(); toast('Checking documents…') } catch (e) { toast('Works in the installed app') } };
}
window.otUpdates = openUpdates;

/* ---------- optional backgrounds: download on request ---------- */
let bgPage = null;
window.otMedia = r => {
  if (typeof r === 'string') try { r = JSON.parse(r) } catch (e) { return }
  if (!bgPage || !document.body.contains(bgPage)) { if (r.type === 'dl' && r.ok) { window.otMediaRefresh && otMediaRefresh(); window.otApplySky && otApplySky() } return }
  const row = bgPage.querySelector(`[data-mid="${r.id}"]`); if (!row) return; const st = row.querySelector('.st'), b = row.querySelector('button');
  if (r.type === 'size' && r.bytes > 0 && !row.dataset.have) st.textContent = (r.bytes / 1048576).toFixed(1) + ' MB';
  if (r.type === 'prog') { st.textContent = r.pct + ' %'; b.disabled = true }
  if (r.type === 'dl') { b.disabled = false; if (r.ok) { row.dataset.have = 1; st.textContent = '✓ ' + (r.bytes / 1048576).toFixed(1) + ' MB on phone'; b.textContent = 'Delete'; window.otMediaRefresh && otMediaRefresh(); window.otApplySky && otApplySky() } else { st.textContent = r.err || 'Failed'; b.textContent = 'Retry' } }
};
function openBackgrounds() {
  const C = window.otBgCatalog; if (!C) return toast('Not available');
  let have = {ph: [], v: [], sizes: {}}; try { have = JSON.parse(AN.media()) } catch (e) {}
  const scene = {winter: 'Winter', desert: 'Desert', rain: 'Rain', green: 'Green', autumn: 'Autumn', spring: 'Spring', summer: 'Summer', night: 'Night'};
  const vids = [], phs = [];
  Object.entries(C.VD).forEach(([sc, o]) => Object.entries(o).forEach(([tod, ids]) => ids.forEach(id => { if (!vids.find(x => x.id === String(id))) vids.push({id: String(id), sc, tod, n: vids.filter(x => x.sc === sc && x.tod === tod).length + 1}) })));
  Object.entries(C.PH).forEach(([sc, o]) => (Array.isArray(o) ? [['night', o]] : Object.entries(o)).forEach(([tod, ids]) => ids.forEach(id => { if (!phs.find(x => x.id === id)) phs.push({id, sc, tod, n: phs.filter(x => x.sc === sc && x.tod === tod).length + 1}) })));
  const vurl = id => [`https://assets.mixkit.co/videos/${id}/${id}-1080.mp4`, `https://assets.mixkit.co/videos/${id}/${id}-720.mp4`];
  const purl = id => [`https://images.unsplash.com/photo-${id}?fm=jpg&q=80&w=${C.PXW}&h=${C.PXH}&auto=format&fit=crop&crop=entropy`];
  const rowH = (k, x) => { const got = (have[k] || []).includes(x.id), sz = (have.sizes || {})[x.id];
    return `<div class="cs-row" data-mid="${x.id}" data-k="${k}" ${got ? 'data-have="1"' : ''} style="--c:#c9973b">${k === 'ph' ? `<img src="https://images.unsplash.com/photo-${x.id}?w=120&h=120&fit=crop&q=60" style="width:44px;height:44px;border-radius:10px;object-fit:cover;flex:none" loading="lazy" onerror="this.style.visibility='hidden'">` : `<span class="ri">▶</span>`}<span><b>${scene[x.sc] || x.sc} · ${x.tod} ${x.n}</b><small class="st">${got ? '✓ ' + (sz ? (sz / 1048576).toFixed(1) + ' MB on phone' : 'on phone') : k === 'v' ? 'video' : 'photo ~0.5 MB'}</small></span><button class="tbtn" style="margin-left:auto">${got ? 'Delete' : 'Download'}</button></div>` };
  bgPage = T.page('Backgrounds', `<div class="cs-crumb">Settings › Backgrounds</div><div class="cs-card"><p>Background photos and videos for the OT log page. They are not inside the app any more (that made it 225 MB). Download only the ones you like; they stay on the phone and work offline. Nothing personal is sent — these are public stock files.</p>
    <div style="display:flex;align-items:center;padding-top:6px"><span>Download on Wi-Fi only</span>${sw('bgW', S().bgWifi !== false)}</div><div class="cs-chips"><button class="tbtn" id="bgAllP">Download all photos (~9 MB)</button></div></div>
    <h4 style="margin:12px 2px 6px;color:#98a1aa;font-weight:500">Videos</h4>${vids.map(x => rowH('v', x)).join('')}<h4 style="margin:12px 2px 6px;color:#98a1aa;font-weight:500">Photos</h4>${phs.map(x => rowH('ph', x)).join('')}`);
  const get = (k, id) => { if (!AN || !AN.mediaGet) return toast('Works in the installed app'); if (S().bgWifi !== false && AN.mediaWifi && !AN.mediaWifi()) return toast('Not on Wi-Fi — connect to Wi-Fi or switch off "Wi-Fi only"'); const row = bgPage.querySelector(`[data-mid="${id}"]`); row.querySelector('.st').textContent = 'Waiting…'; AN.mediaGet(k, id, JSON.stringify(k === 'v' ? vurl(id) : purl(id))) };
  bgPage.addEventListener('click', e => {
    if (e.target.id === 'bgW') { S().bgWifi = S().bgWifi === false; save(); e.target.classList.toggle('on', S().bgWifi !== false); return }
    if (e.target.id === 'bgAllP') { phs.forEach(x => { const row = bgPage.querySelector(`[data-mid="${x.id}"]`); if (!row.dataset.have) get('ph', x.id) }); return }
    const b = e.target.closest('[data-mid] button'); if (!b) return; const row = b.closest('[data-mid]'), k = row.dataset.k, id = row.dataset.mid;
    if (row.dataset.have) { try { AN.mediaDel(k, id) } catch (er) {} delete row.dataset.have; b.textContent = 'Download'; row.querySelector('.st').textContent = 'deleted'; window.otMediaRefresh && otMediaRefresh(); window.otApplySky && otApplySky() } else get(k, id);
  });
  try { AN.mediaSizes(JSON.stringify(vids.filter(x => !(have.v || []).includes(x.id)).map(x => ({id: x.id, url: vurl(x.id)[0]})))) } catch (e) {}
}
window.otBackgrounds = openBackgrounds;
function autoCheck() { if (!AN || !AN.updCheck || S().updAuto === false) return; if (Date.now() - (S().updLast || 0) < 12 * 3600e3) return; S().updLast = Date.now(); save(); AN.updCheck(S().ghTok || '') }

/* ---------- pause / resume, recording ---------- */
const pResume = window.otResume, pPause = window.otPause, pUnl = window.otUnlocked;
window.otPause = () => { pPause && pPause(); document.body.classList.add('cs-paused') };
window.otResume = () => { document.body.classList.remove('cs-paused'); pResume && pResume(); if (!el.hidden) render() };
window.otUnlocked = () => { pUnl && pUnl(); if (!el.hidden) render(); setTimeout(autoCheck, 4000) };
window.otRec = () => {};

// start on the new home
const t5home = document.getElementById('h5'); if (t5home) t5home.hidden = true;
const hab = document.getElementById('hab'); if (hab) hab.hidden = true;
show();
} catch (err) { window.otErr && otErr('t15: ' + err.message) }
})();
