// This file is part of Moodle - http://moodle.org/
//
// Moodle is free software: you can redistribute it and/or modify
// it under the terms of the GNU General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// Moodle is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU General Public License for more details.
//
// You should have received a copy of the GNU General Public License
// along with Moodle.  If not, see <http://www.gnu.org/licenses/>.

/**
 * Tests for the HMI operator panel validator, binding checker, presets p32..p34 and golden cases.
 *
 * @module     filter_plclab/tests/panel.test
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {validate} from '../../amd/src/engine/program-lazy.js';
import {checkPanelBindings} from '../../amd/src/engine/panel-lazy.js';
import {runClosedLoop} from '../../amd/src/engine/process/closedloop-lazy.js';
import {findPreset} from '../../amd/src/ui/presets-lazy.js';

const golden = JSON.parse(fs.readFileSync(new URL('../golden/panel-cases.json', import.meta.url), 'utf8'));

test('panel validation rejects bad bindings and invalid ranges', () => {
    const base = JSON.parse(JSON.stringify(golden.cases[0].program));
    assert.equal(validate(base), null);

    // Button cannot bind to an output tag.
    const badBtn = JSON.parse(JSON.stringify(base));
    badBtn.panel.elements[0].tag = 'PUMP';
    assert.equal(validate(badBtn), 'panel element tag e1');

    // Gauge cannot bind to a BOOL tag.
    const badGauge = JSON.parse(JSON.stringify(base));
    badGauge.panel.elements[3].tag = 'PUMP';
    assert.equal(validate(badGauge), 'panel element tag e4');

    // Gauge requires min < max.
    const badRange = JSON.parse(JSON.stringify(base));
    badRange.panel.elements[3].min = 100;
    badRange.panel.elements[3].max = 100;
    assert.equal(validate(badRange), 'panel element range e4');
});

test('all 3 HMI presets (p32..p34) are valid and run cleanly with their scenes', () => {
    for (const id of ['p32_hmi_motor', 'p33_hmi_tank', 'p34_hmi_heater']) {
        const preset = findPreset(id);
        assert.ok(preset, id);
        assert.equal(validate(preset.program), null, id);
        assert.ok(preset.program.panel.elements.length >= 5, id);
    }
    // Tank HMI runs in closed loop and scales LEVEL -> PCT for bar & numeric.
    const tankRun = runClosedLoop(findPreset('p33_hmi_tank').program, {duration: 2000});
    const last = tankRun.states[tankRun.states.length - 1];
    assert.ok(last.PCT >= 30, 'PCT should rise as tank fills: ' + last.PCT);
});

for (const c of golden.cases) {
    test('golden panel: ' + c.id, () => {
        assert.equal(validate(c.program), null);
        const res = checkPanelBindings(c.program.panel, c.require);
        assert.equal(res.passed, c.passed, c.id);
    });
}
