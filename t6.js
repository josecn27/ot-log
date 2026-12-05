/* Control & Safety Toolkit — Plant operations: how the plant works.
   Animated process flow diagrams (offline SVG), tap-to-learn equipment cards, guided tour and small simulations.
   General learning model — typical values only; always follow the plant's own PFD / operating manual. */
(() => {
const T = window.otTools; if (!T) return;
const h = T.h, $q = (s, r = document) => r.querySelector(s);
const O = () => window.OT || {}, S = () => O().S || {};
const en = () => S().lang !== 'ml';
const speak = t => (window.otSpeak ? otSpeak(t) : null);

const COL = {hps: '#ff7aa8', mps: '#f7b2ff', lps: '#e8f4ff', cw: '#29b6f6', bfw: '#7fb3ff', solv: '#80cbc4', iair: '#b2ff59', prill: '#fff59d', gas: '#ffb347', syn: '#3cf2ff', air: '#9fb8ff', steam: '#e8f4ff', nh3: '#5df2a0', co2: '#c58bff', urea: '#fff176', water: '#3d8bff', flue: '#ff6b6b', mel: '#ff9ef0', carb: '#ffa0c8', oil: '#d4a72c', shaft: '#6c7a96'};
const KEY = {gas: 'Natural gas / fuel', syn: 'Process / syn gas', air: 'Air', steam: 'Steam', nh3: 'Ammonia', co2: 'CO₂', urea: 'Urea solution / melt', water: 'Water / solvent', flue: 'Flue / exhaust gas', mel: 'Melamine', carb: 'Carbamate (NH₃+CO₂)', oil: 'Lube / seal oil'};
const DEF = {ct: [120, 110], belt: [120, 14], hall: [230, 110], loader: [70, 60], ship: [136, 40], src: [64, 22], col: [34, 100], rx: [38, 66], fur: [80, 70], hx: [32, 32], drum: [64, 26], comp: [48, 40], turb: [40, 32], pump: [24, 24], tank: [64, 44], tower: [44, 120], valve: [20, 14], box: [140, 48], bank: [26, 60], stack: [16, 100]};

/* ---------------- diagrams ---------------- */
// node: [id, type, x, y, label, w?, h?, extra]
// link: [from, to, stream, customPath?, flags?]
const U = {};
U.overview = {name: 'Complex overview', ml: 'മുഴുവൻ പ്ലാന്റ് — ഒറ്റനോട്ടത്തിൽ', H: 440,
 nodes: [['ng', 'src', 148, 8, 'Natural gas'], ['amm', 'box', 110, 60, 'Ammonia plant (Uhde)', 140, 50, {go: 'amm'}], ['nh3x', 'src', 276, 140, 'NH₃ storage'],
  ['urea', 'box', 110, 190, 'Urea (CO₂ stripping)', 140, 50, {go: 'urea'}], ['prod', 'src', 276, 260, 'Urea product'],
  ['mel', 'box', 110, 320, 'Melamine plant', 140, 50, {go: 'mel'}], ['melp', 'src', 148, 404, 'Melamine product'],
  ['hrsg', 'box', 6, 190, 'GT + HRSG', 88, 50, {go: 'hrsg'}], ['comp', 'box', 266, 60, 'Compressors', 88, 50, {go: 'comp'}]],
 links: [['ng', 'amm', 'gas'], ['amm', 'urea', 'nh3', 'M160 110 V190'], ['amm', 'urea', 'co2', 'M200 110 V190'], ['amm', 'nh3x', 'nh3', 'M250 95 H262 V151 H276'],
  ['urea', 'mel', 'urea', 'M180 240 V320'], ['mel', 'urea', 'co2', 'M250 345 H262 V222 H250'], ['urea', 'prod', 'urea', 'M250 230 H262 V271 H276'], ['mel', 'melp', 'mel', 'M180 370 V404'],
  ['hrsg', 'amm', 'steam', 'M50 190 V85 H110'], ['hrsg', 'urea', 'steam', 'M94 215 H110'], ['hrsg', 'mel', 'steam', 'M50 240 V345 H110'], ['comp', 'amm', 'air', 'M266 85 H250']],
 tour: ['ng', 'amm', 'urea', 'mel', 'hrsg', 'comp']};
U.amm = {name: 'Ammonia (Uhde)', ml: 'അമോണിയ പ്ലാന്റ് (Uhde)', H: 540,
 nodes: [['ng', 'src', 4, 42, 'Natural gas'], ['hds', 'rx', 78, 20, 'Desulph.', 36, 64], ['pref', 'fur', 146, 14, 'Primary reformer', 84, 72], ['acomp', 'comp', 270, 28, 'Air comp.'],
  ['sref', 'rx', 268, 120, 'Sec. reformer', 42, 82], ['whb', 'hx', 178, 145, 'Process gas boiler'], ['steam1', 'src', 162, 196, 'HP steam'], ['hts', 'rx', 98, 128, 'HTS', 36, 64], ['lts', 'rx', 24, 128, 'LTS', 36, 64],
  ['abs', 'col', 24, 250, 'CO₂ absorber', 34, 100], ['reg', 'col', 96, 250, 'Regenerator', 34, 100], ['co2o', 'src', 140, 214, 'CO₂ → Urea'], ['meth', 'rx', 174, 268, 'Methanator', 36, 60],
  ['sgc', 'comp', 246, 278, 'Syngas comp.', 50, 40], ['st1', 'turb', 304, 282, 'ST'],
  ['conv', 'rx', 270, 392, 'NH₃ converter', 46, 100], ['cwhb', 'hx', 206, 424, 'Loop boiler'], ['chill', 'drum', 112, 432, 'Chiller / separator'], ['rcomp', 'comp', 120, 482, 'Refrig. comp.', 46, 34],
  ['tank', 'tank', 18, 420, 'NH₃ tank −33°C'], ['purge', 'src', 200, 504, 'Purge → H₂ rec.']],
 links: [['ng', 'hds', 'gas'], ['hds', 'pref', 'gas'], ['pref', 'sref', 'syn', 'M188 86 V104 H282 V120'], ['acomp', 'sref', 'air', 'M298 68 V120'], ['sref', 'whb', 'syn'], ['whb', 'steam1', 'steam', 'M194 177 V196'],
  ['whb', 'hts', 'syn'], ['hts', 'lts', 'syn'], ['lts', 'abs', 'syn', 'M42 192 V222 H14 V336 H24'], ['abs', 'reg', 'water', 'M41 350 V362 H113 V350'], ['reg', 'abs', 'water', 'M96 312 H58'],
  ['reg', 'co2o', 'co2', 'M113 250 V225 H140'], ['abs', 'meth', 'syn', 'M41 250 V240 H192 V268'], ['meth', 'sgc', 'syn'], ['st1', 'sgc', 'shaft', 'M304 298 H296', {sh: 1}],
  ['sgc', 'conv', 'syn'], ['conv', 'cwhb', 'syn'], ['cwhb', 'chill', 'syn'], ['chill', 'tank', 'nh3'], ['chill', 'sgc', 'syn', 'M144 432 V372 H262 V318'], ['chill', 'rcomp', 'nh3', 'M144 458 V482'], ['chill', 'purge', 'gas', 'M176 450 H190 V515 H200']],
 tour: ['ng', 'hds', 'pref', 'acomp', 'sref', 'whb', 'hts', 'lts', 'abs', 'reg', 'meth', 'sgc', 'conv', 'cwhb', 'chill', 'rcomp', 'tank', 'purge'], sim: 'conv'};
U.urea = {name: 'Urea (CO₂ stripping)', ml: 'യൂറിയ പ്ലാന്റ് (CO₂ stripping)', H: 520,
 nodes: [['co2', 'src', 4, 30, 'CO₂ from NH₃'], ['co2c', 'comp', 88, 22, 'CO₂ comp.', 50, 40], ['st2', 'turb', 142, 26, 'ST'], ['nh3', 'src', 214, 30, 'Liquid NH₃'], ['nh3p', 'pump', 300, 29, 'HP NH₃ pump'],
  ['strip', 'col', 30, 130, 'HP stripper', 36, 120], ['pcc', 'drum', 110, 150, 'HP carbamate cond.', 80, 30], ['reac', 'rx', 230, 115, 'Urea reactor', 44, 130], ['scrub', 'col', 302, 120, 'HP scrubber', 30, 70],
  ['lp', 'col', 30, 330, 'LP recirc.', 34, 90], ['lpcc', 'hx', 100, 350, 'LP carb. cond.'], ['evap', 'drum', 150, 340, 'Evaporators', 70, 28], ['prill', 'tower', 260, 320, 'Prilling tower', 44, 120], ['prod', 'src', 250, 470, 'Urea prills'],
  ['hydro', 'col', 170, 400, 'Desorber / hydrolyser', 30, 70], ['ww', 'src', 96, 480, 'Clean water']],
 links: [['co2', 'co2c', 'co2'], ['st2', 'co2c', 'shaft', 'M142 42 H138', {sh: 1}], ['co2c', 'strip', 'co2', 'M112 62 V84 H16 V236 H30'], ['nh3', 'nh3p', 'nh3'], ['nh3p', 'pcc', 'nh3', 'M312 53 V96 H170 V150'],
  ['strip', 'pcc', 'carb', 'M48 130 V112 H130 V150'], ['pcc', 'reac', 'carb'], ['reac', 'scrub', 'carb', 'M252 115 V104 H317 V120'], ['scrub', 'pcc', 'carb', 'M317 190 V205 H150 V180'],
  ['reac', 'strip', 'urea', 'M252 245 V276 H84 V142 H66'], ['strip', 'lp', 'urea'], ['lp', 'lpcc', 'carb'], ['lpcc', 'pcc', 'carb', 'M116 350 V296 H140 V180'],
  ['lp', 'evap', 'urea', 'M47 420 V434 H136 V354 H150'], ['evap', 'prill', 'urea'], ['prill', 'prod', 'urea'], ['evap', 'hydro', 'water', 'M185 368 V400'], ['hydro', 'ww', 'water', 'M185 470 V491 H160']],
 tour: ['co2', 'co2c', 'nh3', 'nh3p', 'pcc', 'reac', 'strip', 'scrub', 'lp', 'lpcc', 'evap', 'prill', 'hydro'], sim: 'urea'};
U.mel = {name: 'Melamine', ml: 'മെലാമിൻ പ്ലാന്റ്', H: 430,
 nodes: [['um', 'src', 4, 31, 'Urea melt'], ['mp', 'pump', 100, 30, 'Melt pump'], ['nh3h', 'src', 112, 110, 'Hot NH₃ gas'], ['mr', 'rx', 220, 20, 'Melamine reactor', 50, 110],
  ['q', 'col', 290, 160, 'Quench / separator', 34, 90], ['off', 'src', 250, 330, 'Off-gas → Urea'], ['cr', 'drum', 150, 190, 'Crystallizer', 80, 30], ['cf', 'hx', 90, 280, 'Centrifuge'],
  ['dr', 'drum', 150, 300, 'Dryer', 80, 28], ['silo', 'tank', 30, 360, 'Silo / bagging']],
 links: [['um', 'mp', 'urea'], ['mp', 'mr', 'urea'], ['nh3h', 'mr', 'nh3', 'M176 121 H220'], ['mr', 'q', 'mel'], ['q', 'off', 'co2', 'M324 178 H344 V341 H314'], ['q', 'cr', 'mel'],
  ['cr', 'cf', 'mel'], ['cf', 'dr', 'mel'], ['dr', 'silo', 'mel', 'M190 328 V382 H94'], ['cf', 'cr', 'water', 'M90 296 H70 V205 H150']],
 tour: ['um', 'mp', 'nh3h', 'mr', 'q', 'off', 'cr', 'cf', 'dr', 'silo']};
U.hrsg = {name: 'GT + HRSG + steam turbine', ml: 'ഗ്യാസ് ടർബൈൻ + HRSG + സ്റ്റീം ടർബൈൻ', H: 400, deco: '<rect x="140" y="46" width="164" height="78" rx="6" fill="none" stroke="#2a4580" stroke-dasharray="5 4"/><text x="222" y="42" text-anchor="middle" class="pl">HRSG casing</text>',
 nodes: [['gt', 'turb', 8, 60, 'Gas turbine', 60, 50], ['duct', 'fur', 82, 60, 'Duct burner', 46, 50], ['sh', 'bank', 150, 55, 'SH'], ['ev', 'bank', 200, 55, 'EVAP'], ['eco', 'bank', 250, 55, 'ECO'],
  ['stk', 'stack', 312, 4, 'Stack', 16, 100], ['drum', 'drum', 180, 160, 'Steam drum', 70, 26], ['bfw', 'pump', 290, 200, 'BFW pump'], ['dea', 'drum', 268, 260, 'Deaerator', 70, 24], ['hdr', 'src', 36, 200, 'HP steam header'], ['byp', 'stack', 68, 0, 'Bypass stack', 12, 56], ['stg', 'turb', 20, 300, 'Steam turbine + generator', 70, 50], ['cond', 'drum', 120, 330, 'Condenser', 70, 26], ['cep', 'pump', 210, 330, 'Condensate pump']],
 links: [['gt', 'duct', 'flue'], ['duct', 'stk', 'flue', 'M128 85 H320 V8'], ['dea', 'bfw', 'water', 'M302 260 V224'], ['bfw', 'eco', 'water', 'M302 200 V182 H263 V115'], ['eco', 'drum', 'water', 'M270 55 V40 H245 V160'],
  ['drum', 'ev', 'water', 'M190 186 V198 H206 V115'], ['ev', 'drum', 'steam', 'M213 55 V46 H230 V160'], ['drum', 'sh', 'steam', 'M200 160 V138 H163 V115'], ['sh', 'hdr', 'steam', 'M163 55 V36 H134 V211 H100'], ['hdr', 'stg', 'steam', 'M60 224 V300'], ['stg', 'cond', 'steam', 'M90 340 H120'], ['cond', 'cep', 'water', 'M190 343 H210'], ['cep', 'dea', 'water', 'M234 343 H300 V284'], ['gt', 'byp', 'flue', 'M68 70 H74 V56']],
 tour: ['gt', 'byp', 'duct', 'sh', 'ev', 'eco', 'drum', 'bfw', 'dea', 'stk', 'hdr', 'stg', 'cond', 'cep'], sim: 'drum'};
U.comp = {name: 'Centrifugal compressor', ml: 'സെൻട്രിഫ്യൂഗൽ കംപ്രസർ', H: 360,
 deco: '<line x1="155" y1="50" x2="305" y2="50" stroke="#6c7a96" stroke-width="3"/><g class="probe"><circle cx="128" cy="50" r="4"/><circle cx="242" cy="50" r="4"/><circle cx="302" cy="44" r="3"/><circle cx="302" cy="50" r="3"/><circle cx="302" cy="56" r="3"/></g>',
 nodes: [['suct', 'src', 4, 40, 'Suction gas'], ['ko', 'col', 78, 20, 'KO drum', 30, 60], ['lpc', 'comp', 130, 30, 'LP casing', 50, 40], ['ic', 'hx', 196, 34, 'Intercooler'], ['hpc', 'comp', 244, 30, 'HP casing', 50, 40],
  ['st', 'turb', 308, 34, 'Driver'], ['ac', 'hx', 255, 120, 'After-cooler'], ['disc', 'src', 282, 182, 'To process'], ['asv', 'valve', 150, 189, 'Anti-surge valve'],
  ['lube', 'tank', 14, 240, 'Lube / seal oil'], ['bn', 'src', 110, 246, 'Bently 3500'], ['jq', 'src', 200, 246, 'Jaquet overspeed'], ['ccc', 'src', 110, 290, 'CCC anti-surge'], ['dgs', 'src', 200, 290, 'Dry gas seals']],
 links: [['suct', 'ko', 'gas'], ['ko', 'lpc', 'gas'], ['lpc', 'ic', 'gas'], ['ic', 'hpc', 'gas'], ['hpc', 'ac', 'gas'], ['ac', 'disc', 'gas', 'M271 152 V168 H314 V182'],
  ['ac', 'asv', 'gas', 'M271 152 V196 H170', {rec: 1}], ['asv', 'ko', 'gas', 'M150 196 H93 V80', {rec: 1}], ['lube', 'lpc', 'oil', 'M46 240 V210 H155 V70']],
 tour: ['suct', 'ko', 'lpc', 'ic', 'hpc', 'st', 'ac', 'asv', 'ccc', 'bn', 'jq', 'lube', 'dgs'], sim: 'surge'};

/* ---------------- equipment notes (Malayalam with English terms) ---------------- */
const I = {
 overview: {
  ng: 'Natural gas ആണ് മുഴുവൻ കോംപ്ലക്സിന്റെയും raw material — ഫീഡ് (H₂ ഉണ്ടാക്കാൻ) + ഫ്യൂവൽ (reformer, GT, boilers). ഗ്യാസ് പ്രഷർ / ഫ്ലോ കുറഞ്ഞാൽ ആദ്യം ബാധിക്കുന്നത് അമോണിയ ഫ്രണ്ട് എൻഡ്.',
  amm: 'Natural gas + steam + air → NH₃. ഉപോൽപ്പന്നമായി CO₂ കിട്ടും — അത് യൂറിയയിലേക്ക്. അമോണിയ ട്രിപ്പ് ആയാൽ യൂറിയയ്ക്ക് CO₂ ഉം NH₃ ഉം നിൽക്കും. ടാപ്പ് ചെയ്താൽ വിശദമായ ഡയഗ്രം.',
  urea: 'NH₃ + CO₂ → urea (CO₂ stripping process). അമോണിയ പ്ലാന്റിൽ നിന്ന് NH₃ ഉം CO₂ ഉം വരുന്നു. ടാപ്പ് ചെയ്താൽ വിശദമായ ഡയഗ്രം.',
  mel: 'Urea melt → melamine. പുറത്തുവരുന്ന off-gas (NH₃ + CO₂) തിരികെ യൂറിയ പ്ലാന്റിലേക്ക് — അതുകൊണ്ട് മെലാമിനും യൂറിയയും ചേർന്നാണ് ഓടുന്നത്.',
  hrsg: 'Gas turbine പവർ ഉണ്ടാക്കുന്നു; അതിന്റെ ചൂടുള്ള exhaust കൊണ്ട് HRSG സ്റ്റീം ഉണ്ടാക്കുന്നു. ആ സ്റ്റീം ആണ് കംപ്രസർ ടർബൈനുകൾ, reformer, stripper തുടങ്ങിയവയ്ക്ക്.',
  comp: 'Air, syngas, refrigeration (NH₃), CO₂ — വലിയ സെൻട്രിഫ്യൂഗൽ കംപ്രസറുകൾ, കൂടുതലും steam turbine ഡ്രൈവ്. CCC anti-surge, Bently vibration, Jaquet overspeed — ഇതെല്ലാം ഇവിടെയാണ് വരുന്നത്.'},
 amm: {
  ng: 'Feed natural gas. Flow FIC, pressure PIC, ചിലപ്പോൾ analyser (CH₄, S). On-call: ഫീഡ് ഫ്ലോ ട്രാൻസ്മിറ്റർ ഫ്രീസ്/ഡ്രിഫ്റ്റ് → ratio control (steam/carbon) തെറ്റും.',
  hds: 'Desulphurisation: hydrogenator (CoMo/NiMo) organic sulphur → H₂S ആക്കുന്നു, പിന്നെ ZnO bed H₂S പിടിക്കുന്നു. Sulphur reformer catalyst-നെയും LTS-നെയും നശിപ്പിക്കും. സാധാരണ ~350–400°C. Bed ΔP, outlet S analyser ശ്രദ്ധിക്കുക.',
  pref: 'Primary reformer (Uhde: top-fired box, catalyst നിറച്ച നൂറുകണക്കിന് tubes). CH₄ + H₂O → CO + 3H₂ (endothermic, ചൂട് burners കൊടുക്കുന്നു). Outlet സാധാരണ ~780–820°C, ~35–40 bar. Steam/carbon ratio വളരെ പ്രധാനം — കുറഞ്ഞാൽ carbon formation, hot tubes. Trips: low S/C, ID/FD fan trip, flame failure, high tube skin temp. BMS (burner management) SIS-ൽ.',
  acomp: 'Process air compressor: secondary reformer-ലേക്ക് air → N₂ (H₂:N₂ ≈ 3:1 ആക്കാൻ). Steam turbine ഡ്രൈവ്, anti-surge (CCC), vibration (Bently). Air trip ആയാൽ secondary reformer-ലേക്ക് air നിർത്തുന്ന interlock — ഇല്ലെങ്കിൽ backflow അപകടം.',
  sref: 'Secondary reformer: air ചേർത്ത് ബാക്കി CH₄ കത്തിക്കുന്നു; refractory-lined vessel, ~950–1000°C outlet. ഇവിടെ N₂ കിട്ടുന്നു. Trips: air/process gas ratio, high temperature, air compressor trip → air isolation valves close.',
  whb: 'Process gas boiler / waste heat boiler: ~1000°C ഗ്യാസ് തണുപ്പിച്ച് HP steam (~100–125 bar) ഉണ്ടാക്കുന്നു. Steam drum level — 3-element control, LL ട്രിപ്പ് (tube damage തടയാൻ).',
  steam1: 'ഇവിടെ ഉണ്ടാകുന്ന HP steam പ്ലാന്റിന്റെ steam balance-ന്റെ പ്രധാന ഭാഗം — syngas compressor turbine ഓടുന്നത് ഇതുകൊണ്ടാണ്.',
  hts: 'High temperature shift: CO + H₂O → CO₂ + H₂ (Fe-Cr catalyst, inlet ~350–380°C). കൂടുതൽ H₂ കിട്ടുന്നു, CO കുറയുന്നു.',
  lts: 'Low temperature shift (Cu catalyst, ~200–220°C): CO ഇനിയും കുറച്ച് ~0.2–0.3% വരെ. Sulphur/chloride/condensation catalyst നശിപ്പിക്കും — inlet temperature dew point-ന് മുകളിൽ.',
  abs: 'CO₂ absorber: solvent (Uhde പ്ലാന്റുകളിൽ സാധാരണ aMDEA അല്ലെങ്കിൽ Benfield) CO₂ ആഗിരണം ചെയ്യുന്നു. Outlet CO₂ ~ ppm നിലയിൽ. Level, ΔP (foaming!), solvent flow ശ്രദ്ധിക്കുക. Level ട്രാൻസ്മിറ്റർ പ്രശ്നങ്ങൾ സാധാരണ on-call കോളുകൾ.',
  reg: 'Regenerator / stripper: ചൂടാക്കി solvent-ൽ നിന്ന് CO₂ വേർതിരിക്കുന്നു. ഈ CO₂ ആണ് യൂറിയ പ്ലാന്റിന്റെ raw material.',
  co2o: 'Pure CO₂ യൂറിയയിലേക്ക് (CO₂ compressor suction). CO₂ കിട്ടാതായാൽ യൂറിയ load കുറയ്ക്കണം / ട്രിപ്പ്.',
  meth: 'Methanator (Ni catalyst, ~280–320°C): ബാക്കി CO, CO₂ → CH₄. Converter catalyst-ന് CO/CO₂ വിഷമാണ്. CO₂ slip വന്നാൽ temperature കുത്തനെ കൂടും (exothermic) → high temperature trip. ഇവിടത്തെ TI-കൾ / 2oo3 trip വളരെ പ്രധാനം.',
  sgc: 'Syngas compressor: ~25–30 bar ഗ്യാസ് ~150–200 bar ലേക്ക് (Uhde loop). Multi-casing, steam turbine ഡ്രൈവ്, recycle stage. CCC anti-surge, Bently vibration/axial, Jaquet/Woodward overspeed. ഈ കംപ്രസർ ട്രിപ്പ് = synthesis loop നിൽക്കും, ഫ്രണ്ട് എൻഡ് vent.',
  st1: 'Steam turbine driver: speed control (Woodward / CCC / GE Mark), overspeed protection 2oo3, trip & throttle valve. Overspeed test procedure ശ്രദ്ധയോടെ.',
  conv: 'Ammonia converter (Uhde: radial-flow catalyst beds, സാധാരണ 3, ഇടയിൽ cooling/boilers). N₂ + 3H₂ ⇌ 2NH₃ (Fe catalyst, ~400–500°C). Per-pass conversion ~25–30% മാത്രം — ബാക്കി recycle. Bed temperatures — high/low alarms, quench/bypass valves.',
  cwhb: 'Loop boiler / heat recovery: converter outlet ചൂട് HP steam ആക്കുന്നു, പിന്നെ കൂളിംഗ്.',
  chill: 'Chiller + separator: ഗ്യാസ് തണുപ്പിച്ച് liquid NH₃ condense ചെയ്യുന്നു; separator level control. ബാക്കി gas recycle → compressor. Level ട്രാൻസ്മിറ്റർ (DP / radar) issues സാധാരണ.',
  rcomp: 'Refrigeration (NH₃) compressor: chiller-ന് തണുപ്പ് കൊടുക്കുന്നു. Anti-surge, suction drum level HH trip (liquid carryover തടയാൻ).',
  tank: 'Atmospheric NH₃ storage (~−33°C). Boil-off compressor/refrigeration, pressure control, high level / high pressure trips, ESD valves. Safety-critical — gas detectors.',
  purge: 'Inerts (CH₄, Ar) loop-ൽ കൂടാതിരിക്കാൻ purge. Purge gas recovery (membrane/cryogenic) H₂ തിരികെ ലഭിക്കുന്നു; ബാക്കി reformer ഫ്യൂവൽ.'},
 urea: {
  co2: 'അമോണിയ പ്ലാന്റിൽ നിന്നുള്ള CO₂. Passivation-നായി ചെറിയ അളവ് air (O₂ ~0.5–0.6%) ചേർക്കുന്നു — HP stainless steel corrosion തടയാൻ. ചില പ്ലാന്റുകളിൽ H₂ removal reactor (scrubber-ൽ explosive mixture ഒഴിവാക്കാൻ).',
  co2c: 'CO₂ compressor: ~1.5 bar → ~145 bar (multi-stage, steam turbine). Anti-surge, vibration, overspeed. ഈ കംപ്രസർ ട്രിപ്പ് = യൂറിയ synthesis ട്രിപ്പ്.',
  st2: 'Steam turbine driver — speed governor (Woodward / CCC), overspeed (Jaquet 2oo3).',
  nh3: 'അമോണിയ പ്ലാന്റിൽ നിന്നുള്ള liquid NH₃.',
  nh3p: 'HP ammonia pump (~150+ bar). Ejector വഴി carbamate condenser-ലേക്ക്. Pump trip = synthesis-ലേക്ക് NH₃ നിൽക്കും; N/C ratio മാറും.',
  pcc: 'HP carbamate condenser (പുതിയ പ്ലാന്റുകളിൽ pool condenser): NH₃ + CO₂ → ammonium carbamate (exothermic). ഈ ചൂട് LP steam ആയി എടുക്കുന്നു. ~140 bar.',
  reac: 'Urea reactor (~140 bar, ~180–185°C): carbamate → urea + water. N/C ratio ~2.9–3.1. Level/ഇന്റർഫേസ് ഇല്ല; ഡെൻസിറ്റി, temperature profile ശ്രദ്ധിക്കുക. Leak detection system പ്രധാനം.',
  strip: 'HP stripper (falling-film, steam-heated ~20–23 bar steam): CO₂ ഗ്യാസ് ഉപയോഗിച്ച് unconverted carbamate വിഘടിപ്പിക്കുന്നു. ഇതാണ് "CO₂ stripping". Level control (outlet), steam pressure പ്രധാനം.',
  scrub: 'HP scrubber: reactor-ൽ നിന്നുള്ള inerts വാതകത്തിലെ NH₃/CO₂ തിരികെ എടുക്കുന്നു. H₂ + O₂ — explosive range ശ്രദ്ധിക്കുക (H₂ removal / passivation air control).',
  lp: 'LP recirculation (~3–4 bar): rectifying column + heater — ബാക്കി carbamate വിഘടിപ്പിക്കുന്നു.',
  lpcc: 'LP carbamate condenser: ഗ്യാസ് condense ചെയ്ത് carbamate solution → HP carbamate pump വഴി synthesis-ലേക്ക്.',
  evap: 'Evaporators (vacuum, 1st / 2nd stage): urea solution ~99.7% melt ആക്കുന്നു. Vacuum ejectors, melt temperature (~135–140°C). Temperature കൂടിയാൽ biuret കൂടും.',
  prill: 'Prilling tower (അല്ലെങ്കിൽ granulator): melt തുള്ളികളായി താഴേക്ക്, മുകളിലേക്കുള്ള air-ൽ തണുത്ത് prills. Bucket speed, dust/emissions.',
  prod: 'Urea product → conveyor → storage / bagging.',
  hydro: 'Desorber + hydrolyser: process condensate-ൽ നിന്ന് NH₃ / urea നീക്കി ശുദ്ധമായ വെള്ളം (BFW/cooling-ന് reuse). Environmental limits പ്രധാനം.',
  ww: 'Treated process condensate.'},
 mel: {
  um: 'യൂറിയ പ്ലാന്റിൽ നിന്നുള്ള urea melt (heat traced lines — solidify ചെയ്യാതിരിക്കാൻ steam tracing പ്രധാനം).',
  mp: 'Melt pump — trip ആയാൽ lines-ൽ melt ഉറയാൻ സാധ്യത.',
  nh3h: 'ചൂടുള്ള NH₃ gas: low-pressure catalytic process-ൽ fluidising gas, high-pressure process-ൽ reactor-ലേക്ക്.',
  mr: 'Melamine reactor (~380–420°C). 6 urea → melamine + 6 NH₃ + 3 CO₂. രണ്ട് തരം: low-pressure catalytic (fluidised bed) / high-pressure non-catalytic. നിങ്ങളുടെ പ്ലാന്റിന്റെ licensor നോക്കി ഉറപ്പാക്കുക. Molten salt heating ഉണ്ടാകാം — salt temperature trips.',
  q: 'Quench / gas separator: ഗ്യാസ് തണുപ്പിച്ച് melamine വേർതിരിക്കുന്നു.',
  off: 'Off-gas (NH₃ + CO₂) തിരികെ യൂറിയ പ്ലാന്റിലേക്ക്. യൂറിയ ട്രിപ്പ് ആയാൽ ഈ off-gas എവിടെ പോകും എന്നത് പ്രധാന interlock.',
  cr: 'Crystallizer: solution-ൽ നിന്ന് melamine crystals (cooling).',
  cf: 'Centrifuge: crystals വേർതിരിക്കുന്നു; mother liquor തിരികെ. Vibration, motor current.',
  dr: 'Dryer (hot air / flash dryer): ഈർപ്പം നീക്കുന്നു. Dust explosion risk — temperature, O₂ ശ്രദ്ധിക്കുക.',
  silo: 'Product silo / bagging.'},
 hrsg: {
  gt: 'Gas turbine: പവർ ജനറേഷൻ (GE Mark VI / VIe പോലുള്ള കൺട്രോൾ സാധാരണ). Exhaust ~500–600°C. GT ട്രിപ്പ് ആയാൽ HRSG steam കുത്തനെ കുറയും — steam header pressure വീഴും, മറ്റ് യൂണിറ്റുകളെ ബാധിക്കും.',
  duct: 'Duct burner / supplementary firing: കൂടുതൽ steam വേണമെങ്കിൽ. Burner management (BMS) — flame scanner, purge, flame failure trip. GT ട്രിപ്പ് = duct burner ട്രിപ്പ്.',
  sh: 'Superheater: saturated steam → superheated. Attemperator (desuperheater spray) temperature control.',
  ev: 'Evaporator: drum-ൽ നിന്നുള്ള വെള്ളം ചൂടായി steam-water mixture → drum (natural circulation).',
  eco: 'Economiser: BFW drum-ൽ എത്തുന്നതിന് മുൻപ് ചൂടാക്കുന്നു — stack heat recovery.',
  stk: 'Stack: ~100–150°C. Stack damper / diverter (ചില HRSG-കളിൽ GT bypass stack).',
  drum: 'Steam drum: level control ഏറ്റവും പ്രധാനം. 3-element control (drum level + steam flow + feed water flow). Shrink & swell — load മാറുമ്പോൾ level തെറ്റായി കാണിക്കും. LL ട്രിപ്പ് (tube overheating) / HH ട്രിപ്പ് (turbine-ലേക്ക് water carryover). Level ട്രാൻസ്മിറ്ററുകൾ 2oo3 ആയിരിക്കും.',
  bfw: 'Boiler feed water pump (main + standby, auto-start). Pump trip → standby auto start ആയില്ലെങ്കിൽ drum level LL ട്രിപ്പ്.',
  dea: 'Deaerator: O₂ നീക്കുന്നു; level & pressure control. Low level → BFW pump protection trip.',
  hdr: 'HP steam header → compressor turbines, process users. Header pressure control, let-down stations.',
  byp: 'Bypass stack with the diverter damper: GT exhaust goes here when the HRSG is not ready or trips, so the GT can keep running.',
  stg: 'Steam turbine + generator: HRSG steam expands through the turbine and turns the generator — more power from the same gas (combined cycle).',
  cond: 'Surface condenser: turbine exhaust steam condenses under vacuum on cooling-water tubes; condensate collects in the hotwell.',
  cep: 'Condensate extraction pumps: send condensate from the hotwell back to the deaerator.'},
 comp: {
  suct: 'Suction gas — pressure / temperature process അനുസരിച്ച്.',
  ko: 'Suction KO drum: liquid കംപ്രസറിൽ കയറാതിരിക്കാൻ. Level HH → compressor ട്രിപ്പ് (2oo3 സാധാരണ). Level switch/ട്രാൻസ്മിറ്റർ false trip on-call കോളുകൾക്ക് കാരണമാകാം.',
  lpc: 'LP casing (impellers). Bearings-ൽ Bently probes: radial vibration X/Y (µm pk-pk), axial position (thrust), keyphasor.',
  ic: 'Intercooler: അടുത്ത stage-ന് മുൻപ് ഗ്യാസ് തണുപ്പിക്കുന്നു (cooling water). Outlet temperature കൂടിയാൽ efficiency കുറയും.',
  hpc: 'HP casing — കൂടുതൽ പ്രഷർ. Discharge temperature high trip.',
  st: 'Steam turbine driver: speed control (Woodward 505 / CCC / GE), Jaquet speed probes 2oo3 → overspeed ട്രിപ്പ് → trip & throttle valve അടയും.',
  ac: 'After-cooler: discharge ഗ്യാസ് തണുപ്പിക്കുന്നു. Anti-surge recycle സാധാരണ ഇതിന് ശേഷം എടുക്കുന്നു (cooled recycle).',
  disc: 'Process-ലേക്കുള്ള discharge. Check valve — compressor ട്രിപ്പിൽ reverse flow തടയാൻ.',
  asv: 'Anti-surge valve (ASV): flow വളരെ കുറഞ്ഞാൽ (surge line-ന് അടുത്ത്) തുറന്ന് discharge ഗ്യാസ് suction-ലേക്ക് recycle ചെയ്യുന്നു. Fail-open. Valve stroke time, positioner — ഇതാണ് surge-ൽ നിന്ന് കംപ്രസറിനെ രക്ഷിക്കുന്നത്. താഴെ സിമുലേഷൻ നോക്കുക.',
  ccc: 'CCC anti-surge controller (Series 5 / Prodigy): flow (DP), suction/discharge P & T ഉപയോഗിച്ച് operating point കണക്കാക്കി surge control line-ൽ നിന്ന് അകലെ നിർത്തുന്നു. Performance control (speed/pressure) കൂടി ചെയ്യാം. Flow transmitter issues = ASV തുറക്കൽ / surge.',
  bn: 'Bently Nevada 3500 rack: vibration / axial / speed monitoring; alert, danger setpoints → SIS-ലേക്ക് trip (ചിലപ്പോൾ 2oo2 voting X & Y). Rack reset, bypass, OK status — handbook-ലും procedure-ലും നോക്കുക.',
  jq: 'Jaquet overspeed (T401/T411 പോലുള്ളവ): 3 speed probes, 2oo3 voting → overspeed relay → turbine trip. Overspeed test procedure ശ്രദ്ധയോടെ (permission + work permit).',
  lube: 'Lube & seal oil console: main + auxiliary pump (auto-start on low pressure), filters, coolers, accumulators. Low lube oil pressure → ട്രിപ്പ്. Aux pump auto-start test.',
  dgs: 'Dry gas seals: process gas പുറത്ത് പോകാതിരിക്കാൻ. Primary vent flow high → ട്രിപ്പ്/alarm; separation gas (N₂) supply.'}
};

/* ---------------- external data (English notes, labels, extra units) ---------------- */
const PX = window.PLANT_X || {};
Object.assign(U, PX.UNITS || {});
if (PX.OVERVIEW_ADD) { U.overview.nodes = U.overview.nodes.filter(n => n[0] !== 'prod').concat(PX.OVERVIEW_ADD.nodes); U.overview.links = U.overview.links.filter(l => !(l[0] === 'urea' && l[1] === 'prod')).concat(PX.OVERVIEW_ADD.links); U.overview.tour = U.overview.tour.concat(['util', 'prodh']); U.overview.H = 450 }
if (PX.STREAMS) Object.keys(PX.STREAMS).forEach(k => KEY[k] = PX.STREAMS[k][0]);
const NOTE = (u, n) => (en() ? ((PX.NOTES || {})[u] || {})[n] : null) || (I[u] || {})[n] || ((PX.NOTES || {})[u] || {})[n] || '';
let showLabels = true;
function segMid(d) { const pts = []; let x = 0, y = 0; d.replace(/([MHVL])\s*(-?[\d.]+)(?:[ ,]+(-?[\d.]+))?/g, (m, c, a, b) => { if (c === 'M' || c === 'L') { x = +a; y = +b } else if (c === 'H') x = +a; else y = +a; pts.push([x, y]); return '' });
  let best = null, bl = -1; for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (l > bl) { bl = l; best = [(pts[i][0] + pts[i - 1][0]) / 2, (pts[i][1] + pts[i - 1][1]) / 2, pts[i][1] === pts[i - 1][1]] } } return best }
/* ---------------- rendering ---------------- */
function nodeSVG(n) {
  const [id, t, x, y, lab, W, H, ex] = n; const [dw, dh] = DEF[t]; const w = W || dw, hh = H || dh, cx = x + w / 2, cy = y + hh / 2;
  let g = '';
  switch (t) {
    case 'src': g = `<rect x="${x}" y="${y}" width="${w}" height="${hh}" rx="11" class="eq src"/>`; break;
    case 'box': g = `<rect x="${x}" y="${y}" width="${w}" height="${hh}" rx="10" class="eq bx"/>`; break;
    case 'col': g = `<rect x="${x}" y="${y}" width="${w}" height="${hh}" rx="${w / 2}" class="eq"/>` + Array.from({length: Math.floor(hh / 16) - 1}, (_, i) => `<line x1="${x + 5}" x2="${x + w - 5}" y1="${y + 14 + i * 16}" y2="${y + 14 + i * 16}" class="pin"/>`).join(''); break;
    case 'rx': g = `<rect x="${x}" y="${y}" width="${w}" height="${hh}" rx="${Math.min(14, w / 2)}" class="eq"/>` + [1, 2].map(i => `<line x1="${x + 4}" x2="${x + w - 4}" y1="${y + hh * i / 3}" y2="${y + hh * i / 3}" class="pin" stroke-dasharray="3 3"/>`).join(''); break;
    case 'fur': g = `<rect x="${x}" y="${y + 12}" width="${w}" height="${hh - 12}" rx="3" class="eq"/><rect x="${x + w - 14}" y="${y - 6}" width="8" height="18" class="eq"/>` + [0.25, 0.5, 0.75].map(f => `<path d="M${x + w * f} ${y + hh - 8} q-5 -10 0 -18 q5 8 0 18z" class="flame"/>`).join(''); break;
    case 'hx': g = `<circle cx="${cx}" cy="${cy}" r="${w / 2}" class="eq"/><path d="M${x + 4} ${cy} l5 -7 l6 14 l6 -14 l6 14 l5 -7" class="pin"/>`; break;
    case 'drum': g = `<rect x="${x}" y="${y}" width="${w}" height="${hh}" rx="${hh / 2}" class="eq"/>`; break;
    case 'comp': g = `<path d="M${x} ${y} L${x + w} ${y + hh * .25} L${x + w} ${y + hh * .75} L${x} ${y + hh} Z" class="eq"/>`; break;
    case 'turb': g = `<path d="M${x} ${y + hh * .25} L${x + w} ${y} L${x + w} ${y + hh} L${x} ${y + hh * .75} Z" class="eq"/>`; break;
    case 'pump': g = `<circle cx="${cx}" cy="${cy}" r="${w / 2}" class="eq"/><path d="M${cx - 5} ${cy - 7} L${cx + 7} ${cy} L${cx - 5} ${cy + 7} Z" class="pin"/>`; break;
    case 'tank': g = `<path d="M${x} ${y + 12} Q${cx} ${y - 8} ${x + w} ${y + 12} V${y + hh} H${x} Z" class="eq"/>`; break;
    case 'tower': g = `<rect x="${x}" y="${y}" width="${w}" height="${hh}" rx="4" class="eq"/><rect x="${x + 8}" y="${y - 10}" width="${w - 16}" height="12" class="eq"/>` + Array.from({length: 6}, (_, i) => `<circle cx="${x + 8 + (i % 3) * 14}" cy="${y + 20 + i * 14}" r="1.6" class="drop" style="animation-delay:${i * .3}s"/>`).join(''); break;
    case 'valve': g = `<path d="M${x} ${y} L${x + w} ${y + hh} L${x + w} ${y} L${x} ${y + hh} Z" class="eq valve"/>`; break;
    case 'bank': g = `<rect x="${x}" y="${y}" width="${w}" height="${hh}" rx="3" class="eq"/><path d="M${x + 5} ${y + 4} v${hh - 8} M${x + 11} ${y + 4} v${hh - 8} M${x + 17} ${y + 4} v${hh - 8} M${x + 23 - 2} ${y + 4} v${hh - 8}" class="pin"/>`; break;
    case 'stack': g = `<rect x="${x}" y="${y}" width="${w}" height="${hh}" rx="2" class="eq"/>`; break;
    case 'ct': g = `<path d="M${x + 12} ${y + 18} L${x + w - 12} ${y + 18} L${x + w} ${y + hh - 14} L${x} ${y + hh - 14} Z" class="eq"/><rect x="${x - 4}" y="${y + hh - 14}" width="${w + 8}" height="14" rx="3" class="eq" style="fill:#0b2a4a"/><rect x="${cx - 18}" y="${y}" width="36" height="18" class="eq"/>` + Array.from({length: 4}, (_, i) => `<line x1="${x + 10 + i * 3}" x2="${x + w - 10 - i * 3}" y1="${y + 40 + i * 12}" y2="${y + 40 + i * 12}" class="pin"/>`).join('') + `<g class="fan" style="transform-origin:${cx}px ${y + 6}px"><ellipse cx="${cx}" cy="${y + 6}" rx="16" ry="3" class="pin"/><line x1="${cx - 16}" y1="${y + 6}" x2="${cx + 16}" y2="${y + 6}" stroke="#3cf2ff" stroke-width="2"/></g>` + Array.from({length: 8}, (_, i) => `<circle cx="${x + 20 + (i % 4) * 26}" cy="${y + 30}" r="1.6" class="cwd" style="animation-delay:${i * .2}s"/>`).join(''); break;
    case 'belt': g = `<rect x="${x}" y="${y}" width="${w}" height="${hh}" rx="7" class="eq"/><circle cx="${x + 7}" cy="${cy}" r="5" class="pin"/><circle cx="${x + w - 7}" cy="${cy}" r="5" class="pin"/><line x1="${x + 10}" x2="${x + w - 10}" y1="${y + 3}" y2="${y + 3}" class="beltp"/>`; break;
    case 'hall': g = `<path d="M${x} ${y + 30} L${cx} ${y} L${x + w} ${y + 30} V${y + hh} H${x} Z" class="eq"/><path d="M${x + 15} ${y + hh} Q${cx} ${y + 34} ${x + w - 15} ${y + hh} Z" fill="#fff59d" opacity=".55"/><line x1="${x + 10}" x2="${x + w - 10}" y1="${y + 26}" y2="${y + 26}" class="pin"/><g class="tripper" style="--tw:${w - 50}px"><rect x="${x + 10}" y="${y + 20}" width="28" height="12" rx="2" fill="#ffb347" stroke="#7a4b10"/><circle cx="${x + 24}" cy="${y + 36}" r="1.8" class="drop2"/><circle cx="${x + 24}" cy="${y + 44}" r="1.8" class="drop2" style="animation-delay:.3s"/></g>`; break;
    case 'loader': g = `<rect x="${x + 8}" y="${y + 18}" width="14" height="${hh - 18}" class="eq"/><path d="M${x + 15} ${y + 20} L${x + w} ${y + 4}" stroke="#4f6fae" stroke-width="5"/><line x1="${x + w - 4}" y1="${y + 6}" x2="${x + w - 4}" y2="${y + hh - 6}" stroke="#4f6fae" stroke-width="3"/>`; break;
    case 'ship': g = `<path d="M${x} ${y + 10} H${x + w} L${x + w - 14} ${y + hh} H${x + 10} Z" class="eq"/><rect x="${x + 20}" y="${y + 2}" width="${w * .45}" height="9" fill="#fff59d" opacity=".5"/><rect x="${x + w - 30}" y="${y - 10}" width="18" height="20" class="eq"/><path d="M${x - 6} ${y + hh + 4} q8 -4 16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0" class="wave"/>`; break;
  }
  const inside = t === 'src' || t === 'box';
  const lx = cx, ly = inside ? cy + 4 : y + hh + 12;
  const label = `<text x="${lx}" y="${ly}" text-anchor="middle" class="${inside ? 'li' : 'pl'}">${h(lab)}</text>`;
  return `<g class="pnd" data-n="${id}" ${ex && ex.go ? `data-go="${ex.go}"` : ''}>${g}${label}<rect x="${Math.min(x, lx - 30) - 4}" y="${y - 4}" width="${Math.max(w, 60) + 8}" height="${(inside ? hh : hh + 16) + 8}" fill="transparent"/></g>`;
}
function anchor(n) { const [, t, x, y, , W, H] = n; const [dw, dh] = DEF[t]; const w = W || dw, hh = H || dh; return {x, y, w, h: hh, cx: x + w / 2, cy: y + hh / 2} }
function route(a, b) {
  const A = anchor(a), B = anchor(b);
  if (Math.abs(A.cy - B.cy) < 22) { const ax = B.cx > A.cx ? A.x + A.w : A.x, bx = B.cx > A.cx ? B.x : B.x + B.w, mx = (ax + bx) / 2; return `M${ax} ${A.cy} H${mx} V${B.cy} H${bx}` }
  const down = B.cy > A.cy, ay = down ? A.y + A.h : A.y, by = down ? B.y : B.y + B.h, my = (ay + by) / 2;
  return `M${A.cx} ${ay} V${my} H${B.cx} V${by}`;
}
function diagram(uid) {
  const u = U[uid], byId = Object.fromEntries(u.nodes.map(n => [n[0], n]));
  const seen = {}, labs = [], used = new Set();
  const links = u.links.map(([f, t, s0, d, fl]) => { const p = d || route(byId[f], byId[t]);
    if (fl && fl.sh) return `<path d="${p}" stroke="${COL.shaft}" stroke-width="4" fill="none"/>`;
    let key = uid + ':' + f + '>' + t; seen[key] = (seen[key] || 0) + 1; if (seen[key] > 1) key += '#' + seen[key];
    const L = (PX.LINKS || {})[key]; const s = (L && L[1]) || s0, c = COL[s] || '#9fb3d8'; used.add(s);
    if (L && L[0]) { const m = segMid(p); if (m) { const hw = L[0].length * 2.15 + 3; m[0] = Math.max(hw + 2, Math.min(358 - hw, m[0])) } if (m) labs.push(`<g class="plab" data-k="${key}" data-s="${s}"><rect x="${m[0] - L[0].length * 2.15 - 3}" y="${m[1] - 6}" width="${L[0].length * 4.3 + 6}" height="11" rx="5.5" style="stroke:${c}"/><text x="${m[0]}" y="${m[1] + 2.4}" text-anchor="middle" style="fill:${c}">${h(L[0])}</text></g>`) }
    return `<g class="pln ${fl && fl.rec ? 'rec' : ''}" data-s="${s}" data-k="${key}"><path d="${p}" class="pb" stroke="${c}"/><path d="${p}" class="pf" stroke="${c}"/><path d="${p}" class="phit"/></g>` }).join('');
  return `<svg class="pfd ${showLabels ? '' : 'nolab'}" viewBox="0 0 360 ${u.H}" data-u="${uid}">${u.deco || ''}${links}${u.nodes.map(nodeSVG).join('')}<g class="labs">${labs.join('')}</g></svg>
   <div class="pkey">${[...used].map(s => `<span><i style="background:${COL[s]}"></i>${KEY[s]}</span>`).join('')}</div>`;
}

/* ---------------- styles ---------------- */
const css = document.createElement('style');
css.textContent = `
.pfd{width:100%;height:auto;background:radial-gradient(ellipse at 50% 0%,#0d1d3a,#050a16 70%);border:1px solid #1d2d52;border-radius:14px;touch-action:manipulation}
.pfd .eq{fill:#0c1a33;stroke:#4f6fae;stroke-width:1.4}
.pfd .eq.src{fill:#101c36;stroke:#2a4580}
.pfd .eq.bx{fill:#0f2142;stroke:#3cf2ff;filter:drop-shadow(0 0 5px rgba(60,242,255,.4))}
.pfd .pin{stroke:#3a5288;stroke-width:1.1;fill:none}
.pfd .pl{fill:#9fb3d8;font:9px system-ui,sans-serif}
.pfd .li{fill:#e6eefb;font:600 9.5px system-ui,sans-serif}
.pfd .flame{fill:#ff8a2a;opacity:.85;transform-box:fill-box;transform-origin:50% 100%;animation:pfl .5s ease-in-out infinite alternate}
@keyframes pfl{to{transform:scaleY(1.25);opacity:1;fill:#ffd166}}
.pfd .drop{fill:#fff176;animation:pdr 1.6s linear infinite}
@keyframes pdr{0%{opacity:0;transform:translateY(-6px)}30%{opacity:1}100%{opacity:0;transform:translateY(40px)}}
.pfd .pln .pb{fill:none;stroke-width:2.2;opacity:.28}
.pfd .pln .pf{fill:none;stroke-width:2.6;stroke-dasharray:4 12;stroke-linecap:round;animation:pflow calc(1.1s / var(--spd,1)) linear infinite;filter:drop-shadow(0 0 3px currentColor)}
@keyframes pflow{to{stroke-dashoffset:-16}}
.pfd.paused .pf,.pfd.paused .flame,.pfd.paused .drop{animation-play-state:paused}
.pfd.tripped .pf{animation:none;opacity:.15}.pfd.tripped .flame{display:none}
.pfd .pln.rec{opacity:var(--rec,0);transition:opacity .4s}
.pfd .pnd{cursor:pointer}
.pfd .pnd.hl .eq{stroke:#ff4fd8;stroke-width:2.4;filter:drop-shadow(0 0 7px rgba(255,79,216,.9))}
.pfd .probe circle{fill:#5df2a0;stroke:#0b1424}
.pfd .probe.trip circle{fill:#ff4f6b}
.pkey{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:11.5px;color:#9fb3d8;margin:6px 2px 4px}
.pkey i{display:inline-block;width:14px;height:4px;border-radius:2px;margin-right:5px;vertical-align:middle}
.ptabs{display:flex;gap:6px;overflow-x:auto;padding-bottom:6px;margin:0 -2px 6px}
.ptabs .tchip{white-space:nowrap;margin:0;flex:0 0 auto}
.pctl .tbtn{white-space:nowrap}
.pctl{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}
.pinfo{position:sticky;bottom:0;margin-top:10px;background:linear-gradient(180deg,#0f1d3a,#0a1428);border:1px solid #3cf2ff66;border-radius:14px;padding:12px;box-shadow:0 -6px 24px rgba(0,0,0,.45)}
.pinfo h4{margin:0 0 6px;font-size:16px;color:#e8fdff}
.pinfo p{margin:0 0 8px;font-size:14.5px;line-height:1.6}
.psim{background:#0b1529;border:1px solid #1d2d52;border-radius:14px;padding:10px;margin-top:10px}
.psim h4{margin:0 0 6px}
.psim input[type=range]{width:100%;accent-color:#3cf2ff}
.pmeter{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:8px 0}
.pmeter div{background:#0e1830;border:1px solid #1d2d52;border-radius:10px;padding:6px;text-align:center;font-size:11px;color:#8fa3c6}
.pmeter b{display:block;font-size:16px;color:#e6eefb}
.palarm{padding:8px 10px;border-radius:10px;margin:6px 0;font-weight:600;display:none}
.palarm.on{display:block;background:#4a0f1c;border:1px solid #ff4f6b;color:#ffd0d8;animation:pblink 1s steps(2) infinite}
.palarm.ok{display:block;background:#0f3a26;border:1px solid #5df2a0;color:#d0ffe6;animation:none}
@keyframes pblink{50%{opacity:.6}}
.shake{animation:pshake .12s linear infinite}
@keyframes pshake{25%{transform:translate(2px,-1px)}75%{transform:translate(-2px,1px)}}
.pdisc{font-size:12px;color:#8fa3c6;margin-top:10px}
.pfd .plab rect{fill:rgba(4,9,20,.88);stroke-width:.6}.pfd .plab text{font:600 7.4px system-ui,sans-serif}.pfd .plab{cursor:pointer}.pfd.nolab .labs{display:none}
.pfd .phit{fill:none;stroke:transparent;stroke-width:12;cursor:pointer}
.pfd .pln.sel .pb{opacity:.9;stroke-width:4}
.pfd .fan{animation:pfan .5s linear infinite}@keyframes pfan{50%{transform:scaleX(.15)}}
.pfd .cwd{fill:#29b6f6;animation:pcw 1.2s linear infinite}@keyframes pcw{0%{opacity:0;transform:translateY(0)}20%{opacity:1}100%{opacity:0;transform:translateY(55px)}}
.pfd .beltp{stroke:#fff59d;stroke-width:3;stroke-dasharray:2 7;animation:pflow .8s linear infinite}
.pfd .tripper{animation:ptrip 9s ease-in-out infinite alternate}@keyframes ptrip{to{transform:translateX(var(--tw))}}
.pfd .drop2{fill:#fff59d;animation:pdr 1s linear infinite}
.pfd .wave{fill:none;stroke:#29b6f6;stroke-width:1.2;opacity:.7}
.pfd.paused .fan,.pfd.paused .cwd,.pfd.paused .beltp,.pfd.paused .tripper,.pfd.paused .drop2{animation-play-state:paused}`;
document.head.appendChild(css);

/* ---------------- page ---------------- */
const ORDER = ['story', 'overview', 'amm', 'urea', 'mel', 'hrsg', 'comp', 'util', 'prod'];
U.story = {name: 'Gas → Urea story', ml: 'ഗ്യാസ് → യൂറിയ കഥ'};
let cur = 'overview', tourI = -1, simStop = null;
function open(uid) {
  const p = T.page(en() ? 'Plant operations — how it works' : 'പ്ലാന്റ് ഓപ്പറേഷൻസ് — എങ്ങനെ പ്രവർത്തിക്കുന്നു', `
   <div class="ptabs" id="pTabs">${ORDER.map(k => `<span class="tchip" data-u="${k}">${h(en() ? U[k].name : U[k].ml)}</span>`).join('')}</div>
   <div id="pBody"></div>
   <p class="pdisc">${en() ? 'General learning model — values are typical. Always follow your plant\'s PFD / P&ID and operating manual.' : 'പഠനത്തിനുള്ള പൊതു മോഡൽ — മൂല്യങ്ങൾ സാധാരണ നിലയിൽ ഉള്ളവ. പ്ലാന്റിന്റെ സ്വന്തം PFD / P&ID, operating manual എപ്പോഴും നോക്കുക.'}</p>`, () => { simStop && simStop(); simStop = null });
  $q('#pTabs', p).onclick = e => { const c = e.target.closest('[data-u]'); if (c) show(p, c.dataset.u) };
  show(p, uid || 'overview');
}
function show(p, uid) {
  simStop && simStop(); simStop = null; cur = uid; tourI = -1;
  p.querySelectorAll('#pTabs .tchip').forEach(c => c.classList.toggle('on', c.dataset.u === uid));
  const u = U[uid];
  if (uid === 'story') { $q('#pBody', p).innerHTML = '<div id="pStory"></div>'; simStop = window.otStory ? otStory($q('#pStory', p)) : null; return }
  $q('#pBody', p).innerHTML = `<div class="pctl"><button class="tbtn pri" id="pTour">▶ ${en() ? 'Guided tour' : 'ടൂർ തുടങ്ങുക'}</button><button class="tbtn" id="pLab">🏷 ${en() ? 'Labels' : 'ലേബലുകൾ'}</button><button class="tbtn" id="pPause">⏸ ${en() ? 'Pause flow' : 'ഫ്ലോ നിർത്തുക'}</button></div><div class="tsmall" style="margin:-2px 0 6px">👆 ${en() ? 'Tap any equipment to learn' : 'ഏത് ഉപകരണത്തിലും തൊട്ടാൽ വിശദീകരണം'}</div>
   ${diagram(uid)}<div class="pinfo" id="pInfo" hidden></div><div id="pSim"></div>`;
  const svg = $q('.pfd', p);
  $q('#pLab', p).onclick = () => { showLabels = !showLabels; svg.classList.toggle('nolab', !showLabels) };
  svg.addEventListener('click', e => { const ln = e.target.closest('.plab,.pln'); if (ln && !e.target.closest('.pnd')) { streamInfo(p, ln.dataset.k, ln.dataset.s); return } const g = e.target.closest('.pnd'); if (!g) return; T.tg(6); if (g.dataset.go) { show(p, g.dataset.go); p.scrollTo(0, 0); return } tourI = u.tour.indexOf(g.dataset.n); info(p, g.dataset.n) });
  $q('#pTour', p).onclick = () => { tourI = 0; info(p, u.tour[0]) };
  $q('#pPause', p).onclick = e => { svg.classList.toggle('paused'); e.target.textContent = svg.classList.contains('paused') ? '▶ ' + (en() ? 'Run flow' : 'ഫ്ലോ ഓടിക്കുക') : '⏸ ' + (en() ? 'Pause flow' : 'ഫ്ലോ നിർത്തുക') };
  if (u.sim) simStop = SIM[u.sim]($q('#pSim', p), svg);
}
function streamInfo(p, key, s) {
  const S0 = (PX.STREAMS || {})[s] || [s, s, ''], L = (PX.LINKS || {})[key] || [];
  p.querySelectorAll('.pln').forEach(g => g.classList.toggle('sel', g.dataset.k === key)); p.querySelectorAll('.pnd').forEach(g => g.classList.remove('hl'));
  const box = $q('#pInfo', p); box.hidden = false; const [f, t] = key.split(':')[1].replace(/#\d+$/, '').split('>'); const nm = id => { const n = U[cur].nodes.find(x => x[0] === id); return n ? n[4] : id };
  box.innerHTML = `<h4><span style="display:inline-block;width:14px;height:5px;border-radius:3px;background:${COL[s]};vertical-align:middle;margin-right:6px"></span>${h(L[0] || S0[0])}</h4><p><b>${h(S0[1])}</b><br>${h(S0[2])}</p><p class="tsmall">${h(nm(f))} → ${h(nm(t))}</p><div><button class="tbtn rd" id="piRead">🔊 Read</button><button class="tbtn" id="piX">✕</button></div>`;
  $q('#piRead', box).onclick = () => speak(S0[1] + '. ' + S0[2]); $q('#piX', box).onclick = () => { box.hidden = true; p.querySelectorAll('.pln').forEach(g => g.classList.remove('sel')) };
}
function info(p, nid) {
  const u = U[cur], n = u.nodes.find(x => x[0] === nid); if (!n) return;
  p.querySelectorAll('.pnd').forEach(g => g.classList.toggle('hl', g.dataset.n === nid));
  const txt = NOTE(cur, nid);
  p.querySelectorAll('.pln').forEach(g => g.classList.remove('sel'));
  const box = $q('#pInfo', p); box.hidden = false;
  const inTour = tourI >= 0;
  box.innerHTML = `<h4>${inTour ? `<span class="tsmall">${tourI + 1}/${u.tour.length} · </span>` : ''}${h(n[4])}</h4><p>${h(txt)}</p>
   <div>${(window.otEqFor && otEqFor(cur + ':' + nid)) || (window.otCutFor && otCutFor(cur + ':' + nid)) ? `<button class="tbtn pri" id="piCut">🔍 ${en() ? 'Inside view' : 'ഉള്ളിൽ കാണുക'}</button>` : ''}<button class="tbtn rd" id="piRead">🔊 ${en() ? 'Read' : 'വായിക്കുക'}</button>${inTour ? `<button class="tbtn" id="piPrev">‹</button><button class="tbtn pri" id="piNext">${tourI < u.tour.length - 1 ? (en() ? 'Next ›' : 'അടുത്തത് ›') : (en() ? 'Finish' : 'തീർന്നു')}</button>` : ''}<button class="tbtn" id="piX">✕</button></div>`;
  $q('#piRead', box).onclick = () => speak(n[4] + '. ' + txt);
  const pc = $q('#piCut', box); if (pc) pc.onclick = () => { const q = window.otEqFor && otEqFor(cur + ':' + nid); q ? otEquip(q, 'how') : otCut(otCutFor(cur + ':' + nid)) };
  $q('#piX', box).onclick = () => { box.hidden = true; tourI = -1; p.querySelectorAll('.pnd').forEach(g => g.classList.remove('hl')) };
  if (inTour) {
    $q('#piPrev', box).onclick = () => { if (tourI > 0) { tourI--; info(p, u.tour[tourI]) } };
    $q('#piNext', box).onclick = () => { if (tourI < u.tour.length - 1) { tourI++; info(p, u.tour[tourI]) } else $q('#piX', box).click() };
  }
  const g = p.querySelector(`.pnd[data-n="${nid}"]`); if (g) { const r = g.getBoundingClientRect(); if (r.top < 60 || r.bottom > innerHeight - 220) p.scrollBy({top: r.top - 140, behavior: 'smooth'}) }
}

/* ---------------- simulations ---------------- */
const SIM = {};
const L2 = (ml, e) => en() ? e : ml;

// Compressor map: anti-surge control, surge in manual, overspeed 2oo3 trip
SIM.surge = (el, svg) => {
  el.innerHTML = `<div class="psim"><h4>🌀 ${L2('Surge & anti-surge സിമുലേഷൻ', 'Surge & anti-surge simulation')}</h4>
   <p class="tsmall">${L2('Process demand (flow) കുറച്ചു നോക്കൂ. Controller AUTO-യിൽ ASV തുറന്ന് operating point control line-ൽ നിർത്തും. MANUAL-ൽ ഇട്ടാൽ surge.', 'Lower the process demand. In AUTO the ASV opens and holds the point on the control line. In MANUAL the machine surges.')}</p>
   <svg viewBox="0 0 340 200" style="width:100%;background:#071022;border-radius:10px" id="smap">
    <text x="8" y="14" class="pl" style="fill:#8fa3c6;font-size:9px">Head ↑</text><text x="300" y="194" class="pl" style="fill:#8fa3c6;font-size:9px">Flow →</text>
    <path d="M40 185 Q70 110 120 20" stroke="#ff4f6b" stroke-width="2" fill="none"/><text x="56" y="60" style="fill:#ff4f6b;font-size:9px">SURGE LINE</text>
    <path d="M62 185 Q92 110 142 20" stroke="#ffb347" stroke-width="1.5" stroke-dasharray="5 4" fill="none"/><text x="140" y="34" style="fill:#ffb347;font-size:9px">control line</text>
    ${[0, 1, 2].map(i => `<path d="M${70 + i * 10} ${150 - i * 45} Q${200} ${135 - i * 45} ${320} ${175 - i * 40}" stroke="#2a4580" fill="none"/>`).join('')}
    <circle id="sop" r="6" fill="#3cf2ff" style="filter:drop-shadow(0 0 6px #3cf2ff)"/>
   </svg>
   <label class="tsmall">${L2('Process demand', 'Process demand')} <b id="sdv">80</b>%</label><input type="range" id="sdem" min="10" max="100" value="80">
   <div class="pctl"><span class="tchip on" data-cm="auto">AUTO</span><span class="tchip" data-cm="man">MANUAL (ASV ${L2('അടച്ചു', 'closed')})</span><button class="tbtn warn" id="sos">${L2('Overspeed ടെസ്റ്റ്', 'Overspeed test')}</button><button class="tbtn" id="srst">Reset</button></div>
   <div class="pmeter"><div>ASV<b id="sasv">0%</b></div><div>${L2('Surge margin', 'Surge margin')}<b id="smar">—</b></div><div>${L2('Vibration', 'Vibration')}<b id="svib">18 µm</b></div><div>Speed<b id="sspd">100%</b></div><div>${L2('Probes 2oo3', 'Probes 2oo3')}<b id="sprb">● ● ●</b></div><div>${L2('Recycle', 'Recycle')}<b id="srec">0</b></div></div>
   <div class="palarm" id="salm"></div></div>`;
  const q = s => $q(s, el); let mode = 'auto', dem = 80, spd = 100, os = false, trip = false, t = 0, asv = 0;
  const surgeX = y => { const k = (185 - y) / 165; return 40 + 80 * k * k * .4 + 80 * k * .6 }; // approx on the quadratic
  const opY = 95; // fixed speed curve height (middle)
  q('#sdem').oninput = e => { dem = +e.target.value; q('#sdv').textContent = dem };
  el.querySelectorAll('[data-cm]').forEach(c => c.onclick = () => { mode = c.dataset.cm; el.querySelectorAll('[data-cm]').forEach(x => x.classList.toggle('on', x === c)) });
  q('#sos').onclick = () => { if (!trip) os = true };
  q('#srst').onclick = () => { trip = false; os = false; spd = 100; svg.classList.remove('tripped'); svg.querySelector('.probe') && svg.querySelector('.probe').classList.remove('trip'); q('#sprb').textContent = '● ● ●'; q('#sprb').style.color = '' };
  const iv = setInterval(() => {
    t += .1; const alm = q('#salm');
    if (os && !trip) { spd += .6; const n = spd > 108.5 ? (spd > 109.5 ? 3 : 2) : spd > 107.5 ? 1 : 0; q('#sprb').textContent = ['●', '●', '●'].map((d, i) => i < n ? '◉' : '●').join(' '); q('#sprb').style.color = n ? '#ff4f6b' : '';
      if (n >= 2) { trip = true; os = false; svg.classList.add('tripped'); const pr = svg.querySelector('.probe'); pr && pr.classList.add('trip'); } }
    if (trip) { spd = Math.max(0, spd - 4); q('#sspd').textContent = Math.round(spd) + '%'; q('#sasv').textContent = '100%'; svg.style.setProperty('--rec', 0); alm.className = 'palarm on'; alm.textContent = L2('⛔ OVERSPEED TRIP (2oo3) — trip & throttle valve അടച്ചു, കംപ്രസർ നിൽക്കുന്നു. ASV fail-open. Reset ചെയ്യുന്നതിന് മുൻപ് കാരണം കണ്ടെത്തുക.', '⛔ OVERSPEED TRIP (2oo3) — trip & throttle valve closed, machine coasting down. ASV fails open. Find the cause before reset.'); svg.classList.remove('shake'); return }
    q('#sspd').textContent = spd.toFixed(1) + '%';
    const x = 20 + dem * 3, sx = surgeX(opY), cx = sx + 22;
    let flow = x; asv = 0;
    if (mode === 'auto' && x < cx) { asv = Math.min(100, (cx - x) / 1.6); flow = cx }
    const surging = flow < sx;
    const px = surging ? sx + 6 * Math.sin(t * 9) : flow, py = surging ? opY + 8 * Math.cos(t * 9) : opY;
    const op = q('#sop'); op.setAttribute('cx', px); op.setAttribute('cy', py); op.setAttribute('fill', surging ? '#ff4f6b' : asv > 0 ? '#ffb347' : '#3cf2ff');
    q('#sasv').textContent = Math.round(asv) + '%'; q('#srec').textContent = asv > 0 ? Math.round(asv * .6) + '%' : '0';
    svg.style.setProperty('--rec', asv > 0 ? 1 : 0); svg.style.setProperty('--spd', surging ? .3 : 1);
    const mar = ((flow - sx) / sx * 100); q('#smar').textContent = surging ? 'SURGE' : mar.toFixed(0) + '%';
    q('#svib').textContent = (surging ? 60 + Math.round(30 * Math.abs(Math.sin(t * 7))) : 18 + Math.round(asv / 20)) + ' µm';
    svg.classList.toggle('shake', surging);
    if (surging) { alm.className = 'palarm on'; alm.textContent = L2('⚠ SURGE! flow തിരിച്ചൊഴുകുന്നു, vibration/axial കുതിക്കുന്നു, discharge temp കൂടുന്നു. ഉടനെ ASV തുറക്കണം — ഇല്ലെങ്കിൽ seal, thrust bearing, impeller damage.', '⚠ SURGE! Flow reversing, vibration/axial spiking, discharge temperature rising. Open the ASV now — or seals, thrust bearing and impellers get damaged.') }
    else if (asv > 0) { alm.className = 'palarm ok'; alm.textContent = L2('✓ Anti-surge controller ASV തുറന്ന് recycle ചെയ്യുന്നു — കംപ്രസർ സുരക്ഷിതം (പക്ഷേ energy നഷ്ടം).', '✓ Anti-surge controller is recycling through the ASV — machine is safe (at an energy cost).') }
    else alm.className = 'palarm';
  }, 100);
  return () => { clearInterval(iv); svg.classList.remove('shake') };
};

// Drum level: shrink & swell, 1-element vs 3-element, pump trip
SIM.drum = (el) => {
  el.innerHTML = `<div class="psim"><h4>💧 ${L2('Drum level — shrink & swell സിമുലേഷൻ', 'Drum level — shrink & swell')}</h4>
   <p class="tsmall">${L2('Steam demand പെട്ടെന്ന് കൂട്ടിയാൽ level ആദ്യം കൂടുന്നു (swell) — യഥാർത്ഥത്തിൽ വെള്ളം കുറയുകയാണ്. 1-element control ഇതിൽ കബളിപ്പിക്കപ്പെടും; 3-element (steam flow feed-forward) ശരിയായി feed കൂട്ടും.', 'A sudden steam demand step makes the level rise first (swell) although water inventory is falling. 1-element control is fooled; 3-element (steam-flow feed-forward) adds feed correctly.')}</p>
   <svg viewBox="0 0 340 170" style="width:100%;background:#071022;border-radius:10px" id="dtr">
    <rect x="250" y="20" width="80" height="130" rx="10" fill="#0c1a33" stroke="#4f6fae"/><rect id="dwat" x="252" y="90" width="76" height="58" fill="#3d8bff88"/><g id="dbub"></g>
    ${[[25, 'HH', '#ff4f6b'], [45, 'H', '#ffb347'], [115, 'L', '#ffb347'], [135, 'LL', '#ff4f6b']].map(([y, l, c]) => `<line x1="10" x2="240" y1="${y}" y2="${y}" stroke="${c}" stroke-dasharray="4 4" stroke-width=".8"/><text x="234" y="${y - 2}" fill="${c}" style="font-size:8px" text-anchor="end">${l}</text>`).join('')}
    <polyline id="dln" fill="none" stroke="#3cf2ff" stroke-width="1.8"/><polyline id="dfl" fill="none" stroke="#5df2a0" stroke-width="1" opacity=".7"/><polyline id="dst" fill="none" stroke="#e8f4ff" stroke-width="1" opacity=".6"/>
   </svg>
   <div class="pkey"><span><i style="background:#3cf2ff"></i>Level</span><span><i style="background:#5df2a0"></i>Feed water</span><span><i style="background:#e8f4ff"></i>Steam flow</span></div>
   <div class="pctl"><span class="tchip on" data-dm="3">3-element</span><span class="tchip" data-dm="1">1-element</span><button class="tbtn" id="dup">${L2('Load +25%', 'Load +25%')}</button><button class="tbtn" id="ddn">${L2('Load −25%', 'Load −25%')}</button><button class="tbtn warn" id="dpt">${L2('BFW pump ട്രിപ്പ്', 'BFW pump trip')}</button><button class="tbtn" id="drs">Reset</button></div>
   <div class="pmeter"><div>Level<b id="dlv">50%</b></div><div>Feed<b id="dfv">50</b></div><div>Steam<b id="dsv">50</b></div></div>
   <div class="palarm" id="dalm"></div></div>`;
  const q = s => $q(s, el); let mode = 3, dem = 50, S = 50, Slp = 50, F = 50, m = 50, I = 0, pump = true, trip = false; const hist = [];
  el.querySelectorAll('[data-dm]').forEach(c => c.onclick = () => { mode = +c.dataset.dm; el.querySelectorAll('[data-dm]').forEach(x => x.classList.toggle('on', x === c)) });
  q('#dup').onclick = () => dem = Math.min(95, dem + 25); q('#ddn').onclick = () => dem = Math.max(20, dem - 25);
  q('#dpt').onclick = () => pump = false;
  q('#drs').onclick = () => { dem = 50; S = Slp = F = m = 50; I = 0; pump = true; trip = false; hist.length = 0 };
  const iv = setInterval(() => {
    const dt = .1;
    if (!trip) { S += (dem - S) * .08; Slp += (S - Slp) * .02 }
    else { S += (0 - S) * .1; Slp = S }
    const swell = (S - Slp) * 1.1, L = m + swell;
    let Fsp = mode === 3 ? S + 1.2 * (50 - L) + I : 50 + 1.2 * (50 - L) + I; I += (50 - L) * .004; I = Math.max(-40, Math.min(40, I));
    if (!pump || trip && L > 40) Fsp = trip ? Math.min(Fsp, 20) : 0;
    F += (Math.max(0, Math.min(140, Fsp)) - F) * .1;
    m += (F - S) * .012 * dt * 10;
    m = Math.max(0, Math.min(100, m));
    const alm = q('#dalm');
    if (!trip && L < 12) { trip = true; alm.className = 'palarm on'; alm.textContent = L2('⛔ DRUM LEVEL LL TRIP — HRSG / duct burner ട്രിപ്പ്. ട്യൂബുകൾ ഉണങ്ങി കേടാകാതിരിക്കാൻ. Standby BFW pump auto-start ആയോ എന്ന് നോക്കുക.', '⛔ DRUM LEVEL LL TRIP — HRSG / duct burner trip to protect the tubes. Check whether the standby BFW pump auto-started.') }
    else if (!trip && L > 88) { trip = true; alm.className = 'palarm on'; alm.textContent = L2('⛔ DRUM LEVEL HH TRIP — turbine-ലേക്ക് water carryover തടയാൻ.', '⛔ DRUM LEVEL HH TRIP — prevents water carryover to the turbines.') }
    else if (!trip && Math.abs(swell) > 4) { alm.className = 'palarm ok'; alm.textContent = swell > 0 ? L2('Swell: level കൂടുന്നത് കാണിക്കുന്നു, പക്ഷേ വെള്ളത്തിന്റെ അളവ് കുറയുകയാണ്!', 'Swell: indicated level rises, but the water inventory is actually falling!') : L2('Shrink: level കുറയുന്നത് കാണിക്കുന്നു — തെറ്റായ സൂചന.', 'Shrink: indicated level drops — a misleading signal.') }
    else if (!trip) alm.className = 'palarm';
    hist.push([L, F, S]); if (hist.length > 230) hist.shift();
    const y = v => 150 - v * 1.25; const pts = k => hist.map((v, i) => `${10 + i},${y(v[k]).toFixed(1)}`).join(' ');
    q('#dln').setAttribute('points', pts(0)); q('#dfl').setAttribute('points', hist.map((v, i) => `${10 + i},${(150 - v[1] * .9).toFixed(1)}`).join(' ')); q('#dst').setAttribute('points', hist.map((v, i) => `${10 + i},${(150 - v[2] * .9).toFixed(1)}`).join(' '));
    const wy = Math.max(22, Math.min(148, y(L))); const w = q('#dwat'); w.setAttribute('y', wy); w.setAttribute('height', 148 - wy);
    q('#dbub').innerHTML = S > 5 ? Array.from({length: 6}, () => `<circle cx="${256 + Math.random() * 68}" cy="${wy + 4 + Math.random() * (146 - wy)}" r="${1 + Math.random() * 1.5}" fill="#e8f4ff88"/>`).join('') : '';
    q('#dlv').textContent = Math.round(L) + '%'; q('#dfv').textContent = Math.round(F); q('#dsv').textContent = Math.round(S);
  }, 100);
  return () => clearInterval(iv);
};

// Ammonia converter: H/N ratio, pressure, inerts → conversion
SIM.conv = (el) => {
  el.innerHTML = `<div class="psim"><h4>⚗️ ${L2('Converter സിമുലേഷൻ (ഏകദേശം)', 'Converter simulation (approximate)')}</h4>
   <label class="tsmall">H₂ : N₂ ratio <b id="cr">3.0</b></label><input type="range" id="crr" min="20" max="40" value="30">
   <label class="tsmall">Loop pressure <b id="cp">180</b> bar</label><input type="range" id="cpp" min="100" max="220" value="180">
   <label class="tsmall">Inerts (CH₄ + Ar) <b id="ci">8</b>%</label><input type="range" id="cii" min="2" max="20" value="8">
   <div class="pmeter"><div>${L2('Per-pass conversion', 'Per-pass conversion')}<b id="cc">—</b></div><div>NH₃ ${L2('ഉത്പാദനം', 'output')}<b id="co">—</b></div><div>Purge<b id="cpg">—</b></div></div>
   <div class="palarm" id="calm"></div></div>`;
  const q = s => $q(s, el);
  const upd = () => { const r = q('#crr').value / 10, P = +q('#cpp').value, inr = +q('#cii').value;
    q('#cr').textContent = r.toFixed(1); q('#cp').textContent = P; q('#ci').textContent = inr;
    const conv = 28 * Math.exp(-Math.pow((r - 3) / 0.9, 2)) * Math.pow(P / 180, .7) * (1 - inr / 35);
    q('#cc').textContent = conv.toFixed(1) + '%'; q('#co').textContent = Math.round(conv / 28 * 100) + '%'; q('#cpg').textContent = inr > 12 ? L2('കൂട്ടുക', 'increase') : L2('സാധാരണ', 'normal');
    const a = q('#calm'); if (Math.abs(r - 3) > .5) { a.className = 'palarm on'; a.textContent = L2('H/N ratio 3-ൽ നിന്ന് മാറി — secondary reformer air ശരിയാക്കുക. Conversion കുറയും, bed temperature മാറും.', 'H/N ratio is off 3 — adjust process air to the secondary reformer. Conversion falls and bed temperatures shift.') } else if (inr > 12) { a.className = 'palarm on'; a.textContent = L2('Inerts കൂടുതൽ — purge കൂട്ടണം; loop pressure കൂടും.', 'High inerts — increase purge; loop pressure will climb.') } else { a.className = 'palarm ok'; a.textContent = L2('✓ നല്ല നില', '✓ Good operating point') } };
  el.querySelectorAll('input').forEach(i => i.oninput = upd); upd();
  return () => {};
};

// Urea: N/C ratio, temperature, passivation air
SIM.urea = (el) => {
  el.innerHTML = `<div class="psim"><h4>⚗️ ${L2('Urea synthesis സിമുലേഷൻ (ഏകദേശം)', 'Urea synthesis simulation (approximate)')}</h4>
   <label class="tsmall">N/C ratio <b id="un">3.0</b></label><input type="range" id="unn" min="25" max="40" value="30">
   <label class="tsmall">Reactor temperature <b id="ut">184</b> °C</label><input type="range" id="utt" min="170" max="195" value="184">
   <label class="tsmall">Passivation O₂ in CO₂ <b id="uo">0.6</b> %</label><input type="range" id="uoo" min="0" max="10" value="6">
   <div class="pmeter"><div>CO₂ conversion<b id="uc">—</b></div><div>Biuret ${L2('സാധ്യത', 'risk')}<b id="ub">—</b></div><div>Corrosion<b id="uk">—</b></div></div>
   <div class="palarm" id="ualm"></div></div>`;
  const q = s => $q(s, el);
  const upd = () => { const n = q('#unn').value / 10, T = +q('#utt').value, o = q('#uoo').value / 10;
    q('#un').textContent = n.toFixed(1); q('#ut').textContent = T; q('#uo').textContent = o.toFixed(1);
    const c = Math.max(40, Math.min(66, 60 + 5 * (n - 3) - .06 * Math.pow(T - 186, 2)));
    q('#uc').textContent = c.toFixed(0) + '%'; q('#ub').textContent = T > 188 ? L2('കൂടുതൽ', 'high') : L2('കുറവ്', 'low');
    q('#uk').textContent = o < .3 ? L2('അപകടം', 'DANGER') : L2('സുരക്ഷിതം', 'protected');
    const a = q('#ualm'); if (o < .3) { a.className = 'palarm on'; a.textContent = L2('Passivation air കുറവ് — HP stainless steel (stripper, reactor lining) active corrosion! ഉടനെ ശരിയാക്കുക.', 'Low passivation air — active corrosion of HP stainless steel (stripper, reactor lining)! Correct immediately.') } else if (T > 190) { a.className = 'palarm on'; a.textContent = L2('Temperature കൂടുതൽ — corrosion & biuret കൂടും, conversion കുറയും.', 'Temperature too high — corrosion and biuret rise, conversion falls.') } else { a.className = 'palarm ok'; a.textContent = L2('✓ നല്ല നില', '✓ Good operating point') } };
  el.querySelectorAll('input').forEach(i => i.oninput = upd); upd();
  return () => {};
};

window.otPlantOps = open;
})();
