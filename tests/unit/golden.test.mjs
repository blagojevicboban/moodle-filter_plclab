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
 * Golden cases of the scan engine (tests/golden/cases.json), also run by the PHP engine of qtype_plclab.
 *
 * @module     filter_plclab/tests/golden.test
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {validate, doubleCoils} from '../../amd/src/engine/program-lazy.js';
import {compile, createState, scan, snapshot} from '../../amd/src/engine/scan-lazy.js';
import {validateScenario, runScenario, valueAt} from '../../amd/src/engine/scenario-lazy.js';

const {cases, scenarios} = JSON.parse(fs.readFileSync(new URL('../golden/cases.json', import.meta.url), 'utf8'));

test('there are at least 40 golden cases', () => {
    assert.ok(cases.length >= 40);
    assert.ok(scenarios.length >= 4);
});

for (const c of cases) {
    test('golden: ' + c.id, () => {
        assert.equal(validate(c.program), null);
        const compiled = compile(c.program);
        const state = createState(compiled);
        c.steps.forEach((step, i) => {
            scan(compiled, state, step.in);
            const now = snapshot(compiled, state);
            for (const [tag, value] of Object.entries(step.out)) {
                assert.equal(now[tag], value, c.id + ' step ' + (i + 1) + ' tag ' + tag);
            }
        });
    });
}

for (const c of scenarios) {
    test('golden scenario: ' + c.id, () => {
        assert.equal(validate(c.program), null);
        assert.equal(validateScenario(c.program, c.scenario), null);
        const result = runScenario(c.program, c.scenario);
        for (const check of c.expect) {
            assert.equal(valueAt(result, check.t, check.tag), check.value, c.id + ' t=' + check.t + ' ' + check.tag);
        }
    });
}

test('scenario validation', () => {
    const program = cases.find((c) => c.id === 'start_stop').program;
    const ok = {events: [], duration: 100};
    assert.equal(validateScenario(program, ok), null);
    assert.equal(validateScenario(program, null), 'scenario');
    assert.equal(validateScenario(program, {events: [{t: -1, set: {START: 1}}], duration: 10}), 'scenario event 1');
    assert.equal(validateScenario(program, {events: [{t: 0, set: {MOTOR: 1}}], duration: 10}), 'scenario tag MOTOR');
    assert.equal(validateScenario(program, {events: [{t: 0, set: {NOPE: 1}}], duration: 10}), 'scenario tag NOPE');
    assert.equal(validateScenario(program, {events: [{t: 0, set: {START: 2}}], duration: 10}), 'scenario value START');
    assert.equal(validateScenario(program, {events: [], duration: 10 * 20000}), 'scenario duration');
    assert.equal(validateScenario(program, {events: [], duration: 10 * 19999}), null);
});

test('inputs cannot be written by coils and double coils are reported', () => {
    const program = cases.find((c) => c.id === 'double_coil_last_wins').program;
    assert.deepEqual(doubleCoils(program), ['Q']);
    assert.deepEqual(doubleCoils(cases.find((c) => c.id === 'latch_reset_dominant').program), []);
    const bad = JSON.parse(JSON.stringify(cases.find((c) => c.id === 'no_contact').program));
    bad.rungs[0].logic.series[1] = {coil: 'A'};
    assert.equal(validate(bad), 'rung 1: cannot write input A');
});

test('a run records the flow of power for the editor', () => {
    const program = cases.find((c) => c.id === 'start_stop').program;
    const compiled = compile(program);
    const state = createState(compiled);
    scan(compiled, state, {START: 1});
    assert.equal(state.rungPower[0], 1);
    assert.equal(state.flow.length, compiled.nodes);
    assert.equal(state.time, 10);
});
