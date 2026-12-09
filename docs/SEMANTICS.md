# PLCLab semantics (phases A, B, C, D, E and F)

This file is the single source of truth for how a plclab-v1 program runs. The JavaScript engine
(`amd/src/engine/scan.js`) and the PHP engine of `qtype_plclab` (`classes/local/engine.php`) both follow it, and every
golden case (`tests/golden/cases.json`, copied to `qtype_plclab/tests/fixtures/`) runs through both. Settle a doubt here
before writing code. Real PLCs differ from each other; where PLCLab chooses one behaviour it is written down here.

## Scan cycle

One scan, repeated every `meta.scanMs` milliseconds of virtual time (default 10):

1. Input image: the inputs (`I` tags) are copied from the scenario or the clicked switches. They do not change during
   the rest of the scan.
2. Solve: the rungs are solved in order, first to last. Inside a rung, power flows left to right; `series` is AND,
   `parallel` is OR. A coil writes its tag at once, so a later rung of the same scan reads the new value, and an earlier
   rung reads the value of the previous scan.
3. Output image: the outputs (`Q` tags) are what the process sees after the scan.

Virtual time advances by `scanMs` after each scan. The scan with index `k` (first scan is 0) starts at `t = k * scanMs`.
Wall-clock time never affects a result.

## Evaluation of a rung

Every node of a rung is evaluated in every scan, left to right, with no short-circuit. This matters only for the edge
contacts (below), which must see the tag in every scan.

- `series`: the power that leaves a child enters the next one; the result is the power leaving the last child.
- `parallel`: every child gets the power that enters the branch; the result is the OR of what leaves the children.
- A leaf receives the power `in` and returns the power `out`.

## Instructions

| Instruction | Meaning | `out` |
|---|---|---|
| `no` | Normally open contact. | `in` AND tag = 1 |
| `nc` | Normally closed contact. | `in` AND tag = 0 |
| `p` | Rising edge contact: passes for one scan when the tag went from 0 to 1. | `in` AND tag = 1 AND previous = 0 |
| `n` | Falling edge contact: passes for one scan when the tag went from 1 to 0. | `in` AND tag = 0 AND previous = 1 |
| `coil` | Writes the incoming power to the tag. | `in` |
| `ncoil` | Negated coil: writes the opposite of the incoming power. | `in` |
| `set` | Sets the tag to 1 when power reaches it; does nothing otherwise. | `in` |
| `reset` | Sets the tag to 0 when power reaches it; does nothing otherwise. | `in` |

A coil passes the power on, so it may stand inside a series or a branch; the usual place is the end of a rung.

## Decisions

1. **Edge contacts.** Each `p` and `n` contact has its own memory: the value of its tag as read in the previous scan. The
   memory is updated in every scan, whether or not power reaches the contact. Two edge contacts on the same tag in
   different places each see the edge.
2. **First scan has no edge.** At the first scan the memory is the value the tag has now, so neither `p` nor `n` passes. A
   tag that is already 1 when the program starts does not make a rising edge.
3. **Same tag driven by two coils.** Allowed, and the later write wins: the engine does not stop it. `warnings()` reports
   it so the editor can show a warning ("double coil"). `set` and `reset` count as writes too, but a `set` and a `reset` of
   one tag are the normal latch and are not warned about.
4. **`set` and `reset` of one tag in the same scan.** The one in the later rung wins, because writes happen in rung
   order. The classic "reset dominant" latch is a `reset` placed after the `set`; "set dominant" is the other order.
5. **Writing an input.** A coil, `ncoil`, `set` or `reset` may not name an `I` tag: the program is not valid
   (`cannot write input X`). A scenario may set only `I` tags.
6. **Unknown tag in a scenario.** The scenario is not valid and nothing runs.
7. **Initial state.** All tags are 0 before the first scan. The input image of the first scan is the scenario state at
   `t = 0` (inputs not mentioned are 0).
8. **Memory (`M`) tags.** They keep their value between scans, like outputs.

## Function blocks (phase B)

A program may list blocks: `"blocks": [{"name": "T1", "type": "TON", "pt": 3000}]`. A block has a name (not a tag name),
a type, a preset `pt` (milliseconds for a timer, a count for a counter) and, for TONOFF and BLINK, a second preset `pt2`
in milliseconds. A function block instruction names its block; `no`, `nc`, `p` and `n` may also name a block and then
read its output Q. A coil, `set` or `reset` may not write a block (`unknown tag`).

| Instruction | Block type | Input power | Output power |
|---|---|---|---|
| `ton` | TON | IN | Q |
| `tof` | TOF | IN | Q |
| `tp` | TP | IN | Q |
| `tonoff` | TONOFF | IN | Q |
| `blink` | BLINK | enable | Q |
| `ctu` | CTU or CTUD | count up | CV >= PV |
| `ctd` | CTD or CTUD | count down | CV <= 0 |
| `cres` | any counter | reset | the incoming power |

