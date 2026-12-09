# PLCLab TODO

Plan: `docs/moodle-plclab/PLAN-00-plclab.md` in the codelabedu workspace. A finished item is deleted here and written to
CHANGELOG. Code, README and CHANGELOG are English; every new string goes to `en`, `sr_lt` and `sr_cr`.

## Next: phase G (0.8.0)

- Pedagogy and troubleshooting: sandbox tag force, trace of selected tags, step-by-step scan inspection, "find the bug"
  exercises (locked programs with 1-2 faults), and classroom live broadcast (`classlive.js`), see the plan.

## Open from phase C

- A qtype question kind "what is the register after N scans" with a typed answer and no simulator (the checks only grade
  a submitted program so far).
- No float, no REAL type, no bit operations (AND, OR, shift) on words, no limit and select instructions; add them when an
  exercise needs one.
- Show the live result of a word instruction under its box (now the monitor shows the tag values).
- The palette has 29 buttons; a grouped menu may serve a phone better.

## Open from phase B

- Check the timing diagram and the block table on a real phone.
- A counter shown as one box with CU, CD and R inputs (now three instructions on one block).
- Timer presets in seconds with a decimal point in the block table (now milliseconds).

## Open from phase A

- The qtype attempt page was checked only through the same workspace in the test page, not inside a real quiz in a
  browser; do that before the first release.
- The editor has no drag and drop; a rung is edited by selecting a cell (touch tested only at phone width).
- A scenario recorder (record the clicks of a student run as `events`) would make authoring `output_at` checks easier.
