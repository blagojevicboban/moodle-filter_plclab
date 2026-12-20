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
 * Closed-loop simulation of a plclab-v1 program coupled to a fixed-point process model.
 *
 * Mirrors qtype_plclab/classes/local/process.php so JavaScript and PHP produce identical traces.
 *
 * @module     filter_plclab/engine/process/closedloop-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {compile, createState, scan, snapshot} from '../scan-lazy';
import {createProcess} from './models-lazy';

export const MAX_SCANS = 20000;

const OPS = {
    eq: (a, b) => a === b,
    ne: (a, b) => a !== b,
    lt: (a, b) => a < b,
    le: (a, b) => a <= b,
    gt: (a, b) => a > b,
    ge: (a, b) => a >= b,
};

/**
 * Compare two integer values with a named operator (eq, ne, lt, le, gt, ge).
 *
 * @param {number} actual observed integer
 * @param {string} op operator name
 * @param {number} expected target integer
 * @returns {boolean}
 */
export function compareOp(actual, op, expected) {
    const fn = OPS[op];
    return fn ? fn(actual, expected) : false;
}

/**
 * Extract PLC output tag values (Q and QW) from the current scan state.
 *
 * @param {object} compiled compiled program
 * @param {object} state scan state
 * @returns {Object<string, number>}
 */
export function readOutputs(compiled, state) {
    const out = {};
    compiled.tags.forEach((tag, i) => {
        if (tag.addr.charAt(0) === 'Q') {
            out[tag.name] = state.values[i];
        }
    });
    return out;
}

/**
 * Run a valid program in closed loop with a process model and optional external input events.
 *
 * @param {object} program valid plclab-v1 program
 * @param {{process?: object, events?: object[], duration: number}} options closed-loop run options
 * @returns {{scanMs: number, states: Object<string, number>[]}} merged PLC + process state after each scan
 */
export function runClosedLoop(program, options) {
    const spec = options.process || program.process;
    const proc = createProcess(spec);
    const compiled = compile(program);
    const plcState = createState(compiled);
    const rawEvents = options.events || [];
    const events = rawEvents.map((event, order) => ({event, order}))
        .sort((a, b) => a.event.t - b.event.t || a.order - b.order)
        .map((entry) => entry.event);
    const scans = Math.min(Math.floor(options.duration / compiled.scanMs) + 1, MAX_SCANS);
    const states = [];
    const ext = {};
    let next = 0;

    for (let k = 0; k < scans; k++) {
        const time = k * compiled.scanMs;
        while (next < events.length && events[next].t <= time) {
            Object.assign(ext, events[next].set);
            next++;
        }
        const plcInputs = {...ext, ...proc.sensors()};
        scan(compiled, plcState, plcInputs);
        const procInputs = {...ext, ...readOutputs(compiled, plcState)};
        const pstate = proc.step(procInputs, compiled.scanMs);
        states.push({...snapshot(compiled, plcState), ...pstate});
    }
    return {scanMs: compiled.scanMs, states};
}

/**
 * Evaluate invariants and time-point expectations on a closed-loop run.
 *
 * @param {{scanMs: number, states: Object<string, number>[]}} result result of runClosedLoop()
 * @param {{invariants?: object[], expect?: object[]}} check check specification
 * @returns {{passed: boolean, detail: (object|null)}}
 */
export function checkClosedLoop(result, check) {
    for (const inv of check.invariants || []) {
        const op = inv.op || 'eq';
        const from = inv.from !== undefined ? Math.floor(inv.from / result.scanMs) : 0;
        const to = inv.to !== undefined ? Math.min(Math.floor(inv.to / result.scanMs), result.states.length - 1) :
            result.states.length - 1;
        for (let k = from; k <= to; k++) {
            const actual = result.states[k][inv.field];
            if (actual === undefined || !compareOp(actual, op, inv.value)) {
                return {
                    passed: false,
                    detail: {t: k * result.scanMs, tag: inv.field, expected: inv.value, actual},
                };
            }
        }
    }
    for (const exp of check.expect || []) {
        const op = exp.op || 'eq';
        const k = Math.floor(exp.t / result.scanMs);
        const row = result.states[k];
        const actual = row === undefined ? undefined : row[exp.field];
        if (actual === undefined || !compareOp(actual, op, exp.value)) {
            return {
                passed: false,
                detail: {t: exp.t, tag: exp.field, expected: exp.value, actual},
            };
        }
    }
    return {passed: true, detail: null};
}
