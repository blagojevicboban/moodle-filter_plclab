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
 * Scenarios: a time script of input changes run over a program, and the states it produces.
 * A scenario is {events: [{t, set: {TAG: 0|1, WORD: 0..4095}}], duration}; see docs/SEMANTICS.md.
 *
 * @module     filter_plclab/engine/scenario-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {compile, createState, scan, snapshot} from './scan-lazy';
import {isWordAddr, ANALOG_MAX} from './program-lazy';

export const MAX_SCANS = 20000;

/**
 * Whether a value may be set on an input: 0 or 1 for a bit, an integer from 0 to 4095 for an analogue word.
 *
 * @param {string} addr address of the input tag
 * @param {*} value the value
 * @returns {boolean}
 */
function valueFits(addr, value) {
    if (isWordAddr(addr)) {
        return Number.isInteger(value) && value >= 0 && value <= ANALOG_MAX;
    }
    return value === 0 || value === 1;
}

/**
 * Validate a scenario for a program. Returns null when valid, otherwise a short English description.
 *
 * @param {object} program a valid program
 * @param {*} scenario the scenario
 * @returns {(string|null)}
 */
export function validateScenario(program, scenario) {
    if (!scenario || typeof scenario !== 'object' || !Array.isArray(scenario.events)) {
        return 'scenario';
    }
    const inputs = new Map(program.tags.filter((tag) => tag.addr.charAt(0) === 'I').map((tag) => [tag.name, tag.addr]));
    for (let i = 0; i < scenario.events.length; i++) {
        const event = scenario.events[i];
        if (!event || !Number.isInteger(event.t) || event.t < 0 || !event.set || typeof event.set !== 'object' ||
                Array.isArray(event.set)) {
            return 'scenario event ' + (i + 1);
        }
        for (const name of Object.keys(event.set)) {
            if (!inputs.has(name)) {
                return 'scenario tag ' + name;
            }
            if (!valueFits(inputs.get(name), event.set[name])) {
                return 'scenario value ' + name;
            }
        }
    }
    const scanMs = compile(program).scanMs;
    if (!Number.isInteger(scenario.duration) || scenario.duration < 0 || Math.floor(scenario.duration / scanMs) + 1 > MAX_SCANS) {
        return 'scenario duration';
    }
    return null;
}

/**
 * Run a program over a scenario.
 *
 * @param {object} program a valid program
 * @param {object} scenario a valid scenario
 * @returns {{scanMs: number, states: Object<string, number>[]}} the state of every tag after each scan; the scan
 *          with index k started at time k * scanMs
 */
export function runScenario(program, scenario) {
    const compiled = compile(program);
    const state = createState(compiled);
    const events = scenario.events.map((event, order) => ({event, order}))
        .sort((a, b) => a.event.t - b.event.t || a.order - b.order).map((entry) => entry.event);
    const scans = Math.floor(scenario.duration / compiled.scanMs) + 1;
    const states = [];
    let next = 0;
    for (let k = 0; k < scans; k++) {
        const time = k * compiled.scanMs;
        const inputs = {};
        while (next < events.length && events[next].t <= time) {
            Object.assign(inputs, events[next].set);
            next++;
        }
        scan(compiled, state, inputs);
        states.push(snapshot(compiled, state));
    }
    return {scanMs: compiled.scanMs, states};
}

/**
 * The value of a tag after the scan that starts at time t (t is rounded down to a multiple of the scan time).
 * Returns undefined when t is past the end of the run or the tag does not exist.
 *
 * @param {{scanMs: number, states: object[]}} result result of runScenario
 * @param {number} t time in ms
 * @param {string} tag tag name
 * @returns {(number|undefined)}
 */
export function valueAt(result, t, tag) {
    const state = result.states[Math.floor(t / result.scanMs)];
    return state === undefined ? undefined : state[tag];
}
