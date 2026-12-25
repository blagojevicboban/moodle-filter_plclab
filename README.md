# moodle-filter_plclab

**Website:** [PLCLab on CodeLab Edu](https://codelabedu.com/plc-ladder-moodle) · [playground](https://codelabedu.com/play-plclab) · [free question packs](https://codelabedu.com/packs)

PLCLab is a programmable logic controller (PLC) simulator for Moodle: IEC 61131-3 Ladder (LD) programs run by a
deterministic fixed-point scan cycle, animated process scenes, hardware wiring exercises, an HMI operator panel and
auto-graded questions. This is the filter, the core of the PLCLab family (`filter_plclab`, `tiny_plclab`, `qtype_plclab`).

**Release:** `1.0.0` (stable, Moodle 4.5 to 5.3).

## Features

- **Ladder engine (`amd/src/engine/`):** deterministic scan cycle in virtual time (`scanMs`), bit logic (`NO`, `NC`, `P`,
  `N`, coils, `SET`, `RESET`), timers (`TON`, `TOF`, `TP`, `TONOFF`, `BLINK`), counters (`CTU`, `CTD`, `CTUD`, `CRES`),
  16-bit word comparisons, arithmetic (`ADD`, `SUB`, `MUL`, `DIV`, `MOD`), `MOV`, `SCALE` and 12-bit analogue inputs
  (0 to 4095). Execution rules are specified in `docs/SEMANTICS.md`.
- **Process scenes (`engine/process/`, `ui/scene.js`):** seven fixed-point integer models with animated SVG scenes and
  interactive controls (tank, car park, traffic light, box packing, garage door, chamber heater, two-stage conveyor).
- **Hardware wiring (`engine/wiring.js`, `ui/wiring.js`):** interactive SVG terminal wiring board checking 24 VDC /
  230 VAC power polarity, short circuits, NO/NC buttons, PNP/NPN sensors, relay vs transistor outputs, and 0-10 V /
  4-20 mA analogue loops.
- **HMI operator panel (`engine/panel.js`, `ui/panel.js`):** live buttons, pilot lamps, numeric readouts, SVG analogue
  gauges and bar meters with an inline tag-binding editor working alongside process scenes.
- **Pedagogy & troubleshooting (`engine/diagnostics.js`, `classlive.js`):** sandbox-only tag forcing, selective timing
  diagram tracing, static diagnostics (double coil, forgotten reset, unreachable rung), find-the-bug exercises and
  classroom live broadcast.
- **38 built-in exercises** in English, Serbian Latin (`sr_lt`) and Serbian Cyrillic (`sr_cr`).

Tests: `node --import ./tests/register.mjs --test "tests/unit/*.test.mjs"`. All golden cases (`tests/golden/*.json`)
also run through the PHP engine in `qtype_plclab` via PHPUnit.

## Embedding

```html
<div class="plclab-embed" data-plclab="1" data-preset="p01_start_stop"></div>
```

Attributes: `data-preset` (exercise id), `data-program` (plclab-v1 JSON), `data-mode` (`sandbox` or `readonly`),
`data-analyzer="0"` (hide simulation/monitor), `data-presets="0"` (hide the exercise menu).

## Requirements

Moodle 4.5 to 5.3. Runs 100% in the browser; no external server and no personal data are stored.

License: GNU GPL v3 or later.

## Support the project

This plugin is free and open source, and every feature in it stays free. If it is useful in your teaching, you can support its development:

- [Sponsor on GitHub](https://github.com/sponsors/blagojevicboban)
- [Donate via PayPal](https://paypal.me/blagojevicboban)

A donation is voluntary. It does not unlock features or buy support. Bug reports and ideas are just as welcome in the issue tracker of this repository.
