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
 * Tests for the hardware wiring model, validation, presets p28..p31 and 16 golden cases.
 *
 * @module     filter_plclab/tests/wiring.test
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {validate} from '../../amd/src/engine/program-lazy.js';
import {validateWiring, checkWiring} from '../../amd/src/engine/wiring-lazy.js';
import {findPreset} from '../../amd/src/ui/presets-lazy.js';

const golden = JSON.parse(fs.readFileSync(new URL('../golden/wiring-cases.json', import.meta.url), 'utf8'));

test('validateWiring accepts valid specs and rejects bad ones', () => {
    assert.equal(validateWiring(undefined), null);
    assert.equal(validateWiring({plc: {supply: '999V'}}), 'wiring plc');
    assert.equal(validateWiring(golden.cases[0].wiring), null);
    const badWire = JSON.parse(JSON.stringify(golden.cases[0].wiring));
    badWire.wires.push({from: 'PSU.+', to: 'NOPE.X'});
    assert.equal(validateWiring(badWire), 'wiring wire');
});

test('all 4 wiring presets (p28..p31) are valid and pass checkWiring', () => {
    for (const id of ['p28_wiring_power_di', 'p29_wiring_pnp_npn', 'p30_wiring_outputs', 'p31_wiring_analog']) {
        const preset = findPreset(id);
        assert.ok(preset, id);
        assert.equal(validate(preset.program), null, id);
        const res = checkWiring(preset.program.wiring);
        assert.equal(res.ok, true, id + ': ' + JSON.stringify(res.issues));
    }
});

for (const c of golden.cases) {
    test('golden wiring: ' + c.id, () => {
        assert.equal(validateWiring(c.wiring), null);
        const res = checkWiring(c.wiring);
        assert.equal(res.ok, c.ok, c.id + ' ok');
        assert.deepEqual(res.issues.map((i) => i.code), c.codes, c.id + ' codes');
    });
}
