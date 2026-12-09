# moodle-filter_plclab

PLCLab is a programmable logic controller (PLC) simulator for Moodle: ladder programs run by a deterministic scan
cycle, process scenes and auto-graded questions. This is the filter, the core of the PLCLab family
(`filter_plclab`, `tiny_plclab`, `qtype_plclab`).

Status: skeleton (0.1.0). It shows a program as text rungs with its tag table and offers three starter exercises. The
scan engine, the ladder editor, timers, counters and process scenes follow the plan in
`docs/moodle-plclab/PLAN-00-plclab.md` of the codelabedu workspace; the rules of execution are drafted in
`docs/SEMANTICS.md`.

## Embedding

```html
<div class="plclab-embed" data-plclab="1" data-preset="p01_start_stop"></div>
```

Attributes: `data-preset` (exercise id), `data-program` (plclab-v1 JSON), `data-mode` (`sandbox` or `readonly`),
`data-presets="0"` (hide the exercise menu).

## Requirements

Moodle 4.5 to 5.3. No server component and no personal data are stored.

License: GNU GPL v3 or later.
