# PLCLab semantics (phase A)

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

## Scenario

A scenario is a time script of input changes:

```json
{ "events": [ { "t": 0, "set": { "START": 0 } }, { "t": 100, "set": { "START": 1 } } ], "duration": 500 }
```

An event at time `t` is applied before the scan that starts at the first multiple of `scanMs` that is not less than `t`,
and stays until another event changes the tag. Events are applied in the order of `t`, then in the order of the array.
The run has `floor(duration / scanMs) + 1` scans (the last one starts at `duration` when it is a multiple of `scanMs`).

An `output_at` check looks at the state **after** the scan that starts at time `t` (rounded down to a multiple of
`scanMs`). A run is limited to 20000 scans.

## Numbers

All values are integers. Phase A has only BOOL tags. The analogue input (phase C) is 12 bit (0 to 4095). Process models
use fixed point, never `float`, so the JavaScript and PHP engines give the same result.

## Addresses

`I<byte>.<bit>` inputs, `Q<byte>.<bit>` outputs, `M<byte>.<bit>` markers; bit 0 to 7. A tag has a unique name and a
unique address.

## Constraints

`constraints.allowed` lists the instructions the student may use (all when missing), `constraints.maxRungs` the largest
number of rungs, and `constraints.locked` the zero-based indexes of rungs the student may not change. The editor
enforces them while editing; the verifier enforces them again on the server.
