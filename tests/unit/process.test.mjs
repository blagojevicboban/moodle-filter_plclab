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
 * Tests for the 7 fixed-point process models, closed-loop execution, presets p21..p27 and golden cases.
 *
 * @module     filter_plclab/tests/process.test
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {validate} from '../../amd/src/engine/program-lazy.js';
import {PROCESS_TYPES, validateProcess, createProcess} from '../../amd/src/engine/process/models-lazy.js';
import {runClosedLoop, checkClosedLoop} from '../../amd/src/engine/process/closedloop-lazy.js';
import {findPreset} from '../../amd/src/ui/presets-lazy.js';

const golden = JSON.parse(fs.readFileSync(new URL('../golden/process-cases.json', import.meta.url), 'utf8'));

test('all 7 process types are registered and validate cleanly', () => {
    assert.deepEqual(PROCESS_TYPES, ['tank', 'parking', 'traffic', 'packing', 'garage', 'heater', 'conveyor']);
    assert.equal(validateProcess(undefined), null);
    assert.equal(validateProcess({type: 'tank'}), null);
    assert.equal(validateProcess({type: 'tank', params: {level0: 5000}}), null);
    assert.equal(validateProcess({type: 'unknown'}), 'process type');
    assert.equal(validateProcess({type: 'tank', params: {nope: 1}}), 'process param nope');
    assert.equal(validateProcess({type: 'tank', params: {level0: 1.5}}), 'process param level0');
    assert.equal(validateProcess({type: 'tank', params: {level0: -1}}), 'process param level0');
});

test('createProcess step(inputs, dtMs) -> state works standalone and resets', () => {
    const tank = createProcess({type: 'tank', params: {level0: 1000, fillRate: 1000}});
    assert.equal(tank.sensors().LOW, 0);
    const s1 = tank.step({PUMP: 1}, 1000);
    assert.equal(s1.level, 2000);
    assert.equal(tank.sensors().LOW, 1);
    const s0 = tank.reset();
    assert.equal(s0.level, 1000);
});

test('p21_tank: fills to 80%, never overflows, restarts below 20%', () => {
    const program = findPreset('p21_tank').program;
    assert.equal(validate(program), null);
    const res = runClosedLoop(program, {duration: 10000});
    const check = checkClosedLoop(res, {
        invariants: [
            {field: 'overflow', op: 'eq', value: 0},
            {field: 'level', op: 'le', value: 8200},
        ],
        expect: [
            {t: 500, field: 'PUMP', op: 'eq', value: 1},
            {t: 6000, field: 'level', op: 'ge', value: 7900},
            {t: 6000, field: 'PUMP', op: 'eq', value: 0},
        ],
    });
    assert.equal(check.passed, true, JSON.stringify(check.detail));
});

test('p22_parking: counts 5 cars, lights FULL, opens gate only when free or exiting', () => {
    const program = findPreset('p22_parking').program;
    assert.equal(validate(program), null);
    const events = [];
    for (let i = 0; i < 5; i++) {
        events.push({t: i * 600, set: {CAR_IN: 1}});
        events.push({t: i * 600 + 100, set: {CAR_IN: 0}});
    }
    events.push({t: 3600, set: {CAR_OUT: 1}});
    events.push({t: 3700, set: {CAR_OUT: 0}});
    const res = runClosedLoop(program, {events, duration: 4200});
    const check = checkClosedLoop(res, {
        invariants: [{field: 'collision', op: 'eq', value: 0}],
        expect: [
            {t: 3000, field: 'cars', op: 'eq', value: 5},
            {t: 3000, field: 'FULL', op: 'eq', value: 1},
            {t: 3000, field: 'FREE', op: 'eq', value: 0},
            {t: 4000, field: 'cars', op: 'eq', value: 4},
            {t: 4000, field: 'FULL', op: 'eq', value: 0},
            {t: 4000, field: 'FREE', op: 'eq', value: 1},
        ],
    });
    assert.equal(check.passed, true, JSON.stringify(check.detail));
});

test('p23_traffic: pedestrian sequence runs yellow -> ped green -> car green with zero conflict', () => {
    const program = findPreset('p23_traffic').program;
    assert.equal(validate(program), null);
    const events = [{t: 200, set: {PED_BTN: 1}}, {t: 300, set: {PED_BTN: 0}}];
    const res = runClosedLoop(program, {events, duration: 5500});
    const check = checkClosedLoop(res, {
        invariants: [{field: 'conflict', op: 'eq', value: 0}],
        expect: [
            {t: 100, field: 'CAR_G', op: 'eq', value: 1},
            {t: 500, field: 'CAR_Y', op: 'eq', value: 1},
            {t: 2000, field: 'CAR_R', op: 'eq', value: 1},
            {t: 2000, field: 'PED_G', op: 'eq', value: 1},
            {t: 5200, field: 'CAR_G', op: 'eq', value: 1},
            {t: 5200, field: 'PED_R', op: 'eq', value: 1},
        ],
    });
    assert.equal(check.passed, true, JSON.stringify(check.detail));
});

