# Changelog

## 1.2.0 - 2027-01-01

- Optional Lab Tutor: with the plugin `local_labtutor` installed and switched on, a tutor character beside an exercise gives three levels of hints, never the solution. Without that plugin nothing changes.

## 1.1.0 - 2026-12-27

- True lazy loading: moved `ui/workspace` and `engine/program` to `-lazy` modules, cutting global `first.js` footprint from 45.5 KB to 2.5 KB.
- Native dark and high-contrast themes via CSS custom properties (removed `filter: invert(...)` and conflicting `prefers-color-scheme: dark` overrides).
- Export / Import toolbar menu: download JSON, copy JSON, download SVG ladder, and import validated `plclab-v1` JSON.
- Grouped collapsible instruction palette (contacts & coils, timers, counters, words & compare) that respects `constraints.allowed`, plus mobile responsive CSS (`@media (max-width: 768px)`).
- Separated `showMonitor` (tag monitor and timing diagram) from `simulate` (Run/Stop/Step/Reset, scenes, HMI panel) and deduplicated `js_call_amd` per page in `text_filter`.

## 1.0.1 - 2026-12-20

- Faster pages on the whole site: the internal modules are no longer part of the JavaScript that Moodle loads on every page (first.js). They are loaded only on pages that use the plugin.

## 1.0.0 - 2026-12-09 (stable)
- First stable release of the PLCLab simulator (`MATURITY_STABLE`).
- Complete IEC 61131-3 Ladder (LD) engine on a deterministic fixed-point scan cycle: bit logic, rising/falling edges,
  timers (TON, TOF, TP, TONOFF, BLINK), counters (CTU, CTD, CTUD, CRES), 16-bit integer comparisons, arithmetic
  (ADD, SUB, MUL, DIV, MOD), MOV, SCALE and 12-bit analogue inputs (0 to 4095).
- Seven fixed-point process models with animated SVG scenes and interactive controls (tank, car park, traffic light,
  box packing, garage door, chamber heater, two-stage conveyor).
- Interactive SVG hardware wiring board with diagnostic checker (24 VDC / 230 VAC, NO/NC buttons, PNP/NPN sensors,
  relay/transistor outputs, 0-10 V and 4-20 mA analogue loops).
- Live HMI operator panel and inline editor (buttons, pilot lamps, numeric displays, analogue gauges, bar meters)
  synchronized with process scenes.
- Sandbox tag forcing, selective timing-diagram tracing, static ladder diagnostics, four find-the-bug troubleshooting
  exercises, and classroom live broadcast (`classlive.js`).
- 38 built-in exercises covering the full mechatronics PLC curriculum; 181 automated JavaScript unit and golden tests
  matched bit-for-bit by PHPUnit in `qtype_plclab`; English, Serbian Latin and Serbian Cyrillic translations.

## 0.8.0 - 2026-12-09 (alpha)
- Sandbox tag forcing in the monitor (never available in quiz attempts): force Q/M bit or word tags to fixed values
  during debugging with a visible Force active badge and Clear forces button.
- Selective tag tracing: per-tag Trace checkboxes filter which channels appear in the timing diagram.
- Static ladder diagnostics (`engine/diagnostics.js`): detects double coils, SET without RESET, RESET without SET, and
  unreachable rungs (NO and NC of the same tag in series), plus `compareRuns()` for reference-behavior comparison.
- Four "Find the bug" troubleshooting exercises (`p35_bug_missing_reset` through `p38_bug_unreachable`) under the new
  "Find the bug" preset group.
- Classroom live broadcast module (`classlive.js`) with LogicLab-compatible helpers (`workKey`, `nextDelay`, `timeText`)
  and `createLiveSession()` for live teacher broadcast and student follow/copy.
- Unit tests (`tests/unit/pedagogy.test.mjs`) and browser test `devtools/cdp-plclab-g.mjs`.

## 0.7.0 - 2026-12-09 (alpha)
- HMI operator panel model and validator (`engine/panel.js`): supports momentary/toggle buttons, pilot lamps (green, red,
  yellow, blue), numeric displays, analogue gauges and bargraph meters bound to PLC tags and block values. Rules added
  to `docs/SEMANTICS.md`.
- Live HMI panel and inline editor (`ui/panel.js`) integrated into the workspace alongside process scenes and ladder
  rungs: buttons drive simulation inputs directly, lamps/gauges/bars update every scan, and elements can be added,
  rebound or removed with undo/redo.
- Three HMI exercises (`p32_hmi_motor`, `p33_hmi_tank`, `p34_hmi_heater`) under the new "HMI operator panel" preset
  group (curriculum exercises 22 to 24), including combined process scene + HMI panel exercises.
- Golden panel binding cases in `tests/golden/panel-cases.json` verified identically in JavaScript and PHP, plus
  browser test `devtools/cdp-plclab-f.mjs`.

## 0.6.0 - 2026-12-09 (alpha)
- Hardware wiring model and rule checker (`engine/wiring.js`): checks 24 VDC / 230 VAC power polarity, short circuits,
  AC/DC mixing, NO/NC pushbuttons, 3-wire PNP and NPN sensor compatibility, relay vs transistor outputs, DC/AC loads,
  and 0-10 V / 4-20 mA analogue sensor loops with localized diagnostic messages. Rules added to `docs/SEMANTICS.md`.
