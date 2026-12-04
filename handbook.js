/* OT Log — offline control-system handbook.
   Written in our own words from public sources (vendor overviews, IEC 61131-3, ISA 5.1, CCPS, Nitrogen+Syngas).
   "verify" = menu names / exact behaviour can differ by release or site — confirm with your site manual or senior. */
window.HB = (() => {
const V = ' ⚠ Verify on your release/site.';

/* ---------- ISA 5.1 tag letters ---------- */
const isa = {
  first: {A:'Analysis (gas, O2, pH, conductivity…)',B:'Burner / flame / combustion',C:'User choice (often Conductivity)',D:'User choice (often Density)',E:'Voltage',F:'Flow',G:'User choice (often Gauging / position)',H:'Hand (manually initiated)',I:'Current (electrical)',J:'Power',K:'Time / schedule',L:'Level',M:'User choice (often Moisture)',N:'User choice',O:'User choice',P:'Pressure / vacuum',Q:'Quantity',R:'Radiation',S:'Speed / frequency',T:'Temperature',U:'Multivariable',V:'Vibration / machine analysis',W:'Weight / force',X:'Unclassified — on valves usually an on-off / shutdown valve',Y:'Event / state / presence',Z:'Position / dimension (incl. axial position)'},
  mod: {D:'Differential',F:'Ratio',J:'Scan',K:'Rate of change',M:'Momentary',Q:'Integrate / totalise',S:'Safety',X:'Unclassified'},
  next: {A:'Alarm',B:'User choice',C:'Control (controller)',D:'Differential',E:'Sensor / primary element',G:'Gauge / sight glass',H:'High',I:'Indicate',K:'Control station',L:'Low (or Light)',M:'Middle / intermediate',N:'User choice',O:'Orifice / restriction (or Open)',P:'Test point',Q:'Integrate',R:'Record',S:'Switch (or Safety)',T:'Transmitter',U:'Multifunction',V:'Valve / damper',W:'Well / probe',X:'Unclassified',Y:'Relay / compute / convert (solenoid, I/P)',Z:'Driver / actuator / final element'},
  common: [
    ['XV','On-off (shutdown) valve'],['XY','Solenoid / relay that drives an XV'],['XZSO','XV limit switch — fully open'],['XZSC','XV limit switch — fully closed'],
    ['ZSO / ZSC','Position switch open / closed'],['ZT / ZI','Position transmitter / indicator (valve travel, axial shaft position)'],
    ['SDV / ESDV','Shutdown / emergency shutdown valve'],['BDV','Blowdown (depressuring) valve'],['MOV','Motor-operated valve'],['HV','Hand-operated valve (remote)'],
    ['HS','Hand switch (DCS soft switch or field switch)'],['PB / ESD PB','Push button / emergency shutdown push button'],
    ['PT / PI / PIC','Pressure transmitter / indicator / indicating controller'],['PDT','Differential-pressure transmitter (filters, flow, level)'],
    ['FT / FIC / FQ','Flow transmitter / controller / totaliser'],['LT / LIC','Level transmitter / controller'],['TT / TE / TIC','Temperature transmitter / element / controller'],['AT / AIC','Analyser transmitter / controller'],
    ['PSHH / PSLL','Pressure switch (or trip) high-high / low-low'],['LSHH / LSLL','Level trip high-high / low-low'],['TSHH','Temperature trip high-high'],['FSL / FSLL','Flow low / low-low'],
    ['PAH / PAHH','Pressure alarm high / high-high'],['LAL / LALL','Level alarm low / low-low'],
    ['PCV / FCV / LCV / TCV','Control valves for pressure / flow / level / temperature'],['FY / PY','I/P converter or computing relay in that loop'],
    ['PSV / PRV / TSV','Pressure safety / relief valve, thermal relief valve'],
    ['VE / VT / VI','Vibration probe / transmitter / indicator (Bently)'],['ZE / ZT (machine)','Axial (thrust) position probe / transmitter'],['SE / ST / SI','Speed probe / transmitter / indicator'],['KE / KPH','Keyphasor (once-per-turn reference)'],
    ['UZ / UX','Multivariable / unit-level trip (e.g. compressor unit trip)'],['HSS','Hand switch start-stop'],['MCC','Motor control centre'],['VFD','Variable frequency drive'],['SOV','Solenoid-operated valve'],['ILD','Instrument loop diagram'],['C&E','Cause and effect chart'],['MOS','Maintenance override switch (bypass for maintenance)'],['JSA','Job safety analysis'],['PTW','Permit to work']
  ]
};

/* ---------- blocks dictionary ----------
 sys: SM = Safety Manager, FSC, EXP = Experion PKS, TPS = TDC/TPS (HPM/APM logic point), TRI = Triconex TriStation 1131, IEC = IEC 61131-3 generic, BN = Bently Nevada */
const B = (k,n,sys,cat,io,d,tip) => ({k,n,sys,cat,io,d,tip:tip||''});
const blocks = [
 // Boolean
 B('AND','AND gate','SM FSC EXP TPS TRI IEC','Boolean','IN1…INn → OUT','Output is 1 only when every input is 1. In trip logic it is used for permissives ("all conditions OK before start").','Find which input is 0 — that one is blocking the output.'),
 B('OR','OR gate','SM FSC EXP TPS TRI IEC','Boolean','IN1…INn → OUT','Output is 1 when at least one input is 1. Typical for trips: any one cause trips.','If an input is forced to 1, the OR stays 1 forever.'),
 B('NOT','Inverter','SM FSC EXP TPS TRI IEC','Boolean','IN → OUT','Output is the opposite of the input. Drawn as a small circle on a gate pin in many FLDs.','Watch for the inversion circle on inputs — easy to miss when reading.'),
 B('NAND','NOT-AND','SM FSC EXP TPS TRI IEC','Boolean','IN1…INn → OUT','0 only when all inputs are 1; otherwise 1.',''),
 B('NOR','NOT-OR','SM FSC EXP TPS TRI IEC','Boolean','IN1…INn → OUT','1 only when all inputs are 0.',''),
 B('XOR','Exclusive OR','SM FSC EXP TPS TRI IEC','Boolean','IN1, IN2 → OUT','1 when inputs differ. Used for discrepancy checks (e.g. two limit switches both ON = fault).','XZSO XOR XZSC = 0 means both on or both off → valve travel fault / stuck.'),
 B('XNOR','Equivalence','SM FSC IEC','Boolean','IN1, IN2 → OUT','1 when inputs are the same.',''),
 B('QOR','Qualified OR (QOR2/QOR3)','EXP TPS','Boolean','IN1…INn, N → OUT','1 when at least N inputs are 1. QOR2 = 2 or more; QOR3 = 3 or more. Same idea as voting.',''),
 B('2oo3','2-out-of-3 voting','SM EXP TRI IEC','Voting','A, B, C → OUT','Output 1 when any two of three inputs are 1. A single faulty transmitter cannot trip the plant and a single failed-healthy transmitter cannot stop a real trip.','With one transmitter bypassed or BAD, many configurations degrade to 1oo2 or 2oo2 — check how your logic treats BAD.'),
 B('1oo2','1-out-of-2','SM EXP TRI IEC','Voting','A, B → OUT','Trips when either input trips (an OR). Safe but more spurious trips.',''),
 B('2oo2','2-out-of-2','SM EXP TRI IEC','Voting','A, B → OUT','Trips only when both trip (an AND). Fewer spurious trips, less safe.',''),
 B('nOON / MVOTE','n-out-of-N / majority vote','EXP','Voting','IN1…INN, n → OUT, status','Generic voting block: output when n of N inputs are in trip. MVOTE also reports how many are healthy/bad.',''),
 B('CHECKBAD','Bad-value check','EXP TPS','Boolean','IN (real) → OUT','1 when the analog value is BAD / NaN (open loop, card fault, comms). Used to switch voting or raise a fault alarm.','After a card change, CHECKBAD may pulse — be ready for alarms.'),
 B('CHECKBOOL','Bad Boolean check','EXP','Boolean','IN → OUT','Like CHECKBAD but for Boolean inputs with status.',''),
 // Memory
 B('SR','Set-dominant flip-flop','SM FSC EXP TRI IEC','Memory','S (SET1), R → Q','Remembers. S=1 sets Q=1; R=1 resets Q=0. If both are 1 at the same time, SET wins (Q=1). Q stays as it was when both are 0.','Shutdown latches are usually built so a trip cannot be reset while the cause is still present — check which input wins.'),
 B('RS','Reset-dominant flip-flop','SM FSC EXP TRI IEC','Memory','S, R (RESET1) → Q','Same as SR but if both S and R are 1, RESET wins (Q=0).','In Experion, RS = reset dominant, SR = set dominant (IEC naming).'),
 B('FLIPFLOP','Flip-flop (TPS logic point)','TPS','Memory','S, R → Q','TPS/HPM logic-point flip-flop: set and reset inputs with a retained output.'+V,''),
 B('TOGGLE / TGFF','Toggle flip-flop','TRI EXP','Memory','IN (pulse) → Q','Each rising edge changes Q to the opposite state. Used for one-button start/stop.',''),
 B('Set / Reset coil','Latch coil (ladder)','TRI IEC','Memory','(S) / (R)','In ladder diagrams, the (S) coil sets the variable ON and it stays ON until an (R) coil resets it.',''),
 B('Register','Register (Safety Manager/FSC)','SM FSC','Memory','value in → stored value','Holds a numeric value between cycles; used for calculations and communication (BI/BO).',''),
 // Edges
 B('RTRIG / R_TRIG','Rising-edge trigger','EXP TRI IEC','Edge','CLK → Q','Gives a 1 for exactly one scan when the input goes 0→1. Used to catch the moment a button is pressed.',''),
 B('FTRIG / F_TRIG','Falling-edge trigger','EXP TRI IEC','Edge','CLK → Q','One-scan pulse when the input goes 1→0.',''),
 B('TRIG / CHDETECT','Change detect','EXP TPS','Edge','IN → OUT','One-scan pulse on any change (either direction).',''),
 // Timers
 B('TON / Delay-ON','On-delay timer','SM FSC EXP TPS TRI IEC','Timer','IN, PT → Q, ET','Output goes 1 only after the input has stayed 1 for the full time T. If the input drops early, the timer restarts from zero. Used to ignore short spikes (debounce) before tripping.','A 3 s on-delay on a low-low pressure trip means the plant trips only if low-low lasts 3 s.'),
 B('TOF / Delay-OFF','Off-delay timer','SM FSC EXP TPS TRI IEC','Timer','IN, PT → Q, ET','Output follows the input up immediately, but stays 1 for time T after the input goes back to 0. Used to keep a pump running or hold a permissive briefly.',''),
 B('TP / Pulse','Pulse timer','SM FSC EXP TPS TRI IEC','Timer','IN, PT → Q','A rising edge gives an output pulse of fixed length T, regardless of how long the input stays on. Not retriggered while running.',''),
 B('Pulse-retriggerable','Retriggerable pulse','SM FSC','Timer','IN, T → Q','Like a pulse, but every new rising edge restarts the time. Used as a watchdog: output stays 1 only while edges keep coming.',''),
 B('Delay-ON memorize','On-delay with memory','SM FSC','Timer','IN, T, reset → Q','On-delay that keeps its accumulated time when the input drops, and continues when it comes back; output stays until reset.'+V,''),
 B('MINPULSE','Minimum-time pulse','EXP TPS','Timer','IN, T → OUT','Output stays 1 for at least time T after the input goes 1 (longer if the input stays 1).',''),
 B('MAXPULSE','Maximum-time pulse','EXP TPS','Timer','IN, T → OUT','Output follows the input but never stays 1 longer than T.',''),
 B('DELAY','Delay block','EXP TPS','Timer','IN, T → OUT','Passes the input to the output after a time delay (both edges delayed).',''),
 B('WATCHDOG','Watchdog','EXP TPS','Timer','IN, T → OUT','Alarms if the input does not change within time T — catches a frozen signal or stopped communication.',''),
 B('TIMER','Timer block / timer point','EXP TPS','Timer','start/stop/reset → elapsed','General purpose timer with start, stop and reset commands, readable on displays and by other blocks.',''),
 B('Oscillator','Oscillator / flasher','SM FSC','Timer','— → pulses','Produces a regular on/off signal; used for flashing lamps and alarm sequences.',''),
 // Counters
 B('CTU','Count up','TRI IEC','Counter','CU, R, PV → Q, CV','Adds 1 on each rising edge of CU; Q=1 when CV ≥ PV. R resets to 0.',''),
 B('CTD','Count down','TRI IEC','Counter','CD, LD, PV → Q, CV','Subtracts 1 on each edge; Q=1 when CV ≤ 0. LD loads PV.',''),
 B('CTUD','Count up/down','EXP TRI IEC','Counter','CU, CD, R, LD → QU, QD, CV','Counts both ways. Used e.g. for start counts per hour on big motors.',''),
 B('Counter','Counter (Safety Manager/FSC)','SM FSC','Counter','count, reset → value','Counts events; often used for "number of starts" or pulse counting.'+V,''),
 // Compare
 B('EQ / NE','Equal / not equal','SM FSC EXP TPS TRI IEC','Compare','A, B → OUT','1 when A = B (EQ) or A ≠ B (NE). TPS versions have a deadband.',''),
 B('GT / GE','Greater than / greater or equal','SM FSC EXP TPS TRI IEC','Compare','A, B → OUT','1 when A > B (or ≥). This is how a high or high-high trip is made from an analog transmitter.','Check engineering units and whether the setpoint is a constant or a register.'),
 B('LT / LE','Less than / less or equal','SM FSC EXP TPS TRI IEC','Compare','A, B → OUT','1 when A < B (or ≤). Low and low-low trips.',''),
 B('Deadband / hysteresis','Deadband on compares','TPS EXP SM','Compare','A, B, DB → OUT','Output only clears when the value moves back past the setpoint by the deadband, so it does not chatter around the setpoint.',''),
 // Math
 B('ADD SUB MUL DIV','Arithmetic','SM FSC EXP TRI IEC','Math','A, B → OUT','Basic maths on numbers. Watch division by zero and units.',''),
 B('SQR / SQRT','Square / square root','SM FSC EXP IEC','Math','IN → OUT','Square root is used on DP flow transmitters (flow ∝ √DP).','Below a small DP the square root is usually cut to zero to avoid noise.'),
 B('LN / EXP','Natural log / e^x','SM FSC IEC','Math','IN → OUT','Used in special calculations.',''),
 B('MIN / MAX','Minimum / maximum','EXP TRI IEC','Math','IN1…INn → OUT','Picks the lowest or highest.',''),
 B('LIMIT','Limiter','EXP TRI IEC','Math','MN, IN, MX → OUT','Clamps the value between MN and MX.',''),
 B('SEL / MUX','Selector / multiplexer','EXP TRI IEC','Select','G or K, IN0…INn → OUT','Chooses one of several inputs by a selector signal.',''),
 B('MIDOF3','Middle of three','TPS EXP','Select','A, B, C → OUT','Gives the middle value — a single transmitter going high or low is ignored. Common on 3-transmitter control loops.',''),
 B('HILOAVG','High / low / average select','TPS EXP','Select','IN1…IN4 → OUT','Selects highest, lowest or average.',''),
 B('SIGNALSEL','Signal selector','EXP','Select','IN1…INn → OUT','Auto-selects inputs (high, low, middle, average) with bad-input handling.',''),
 B('Type conversion','INT / SINT / DINT / REAL conversion','SM EXP TRI IEC','Convert','IN → OUT','Changes number type. REAL → integer drops decimals.','Overflow when a big value goes into a small type.'),
 B('Constant','Boolean / numerical constant','SM FSC EXP TRI IEC','Source','— → value','Fixed value (e.g. trip setpoint, TRUE/FALSE).',''),
 // Safety Manager / FSC specifics
 B('I/O symbol FLD','Field input / output','SM FSC','I/O','field ↔ logic','A real hardware channel wired to a field device (transmitter, switch, solenoid). Has a module/channel address.','These are the tags you can walk to in the field.'),
 B('I/O symbol COM','Communication point','SM FSC','I/O','DCS / process computer ↔ logic','Signal exchanged with the DCS (e.g. reset command from the operator, status to the DCS graphic). No field wire.','A COM input can never stand in for a field safety signal.'),
 B('I/O symbol FSC','Safety-to-safety point','SM FSC','I/O','other SM/FSC ↔ logic','Data exchanged with another Safety Manager / FSC over SafeNet / FSC-FSC link. Markers (DI/DO) or registers (BI/BO).',''),
 B('I/O symbol SYS','System point','SM FSC','I/O','controller → logic','Internal system information: diagnostics, IO faults, force-active, controller status, clock.','A "forces active" SYS marker is worth showing on the DCS.'),
 B('I/O symbol ANN','Annunciation point','SM FSC','I/O','logic → alarm sequence','Used with alarm sequences (lamps, horn, first-up).',''),
 B('I/O symbol MUX','Multiplexer point','SM FSC','I/O','multiplexed I/O','Multiplexed input/output signals.'+V,''),
 B('Diagnostic input','Diagnostic / loop status input','SM','I/O','IO module → logic','Status of a channel or loop (open wire, short circuit) for loop-monitored I/O.',''),
 B('Sheet transfer','On/off-sheet transfer','SM FSC','Link','FLD ↔ FLD','Carries a signal from one FLD page to another. Follow the sheet number to trace the logic.','Write down the sheet chain when tracing a trip — it gets long.'),
 B('Function Block (SM)','User Function Block','SM FSC','User','inputs → outputs','A standard FLD reused many times (e.g. one valve-control block per valve). Open it to see the inner logic.',''),
 B('Equation Block','Equation (table) block','SM FSC','User','IN → OUT','A table that defines a non-linear relation (characterisation).',''),
 B('Alarm sequences','AF / AM / AR / ARR / FR / FRM / TFS','SM FSC','Alarm','alarm in → lamp/horn','Standard annunciator sequences: flashing, manual reset, ringback, first-up (TFS) etc. First-up shows which alarm came first in a trip.','After a trip, the first-up indication is the key evidence — note it before resetting.'),
 // Experion
 B('DATAACQ','Data acquisition','EXP TPS','Experion','P1 → PV (+alarms)','Takes a raw input, applies range/filter/characterisation and gives the PV with PV alarms (high, low, rate, bad).',''),
 B('PID','PID controller','EXP TPS','Experion','PV, SP → OP','Standard controller. Modes MAN / AUTO / CAS. Parameters K (gain), T1 (integral), T2 (derivative).','Before work on a transmitter in a control loop, put the controller in MAN with operations.'),
 B('PIDFF','PID with feedforward','EXP TPS','Experion','PV, SP, FF → OP','PID plus a feedforward signal added or multiplied.',''),
 B('PIDER','PID with external reset feedback','EXP TPS','Experion','PV, SP, ERFB → OP','Used in override/selector schemes to avoid wind-up.',''),
 B('POSPROP','Position proportional','EXP TPS','Experion','PV, SP → raise/lower','Drives a motor-operated actuator with raise/lower pulses.',''),
 B('RATIOBIAS / RATIOCTL','Ratio & bias','EXP TPS','Experion','IN → OUT','Keeps one flow a set ratio of another (e.g. steam/carbon ratio).',''),
 B('AUTOMAN','Auto/manual station','EXP TPS','Experion','IN → OP','Passes a signal through or lets the operator set the output manually.',''),
 B('OVRDSEL / ORSEL','Override selector','EXP TPS','Experion','IN1…IN4 → OUT','Selects high/low among controller outputs for constraint control.',''),
 B('RAMPSOAK','Ramp & soak','EXP TPS','Experion','profile → SP','Generates a setpoint profile in time (heat-up curves).',''),
 B('AUXCALC / REGCALC','Calculation blocks','EXP TPS','Experion','P1…P6 → PV/C1…C8','Write expressions (up to 8) to compute values; REGCALC can be in a control loop.',''),
 B('GENLIN','General linearisation','EXP TPS','Experion','IN → OUT','Characterises a curve by points.',''),
 B('TOTALIZER','Totaliser','EXP TPS','Experion','flow → total','Integrates a flow to a total.',''),
 B('LEADLAG / DEADTIME','Dynamics','EXP TPS','Experion','IN → OUT','Adds lead-lag or dead time to a signal (feedforward tuning).',''),
 B('FLAG / NUMERIC','Flag / numeric block','EXP TPS','Experion','— ↔ value','Stores an ON/OFF flag or a number; often an operator soft switch or a value written from another system.',''),
 B('DEVCTL','Device control','EXP TPS','Experion','DI feedback, interlocks → DO','Controls a motor, pump, solenoid valve or MOV: commanded state, feedback check, permissive / interlock inputs, alarms on command disagree.','If a device will not start, look at its permissive (PI) and interlock (SI/OI) inputs first.'),
 B('IO channel blocks','AICHANNEL / AOCHANNEL / DICHANNEL / DOCHANNEL','EXP','Experion','hardware ↔ CM','Represent a real I/O channel in a Control Module. The link from field to logic.',''),
 B('FANOUT','Fan-out','EXP','Experion','1 → up to 8','Splits one output to several destinations.',''),
 B('PUSH / TYPECONVERT','Push / type convert','EXP','Experion','value → other block','Writes a value to another block parameter / converts types.',''),
 B('SCM STEP / TRANSITION','Sequential control','EXP','Experion','steps & conditions','Sequences (start-up, batch) built of steps and transition conditions with handlers (Hold, Stop, Abort…).',''),
 // TPS
 B('Regulatory PV point','RegPV (TPS)','TPS','TPS','inputs → PV','Calculated PV: flow compensation, middle-of-three, summer, totaliser, calculator.',''),
 B('Regulatory Control point','RegCtl (TPS)','TPS','TPS','PV, SP → OP','PID family, ratio, ramp-soak, auto/man, override select.',''),
 B('Digital Composite point','DC point (TPS)','TPS','TPS','DI/DO ↔ device','Multi-input/multi-output point for motors and on-off valves: PV states, commanded OP, permissive and override interlocks, safety interlock (SI0).',''),
 B('Logic point','Logic point (TPS)','TPS','TPS','inputs → logic blocks → outputs','Up to a page or two of ladder logic in one point: logic blocks (AND, OR, QOR, compares, pulses, delays, flip-flop, watchdog), flags and numerics.',''),
 B('Device Control point','DevCtl (TPS)','TPS','TPS','DC + logic','Digital composite combined with logic in one point.',''),
 B('Flag / Numeric / Timer points','Box points (TPS)','TPS','TPS','—','Simple storage points in the HPM/APM box used by CL programs and logic.',''),
 B('CL program','Control Language (TPS)','TPS','TPS','text program','Custom programs in the HPM / AM written in CL.',''),
 // Triconex
 B('TriStation libraries','STDLIB / TCXLIB / TR1LIB / TRDLIB','TRI','Triconex','—','Standard IEC library, Triconex library (all Triconex), Tricon library and Trident library. Each project includes them automatically.',''),
 B('CEM (C&E matrix)','Cause & effect editor','TRI','Triconex','causes → effects','TriStation can program logic as a cause-and-effect matrix — read it like your C&E chart.',''),
 B('SOE blocks','Sequence of events','TRI','Triconex','events → log','Collect time-stamped events — best tool to find the first cause of a trip.',''),
 B('GATENB','Gate enable','TRI','Triconex','enable → write access','Allows write access to a range of aliased memory points (e.g. from the DCS) only when enabled.'+V,''),
 // Bently
 B('Alert / Danger','Alarm levels','BN','Bently','channel value → relay','Alert = first (warning) level; Danger = trip level. Each channel has its own setpoints; alarms can be latching or non-latching.','A Danger with voting (e.g. 2 channels) normally drives the trip relay.'),
 B('Not OK','Transducer not OK','BN','Bently','probe → status','Channel is not healthy (gap voltage out of range, broken cable). Not OK normally inhibits that channel from tripping.','Never disconnect a probe without bypass/permission — some configurations trip on Not OK.'),
 B('Bypass / Trip Multiply / Alarm Inhibit','Rack controls','BN','Bently','contacts → rack','Channel bypass stops a channel from alarming; Trip Multiply raises setpoints during start-up (critical speed); Rack Alarm Inhibit blocks alarms.',''),
 B('Relay module voting','3500/32M & 3500/33 logic','BN','Bently','Alert/Danger/Not-OK → relay','Relays act on alarms from channels using AND/OR voting (e.g. 1oo2, 2oo2).',''),
 B('Keyphasor','Once-per-turn reference','BN','Bently','notch → phase/speed','Gives speed and phase reference for vibration analysis.',''),
 B('Gap voltage','Probe gap','BN','Bently','DC volts','DC voltage of a proximity probe = distance to shaft. Typical healthy range is about −2 to −18 V (often ~−10 V set).'+V,'')
];

/* ---------- systems ---------- */
const S = (id,n,body) => ({id,n,body});
const systems = [
 S('SM','Honeywell Safety Manager (Safety Builder)',[
  ['What it is','SIL-rated safety controller (ESD / F&G). Logic is drawn as Functional Logic Diagrams (FLDs) in Safety Builder, based on IEC 61131-3 Function Block Diagram.'],
  ['How an FLD page is laid out','Inputs on the left, logic in the middle, outputs on the right, information block at the bottom. Signals continue to other pages through sheet transfers.'],
  ['Field vs communication','Look at the location field of each I/O symbol: FLD = hardware channel to the field; COM = from/to DCS; FSC = from/to another Safety Manager over SafeNet; SYS = internal system/diagnostic; ANN = annunciator. Type: I/O = Boolean, AI/AO = analog, BI/BO = numeric registers, DI/DO markers.'],
  ['Reading a trip chain','Start from the output (e.g. XY solenoid de-energised), go backwards through gates, timers and latches, follow sheet transfers, until you reach FLD inputs. Note each sheet number.'],
  ['Energise-to-run','Most ESD outputs are de-energise-to-trip: logic 1 = healthy/energised, 0 = trip. Inputs from switches are usually "1 = healthy" too. Check the symbol to avoid reading it upside-down.'],
  ['Forces','Forcing is done from Safety Builder online (Controller Management) with the force-enable key/switch. The system shows forces active; there is normally a SYS marker for it.'+V],
  ['Checklist','Before any force: permit + JSA/MOS, operator informed, identify the exact point twice (tag + module/channel), know which other logic uses it, record in the force/bypass log, remove at end, confirm "no forces active".']
 ]),
 S('FSC','Honeywell FSC (FSC Navigator)',[
  ['What it is','Predecessor of Safety Manager. Logic in FLDs edited with FSC Navigator (older: FSC Development System).'],
  ['Symbols','Logic gates, compare functions, registers, counters, constants, conversions, function blocks, equation blocks, PID, timers (constant/variable), I/O symbols, sheet transfers, flip-flops (markers), texts.'],
  ['Point types','I / O digital, AI / AO analog, BI / BO multiplexed numeric, M marker, C counter, T timer, R register, P PID. Locations COM, FSC, SYS, ANN, MUX are reserved locations; others are hardware (field).'],
  ['Alarm sequences','AF, AM, FR, FRM, AR, ARR, TFS (first-up). First-up tells you which cause tripped first.'],
  ['Tip','The Safety Manager rules for field vs communication apply here too.']
 ]),
 S('EXP','Honeywell Experion PKS (Control Builder)',[
  ['What it is','The DCS. Strategies are Control Modules (CM) and Sequential Control Modules (SCM) built in Control Builder from function blocks.'],
  ['Opening a strategy','Control Builder → Project / Monitoring tree → find the CM by tag → open to see the chart. Monitoring view shows live values.'+V],
  ['Field vs internal','IO channel blocks (AI/AO/DI/DOCHANNEL) are the hardware link. Values from Safety Manager arrive through the SM interface / Modbus / peer blocks — they are communication, not field signals.'],
  ['Typical CM','AICHANNEL → DATAACQ (PV, alarms) → PID → AOCHANNEL. Motors and on-off valves use DEVCTL with permissives and interlocks.'],
  ['Logic blocks available','AND, OR, NOT, NAND, NOR, XOR, 2oo3, nOON, MVOTE, QOR, CHECKBAD, compares (EQ NE GT GE LT LE), DELAY, ONDELAY, OFFDELAY, PULSE, MINPULSE, MAXPULSE, WATCHDOG, RS, SR, RTRIG, FTRIG, TRIG, SEL, MUX, MIN, MAX, LIMIT, ROL/ROR/SHL/SHR.'],
  ['Before work','Agree with the console operator, put the loop in MAN if needed, check what the I/O card also carries (other loops), take a backup/checkpoint.']
 ]),
 S('TPS','Honeywell TPS / TDC 3000 (Native Window)',[
  ['What it is','Older Honeywell system (LCN, HPM/APM, AM). On Experion it is reached through the Native Window (the old US/GUS displays).'],
  ['Point types','Regulatory PV, Regulatory Control, Digital Composite, Logic, Device Control, Array, Flag, Numeric, Timer, Process Module (CL).'],
  ['Logic point blocks','Null, AND, OR, NOT, NAND, NOR, XOR, QOR2, QOR3, SWITCH, compares with deadband, CHECKBAD, PULSE, MAXPULSE, MINPULSE, DELAY, ONDLY, OFFDLY, WATCHDOG, FLIPFLOP, CHDETECT.'],
  ['Reading logic','Open the point detail → configuration pages show logic blocks (L1, L2…) with their inputs (flags, other points) and outputs.'+V],
  ['Engineering access','Requires the engineer key level / engineering personality on the station. Only with permission.'+V]
 ]),
 S('TRI','Triconex Tricon / Trident (TriStation 1131)',[
  ['What it is','TMR (triple modular redundant) safety controller, often used for compressor and turbine protection (CCS). Programmed with TriStation 1131: FBD, Ladder, Structured Text, and C&E matrix.'],
  ['Libraries','STDLIB (IEC standard), TCXLIB (all Triconex), TR1LIB/TX1LIB (Tricon), TRDLIB (Trident). Timers TON/TOF/TP, counters CTU/CTD/CTUD, R_TRIG/F_TRIG, RS/SR, TOGGLE, SOE, print blocks.'],
  ['Field vs comm','Tagnames point to hardware addresses (input/output points) or memory (aliased) points read/written by the DCS over Modbus / peer. Aliased memory written from outside should be protected (e.g. GATENB).'],
  ['Trip finding','Use the SOE (sequence of events) log first; it is time-stamped per scan.'],
  ['Compressor protection (CCS)','Anti-surge, speed control, overspeed, extraction/pressure control, with Bently inputs for vibration/axial.']
 ]),
 S('BN3500','Bently Nevada 3500',[
  ['Rack','3500/05 rack, 3500/15 power supplies (normally two), 3500/22M TDI (or older 3500/20 RIM) for configuration and System 1, monitor modules in 14 slots, 3500/32M (4 relays) or 3500/33 (16 relays) relay modules, 3500/92 comms gateway, 3500/94M display.'],
  ['Monitors','3500/40M proximitor (radial vibration, thrust position), 3500/42M proximitor/seismic, 3500/45 position, 3500/50M tachometer (speed), 3500/53 electronic overspeed (redundant, API 670), 3500/60 / 61 temperature, 3500/62 process variable.'],
  ['Alarms','Alert and Danger per channel; Not OK; latching or non-latching; relay voting AND/OR.'],
  ['Software','3500 Rack Configuration Software (configuration, verification), System 1 (condition monitoring).'],
  ['Before work','Permit, operations informed, channel bypass applied by the right person, check trip voting so removing one probe cannot trip, record gap voltage before and after.']
 ]),
 S('ORBIT','Bently Nevada Orbit 60',[
  ['What it is','Newer Bently protection + condition monitoring system (API 670, SIL).'],
  ['Modules','SIM (system interface, up to 80 dynamic channels), PPM (protection processing — alarms), CMM (condition monitoring to System 1), CGW (Modbus TCP / EGD gateway), BRG (bridge to extra chassis), RLY relays, REC 4–20 mA recorder outputs, input modules.'],
  ['Software','Orbit Studio for configuration; System 1 for data.'],
  ['Cyber','Protection and monitoring networks are separated (one-way data to System 1).']
 ]),
 S('GEMKV','GE Speedtronic Mark V (CCS — turbine control, legacy)',[
  ['മലയാളത്തിൽ ചുരുക്കം','ടർബൈൻ കൺട്രോൾ. മൂന്ന് കൺട്രോളറുകൾ (R, S, T) ഒരേ ജോലി ചെയ്ത് 2oo3 വോട്ട് ചെയ്യുന്നു. P എന്ന പ്രത്യേക "protective core" overspeed എപ്പോഴും നോക്കുന്നു. C core ആണ് HMI-യുമായും പുറത്തുമുള്ള കമ്മ്യൂണിക്കേഷൻ. Mark V ഇപ്പോൾ നിർമ്മിക്കുന്നില്ല — സ്പെയറുകൾ കുറവ്, ശ്രദ്ധിച്ച് കൈകാര്യം ചെയ്യുക.'],
  ['Why it is used','Speed / load control, sequencing (start, run, shutdown) and protection of steam and gas turbines driving compressors or generators.'],
  ['Architecture','TMR panel: <R>, <S>, <T> redundant control cores run identical control and protection with software-implemented fault tolerance (2oo3 voting). <P> protective core: independent emergency overspeed (always active, even with a mechanical overspeed bolt), rate-of-change of speed, and synchronising functions. <C> communicator core: HMI / plant interface. Digital I/O cores <QD1>/<QD2> for R/S/T, <CD> for C. Servo valves can have up to three coils — one per R / S / T.'],
  ['How to look at logic','On the Mark V HMI / operator interface: alarm display (process and diagnostic alarms), control constants, and the sequencing program (CSP) viewer.'+V],
  ['Typical calls','Diagnostic alarm on one core (others still voting), trip with first-out, servo / LVDT fault, speed pickup fault, HMI communication loss.'],
  ['Cautions','Losing a second core in TMR can trip the turbine — check voting before touching anything. Diagnostic reset only after the cause is understood. Spares are scarce: never swap cards between cores without a procedure.'],
  ['Manuals','GEH-6195 Application Manual, GEH-6126 HMI Application Guide — from plant records (not public).']
 ]),
 S('GEMKVI','GE Mark VI / Mark VIe / Mark VIeS (CCS — current GE)',[
  ['മലയാളത്തിൽ ചുരുക്കം','Mark VIe പുതിയ GE കൺട്രോൾ. I/O പാക്കുകൾ Ethernet (IONet) വഴി കൺട്രോളറുമായി. Simplex, dual, TMR ഉണ്ട്. ToolboxST സോഫ്റ്റ്‌വെയറിലാണ് കോൺഫിഗറേഷൻ, ട്രെൻഡ്, ഡയഗ്നോസ്റ്റിക്സ്. Mark VIeS ആണ് സേഫ്റ്റി (SIL) പതിപ്പ്.'],
  ['Why it is used','Turbine and compressor control and protection; also plant DCS on some sites.'],
  ['Architecture','Controllers (UCSx) with networked I/O packs on IONet (Ethernet, up to 100 m copper / 2 km fibre); simplex, dual or triple redundant. Mark VIeS = functional-safety (SIL) variant. Mark VI (older) uses VME racks.'],
  ['Software','ControlST suite with ToolboxST (configuration, live logic, trending, diagnostics), WorkstationST alarm viewer, Trender.'+V],
  ['How to read logic','ToolboxST → open the .tcw system → controller → Software / blockware tab → live values in "online" mode. Block libraries: Standard, DCS, Legacy (GEH manuals list them).'+V],
  ['Typical calls','I/O pack diagnostic, controller not in control, IONet switch fault, HMI thin client issue, trip with first-out.'],
  ['Maintenance','GEH-6721 Volume II covers panel cleaning, fans, temperature, terminal tightening, diagnostic review.'],
  ['Manuals','GEH-6721 Vol I/II (System Guide), GEH-6723 Mark VIeS Safety Manual, GEH-6700/6703 ToolboxST User Guide — vendor portal / HMI help. Public: product description GEA35311.']
 ]),
 S('WW','Woodward 505 / 505E / 505XT governors and ProTech overspeed',[
  ['മലയാളത്തിൽ ചുരുക്കം','505 സ്റ്റീം ടർബൈനിന്റെ സ്പീഡ് കൺട്രോളർ (ഗവർണർ). 505E / 505XT extraction ടർബൈനുകൾക്ക്. ProTech-GII മൂന്ന് സ്വതന്ത്ര സ്പീഡ് മൊഡ്യൂളുകൾ വെച്ച് overspeed / over-acceleration വന്നാൽ 2oo3 വോട്ട് ചെയ്ത് ടർബൈൻ ട്രിപ്പ് ചെയ്യുന്നു. ട്രിപ്പ് ലോഗുകൾ മുൻ പാനലിൽ കാണാം.'],
  ['Why it is used','505: speed control, start sequences, critical speed avoidance, cascade / auxiliary control, overspeed test function, emergency and controlled shutdown. 505E / 505XT add extraction / admission control. ProTech: independent SIL overspeed protection.'],
  ['505 front panel','Keys: SPEED, LMTR, ACTR, CONT, DYN, AUX, RMT, KW, CAS, ALARM, STOP. Program mode (configuration) is password-protected and only when the turbine is shut down; Service mode in Vol 2.'+V],
  ['ProTech-GII','Three independent modules (A, B, C), each with its own speed input; overspeed and over-acceleration detection; voted trip relays (2oo3); test routines (temporary overspeed setpoint, simulated speed, auto-sequence); trip / alarm / peak-speed logs on the front panel; passwords for configuration.'],
  ['Typical calls','Speed probe fail alarm on one module (other two still vote), trip with "first out", overspeed test request, actuator / valve calibration issue.'],
  ['Cautions','Before testing or replacing a ProTech module make sure the other two are healthy — one module in trip + another fault = turbine trip. Overspeed tests only with operations and the turbine engineer.'],
  ['Manuals (free, with pages)','505: 85017V1 (overspeed test p. 72, trips p. 138). 505XT: 35018V1. ProTech-GII: 26709 (tests p. 115–121, logs p. 93–95, trip indications p. 175). Open "Manuals (PDF)" in Tools.']
 ]),
 S('JAQ','Jaquet speed monitoring and overspeed (FT3000, T400)',[
  ['മലയാളത്തിൽ ചുരുക്കം','Jaquet സ്പീഡ് അളക്കാനും overspeed സംരക്ഷണത്തിനും. FT3000 മൂന്ന് ചാനൽ സിസ്റ്റമാണ് (SIL 3). ചാനലുകളിൽ ഫോൾട്ടുകൾ കൂടിയാൽ അത് ട്രിപ്പ് ആയി മാറുന്ന രീതിയിലാണ് ഡിസൈൻ. T400 ഒറ്റ ചാനൽ ടാക്കോമീറ്റർ — limit, relay, sensor fault.'],
  ['FT3000 / FT3100','Rack-mounted multi-channel overspeed protection (SIL 3). Cards: frequency relay boards, frequency-to-current converter, trip chain control card, power supplies. For safe behaviour with multiple faults, the system alarm is combined with the overspeed signal so that several detected faults generate a trip. Discontinued series — spares via vendor / distributors.'],
  ['T401 / T402 / T411 / T412','Single-channel tachometers: 2 limits (A/B) with hysteresis, relay, analogue output, sensor monitoring, configured with T400 PC software in rpm.'],
  ['Typical calls','Sensor fault (gap / cable), one channel disagreeing, relay chattering near the limit, after-trip reset.'],
  ['Manuals','T41x operating instructions (free, TE): sensor fault p. 23, limits p. 20. FT3000 — plant records.']
 ]),
 S('CCC','CCC (Compressor Controls) — Series 5 / Prodigy anti-surge and performance control',[
  ['മലയാളത്തിൽ ചുരുക്കം','കംപ്രസർ surge-ലേക്ക് പോകാതിരിക്കാൻ recycle / blow-off വാൽവ് തുറക്കുന്ന ആന്റി-സർജ് കൺട്രോളർ. Surge line-ന് വലതുവശത്ത് ഒരു control line വെച്ചിട്ടുണ്ട്; ഓപ്പറേറ്റിംഗ് പോയിന്റ് അതിലേക്ക് എത്തിയാൽ വാൽവ് തുറക്കും. ഇപ്പോൾ CCC Honeywell-ന്റെ ഭാഗമാണ്.'],
  ['Surge in short','Flow reverses through the compressor in cycles (around 1–2 Hz) — high vibration, thrust, temperature, possible damage. Anti-surge control keeps the operating point to the right of a surge control line by opening the recycle valve; trips usually open it fully.'],
  ['Controllers','Series 5 (Vanguard / Reliant hardware), Prodigy (newer). Applications: antisurge, performance (speed / suction pressure), load sharing; TrainTools / TrainView software.'+V],
  ['Typical calls','Recycle valve open unexpectedly, surge count increased, transmitter (flow DP / suction / discharge) fault causing fallback mode, controller redundancy switch-over.'],
  ['Cautions','Never put the antisurge valve in manual closed while the compressor runs without the operations lead and a procedure. A bad flow transmitter normally sends the controller to a safe fallback (valve opening) — that is by design.'],
  ['Manuals','UM5411 Series 5 Antisurge Control Application Manual and Prodigy manuals — Honeywell / CCC portal or delivered with the panel. Public white papers on process.honeywell.com/ccc.']
 ]),
 S('SIE','Siemens (Simatic S7-400H/FH, S7-1500, turbine control)',[
  ['മലയാളത്തിൽ ചുരുക്കം','ചില പാക്കേജ് ടർബൈനുകളും കംപ്രസറുകളും Siemens PLC (S7-400H/FH, S7-1500) ഉപയോഗിക്കുന്നു. TIA Portal / Step 7-ലാണ് ലോജിക്. F (fail-safe) ബ്ലോക്കുകൾ സേഫ്റ്റിക്ക്.'],
  ['Software','TIA Portal or Step 7 / PCS 7; F-blocks for safety; online "monitor" mode shows live logic.'+V],
  ['Manuals','Siemens Industry Online Support (free account): support.industry.siemens.com.']
 ]),
 S('PKG','Compressor / turbine packages (Elliott, Dresser-Rand / Siemens Energy, MAN, Mitsubishi, Baker Hughes)',[
  ['മലയാളത്തിൽ ചുരുക്കം','പാക്കേജ് നിർമ്മാതാവ് അവരുടെ സ്വന്തം കൺട്രോൾ പാനൽ തരും — ഉള്ളിൽ Triconex, Woodward, GE, CCC, Siemens പോലുള്ളവയിൽ ഒന്ന്. ആദ്യം പാനലിനുള്ളിൽ ഏത് കൺട്രോളർ ആണെന്ന് കണ്ടെത്തി ആ സിസ്റ്റത്തിന്റെ പേജ് നോക്കുക.'],
  ['Tip','Find the vendor package manual (control narrative, cause & effect, setpoint list) in plant records — it explains the logic better than the controller manual.']
 ]),
 S('OTH','Other DCS / SIS brands (Emerson DeltaV, ABB 800xA, Yokogawa CENTUM / ProSafe)',[
  ['മലയാളത്തിൽ ചുരുക്കം','നിങ്ങളുടെ പ്ലാന്റിൽ പ്രധാനമായി Honeywell ആണ്. ഈ ബ്രാൻഡുകൾ പാക്കേജുകളിലോ മറ്റ് പ്ലാന്റുകളിലോ കാണാം. അടിസ്ഥാന ആശയങ്ങൾ (ബ്ലോക്കുകൾ, ഫോഴ്സ്, ബൈപ്പാസ്, റിഡൻഡൻസി) ഒന്നുതന്നെ.'],
  ['Emerson DeltaV','Control Studio for modules; DeltaV SIS for safety.'+V],
  ['ABB 800xA','Control Builder; AC 800M controllers; SIL variants.'+V],
  ['Yokogawa','CENTUM VP (DCS), ProSafe-RS (SIS); engineering in System View / Control Drawing.'+V]
 ]),
 S('HVAC','HVAC (control room / substation)',[
  ['What matters','Control rooms are often kept at positive pressure; gas detection at the HVAC intake can shut dampers and stop fans.'],
  ['Checks','Damper position feedback, fan run status, filter DP, smoke/gas interlocks, temperature for system cabinets.'+V]
 ])
];

/* ---------- plant helper: fertilizer complex ---------- */
const P = (unit,title,op,mech,inst,elec,ctl) => ({unit,title,op,mech,inst,elec,ctl});
const plant = [
 P('Ammonia','Primary reformer trip (fuel / steam-to-carbon)','Loss of reforming; furnace trips on low steam/carbon or fuel trips. Front end shuts down, syngas compressor goes to recycle/trip. Protect catalyst — low steam/carbon makes carbon.','Burner, ID/FD fan trips, tube hot spots.','Steam flow / feed flow transmitters, ratio calculation, flame scanners. Condensed heavy hydrocarbons in feed can fool orifice flow meters.','Fan motor trip, power dip.','Check first-up, the ratio trip logic, timers and bypasses. Never force steam/carbon trips.'),
 P('Ammonia','Syngas / refrigeration / air compressor trip or surge','Back end trips; ammonia production stops; risk of surge on coast-down. After a trip, lube/seal oil systems still matter.','Vibration high, axial displacement, bearing temperature, seal oil, lube oil pressure, coupling.','Bently vibration/axial probes (gap, Not OK), speed probes, anti-surge flow transmitter, recycle valve stroke.','Turbine-driven mostly — but auxiliary oil pumps, heaters and their auto-start on power dip are critical.','CCS (Triconex/GE): anti-surge, speed, overspeed; Bently voting. A power outage that tripped an ammonia plant was followed by a syngas compressor oil tank explosion — stay alert after the trip.'),
 P('Ammonia','Ammonia leak','Toxic. Gas detectors alarm; ESD / isolation valves may close; evacuation by wind direction.','Flange, pump seal, valve gland leaks.','NH3 detectors (calibration, drift), alarm voting in F&G.','—','F&G logic in Safety Manager; check voting and inhibits. Never inhibit a detector without permit.'),
 P('Urea','Line / impulse-line blockage (crystallisation)','Wrong pressure/level/flow readings; may cause spurious trip or a hidden real problem. Urea melt crystallises around 133 °C, ammonium carbamate around 153 °C.','Steam tracing / jacketing failure, flushing connections.','Impulse lines blocked; use flushing (condensate) and tracing checks. Faulty reactor pressure transmitter is a known problem; diaphragm seals / tantalum membranes help.','Electrical tracing failure.','Before trusting a reading, compare with redundant transmitters / process. In 2oo3 a frozen transmitter can silently remove one vote.'),
 P('Urea','HP carbamate pump / CO2 compressor trip','Synthesis loop upset; plant shuts down; risk of crystallisation in lines after shutdown — flushing needed.','Reciprocating pump valves, packing, vibration in discharge line.','Discharge pressure, flow, vibration.','Large motors: starting voltage dip, protection relays.','Interlocks on synthesis pressure, ammonia/CO2 ratio. CO2 compressor anti-surge.'),
 P('Urea','Safety valve / carbamate leakage','Small leaks crystallise in PSV outlet lines even with tracing.','PSV crevice corrosion.','—','—','—'),
 P('Melamine','Reactor / heater problems','Melamine reactor is strongly endothermic (heat from salt / hot gas heaters); heater trip stops conversion; off-gas goes back to urea.','Heater, salt pump, fluidised bed (gas-phase process).','Temperature, pressure, level in melt; catalyst bed DP.','Heater power, pumps.','Furnace restart with residual gases: an explosion happened at a melamine site during furnace restart — purge and permissives must be respected.'+V),
 P('Utilities','Power dip / blackout','Motors drop out; many units trip together; steam/cooling water lost.','Pumps stop; check auto-start of standby.','Instrument air pressure, UPS for DCS/SIS.','Voltage dip ride-through, motor re-acceleration / restart schemes, contactor drop-out, UPS/battery health.','Expect a flood of alarms — use first-up and SOE. SIS must go to safe state; DCS should hold.'),
 P('Utilities','Instrument air low','Control valves move to fail position; ESD valves may close.','Compressor trip, dryer problems.','Air pressure transmitters, header.','Air compressor motor.','Low air pressure trips/alarms.'),
 P('Utilities','Cooling water / boiler trip','Loss of cooling or steam → many plant trips.','CW pumps, cooling tower fans, boiler feed pumps.','Drum level (3 transmitters, often 2oo3), flame scanners.','Pump motors.','Boiler BMS logic, drum level trips.'),
 P('Turbine / compressor','Overspeed trip or speed probe fault',
  'Turbine trips; driven compressor goes to recycle; restart needs the cause understood and overspeed system healthy.',
  'Speed wheel / pickup gap, coupling, governor valve sticking.',
  'Magnetic / proximity speed pickups: gap, cable, connector; one of three channels disagreeing; tachometer limits.',
  'Power to overspeed modules / rack, relay contacts in trip chain.',
  'ProTech / Jaquet / Mark V <P> / Bently 3500/53: 2oo3 voting, speed-fail logic, over-acceleration, test routines and trip logs (first-out). Never bypass overspeed protection.'),
 P('Turbine / compressor','Compressor surge / anti-surge valve opening',
  'Recycle valve opens, throughput drops, possible trip on vibration or thrust.',
  'Fouling, check valve, suction strainer, bearing / seal damage after repeated surge.',
  'Flow DP, suction / discharge pressure and temperature transmitters; anti-surge valve positioner and stroke time.',
  'Motor / power dip causing speed drop.',
  'CCC / Triconex / GE anti-surge logic: fallback modes on bad transmitters, surge counter, control line margin.'),
 P('Control system','Spurious trip of a running unit','Production loss, start-up risks.','—','Transmitter failure, loose terminal, impulse line, wrong calibration, card fault.','Power supply to cabinet, earthing, noise.','Check SOE / first-up, diagnostics, which voting branch acted, recent forces/maintenance. Do not reset until the cause is understood.'),
 P('Control system','I/O card failure / replacement','Loops on that card freeze or go to fail state; redundant partner takes over if redundant.','—','—','Cabinet power, fuse, fan.','Confirm the card supports hot-swap; confirm redundant partner healthy and in control; correct slot (check twice); same firmware/type; watch for the switch-over; verify all channels after.')
];

/* ---------- checklists (JSA / MOS) ---------- */
const checklists = [
 {id:'card',n:'I/O card replacement (SIS / DCS / CCS)',steps:['Permit (PTW) and JSA done; MOS if needed','Operator informed; console operator ready; report taken','Backup / checkpoint taken','Identify the card: cabinet, rack, slot, tag list — check twice with a second person','Redundant partner healthy and in control (if redundant)','Confirm the card type supports hot-swap; same type/firmware as spare','List all loops on this card and which trips they feed (look at ILD / FLD)','Put affected control loops in MAN with operations','Do not touch adjacent cards / cables','Insert new card, wait for it to synchronise','Check diagnostics: no faults; all channels read correctly','Return loops to AUTO with operations; remove any bypass/force','Close permit; write lessons learned']},
 {id:'force',n:'Force / bypass in SIS',steps:['Permit and JSA; bypass approval per site procedure','Know why: which SIF is bypassed and for how long','Compensating measures agreed (operator watch, alternative protection)','Identify exact point (tag + module/channel) twice','Check what else uses this point (other FLD pages)','Apply force; confirm on system and DCS','Enter in bypass/force log and shift handover','Set a reminder to remove','Remove force; confirm "no forces active"','Close log entry; inform operator']},
 {id:'cable',n:'Cable / terminal removal',steps:['Permit and JSA','Identify the terminal from the ILD; check twice','Is the loop part of a trip? Bypass / force per procedure first','Operator informed','Remove, label, insulate','Re-terminate tight; check the reading returns','Remove bypass; inform operator']},
 {id:'tx',n:'Transmitter work in a 2oo3 trip',steps:['Permit, JSA, operator informed','Check voting: with one transmitter out, does logic go 1oo2 or 2oo2?','Bypass the one transmitter per procedure','Isolate / vent carefully (toxic / hot)','Calibrate or replace; compare with the other two','Return to service; remove bypass','Confirm no deviation alarm']},
 {id:'patch',n:'Patch update on a control-system PC',steps:['Permit / approval; vendor-qualified patch only','Backup / image taken','Check the node is not the only one in service (redundant server / station)','Apply patch; reboot per procedure','Verify displays, alarms, history, communication','Record in PC register']},
 {id:'av',n:'Antivirus update',steps:['Approved signature file from the qualified source','Scan media before use','Update; check no performance issue','Record in PC register']},
 {id:'bently',n:'Bently probe / monitor work',steps:['Permit, JSA, operator informed','Check relay voting so one channel cannot trip','Channel bypass applied by authorised person','Record gap voltage before','Work on probe / extension / proximitor','Check gap and Not OK cleared','Remove bypass; confirm with operations']}
];

/* ---------- logic studio templates ---------- */
const templates = [
 {n:'2oo3 pressure trip + ESD button',src:`# 2oo3 low-low pressure trip with on-delay and manual ESD
in PT101A FLD analog 0 100 60 "Pressure A (bar)"
in PT101B FLD analog 0 100 60 "Pressure B (bar)"
in PT101C FLD analog 0 100 60 "Pressure C (bar)"
in ESD_PB FLD "Field ESD push button"
in RESET COM "Operator reset from DCS"
lla = LT(PT101A, 20)
llb = LT(PT101B, 20)
llc = LT(PT101C, 20)
vote = 2oo3(lla, llb, llc)
dly = TON(vote, 3s)
cause = OR(dly, ESD_PB)
trip = SR(cause, RESET)
out XY101 FLD "Solenoid (energised = open)" = NOT(trip)
out XA101 COM "Trip alarm to DCS" = trip`},
 {n:'Motor start permissive',src:`in LO_PRESS_OK FLD "Lube oil pressure OK"
in SUCTION_OPEN FLD "Suction valve open (ZSO)"
in START_CMD COM "Start from DCS"
in STOP_CMD COM "Stop from DCS"
in TRIP FLD "Motor protection trip"
perm = AND(LO_PRESS_OK, SUCTION_OPEN)
start = AND(START_CMD, perm)
stopc = OR(STOP_CMD, TRIP)
run = RS(start, stopc)
out MOTOR_RUN FLD "Run command to MCC" = run`},
 {n:'Valve travel discrepancy',src:`in XZSO FLD "Limit switch open"
in XZSC FLD "Limit switch closed"
in CMD_OPEN COM "Open command"
same = XNOR(XZSO, XZSC)
fault = TON(same, 10s)
out XV_FAULT COM "Valve travel fault" = fault`},
 {n:'Flip-flops compared (SR vs RS)',src:`in S FLD "Set"
in R FLD "Reset"
q1 = SR(S, R)
q2 = RS(S, R)
out SET_WINS INT "SR — set dominant" = q1
out RESET_WINS INT "RS — reset dominant" = q2`},
 {n:'Turbine overspeed 2oo3 with speed-fail',src:`# Three speed channels, trip at 110 % or on two failed channels
in SPD_A FLD analog 0 120 100 "Speed A (%)"
in SPD_B FLD analog 0 120 100 "Speed B (%)"
in SPD_C FLD analog 0 120 100 "Speed C (%)"
in FAIL_A SYS "Channel A fault"
in FAIL_B SYS "Channel B fault"
in FAIL_C SYS "Channel C fault"
in RESET COM "Reset"
osa = OR(GT(SPD_A, 110), FAIL_A)
osb = OR(GT(SPD_B, 110), FAIL_B)
osc = OR(GT(SPD_C, 110), FAIL_C)
vote = 2oo3(osa, osb, osc)
trip = SR(vote, RESET)
out TRIP_RELAY FLD "Trip (de-energise)" = NOT(trip)
out OS_ALARM COM "Overspeed trip to DCS" = trip`},
 {n:'Timers compared',src:`in X FLD "Input"
a = TON(X, 3s)
b = TOF(X, 3s)
c = TP(X, 3s)
out ON_DELAY INT = a
out OFF_DELAY INT = b
out PULSE INT = c`}
];

return {isa, blocks, systems, plant, checklists, templates};
})();
