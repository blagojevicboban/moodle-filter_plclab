# Changelog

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
