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
 * The PLCLab program model (plclab-v1): validation and a text rendering of a rung.
 *
 * A rung is a tree of "series" and "parallel" lists whose leaves are contacts (no, nc, p, n) and coils (coil, ncoil, set,
 * reset).
 *
 * @module     filter_plclab/engine/program
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

export const SCHEMA = 'plclab-v1';

/** Leaf instructions known to the current phase of the plugin: kind -> role. */
export const LEAVES = {
    no: 'contact', nc: 'contact', p: 'contact', n: 'contact', coil: 'coil', ncoil: 'coil', set: 'coil', reset: 'coil',
};

const TAG_TYPES = ['BOOL'];
const ADDRESS = /^[IQM]\d+\.[0-7]$/;

/**
 * Validate a program. Returns null when it is valid, otherwise a short English description of the first problem.
 *
 * @param {*} program parsed JSON
 * @returns {(string|null)}
 */
export function validate(program) {
    if (!program || typeof program !== 'object' || program.schema !== SCHEMA) {
        return 'schema';
    }
    if (!Array.isArray(program.tags) || !Array.isArray(program.rungs)) {
        return 'structure';
    }
    const names = new Map();
    const addresses = new Set();
    for (const tag of program.tags) {
        if (!tag || typeof tag.name !== 'string' || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(tag.name)) {
            return 'tag name';
        }
        if (names.has(tag.name)) {
            return 'duplicate tag ' + tag.name;
        }
        if (!TAG_TYPES.includes(tag.type) || typeof tag.addr !== 'string' || !ADDRESS.test(tag.addr)) {
            return 'tag ' + tag.name;
        }
        if (addresses.has(tag.addr)) {
            return 'duplicate address ' + tag.addr;
        }
        addresses.add(tag.addr);
        names.set(tag.name, tag.addr);
    }
    const constraints = validateConstraints(program.constraints);
    if (constraints !== null) {
        return constraints;
    }
    for (let i = 0; i < program.rungs.length; i++) {
        const problem = validateNode(program.rungs[i] && program.rungs[i].logic, names, 0);
        if (problem !== null) {
            return 'rung ' + (i + 1) + ': ' + problem;
        }
    }
    return null;
}

/**
 * Validate the optional constraints of a program.
 *
 * @param {*} constraints program.constraints
 * @returns {(string|null)}
 */
function validateConstraints(constraints) {
    if (constraints === undefined) {
        return null;
    }
    if (!constraints || typeof constraints !== 'object' || Array.isArray(constraints)) {
        return 'constraints';
    }
    const allowed = constraints.allowed;
    if (allowed !== undefined && (!Array.isArray(allowed) ||
            !allowed.every((kind) => Object.prototype.hasOwnProperty.call(LEAVES, kind)))) {
        return 'constraints allowed';
    }
    if (constraints.maxRungs !== undefined && !(Number.isInteger(constraints.maxRungs) && constraints.maxRungs >= 0)) {
        return 'constraints maxRungs';
    }
    const locked = constraints.locked;
    if (locked !== undefined && (!Array.isArray(locked) || !locked.every((i) => Number.isInteger(i) && i >= 0))) {
        return 'constraints locked';
    }
    return null;
}

/**
 * Validate one node of a rung.
 *
 * @param {*} node series, parallel or leaf
 * @param {Map<string, string>} names known tag names with their addresses
 * @param {number} depth nesting depth
 * @returns {(string|null)}
 */
function validateNode(node, names, depth) {
    if (!node || typeof node !== 'object' || depth > 8) {
        return 'node';
    }
    const keys = Object.keys(node);
    if (keys.length !== 1) {
        return 'node';
    }
    const key = keys[0];
    if (key === 'series' || key === 'parallel') {
        if (!Array.isArray(node[key]) || (node[key].length === 0 && !(depth === 0 && key === 'series'))) {
            return key;
        }
        for (const child of node[key]) {
            const problem = validateNode(child, names, depth + 1);
            if (problem !== null) {
                return problem;
            }
        }
        return null;
    }
    if (!Object.prototype.hasOwnProperty.call(LEAVES, key)) {
        return 'unknown instruction ' + key;
    }
    if (!names.has(node[key])) {
        return 'unknown tag ' + node[key];
    }
    if (LEAVES[key] === 'coil' && names.get(node[key]).charAt(0) === 'I') {
        return 'cannot write input ' + node[key];
    }
    return null;
}

/**
 * One node as an ASCII ladder fragment, for example [ START ] or [/ STOP ] or ( MOTOR ).
 *
 * @param {object} node series, parallel or leaf
 * @returns {string}
 */
export function nodeText(node) {
    if (node.series) {
        return node.series.map(nodeText).join('--');
    }
    if (node.parallel) {
        return '{' + node.parallel.map(nodeText).join(' | ') + '}';
    }
    if (node.no !== undefined) {
        return '[ ' + node.no + ' ]';
    }
    if (node.nc !== undefined) {
        return '[/ ' + node.nc + ' ]';
    }
    if (node.p !== undefined) {
        return '[P ' + node.p + ' ]';
    }
    if (node.n !== undefined) {
        return '[N ' + node.n + ' ]';
    }
    if (node.coil !== undefined) {
        return '( ' + node.coil + ' )';
    }
    if (node.ncoil !== undefined) {
        return '(/ ' + node.ncoil + ' )';
    }
    if (node.set !== undefined) {
        return '(S ' + node.set + ' )';
    }
    return '(R ' + node.reset + ' )';
}

/**
 * One rung as a line of text with the power rails: |--[ A ]--( B )--|.
 *
 * @param {object} rung program.rungs[i]
 * @returns {string}
 */
export function rungText(rung) {
    return '|--' + nodeText(rung.logic) + '--|';
}

/**
 * The kind of a leaf node ("no", "coil", ...), or null for series and parallel.
 *
 * @param {object} node a node
 * @returns {(string|null)}
 */
export function leafKind(node) {
    const key = Object.keys(node)[0];
    return Object.prototype.hasOwnProperty.call(LEAVES, key) ? key : null;
}

/**
 * Warnings about a valid program that still has a doubtful part: a tag written by two coils (set and reset of one
 * tag are the normal latch and do not count). Returns tag names, each once.
 *
 * @param {object} program a valid program
 * @returns {string[]} names of the tags with a double coil
 */
export function doubleCoils(program) {
    const count = new Map();
    const walk = (node) => {
        const key = Object.keys(node)[0];
        if (key === 'series' || key === 'parallel') {
            node[key].forEach(walk);
        } else if (key === 'coil' || key === 'ncoil') {
            count.set(node[key], (count.get(node[key]) || 0) + 1);
        }
    };
    program.rungs.forEach((rung) => walk(rung.logic));
    return [...count].filter(([, n]) => n > 1).map(([name]) => name);
}
