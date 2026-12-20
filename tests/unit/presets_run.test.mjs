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
 * The timer and counter exercises (phase B) behave as their titles say, over a time script.
 *
 * @module     filter_plclab/tests/presets_run.test
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {findPreset} from '../../amd/src/ui/presets-lazy.js';
import {validateScenario, runScenario, valueAt} from '../../amd/src/engine/scenario-lazy.js';

const run = (id, events, duration) => {
    const program = findPreset(id).program;
    const scenario = {events, duration};
    assert.equal(validateScenario(program, scenario), null, id);
    return runScenario(program, scenario);
};
const press = (tag, from, to) => [{t: from, set: {[tag]: 1}}, {t: to, set: {[tag]: 0}}];

test('p09: the motor starts 3 seconds after the button and stops with STOP', () => {
    const result = run('p09_on_delay', [...press('START', 100, 200), {t: 6000, set: {STOP: 1}}], 7000);
    assert.equal(valueAt(result, 3090, 'MOTOR'), 0);
    assert.equal(valueAt(result, 3100, 'MOTOR'), 1);
    assert.equal(valueAt(result, 5900, 'MOTOR'), 1);
    assert.equal(valueAt(result, 6000, 'MOTOR'), 0);
});

test('p10: the light stays on 5 seconds after the button is released', () => {
    const result = run('p10_off_delay', press('BUTTON', 100, 300), 6000);
    assert.equal(valueAt(result, 250, 'LIGHT'), 1);
    assert.equal(valueAt(result, 5290, 'LIGHT'), 1);
    assert.equal(valueAt(result, 5300, 'LIGHT'), 0);
});

test('p11: a short sensor pulse is filtered, a long one holds the signal for 2 seconds', () => {
    const short = run('p11_both_delays', press('SENSOR', 0, 400), 4000);
    assert.equal(valueAt(short, 3000, 'SIGNAL'), 0);
    const long = run('p11_both_delays', press('SENSOR', 0, 1000), 4000);
    assert.equal(valueAt(long, 490, 'SIGNAL'), 0);
    assert.equal(valueAt(long, 500, 'SIGNAL'), 1);
    assert.equal(valueAt(long, 2990, 'SIGNAL'), 1);
    assert.equal(valueAt(long, 3000, 'SIGNAL'), 0);
});

test('p12: the lamp blinks 500 ms on, 500 ms off while enabled', () => {
    const result = run('p12_flasher', [{t: 0, set: {ENABLE: 1}}, {t: 2400, set: {ENABLE: 0}}], 3000);
    assert.deepEqual([0, 490, 500, 990, 1000, 1490, 1500].map((t) => valueAt(result, t, 'LAMP')), [1, 1, 0, 0, 1, 1, 0]);
    assert.equal(valueAt(result, 2500, 'LAMP'), 0);
});

test('p13: the car park is full after 3 cars and free again after one leaves', () => {
    const events = [...press('ENTER', 100, 150), ...press('ENTER', 200, 250), ...press('ENTER', 300, 350), ...press('LEAVE', 500, 550)];
    const result = run('p13_up_down_counter', events, 800);
    assert.equal(valueAt(result, 250, 'FULL'), 0);
    assert.equal(valueAt(result, 300, 'FULL'), 1);
    assert.equal(valueAt(result, 500, 'C1.CV'), 2);
    assert.equal(valueAt(result, 500, 'FULL'), 0);
});

test('p14: the valve opens for 2 seconds whatever the button does', () => {
    const result = run('p14_pulse', [...press('BUTTON', 100, 200), ...press('BUTTON', 500, 600)], 4000);
    assert.equal(valueAt(result, 100, 'VALVE'), 1);
    assert.equal(valueAt(result, 2090, 'VALVE'), 1);
    assert.equal(valueAt(result, 2100, 'VALVE'), 0);
});

test('p15: the conveyor stops after 5 items and RESET starts it again', () => {
    const events = [];
    for (let i = 0; i < 5; i++) {
        events.push(...press('SENSOR', 100 + i * 100, 150 + i * 100));
    }
    events.push(...press('RESET', 1000, 1100));
    const result = run('p15_batch', events, 1500);
    assert.equal(valueAt(result, 400, 'CONVEYOR'), 1);
    assert.equal(valueAt(result, 500, 'C1.CV'), 5);
    assert.equal(valueAt(result, 600, 'CONVEYOR'), 0);
    assert.equal(valueAt(result, 1100, 'CONVEYOR'), 1);
});
