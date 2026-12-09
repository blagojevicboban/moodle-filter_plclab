# PLCLab semantics (draft, phase 0)

This file is the single source of truth for how a plclab-v1 program runs. The JavaScript engine (`amd/src/engine`) and
the PHP engine of `qtype_plclab` must both follow it, and every golden case runs through both. Settle a doubt here
before writing code. Real PLCs differ from each other; where PLCLab chooses one behaviour it is written down here.

## Status

Phase 0 has no engine yet. The rules below are the plan for phase A and are changed when the engine proves them wrong.

## Scan cycle

One scan, repeated every `meta.scanMs` milliseconds of virtual time (default 10):

1. Input image: the inputs (`I`) are copied from the scenario or the clicked switches into the input image. They do not
   change during the rest of the scan.
2. Solve: the rungs are solved in order, first to last. Inside a rung, power flows left to right; `series` is AND,
   `parallel` is OR. A coil writes its tag at once, so a later rung of the same scan reads the new value.
3. Output image: the outputs (`Q`) are written to the process.

Virtual time advances by `scanMs` after each scan. Wall-clock time never affects a result.

## Instructions (phase A)

| Instruction | Meaning |
|---|---|
| `no` | Passes power when the tag is 1. |
| `nc` | Passes power when the tag is 0. |
| `coil` | Writes the power that reaches it to the tag (1 or 0). |
| `set` | Sets the tag to 1 when power reaches it; does nothing otherwise. |
| `reset` | Sets the tag to 0 when power reaches it; does nothing otherwise. |

Open decisions for phase A: the same tag driven by two `coil`s (last one wins, with a warning), `set` and `reset` of one
tag in the same scan (the later rung wins), edge detection in the first scan (no edge).

## Numbers

All values are integers. The analogue input is 12 bit (0 to 4095). Process models use fixed point, never `float`, so the
JavaScript and PHP engines give the same result.

## Addresses

`I<byte>.<bit>` inputs, `Q<byte>.<bit>` outputs, `M<byte>.<bit>` markers; bit 0 to 7. A tag has a unique name and a
unique address.