A timer block is driven by one instruction. A counter block may have one `ctu`, one `ctd` and one `cres`. A block that is
used twice is not valid (`block used twice X`).

**Time.** Every scan adds `scanMs` to the elapsed time ET of a running timer. A timer output changes in the scan in which
ET has reached the preset, so a preset that is not a multiple of `scanMs` is rounded up (preset 50 ms and scan 20 ms: Q
rises at the fourth scan after the input, at 60 ms). Presets are 0 to 3 600 000 ms (BLINK: at least 1 ms).

- **TON** (on-delay): while IN is 1, ET counts from 0 at the first scan with IN = 1; Q = 1 when ET >= PT. IN = 0 gives ET = 0, Q = 0.
  PT = 0: Q follows IN in the same scan.
- **TOF** (off-delay): Q = 1 while IN is 1. At the first scan with IN = 0, ET restarts from 0; Q stays 1 until ET >= PT. At the start of
  a run Q = 0. PT = 0: Q falls at once.
- **TP** (pulse): a rising edge of IN while no pulse runs starts a pulse of PT ms (Q = 1 in the scan of the edge, Q = 0 when ET
  reaches PT). IN is ignored during the pulse (not retriggerable). PT = 0: no pulse.
- **TONOFF**: Q becomes 1 after IN has been 1 for PT ms and becomes 0 after IN has been 0 for PT2 ms; shorter changes of IN are
  filtered out.
- **BLINK** (pulse generator): while the enable is 1, Q is 1 for PT ms, then 0 for PT2 ms, repeating, and starts with the on phase
  in the scan where the enable rises. Enable 0 gives Q = 0 and restarts the cycle.
- **Counters** count rising edges of the power at the instruction (the edge memory starts at 0, so power at the first scan
  counts as one edge). CV is limited to 0 to 32767: it does not go below 0. CTU and CTUD start at 0, CTD starts at PV. `cres`
  sets CV to 0 (CTD: to PV) while its power is 1; it works in rung order, so a reset placed after a count instruction wins
  in the same scan. The output of a contact on a block is Q: CV >= PV for CTU and CTUD, CV <= 0 for CTD.
- **Rung order** applies as everywhere: a contact on a block placed before the block in the program sees the value of the
  previous scan.

**Readable values.** A scenario check and the golden cases can read, besides the tags, the output of a block by its name,
the elapsed time of a timer as `NAME.ET` and the count of a counter as `NAME.CV`.

## Word values and word instructions (phase C)

A program may have INT tags next to the BOOL tags: `{"name": "TEMP", "addr": "IW0", "type": "INT"}`. A word tag has the
address `IW<n>` (analogue input), `QW<n>` (analogue output) or `MW<n>` (marker word), `n` a word number; a BOOL tag has a bit
address and an INT tag a word address, never the other way round. All tags are 0 before the first scan.

- **16 bit, wrapping.** An INT tag holds -32768 to 32767. A result outside the range wraps around as two's complement
  (32767 + 1 gives -32768; 200 * 200 gives -25536), exactly as on a real 16 bit PLC.
- **Analogue input.** An `IW` tag is 12 bit: the scenario or the slider sets 0 to 4095; the engine limits a value
  outside the range to it. An `IW` tag is read only: no instruction may name it as a destination.
- **Operands.** A word instruction has a list of operands. An operand is an integer literal (-3 600 000 to 3 600 000, so a
  timer time in ms fits), an INT tag, or `NAME.ET` (elapsed time of a timer) or `NAME.CV` (count of a counter). Block values
  are read as they are (not wrapped); a destination always wraps. A destination is an INT tag, not an `IW` tag.
- **Where it runs.** A word instruction is a leaf like any other, evaluated in rung order in every scan. The result of a
  write is seen at once by later instructions of the same scan, as for coils.

| Instruction | Operands | Meaning | Output power |
|---|---|---|---|
| `eq` `ne` `gt` `ge` `lt` `le` | a, b | compare a with b | `in` AND the comparison holds |
| `add` `sub` `mul` | a, b, dest | dest = a + b, a - b, a * b (wrapped) | `in` |
| `div` | a, b, dest | dest = a / b, truncated toward zero | `in`, 0 when b = 0 |
| `mod` | a, b, dest | dest = a - b * (a / b): the sign follows a | `in`, 0 when b = 0 |
| `mov` | src, dest | dest = src (wrapped) | `in` |
| `scale` | src, dest, inlo, inhi, outlo, outhi | see below | `in`, 0 when inlo = inhi |

