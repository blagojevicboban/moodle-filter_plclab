# PLCLab TODO

Plan: `docs/moodle-plclab/PLAN-00-plclab.md` in the codelabedu workspace. A finished item is deleted here and written to
CHANGELOG. Code, README and CHANGELOG are English; every new string goes to `en`, `sr_lt` and `sr_cr`.

## Next: phase B (0.3.0)

- Timers (TON, TOF, TP, TONOFF, pulse generator) and counters (CTU, CTD, CTUD) in both engines, with preset and
  accumulated values shown on the rung; settle timer resolution and the first scan in docs/SEMANTICS.md.
- Timing diagram with a cursor, speed and pause that do not change a grade; qtype checks `timing` and `counter_value`.
- Exercises 9 to 13 of the curriculum as presets.

## Open from phase A

- The qtype attempt page was checked only through the same workspace in the test page, not inside a real quiz in a
  browser; do that before the first release.
- The editor has no drag and drop; a rung is edited by selecting a cell (touch tested only at phone width).
- A scenario recorder (record the clicks of a student run as `events`) would make authoring `output_at` checks easier.
