# PLCLab TODO

Plan: `docs/moodle-plclab/PLAN-00-plclab.md` in the codelabedu workspace. A finished item is deleted here and written to
CHANGELOG. Code, README and CHANGELOG are English; every new string goes to `en`, `sr_lt` and `sr_cr`.

## Next: phase C (0.4.0)

- Arithmetic and comparison instructions, word values, analogue input 0 to 4095, SCALE and alarms (see the plan).
- A qtype question kind "what is the register after N scans" without the simulator.

## Open from phase B

- Check the timing diagram and the block table on a real phone.
- A counter shown as one box with CU, CD and R inputs (now three instructions on one block).
- Timer presets in seconds with a decimal point in the block table (now milliseconds).

## Open from phase A

- The qtype attempt page was checked only through the same workspace in the test page, not inside a real quiz in a
  browser; do that before the first release.
- The editor has no drag and drop; a rung is edited by selecting a cell (touch tested only at phone width).
- A scenario recorder (record the clicks of a student run as `events`) would make authoring `output_at` checks easier.