test('p24_packing: packs 5 items and pushes a completed box with no jam', () => {
    const program = findPreset('p24_packing').program;
    assert.equal(validate(program), null);
    const events = [{t: 0, set: {START: 1}}, {t: 100, set: {START: 0}}];
    const res = runClosedLoop(program, {events, duration: 7000});
    const check = checkClosedLoop(res, {
        invariants: [{field: 'jam', op: 'eq', value: 0}],
        expect: [
            {t: 6500, field: 'boxesDone', op: 'ge', value: 1},
        ],
    });
    assert.equal(check.passed, true, JSON.stringify(check.detail));
});

test('p25_garage: opens, closes, reverses on photocell obstacle with zero fault', () => {
    const program = findPreset('p25_garage').program;
    assert.equal(validate(program), null);
    const events = [
        {t: 0, set: {OPEN_BTN: 1}}, {t: 100, set: {OPEN_BTN: 0}},
        {t: 2500, set: {CLOSE_BTN: 1}}, {t: 2600, set: {CLOSE_BTN: 0}},
        {t: 3200, set: {PHOTO: 1}}, {t: 3400, set: {PHOTO: 0}},
    ];
    const res = runClosedLoop(program, {events, duration: 5500});
    const check = checkClosedLoop(res, {
        invariants: [
            {field: 'fault', op: 'eq', value: 0},
            {field: 'interlockFault', op: 'eq', value: 0},
            {field: 'hitObstacle', op: 'eq', value: 0},
        ],
        expect: [
            {t: 2200, field: 'LS_OPEN', op: 'eq', value: 1},
            {t: 3300, field: 'OPEN_M', op: 'eq', value: 1},
            {t: 3300, field: 'CLOSE_M', op: 'eq', value: 0},
            {t: 5000, field: 'LS_OPEN', op: 'eq', value: 1},
        ],
    });
    assert.equal(check.passed, true, JSON.stringify(check.detail));
});

test('p26_heater: heats chamber to 60..70 C hysteresis band without overtemp', () => {
    const program = findPreset('p26_heater').program;
    assert.equal(validate(program), null);
    const res = runClosedLoop(program, {duration: 15000});
    const check = checkClosedLoop(res, {
        invariants: [
            {field: 'overtemp', op: 'eq', value: 0},
            {field: 'ALARM', op: 'eq', value: 0},
        ],
        expect: [
            {t: 1000, field: 'HEATER', op: 'eq', value: 1},
            {t: 11000, field: 'temp', op: 'ge', value: 6000},
            {t: 11000, field: 'temp', op: 'le', value: 7200},
        ],
    });
    assert.equal(check.passed, true, JSON.stringify(check.detail));
});

test('p27_conveyor: starts BELT2 then BELT1, transfers items, stops immediately on ESTOP', () => {
    const program = findPreset('p27_conveyor').program;
    assert.equal(validate(program), null);
    const events = [
        {t: 0, set: {START: 1}}, {t: 100, set: {START: 0}},
        {t: 3500, set: {ESTOP: 1}},
    ];
    const res = runClosedLoop(program, {events, duration: 4000});
    const check = checkClosedLoop(res, {
        invariants: [
            {field: 'dropped', op: 'eq', value: 0},
            {field: 'estopViolation', op: 'eq', value: 0},
        ],
        expect: [
            {t: 100, field: 'BELT2', op: 'eq', value: 1},
            {t: 100, field: 'BELT1', op: 'eq', value: 0},
            {t: 600, field: 'BELT1', op: 'eq', value: 1},
            {t: 3000, field: 'completed', op: 'ge', value: 1},
            {t: 3500, field: 'BELT1', op: 'eq', value: 0},
            {t: 3500, field: 'BELT2', op: 'eq', value: 0},
        ],
    });
    assert.equal(check.passed, true, JSON.stringify(check.detail));
});

for (const c of golden.cases) {
    test('golden process: ' + c.id, () => {
        assert.equal(validate(c.program), null);
        const res = runClosedLoop(c.program, {events: c.events || [], duration: c.duration});
        for (const exp of c.expect) {
            const row = res.states[Math.floor(exp.t / res.scanMs)];
            assert.equal(row[exp.field], exp.value, `${c.id} t=${exp.t} ${exp.field}`);
        }
    });
}
