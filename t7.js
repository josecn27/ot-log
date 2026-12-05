/* Control & Safety Toolkit — task-first home. Design A (electronic glow) and B (control room).
   English by default; Malayalam when the user picks it in Settings. */
(() => {
const T = window.otTools, X = window.otT3; if (!T || !X) return;
const O = () => window.OT || {}, S = () => O().S || {};
const h = T.h, $q = (s, r = document) => r.querySelector(s), pad = n => String(n).padStart(2, '0');
const E = () => S().lang !== 'ml';
const tr = (en, ml) => E() ? en : ml;
const save = () => { try { O().saveLocal() } catch (e) {} };
try {
// one-time switch to English as the default language
if (O().S && !S().langV2) { S().lang = 'en'; S().langV2 = 1; save() }
// one-time switch to the approved premium design as the default home
if (O().S && !S().premV) { S().homeStyle = 'p'; S().premV = 1; save() }

const I = {
 search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>', mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
 phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>', vol: '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',
 mute: '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="m16 9 5 6M21 9l-5 6"/>', shield: '<path d="M12 3 4 6v6c0 4.5 3.4 8 8 9 4.6-1 8-4.5 8-9V6z"/><path d="M9 12l2 2 4-4"/>',
 wave: '<path d="M3 12h3l2-6 4 12 2-6h7"/>', mon: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4M7 10h2l1.5-3 2 6 1.5-3h3"/>', lock: '<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0"/>',
 plant: '<path d="M3 21V10l5 3V10l5 3V6l8 4v11z"/>', doc: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>', cal: '<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M8 3v4M16 3v4M4 10h16"/>',
 net: '<rect x="9" y="2" width="6" height="5" rx="1"/><rect x="2" y="17" width="6" height="5" rx="1"/><rect x="16" y="17" width="6" height="5" rx="1"/><path d="M12 7v5M5 17v-3h14v3"/>', blk: '<rect x="3" y="8" width="6" height="8" rx="1"/><rect x="15" y="8" width="6" height="8" rx="1"/><path d="M9 12h6"/>',
 book: '<path d="M4 5h6a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4zM20 5h-6a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h6z"/>', box: '<path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/>',
 home: '<path d="M3 11 12 4l9 7v9h-6v-6H9v6H3z"/>', diary: '<path d="M5 4h11l3 3v13H5z"/><path d="M9 9h6M9 13h6M9 17h3"/>', dots: '<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>',
 gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'};
const ic = (k, s = 22) => `<svg viewBox="0 0 24 24" style="width:${s}px;height:${s}px" class="hi">${I[k]}</svg>`;

const css = document.createElement('style');
css.textContent = `
#hab{position:fixed;inset:0;z-index:64;background:#05070d;color:#e9eef8;font:15px/1.35 system-ui,sans-serif}
#hab .hi{stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
#hab canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
#hab .h-sc{position:absolute;inset:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;touch-action:pan-y;padding:calc(12px + var(--sat,env(safe-area-inset-top))) 14px calc(100px + var(--sab,env(safe-area-inset-bottom)))}
#hab .h-in{max-width:640px;margin:0 auto}
#hab .h-sb{display:flex;align-items:center;gap:8px}
#hab .h-tm b{font-size:26px;font-weight:650;letter-spacing:.5px}#hab .h-tm span{display:block;font-size:11.5px;color:#8b97b3;margin-top:-2px}
#hab .h-sp{flex:1}
#hab .h-pill{display:flex;align-items:center;gap:6px;font-size:12px;padding:6px 10px;border-radius:999px;background:#0f1626;border:1px solid #1f2b45;color:#e9eef8}
#hab .h-dot{width:8px;height:8px;border-radius:50%}
#hab .h-ib{width:38px;height:38px;border-radius:12px;background:#0f1626;border:1px solid #1f2b45;display:grid;place-items:center;color:#cfd8ea}
#hab .h-brand{display:flex;align-items:baseline;gap:8px;margin:14px 2px 10px}
#hab .h-brand b{font-size:13px;letter-spacing:.28em;color:#bfefff;text-shadow:0 0 12px rgba(60,230,255,.5)}
#hab .h-brand i{font:italic 12px Georgia,serif;color:#5fd8ee}
#hab .h-ask{display:flex;align-items:center;gap:10px;background:linear-gradient(90deg,#0d1a2c,#0c1424);border:1px solid #2a4a6c;border-radius:16px;padding:8px 8px 8px 14px;box-shadow:0 8px 28px rgba(0,0,0,.35);color:#5fd8ee}
#hab .h-ask input{flex:1;min-width:0;background:transparent;border:0;outline:0;color:#e9eef8;font-size:15px;padding:8px 0}
#hab .h-ask input::placeholder{color:#8fa3c6}
#hab .h-mic{width:44px;height:44px;border-radius:14px;background:radial-gradient(circle at 50% 35%,#3ce6ff,#0a7fa0);display:grid;place-items:center;color:#031018;box-shadow:0 0 18px rgba(60,230,255,.55);border:0}
#hab .h-mic.on{animation:habp 1s infinite}@keyframes habp{50%{transform:scale(1.08)}}
#hab .h-rep{margin:8px 4px 0;font-size:13.5px;color:#cfe9ff;min-height:0}
#hab .h-call{margin-top:12px;display:flex;align-items:center;gap:14px;padding:16px;border-radius:18px;background:linear-gradient(120deg,#ff8a3d,#ff5d6c);color:#1a0705;box-shadow:0 10px 30px rgba(255,110,70,.35);width:100%;border:0;text-align:left}
#hab .h-call .h-ci{width:48px;height:48px;border-radius:14px;background:rgba(255,255,255,.25);display:grid;place-items:center;flex:none}
#hab .h-call b{font-size:18px;display:block}#hab .h-call small{font-size:12.5px;opacity:.85}
#hab .h-call .h-ar{margin-left:auto;font-size:22px}
#hab h3{font-size:12px;letter-spacing:.14em;color:#7f8db0;margin:18px 4px 8px;font-weight:600;display:flex;justify-content:space-between;text-transform:uppercase}
#hab h3 a{letter-spacing:0;color:#5fd8ee;font-weight:500;text-transform:none}
#hab .h-fix{display:grid;grid-template-columns:1fr 1fr;gap:10px}
#hab .h-fx{position:relative;padding:12px;border-radius:16px;background:#0d1322;border:1px solid #1d2840;overflow:hidden;min-height:78px;color:#e9eef8;text-align:left}
#hab .h-fx::after{content:'';position:absolute;right:-20%;bottom:-60%;width:90px;height:90px;border-radius:50%;background:var(--c);opacity:.13;filter:blur(8px)}
#hab .h-fx .h-k{width:34px;height:34px;border-radius:10px;display:grid;place-items:center;color:var(--c);background:color-mix(in srgb,var(--c) 14%,transparent);margin-bottom:8px}
#hab .h-fx b{font-size:14px;display:block}#hab .h-fx small{font-size:11.5px;color:#8b97b3}
#hab .h-card{background:#0d1322;border:1px solid #1d2840;border-radius:16px;padding:4px 12px}
#hab .h-row{display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid #182238}
#hab .h-row:last-child{border:0}
#hab .h-cb{width:22px;height:22px;border-radius:6px;border:1.6px solid #3a4a6b;flex:none;background:transparent}
#hab .h-row .h-t{flex:1;min-width:0}#hab .h-row b{font-weight:500;font-size:14px;display:block}#hab .h-row small{font-size:11.5px;color:#8b97b3}
#hab .h-tag{font-size:11px;padding:3px 8px;border-radius:999px;white-space:nowrap}
#hab .h-empty{color:#8b97b3;font-size:13px;padding:12px 0}
#hab .h-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:10px}
#hab .h-st{background:#0d1322;border:1px solid #1d2840;border-radius:14px;padding:10px;color:#e9eef8;text-align:left}
#hab .h-st small{font-size:11px;color:#8b97b3}#hab .h-st b{display:block;font-size:19px;margin-top:2px}
#hab .h-tools{display:grid;grid-template-columns:repeat(4,1fr);gap:10px 8px}
#hab .h-tl{text-align:center;font-size:11.5px;color:#c9d3e6;background:none;border:0;padding:0}
#hab .h-tl .h-k{height:52px;border-radius:15px;background:#0d1322;border:1px solid #1d2840;display:grid;place-items:center;margin-bottom:5px;color:var(--c)}
#hab .h-nav{position:absolute;left:0;right:0;bottom:0;height:calc(70px + var(--sab,env(safe-area-inset-bottom)));background:rgba(8,11,20,.95);border-top:1px solid #1a2338;display:flex;justify-content:space-around;align-items:center;padding-bottom:var(--sab,env(safe-area-inset-bottom))}
#hab .h-nv{text-align:center;font-size:10.5px;color:#7f8db0;background:none;border:0;min-width:56px}#hab .h-nv svg{display:block;margin:0 auto 3px}
#hab .h-nv.on{color:#5fe6ff}
#hab .h-fab{width:58px;height:58px;border-radius:20px;margin-top:-30px;background:radial-gradient(circle at 50% 30%,#3ce6ff,#0a7fa0);display:grid;place-items:center;color:#021018;box-shadow:0 0 24px rgba(60,230,255,.6),0 0 0 6px #05070d;border:0}
#hab .h-fab.on{animation:habp 1s infinite}
@media (orientation:landscape) and (min-width:640px){#hab .h-in{max-width:900px}#hab .h-fix{grid-template-columns:repeat(4,1fr)}#hab .h-tools{grid-template-columns:repeat(8,1fr)}}
/* P — premium professional (default) */
#hab.p{background:#1d2125;color:#e6e8ea}#hab.p canvas{display:none}
#hab.p .h-pill,#hab.p .h-ib,#hab.p .h-card,#hab.p .h-st,#hab.p .h-tl .h-k{background:#262b30;border-color:#2f353b;box-shadow:none}
#hab.p .h-tm span,#hab.p small,#hab.p .h-st small,#hab.p .h-row small{color:#98a1aa}
#hab.p .h-brand b{color:#e6e8ea;text-shadow:none;letter-spacing:.02em;font-size:15px;font-weight:600}#hab.p .h-brand i{color:#98a1aa;font:13px system-ui}
#hab.p .h-ask{background:#262b30;border-color:#262b30;box-shadow:none;color:#98a1aa;border-radius:14px}#hab.p .h-ask input::placeholder{color:#98a1aa}
#hab.p .h-mic{background:transparent;color:#e6e8ea;box-shadow:none}
#hab.p .h-call{background:#e6e8ea;color:#15181b;box-shadow:none;border-radius:14px}#hab.p .h-call .h-ci{background:transparent;color:#15181b}#hab.p .h-call small{color:#3a4148;opacity:1}
#hab.p h3{text-transform:none;letter-spacing:0;font-size:15px;color:#98a1aa;font-weight:500}#hab.p h3 a{color:#c9973b}
#hab.p .h-fx{background:#262b30;border-color:#2f353b;border-radius:14px}#hab.p .h-fx::after{display:none}#hab.p .h-fx .h-k{background:transparent;color:#9fb0c0;margin-left:-6px}
#hab.p .h-tl{color:#cfd4d9}#hab.p .h-tl .h-k{color:#9fb0c0;border-radius:14px}
#hab.p .h-row{border-color:#2f353b}#hab.p .h-cb{border-color:#5a636c}#hab.p .h-tag{background:#2f353b!important;color:#c9973b!important}
#hab.p .h-nav{background:#1d2125;border-color:#2f353b}#hab.p .h-nv{color:#8a939c}#hab.p .h-nv.on{color:#fff}
#hab.p .h-fab{background:#e6e8ea;color:#15181b;box-shadow:0 0 0 6px #1d2125}
body.prem .tpage{background:#1d2125;color:#e6e8ea}body.prem .tpage h3{color:#e6e8ea}body.prem .tback{color:#e6e8ea}
body.prem .tcard,body.prem .pmeter div{background:#262b30;border-color:#2f353b}body.prem .tsmall,body.prem .pmeter div{color:#98a1aa}body.prem .pmeter b{color:#e6e8ea}
body.prem .tbtn{background:#2e343a;border-color:#3a4148;color:#e6e8ea}body.prem .tbtn.pri{background:#e6e8ea;color:#15181b;border-color:#e6e8ea}
body.prem .tchip{background:#262b30;border-color:#3a4148;color:#cfd4d9}body.prem .tchip.on{background:#e6e8ea;border-color:#e6e8ea;color:#15181b}
body.prem .tin{background:#23282d;border-color:#3a4148;color:#e6e8ea}
body.prem .pfd{background:#1a1e22;border-color:#2f353b}body.prem .pinfo{background:#262b30;border-color:#3a4148}
/* B — control room */
#hab.b{background:#0b0c0e}
#hab.b .h-pill,#hab.b .h-ib,#hab.b .h-fx,#hab.b .h-card,#hab.b .h-st,#hab.b .h-tl .h-k{background:#141619;border-color:#262a30;border-radius:6px}
#hab.b .h-ask{background:#141619;border-color:#3a3f47;border-radius:6px;color:#ffb02e}
#hab.b .h-mic,#hab.b .h-fab{background:#ffb02e;box-shadow:0 0 16px rgba(255,176,46,.45),0 0 0 6px #0b0c0e;border-radius:8px}
#hab.b .h-mic{box-shadow:0 0 14px rgba(255,176,46,.45)}
#hab.b .h-brand b{color:#ffd28a;text-shadow:0 0 10px rgba(255,176,46,.45)}#hab.b .h-brand i{color:#ffb02e}
#hab.b .h-call{background:#1d1410;border:1px solid #ff8a3d;color:#ffe3cf;border-radius:6px;box-shadow:inset 4px 0 0 #ff8a3d}
#hab.b .h-call .h-ci{background:#ff8a3d22;color:#ff8a3d}
#hab.b h3{font-family:ui-monospace,Menlo,monospace;letter-spacing:.08em}
#hab.b .h-fx::after{display:none}#hab.b .h-fx{box-shadow:inset 3px 0 0 var(--c)}
#hab.b .h-nv.on{color:#ffb02e}#hab.b h3 a{color:#ffb02e}#hab.b .h-rep{color:#ffe2b0}
#hab.b .h-st b{font-family:ui-monospace,Menlo,monospace}
#hab.b .h-nav{background:rgba(14,15,17,.96);border-color:#262a30}
body.h5-on{overflow:hidden}`;
document.head.appendChild(css);

const el = document.createElement('div'); el.id = 'hab'; el.hidden = true;
el.innerHTML = `<canvas></canvas><div class="h-sc"><div class="h-in" id="habIn"></div></div>
 <div class="h-nav"><button class="h-nv on" data-n="home">${ic('home')}<span data-t="Home|ഹോം"></span></button><button class="h-nv" data-n="diary">${ic('diary')}<span data-t="Diary|ഡയറി"></span></button>
 <button class="h-fab" data-n="mic" aria-label="Talk to Assistant">${ic('mic', 26)}</button><button class="h-nv" data-n="lib">${ic('book')}<span data-t="Library|ലൈബ്രറി"></span></button><button class="h-nv" data-n="more">${ic('dots')}<span data-t="More|കൂടുതൽ"></span></button></div>`;
document.body.appendChild(el);

const FIX = [['sm-reset', 'shield', '#ff5d8f', 'SM reset', 'SM റീസെറ്റ്', 'Safety Manager'], ['bn-reset', 'wave', '#5df2a0', 'Bently reset', 'Bently റീസെറ്റ്', '3500 rack'],
 ['dcs-chain', 'mon', '#3ce6ff', 'DCS value missing', 'DCS വാല്യൂ വരുന്നില്ല', 'Field → DCS chain'], ['sm-force', 'lock', '#ffb347', 'Force / Unforce', 'Force / Unforce', 'Pump start · key, MOS']];
const TOOLS = [['plant', 'plant', '#ff9ef0', 'Plant', 'പ്ലാന്റ്'], ['arch', 'net', '#3ce6ff', 'Architecture', 'ആർക്കിടെക്ചർ'], ['blocks', 'blk', '#5df2a0', 'Blocks', 'ബ്ലോക്കുകൾ'], ['logic', null, '#ff4fd8', 'Logic', 'ലോജിക്'],
 ['docs', 'doc', '#9fb8ff', 'Manuals', 'മാനുവൽ'], ['hb', 'book', '#ffd166', 'Handbook', 'ഹാൻഡ്ബുക്ക്'], ['cases', 'box', '#5df2a0', 'Cases', 'കേസുകൾ'], ['ot', 'cal', '#5df2a0', 'OT log', 'OT ലോഗ്'], ['report', 'diary', '#ffb347', 'Reports', 'റിപ്പോർട്ട്'], ['duty', 'gear', '#9fb8ff', 'Reminders', 'റിമൈൻഡറുകൾ'], ['sim', 'blk', '#ff4fd8', 'Simulator', 'സിമുലേറ്റർ'], ['net', 'net', '#ffd166', 'Network & security', 'നെറ്റ്‌വർക്ക്'], ['practice', 'mon', '#3ce6ff', 'System practice', 'സിസ്റ്റം പ്രാക്ടീസ്'], ['learn', 'book', '#5df2a0', 'Learn A–Z', 'പഠിക്കാം A–Z'], ['notif', 'vol', '#c9973b', 'Notifications', 'നോട്ടിഫിക്കേഷൻ']];

function render() {
  const st = (() => { try { return window.otHolmesStatus() } catch (e) { return {open: [], onc: false, ring: '—', work: false, ot: 0} } })();
  const d = new Date(), k = X.K();
  let ringPct = ''; try { ringPct = JSON.parse(Android.permStatus()).ringPct } catch (e) {}
  const ring = st.ring === 'normal' ? tr('Ring', 'റിങ്') + (ringPct ? ' ' + ringPct + '%' : '') : st.ring === 'vibrate' ? tr('Vibrate', 'വൈബ്രേറ്റ്') : st.ring === 'silent' ? tr('Silent', 'സൈലന്റ്') : '—';
  const dotc = st.onc ? '#ffb347' : st.work ? '#ff5d6c' : '#5df2a0';
  const pillTxt = (st.onc ? 'On-call · ' : st.work ? tr('Duty · ', 'ഡ്യൂട്ടി · ') : '') + ring;
  const used = (() => { try { return O().leaveUsed(d.getFullYear()) } catch (e) { return 0 } })();
  const open = k.diary.filter(x => x.task && !x.done).sort((a, b) => (a.due || 9e15) - (b.due || 9e15)).slice(0, 4);
  const dueTag = x => { if (!x.due) return ''; const dd = new Date(x.due), today = X.dayKey(Date.now()), key = X.dayKey(x.due); const tm = pad(dd.getHours()) + ':' + pad(dd.getMinutes());
    if (x.due < Date.now()) return `<span class="h-tag" style="background:#ff5d6c22;color:#ff8f9a">${tr('Overdue', 'വൈകി')}</span>`;
    return key === today ? `<span class="h-tag" style="background:#ff5d6c22;color:#ff8f9a">⏰ ${tm}</span>` : `<span class="h-tag" style="background:#3ce6ff1a;color:#7fe9ff">${dd.toLocaleDateString('en-GB', {day: 'numeric', month: 'short'})}</span>` };
  $q('#habIn', el).innerHTML = `
  <div class="h-sb"><div class="h-tm"><b>${pad(d.getHours())}:${pad(d.getMinutes())}</b><span>${d.toLocaleDateString('en-GB', {weekday: 'short', day: 'numeric', month: 'short'})}</span></div><div class="h-sp"></div>
   <button class="h-pill" data-a="phone"><i class="h-dot" style="background:${dotc};box-shadow:0 0 8px ${dotc}"></i>${h(pillTxt)}</button>
   <button class="h-ib" data-a="mute" aria-label="Assistant voice">${ic(S().holmesVoice !== false ? 'vol' : 'mute')}</button><button class="h-ib" data-a="set" aria-label="Settings">${ic('gear', 20)}</button></div>
  <div class="h-brand"><b>INTERLOCK HOLMES</b><i>Instrumentation · Control · Safety</i></div>
  <form class="h-ask" id="habAsk">${ic('search')}<input id="habQ" enterkeyhint="go" autocomplete="off" placeholder="${tr('Search or ask… “SM reset”, “PO 4500123”', 'ചോദിക്കൂ… “SM reset”, “PO 4500123”')}"><button type="button" class="h-mic" data-n="mic" aria-label="Speak">${ic('mic')}</button></form>
  <div class="h-rep" id="habRep"></div>
  <button class="h-call" data-a="call"><span class="h-ci">${ic('phone', 26)}</span><span><b>${tr('Call came in', 'കോൾ വന്നു')}</b><small>${tr('Guided: supervisor questions → checks → close-out', 'Supervisor-നോട് ചോദിക്കേണ്ടത് മുതൽ close-out വരെ')}</small></span><span class="h-ar">›</span></button>
  <h3>${tr('Quick fix', 'Quick fix')} <a data-a="procs">${tr('All ›', 'എല്ലാം ›')}</a></h3>
  <div class="h-fix">${FIX.map(f => `<button class="h-fx" style="--c:${f[2]}" data-p="${f[0]}"><span class="h-k">${ic(f[1])}</span><b>${tr(f[3], f[4])}</b><small>${f[5]}</small></button>`).join('')}</div>
  <h3>${tr('Today', 'ഇന്ന്')} <a data-a="diary">${tr('Diary ›', 'ഡയറി ›')}</a></h3>
  <div class="h-card">${open.length ? open.map(x => `<div class="h-row"><button class="h-cb" data-done="${x.id}" aria-label="Done"></button><div class="h-t" data-a="diary"><b>${h(x.txt.length > 70 ? x.txt.slice(0, 68) + '…' : x.txt)}</b><small>${x.who ? h(x.who) + ' · ' : ''}${X.fmtT(x.ts)}</small></div>${dueTag(x)}</div>`).join('') : `<div class="h-empty">${tr('No open tasks. Say “remind me…” to add one.', 'ബാക്കി ജോലികളില്ല. “ഓർമ്മിപ്പിക്കണം…” എന്ന് പറഞ്ഞ് ചേർക്കാം.')}</div>`}</div>
  <div class="h-stats"><button class="h-st" data-a="ot"><small>OT · ${d.toLocaleDateString('en-GB', {month: 'short'})}</small><b style="color:#5df2a0">${st.ot} h</b></button><button class="h-st" data-a="ot"><small>${tr('Leave left', 'ലീവ് ബാക്കി')}</small><b>${Math.max(0, (S().leaveTotal || 30) - used)} d</b></button><button class="h-st" data-a="cases"><small>${tr('Cases', 'കേസുകൾ')}</small><b>${k.cases.length}</b></button></div>
  <h3>${tr('Tools', 'Tools')}</h3>
  <div class="h-tools">${TOOLS.map(t => `<button class="h-tl" style="--c:${t[2]}" data-a="${t[0]}"><span class="h-k">${t[1] ? ic(t[1]) : '<b style="font:700 17px system-ui">≥1</b>'}</span>${tr(t[3], t[4])}</button>`).join('')}</div>`;
  el.querySelectorAll('[data-t]').forEach(s => { const [a, b] = s.dataset.t.split('|'); s.textContent = tr(a, b) });
  $q('#habAsk', el).onsubmit = e => { e.preventDefault(); const q = $q('#habQ', el).value.trim(); if (!q) return; $q('#habQ', el).value = ''; $q('#habQ', el).blur(); window.otHolmesHandle ? otHolmesHandle(q) : null };
}
const actions = {call: () => X.openOnCall(), procs: X.openProcs, diary: X.openDiary, ot: () => window.otGoOT(), cases: X.openCases, plant: () => window.otPlantOps && otPlantOps(), arch: () => window.otArch && otArch(), blocks: () => window.otBlocks && otBlocks(),
  logic: T.openLogic, report: () => window.otReports && otReports(), duty: () => window.otDuty && otDuty(), sim: () => window.otSim && otSim(), practice: () => window.otSys && otSys(), learn: () => window.otLearn && otLearn(), notif: () => window.otNotif && otNotif(), net: () => window.otNet && otNet(), docs: X.openDocs, hb: T.openHandbook, set: () => X.openSettings(), lib: X.openDocs, more: X.openHub, home: () => el.querySelector('.h-sc').scrollTo({top: 0, behavior: 'smooth'}),
  phone: () => { const pg = window.otTools.page; /* phone-mode card lives on the OT page */ window.otGoOT(); setTimeout(() => { const c = document.getElementById('appCard'); c && c.scrollIntoView({behavior: 'smooth'}) }, 300) },
  mute: () => { S().holmesVoice = S().holmesVoice === false; save(); if (S().holmesVoice === false) X.stopSpeak(); render() }, mic: () => window.otHolmesListen && otHolmesListen()};
el.addEventListener('click', e => {
  const dn = e.target.closest('[data-done]'); if (dn) { const x = X.K().diary.find(y => y.id === dn.dataset.done); if (x) { x.done = true; x.doneAt = Date.now(); save(); try { X.planReminders() } catch (er) {} T.tg(10); render() } return }
  const p = e.target.closest('[data-p]'); if (p) { T.tg(8); return X.runProc(p.dataset.p) }
  const a = e.target.closest('[data-a],[data-n]'); if (!a) return; const k = a.dataset.a || a.dataset.n; if (actions[k]) { T.tg(6); actions[k]() } });
window.otHolmesSayHook = (prev => t => { prev && prev(t); const r = $q('#habRep', el); if (r) { r.textContent = t; clearTimeout(r._t); r._t = setTimeout(() => { r.textContent = '' }, 15000) } })(window.otHolmesSayHook);
window.otHolmesListening = (prev => on => { prev && prev(on); el.querySelectorAll('[data-n=mic]').forEach(b => b.classList.toggle('on', on)) })(window.otHolmesListening);

/* light background: a few traces and sparkles at the top only (static, cheap) */
function bg() {
  const c = el.querySelector('canvas'), dpr = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight, B = el.classList.contains('b');
  c.width = W * dpr; c.height = H * dpr; const g = c.getContext('2d'); g.scale(dpr, dpr);
  const gr = g.createRadialGradient(W * .85, 40, 10, W * .85, 40, 420); gr.addColorStop(0, B ? 'rgba(255,160,40,.10)' : 'rgba(40,180,255,.16)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.strokeStyle = B ? 'rgba(255,176,46,.10)' : 'rgba(60,220,255,.12)'; let s = 3; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 14; i++) { let x = W * .5 + r() * W * .5, y = r() * 200; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 3; k++) { k % 2 ? y += r() * 50 - 25 : x += r() * 80 - 40; g.lineTo(x, y) } g.stroke(); g.beginPath(); g.arc(x, y, 2, 0, 7); g.stroke() }
  for (let i = 0; i < 46; i++) { const x = r() * W, y = r() * 300, a = r(), rad = .6 + r() * 1.6, col = B ? '255,200,120' : (i % 3 ? '120,235,255' : '255,215,120'); const q = g.createRadialGradient(x, y, 0, x, y, rad * 3); q.addColorStop(0, `rgba(${col},${.9 * a})`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; g.beginPath(); g.arc(x, y, rad * 3, 0, 7); g.fill();
    if (a > .9) { g.strokeStyle = `rgba(${col},.6)`; g.beginPath(); g.moveTo(x - 6, y); g.lineTo(x + 6, y); g.moveTo(x, y - 6); g.lineTo(x, y + 6); g.stroke() } }
}
addEventListener('resize', () => { if (!el.hidden) bg() });
setInterval(() => { if (!el.hidden && document.activeElement !== $q('#habQ', el)) render() }, 30000);

window.otHomeAB = {
  show(st) { el.classList.toggle('b', st === 'b'); el.classList.toggle('p', st === 'p'); el.hidden = false; document.body.classList.add('h5-on'); render(); bg() },
  hide() { el.hidden = true },
  visible: () => !el.hidden, refresh: () => { if (!el.hidden) render() }};
} catch (err) { window.otErr && otErr('Home A/B: ' + err.message) }
})();