A comparison passes the power when it holds and is the word counterpart of a contact. The other instructions do their work
only when power reaches them, in every scan while it does (an `add` in a rung with a level contact adds in every scan; use a
`p` edge contact to add once per press). They pass the power on, so a rung may go on with a coil.

- **Division by zero.** `div` or `mod` with b = 0 writes nothing, leaves the destination as it is and does not pass the
  power: the rung's coil falls. There is no fault state.
- **SCALE.** `dest = outlo + trunc((x - inlo) * (outhi - outlo) / (inhi - inlo))` with `x` = src limited to the range between
  `inlo` and `inhi`; `trunc` goes toward zero, so a falling output range truncates toward zero too (4095 with the range
  0..4095 to 100..0: 1000 gives 100 - 24 = 76). The result is wrapped. With `inlo` = `inhi` nothing is written and the power stops.
  Typical use: 0..4095 to 0..100 (percent) or to 4..20 (mA scale).
- **Edge contacts and bit instructions on word tags.** `no`, `nc`, `p`, `n`, coils, `set` and `reset` take BOOL tags only
  (`not a bit tag X` otherwise). A comparison is the way to test a word.
- **Timing diagram.** It draws bit tags and block outputs; word values are read in the tag monitor.

Readable values: a scenario check and the golden cases can read word tags by name too; the values are integers.

## Scenario

A scenario is a time script of input changes (a bit input takes 0 or 1, an analogue word 0 to 4095):

```json
{ "events": [ { "t": 0, "set": { "START": 0 } }, { "t": 100, "set": { "START": 1 } } ], "duration": 500 }
```

An event at time `t` is applied before the scan that starts at the first multiple of `scanMs` that is not less than `t`,
and stays until another event changes the tag. Events are applied in the order of `t`, then in the order of the array.
The run has `floor(duration / scanMs) + 1` scans (the last one starts at `duration` when it is a multiple of `scanMs`).

An `output_at` check looks at the state **after** the scan that starts at time `t` (rounded down to a multiple of
`scanMs`). A run is limited to 20000 scans.

## Numbers

All values are integers. BOOL tags are 0 or 1; INT tags are 16 bit (see "Word values" above). Process models
use fixed point, never `float`, so the JavaScript and PHP engines give the same result.

## Addresses

`I<byte>.<bit>` inputs, `Q<byte>.<bit>` outputs, `M<byte>.<bit>` markers; bit 0 to 7. A tag has a unique name and a
unique address.

## Constraints

`constraints.allowed` lists the instructions the student may use (all when missing), `constraints.maxRungs` the largest
number of rungs, and `constraints.locked` the zero-based indexes of rungs the student may not change. The editor
enforces them while editing; the verifier enforces them again on the server.

## Process models (phase D)

A program may name a physical process in `"process": {"type": "tank", "params": {...}}`. Every process model runs in
fixed-point integer arithmetic (never `float`) using division truncated toward zero (`trunc`), so the JavaScript engine
(`amd/src/engine/process/`) and the PHP engine (`qtype_plclab/classes/local/process.php`) produce identical numbers.

### Closed-loop scan cycle

For each scan `k` starting at virtual time `t = k * scanMs`:

1. Apply any scenario events with `event.t <= t` to the external/operator inputs.
2. Read `sensors()` from the current process state and copy them into the PLC input image for every matching `I` or `IW`
   tag present in the program.
3. Run one PLC scan (`scan()`), updating `Q` and `QW` outputs.
4. Step the process by `scanMs` milliseconds with the PLC outputs (`Q`, `QW`) and external/operator inputs merged into
   one integer map: `step(inputs, scanMs)`.
5. Record the snapshot: all PLC tags, block values (`NAME`, `NAME.ET`, `NAME.CV`), and all process state fields.

### Process types

All rates are in state units per second and advance by `trunc(rate * dtMs / 1000)` per scan.

