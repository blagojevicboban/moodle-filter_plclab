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
 * The word and analogue exercises (phase C) behave as their titles say, over a time script.
 *
 * @module     filter_plclab/tests/presets_words.test
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {findPreset} from '../../amd/src/ui/presets-lazy.js';
import {validate} from '../../amd/src/engine/program-lazy.js';
import {validateScenario, runScenario, valueAt} from '../../amd/src/engine/scenario-lazy.js';

const run = (id, events, duration) => {
    const program = findPreset(id).program;
    const scenario = {events, duration};
    assert.equal(validate(program), null, id);
    assert.equal(validateScenario(program, scenario), null, id);
    return runScenario(program, scenario);
};
const set = (t, values) => ({t, set: values});
const press = (tag, from, to) => [set(from, {[tag]: 1}), set(to, {[tag]: 0})];

test('p16: the pump runs only above 2457 (60 percent of 4095)', () => {
    const result = run('p16_threshold', [set(0, {LEVEL: 2457}), set(100, {LEVEL: 2458})], 200);
    assert.equal(valueAt(result, 0, 'PUMP'), 0);
    assert.equal(valueAt(result, 100, 'PUMP'), 1);
});

test('p17: every press adds 5, the lamp lights at 20 and CLEAR sets the total to 0', () => {
    const events = [];
    for (let i = 1; i <= 4; i++) {
        events.push(...press('ADD5', i * 100, i * 100 + 20));
    }
    events.push(...press('CLEAR', 600, 650));
    const result = run('p17_counting_by_five', events, 800);
    assert.equal(valueAt(result, 300, 'TOTAL'), 15);
    assert.equal(valueAt(result, 300, 'BIG'), 0);
    assert.equal(valueAt(result, 400, 'TOTAL'), 20);
    assert.equal(valueAt(result, 400, 'BIG'), 1);
    assert.equal(valueAt(result, 600, 'TOTAL'), 0);
    assert.equal(valueAt(result, 600, 'BIG'), 0);
});

test('p18: the sensor is scaled to percent, copied to the gauge, and HIGH lights from 80 percent', () => {
    const result = run('p18_scale_percent', [set(0, {SENSOR: 4095}), set(100, {SENSOR: 2048}), set(200, {SENSOR: 3500})], 300);
    assert.deepEqual([0, 100, 200].map((t) => valueAt(result, t, 'PERCENT')), [100, 50, 85]);
    assert.deepEqual([0, 100, 200].map((t) => valueAt(result, t, 'GAUGE')), [100, 50, 85]);
    assert.deepEqual([0, 100, 200].map((t) => valueAt(result, t, 'HIGH')), [1, 0, 1]);
});

test('p19: the pump starts below 820, stops above 3276 and keeps its state in between', () => {
    const events = [set(0, {LEVEL: 500}), set(100, {LEVEL: 2000}), set(200, {LEVEL: 3300}), set(300, {LEVEL: 2000}),
        set(400, {LEVEL: 800})];
    const result = run('p19_level_hysteresis', events, 500);
    assert.deepEqual([0, 100, 200, 300, 400].map((t) => valueAt(result, t, 'PUMP')), [1, 1, 0, 0, 1]);
});

test('p20: the horn stops on the first acknowledge, the alarm clears on a second one when the temperature is back', () => {
    const events = [set(0, {TEMP: 1000}), set(100, {TEMP: 3100}), ...press('ACK', 200, 300), set(400, {TEMP: 2000}),
        ...press('ACK', 500, 600)];
    const result = run('p20_alarm_acknowledge', events, 700);
    const at = (t) => ['ALARM', 'LAMP', 'HORN'].map((tag) => valueAt(result, t, tag));
    assert.deepEqual(at(50), [0, 0, 0]);
    assert.deepEqual(at(150), [1, 1, 1]);
    assert.deepEqual(at(250), [1, 1, 0]);
    assert.deepEqual(at(450), [1, 1, 0]);
    assert.deepEqual(at(550), [0, 0, 0]);
});
