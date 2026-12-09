# moodle-filter_plclab

PLCLab is a programmable logic controller (PLC) simulator for Moodle: ladder programs run by a deterministic scan
cycle, process scenes and auto-graded questions. This is the filter, the core of the PLCLab family
(`filter_plclab`, `tiny_plclab`, `qtype_plclab`).

Status: phase A (0.2.0, alpha). Bit logic: contacts, coils, set and reset, edge contacts, a deterministic scan cycle, a
ladder editor with power-flow colouring, Run / Stop / Step and a tag monitor, six exercises. Timers, counters,
arithmetic and process scenes follow the plan in `docs/moodle-plclab/PLAN-00-plclab.md` of the codelabedu workspace; the
rules of execution are in `docs/SEMANTICS.md`.

Tests: `node --import ./tests/register.mjs --test "tests/unit/*.test.mjs"`. The golden cases are written by
`tests/golden/make-cases.mjs` and also run by PHPUnit in `qtype_plclab`.

## Embedding

```html
<div class="plclab-embed" data-plclab="1" data-preset="p01_start_stop"></div>
```

Attributes: `data-preset` (exercise id), `data-program` (plclab-v1 JSON), `data-mode` (`sandbox` or `readonly`),
`data-presets="0"` (hide the exercise menu).

## Requirements

Moodle 4.5 to 5.3. No server component and no personal data are stored.

License: GNU GPL v3 or later.