| Type | State fields | Sensors written to PLC (`I`/`IW`) | Actuators / external inputs |
|---|---|---|---|
| `tank` | `level` (0..10000), `overflow`, `pumpOn`, `valveOn` | `LOW` (`level >= lowAt`), `HIGH` (`level >= highAt`), `LEVEL` (`trunc(level * 4095 / 10000)`) | `PUMP`, `VALVE`, `DRAIN` |
| `parking` | `cars`, `gatePos` (0..1000), `entryPulse`, `exitPulse`, `collision`, `gateCmd`, `fullLamp`, `freeLamp` | `SENS_IN`, `SENS_OUT`, `GATE_OPEN`, `GATE_CLOSED` | `GATE`, `FULL`, `FREE`, `CAR_IN`, `CAR_OUT` |
| `traffic` | `carRed`, `carYellow`, `carGreen`, `pedRed`, `pedGreen`, `pedRequest`, `conflict`, `pedWaitMs`, `greenMs` | (none; `PED_BTN` is an operator input) | `CAR_R`, `CAR_Y`, `CAR_G`, `PED_R`, `PED_G`, `PED_BTN` |
| `packing` | `itemPos` (0..1000), `inBox`, `boxesDone`, `pusherPos` (0..1000), `beltOn`, `pusherOn`, `jam` | `ITEM_SENS`, `PUSH_EXT`, `PUSH_RET` | `BELT`, `PUSHER` |
| `garage` | `pos` (0..1000), `motorOpen`, `motorClose`, `obstacle`, `interlockFault`, `hitObstacle`, `fault` | `LS_OPEN`, `LS_CLOSED` | `OPEN_M`, `CLOSE_M`, `LAMP`, `PHOTO` |
| `heater` | `temp` (0..10000, hundredths of °C), `heaterOn`, `coolerOn`, `alarmOn`, `overtemp` | `TEMP` (`trunc(temp * 4095 / 10000)`) | `HEATER`, `FAN`, `ALARM`, `DOOR_OPEN` |
| `conveyor` | `pos1`, `pos2` (-1 or 0..1000), `completed`, `belt1On`, `belt2On`, `estop`, `dropped`, `estopViolation` | `S1`, `S2`, `S3` | `BELT1`, `BELT2`, `ESTOP`, `FEED` |

Unknown process types or non-integer parameters are rejected by `validate()`.

## Hardware wiring (phase E)

A program may include an optional `"wiring"` object describing a PLC terminal block, field devices (power supplies,
buttons, PNP/NPN sensors, DC/AC loads, 0-10 V and 4-20 mA analogue sensors) and point-to-point wires:

- `wiring.plc`: `{supply: '24VDC'|'230VAC', inputType: 'PNP'|'NPN', outputType: 'RELAY'|'TRANSISTOR', analogMode?: '0-10V'|'4-20mA', terminals: [{id, role, label}]}`
- `wiring.devices`: list of `{id, kind, label, terminals: [{id, role}]}` where `kind` is one of `psu_24vdc`,
  `psu_230vac`, `btn_no`, `btn_nc`, `sensor_pnp`, `sensor_npn`, `load_dc`, `load_ac`, `analog_0_10v`, `analog_4_20ma`.
- `wiring.wires`: list of `{from: 'DEV.TERM', to: 'DEV.TERM'}` (PLC terminals use prefix `PLC.`).

Connectivity is computed by undirected graph components (nets). Both JavaScript (`amd/src/engine/wiring.js`) and PHP
(`qtype_plclab/classes/local/wiring.php`) evaluate the exact same rule set in fixed order and return `{ok, issues}` with
structured issue codes:

- `short_24v`, `short_230v`, `mix_ac_dc`: short-circuit or 230 VAC mixed with 24 VDC.
- `wrong_supply_230_on_24`, `wrong_supply_24_on_230`, `reversed_polarity`, `missing_plc_power`: PLC power checks.
- `ac_on_24v_input`, `wrong_in_com_pnp`, `wrong_in_com_npn`, `missing_in_com`: digital input COM and voltage checks.
- `sensor_no_power`, `sensor_reversed_polarity`, `pnp_on_npn_input`, `npn_on_pnp_input`, `wrong_button_rail`, `unconnected_device`: input device checks.
- `ac_on_transistor_output`, `wrong_out_com_dc`, `missing_out_com`, `ac_load_on_transistor`, `ac_on_dc_load`, `dc_on_ac_load`, `unconnected_load`: output and load checks.
- `ac_on_analog_input`, `analog_mode_mismatch`, `missing_ai_neg`, `unconnected_analog`: analogue input checks.

## HMI operator panel (phase F)

A program may include an optional `"panel"` object defining an operator HMI panel that runs on the same tags and
process scene as the ladder program:

- `panel.title`: optional string (up to 60 characters).
- `panel.elements`: list of up to 24 elements `{id, kind, label, tag, mode?, color?, min?, max?, unit?}`:
  - `button`: momentary (`mode: "push"`, default) or latched (`mode: "toggle"`) button bound to a BOOL input (`I`) tag.
  - `lamp`: pilot lamp (`color`: `"green"`, `"red"`, `"yellow"` or `"blue"`) bound to a BOOL tag or block output.
  - `numeric`: integer digital display bound to any tag (INT or BOOL) or `NAME.ET` / `NAME.CV`.
  - `gauge`: analogue dial instrument bound to an INT tag or `NAME.ET` / `NAME.CV` with integer `min < max`.
  - `bar`: bargraph meter bound to an INT tag or `NAME.ET` / `NAME.CV` with integer `min < max`.

Both JavaScript (`amd/src/engine/panel.js`) and PHP (`qtype_plclab/classes/local/panel.php`) validate `program.panel`
and evaluate `panel_binding` requirements identically.