- Interactive SVG wiring board (`ui/wiring.js`) integrated into the workspace with click/keyboard terminal selection,
  color-coded orthogonal wires, click-to-remove, clear, undo/redo, and live Check Wiring diagnostics.
- Four hardware wiring exercises (`p28_wiring_power_di` through `p31_wiring_analog`) under the new "Hardware wiring"
  preset group (curriculum exercises 1 to 4).
- 16 golden wiring cases in `tests/golden/wiring-cases.json` verified identically in JavaScript and PHP, plus browser
  test `devtools/cdp-plclab-e.mjs`.

## 0.5.0 - 2026-12-09 (alpha)
- Seven fixed-point integer process models in `engine/process/models.js` behind a stable `step(inputs, dtMs) -> state`
  interface (reusable by ControlLab): tank, car park, traffic light, box packing, garage door, chamber heater, and
  two-stage conveyor belt. Closed-loop runner in `engine/process/closedloop.js`; rules documented in `docs/SEMANTICS.md`.
- Animated SVG process scenes (`ui/scene.js`) with live sensor indicators, moving actuators, fault warnings, and
  interactive controls (manual drain, car entry/exit, pedestrian button, photocell obstacle, chamber door, emergency stop)
  coupled directly to the PLC scan cycle.
- Seven process exercises (`p21_tank` through `p27_conveyor`) under the new "Process scenes" preset group.
- 14 closed-loop golden cases in `tests/golden/process-cases.json` verified identically in JavaScript and PHP, plus unit
  tests for all 7 process presets and browser test `devtools/cdp-plclab-d.mjs`.

## 0.4.0 - 2026-12-10 (alpha)
- Word values: INT tags with word addresses (IW analogue input 0 to 4095, QW analogue output, MW marker word), 16 bit with
  wrap-around. Comparisons (equal, not equal, greater, greater or equal, less, less or equal), ADD, SUB, MUL, DIV, MOD,
  MOV and SCALE, with literals, word tags and the values NAME.ET and NAME.CV of timers and counters as operands. Division
  by zero and an empty SCALE range stop the power. The rules are in docs/SEMANTICS.md.
- Editor: 13 new instruction buttons; a new instruction gets sensible operands (and a marker word W1 when the program has
  no word tag); a field row edits the operands of the selected instruction; word areas in the add tag form. A box shows its
  operands on the rung.
- Monitor: an analogue input has a slider and a number field (0 to 4095) that drive the run; the timing diagram draws bit
  tags only.
- Five exercises: threshold, counting by five, scale to percent, level hysteresis and a temperature alarm with
  acknowledge.
- 19 more golden cases and a scenario with hand-computed values, also run by the PHP engine; browser test
  devtools/cdp-plclab-c.mjs.

## 0.3.0 - 2026-12-09 (alpha)
- Timers TON, TOF, TP, TONOFF (delay on and off in one block) and BLINK (pulse generator) and counters CTU, CTD and
  CTUD (a CTU instruction and a CTD instruction on one block, CRES resets), in both engines. Blocks are listed in
  `program.blocks` and a contact may read the output of a block by its name. Virtual time only: a delay is rounded up
  to whole scans. The rules are in docs/SEMANTICS.md.
- Ladder: function blocks are drawn as boxes with the elapsed time or the count under them, updated while the
  program runs. A table of function blocks under the tag monitor edits presets, counter types and deletes unused
  blocks. Inserting an instruction creates its block when none is free.
- Timing diagram with a cursor (click, arrow keys, Home, End) and a window of 2 to 60 seconds; the speed of a run
  (0.5x to 10x) and Stop never change a result, because everything is computed in virtual time.
- Seven exercises: on-delay, off-delay, delay on and off, flasher, up-down counter, pulse timer and batch counter.
- 18 more golden cases and 3 more scenarios, also run by the PHP engine; the area menu of the tag form now shows its
  texts.

## 0.2.0 - 2026-12-09 (alpha)
- Scan engine (`engine/scan.js`): deterministic scan cycle with contacts (normally open, normally closed, rising and
  falling edge), coils (plain, negated, set, reset), series and parallel branches, and a flow of power per node.
- Scenarios (`engine/scenario.js`): a time script of input changes run over a program in virtual time.
- Ladder editor: SVG rungs coloured by the flow of power, keyboard (arrows, digits 1 to 8, Shift for a branch, Delete,
  Ctrl+Z / Ctrl+Y) and touch use, insert in series or as a branch, rung add / delete / move, undo and redo, tags can
  be added and deleted. Constraints of an exercise: allowed instructions, maximum number of rungs, locked rungs.
- Run, Stop, Step and Reset; tag monitor with values, input switches and momentary push buttons; double coil warning.
- Three more exercises (two-hand control, toggle with an edge contact, alarm with acknowledge).
- docs/SEMANTICS.md now settles the open decisions of phase A; 41 golden cases and 4 scenario cases run through both
  the JavaScript and the PHP engine.
- `data-mode="readonly"` shows the program without the editor (it can still be run); `data-analyzer="0"` hides the
  simulation.

## 0.1.0 - 2026-12-09 (alpha)
- Skeleton of the PLCLab filter: the plclab-v1 program model with validation, a read-only workspace (exercise menu,
  rungs as text, tag table), three starter exercises, English and Serbian (Latin and Cyrillic) strings.
- Draft of the execution rules in docs/SEMANTICS.md.
