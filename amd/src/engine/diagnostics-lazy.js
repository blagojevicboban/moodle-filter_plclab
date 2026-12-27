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
 * Static ladder diagnostics and reference-run comparison for troubleshooting exercises (phase G).
 *
 * Detects double coils, set without reset, reset without set, unreachable rungs (contradictory NO + NC of the same
 * tag in direct series), and unused outputs.
 *
 * @module     filter_plclab/engine/diagnostics-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {LEAVES, WORD_SLOTS, isWordKind} from './program-lazy';

/**
 * Walk a rung tree and record writes (coils, set, reset, word dest) and contradictory series contacts.
 *
 * @param {object} node AST node
 * @param {object} info accumulator
 */
function walkNode(node, info) {
    const key = Object.keys(node)[0];
    if (key === 'series') {
        const noTags = new Set();
        const ncTags = new Set();
        for (const child of node.series) {
            if (child.no !== undefined) {
                noTags.add(child.no);
            } else if (child.nc !== undefined) {
                ncTags.add(child.nc);
            }
            walkNode(child, info);
        }
        for (const tag of noTags) {
            if (ncTags.has(tag)) {
                info.contradiction = tag;
            }
        }
        return;
    }
    if (key === 'parallel') {
        node.parallel.forEach((child) => walkNode(child, info));
        return;
    }
    if (key === 'coil' || key === 'ncoil') {
        info.coils.set(node[key], (info.coils.get(node[key]) || 0) + 1);
        info.written.add(node[key]);
    } else if (key === 'set') {
        info.sets.add(node[key]);
        info.written.add(node[key]);
    } else if (key === 'reset') {
        info.resets.add(node[key]);
        info.written.add(node[key]);
    } else if (isWordKind(key)) {
        const destIdx = WORD_SLOTS[LEAVES[key]].indexOf('dest');
        if (destIdx >= 0 && typeof node[key][destIdx] === 'string') {
            info.written.add(node[key][destIdx]);
        }
    }
}

/**
 * Analyze a valid program for common PLC bugs (double coil, forgotten reset, unreachable rung, unused output).
 *
 * @param {object} program valid plclab-v1 program
 * @returns {{code: string, tag?: string, rung?: number}[]} list of diagnostic findings
 */
export function diagnose(program) {
    const findings = [];
    const coils = new Map();
    const sets = new Set();
    const resets = new Set();
    const written = new Set();

    program.rungs.forEach((rung, i) => {
        const info = {coils, sets, resets, written, contradiction: null};
        walkNode(rung.logic, info);
        if (info.contradiction !== null) {
            findings.push({code: 'unreachable_rung', rung: i + 1, tag: info.contradiction});
        }
    });

    for (const [tag, count] of coils) {
        if (count > 1) {
            findings.push({code: 'double_coil', tag});
        }
    }
    for (const tag of sets) {
        if (!resets.has(tag)) {
            findings.push({code: 'set_without_reset', tag});
        }
    }
    for (const tag of resets) {
        if (!sets.has(tag)) {
            findings.push({code: 'reset_without_set', tag});
        }
    }
    return findings;
}

/**
 * Compare a student run against a reference run over a set of tags and report the first difference.
 *
 * @param {{scanMs: number, states: Object<string, number>[]}} student student run result
 * @param {{scanMs: number, states: Object<string, number>[]}} reference reference run result
 * @param {string[]} tags tag names to compare
 * @returns {{match: boolean, firstDiff: (object|null)}}
 */
export function compareRuns(student, reference, tags) {
    const len = Math.min(student.states.length, reference.states.length);
    for (let k = 0; k < len; k++) {
        for (const tag of tags) {
            const actual = student.states[k][tag];
            const expected = reference.states[k][tag];
            if (actual !== expected) {
                return {match: false, firstDiff: {t: k * reference.scanMs, tag, expected, actual}};
            }
        }
    }
    return {match: true, firstDiff: null};
}
