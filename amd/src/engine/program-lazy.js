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
 * A rung is a tree of "series" and "parallel" lists whose leaves are contacts (no, nc, p, n), coils (coil, ncoil, set,
 * reset) and function blocks (timers ton, tof, tp, tonoff, blink; counters ctu, ctd, cres). A function block keeps its
 * state in a named block of program.blocks; a contact may read the output of a block by its name.
 *
 * @module     filter_plclab/engine/program-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {validateProcess} from './process/models-lazy';
import {validateWiring} from './wiring-lazy';
import {validatePanel} from './panel-lazy';

export const SCHEMA = 'plclab-v1';

/** Leaf instructions known to the current phase of the plugin: kind -> role. */
export const LEAVES = {
    no: 'contact', nc: 'contact', p: 'contact', n: 'contact', coil: 'coil', ncoil: 'coil', set: 'coil', reset: 'coil',
    ton: 'timer', tof: 'timer', tp: 'timer', tonoff: 'timer', blink: 'timer', ctu: 'counter', ctd: 'counter', cres: 'counter',
    eq: 'compare', ne: 'compare', gt: 'compare', ge: 'compare', lt: 'compare', le: 'compare',
    add: 'math', sub: 'math', mul: 'math', div: 'math', mod: 'math', mov: 'move', scale: 'scale',
};

/** Operand slots of the word instructions (phase C) by role. The value of such a leaf is the list of its operands. */
export const WORD_SLOTS = {
    compare: ['a', 'b'],
    math: ['a', 'b', 'dest'],
    move: ['src', 'dest'],
    scale: ['src', 'dest', 'inlo', 'inhi', 'outlo', 'outhi'],
};

/**
 * Whether an instruction works on words (comparison, arithmetic, move, scale).
 *
 * @param {string} kind instruction
 * @returns {boolean}
 */
export const isWordKind = (kind) => Object.prototype.hasOwnProperty.call(WORD_SLOTS, LEAVES[kind]);

/** Range of an INT tag (16 bit, two's complement, results wrap around), of a literal and of the analogue input. */
export const INT_MIN = -32768;
export const INT_MAX = 32767;
export const LITERAL_MAX = 3600000;
export const ANALOG_MAX = 4095;

/** Block types: type -> role. */
export const BLOCK_TYPES = {
    TON: 'timer', TOF: 'timer', TP: 'timer', TONOFF: 'timer', BLINK: 'timer', CTU: 'counter', CTD: 'counter', CTUD: 'counter',
};

/** Which block types an instruction of a function block may use. */
export const BLOCK_OF = {
    ton: ['TON'], tof: ['TOF'], tp: ['TP'], tonoff: ['TONOFF'], blink: ['BLINK'], ctu: ['CTU', 'CTUD'], ctd: ['CTD', 'CTUD'],
    cres: ['CTU', 'CTD', 'CTUD'],
};

export const MAX_BLOCKS = 32;
export const MAX_TIME_MS = 3600000;
export const MAX_COUNT = 32767;

const ADDRESS = {BOOL: /^[IQM]\d+\.[0-7]$/, INT: /^(?:IW|QW|MW)\d+$/};

/**
 * Whether an address is a word address (IW, QW, MW).
 *
 * @param {string} addr address
 * @returns {boolean}
 */
export const isWordAddr = (addr) => addr.charAt(1) === 'W';

/**
 * Validate the tags of a program and return a map of tag name -> address, or a short problem string.
 *
 * @param {object[]} tags program.tags
 * @returns {(Map<string, string>|string)}
 */
function validateTags(tags) {
    const names = new Map();
    const addresses = new Set();
    for (const tag of tags) {
        if (!tag || typeof tag.name !== 'string' || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(tag.name)) {
            return 'tag name';
        }
        if (names.has(tag.name)) {
            return 'duplicate tag ' + tag.name;
        }
        if (!Object.prototype.hasOwnProperty.call(ADDRESS, tag.type) || typeof tag.addr !== 'string' ||
                !ADDRESS[tag.type].test(tag.addr)) {
            return 'tag ' + tag.name;
        }
        if (addresses.has(tag.addr)) {
            return 'duplicate address ' + tag.addr;
        }
        addresses.add(tag.addr);
        names.set(tag.name, tag.addr);
    }
    return names;
}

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
    const names = validateTags(program.tags);
    if (typeof names === 'string') {
        return names;
    }
    const blocks = validateBlocks(program.blocks, names);
    if (typeof blocks === 'string') {
        return blocks;
    }
    const constraints = validateConstraints(program.constraints);
    if (constraints !== null) {
        return constraints;
    }
    const processProblem = validateProcess(program.process);
    if (processProblem !== null) {
        return processProblem;
    }
    const wiringProblem = validateWiring(program.wiring);
    if (wiringProblem !== null) {
        return wiringProblem;
    }
    const panelProblem = validatePanel(program.panel, names, blocks);
    if (panelProblem !== null) {
        return panelProblem;
    }
    const used = new Set();
    for (let i = 0; i < program.rungs.length; i++) {
        const problem = validateNode(program.rungs[i] && program.rungs[i].logic, {names, blocks, used}, 0);
        if (problem !== null) {
            return 'rung ' + (i + 1) + ': ' + problem;
        }
    }
    return null;
}

/**
 * Validate one function block. A timer has a preset time pt in ms (BLINK and TONOFF also pt2), a counter a preset count.
 *
 * @param {*} block a block of program.blocks
 * @returns {(string|null)} short description of the problem
 */
function validateBlock(block) {
    if (!Object.prototype.hasOwnProperty.call(BLOCK_TYPES, block.type)) {
        return 'block ' + block.name;
    }
    const limit = BLOCK_TYPES[block.type] === 'timer' ? MAX_TIME_MS : MAX_COUNT;
    const minimum = block.type === 'BLINK' ? 1 : 0;
    if (!Number.isInteger(block.pt) || block.pt < minimum || block.pt > limit) {
        return 'block preset ' + block.name;
    }
    const second = block.type === 'TONOFF' || block.type === 'BLINK';
    if (second && (!Number.isInteger(block.pt2) || block.pt2 < minimum || block.pt2 > MAX_TIME_MS)) {
        return 'block preset ' + block.name;
    }
    return null;
}

/**
 * Validate the optional list of function blocks.
 *
 * @param {*} list program.blocks
 * @param {Map<string, string>} names tag names (a block may not reuse one)
 * @returns {(Map<string, object>|string)} the blocks by name, or a short description of the problem
 */
function validateBlocks(list, names) {
    const blocks = new Map();
    if (list === undefined) {
        return blocks;
    }
    if (!Array.isArray(list) || list.length > MAX_BLOCKS) {
        return 'blocks';
    }
    for (const block of list) {
        if (!block || typeof block.name !== 'string' || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(block.name)) {
            return 'block name';
        }
        if (names.has(block.name) || blocks.has(block.name)) {
            return 'duplicate tag ' + block.name;
        }
        const problem = validateBlock(block);
        if (problem !== null) {
            return problem;
        }
        blocks.set(block.name, block);
    }
    return blocks;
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
 * Validate a function block instruction: the block exists, has the right type and is not driven twice.
 *
 * @param {string} key instruction (ton, ctu, ...)
 * @param {*} name block name
 * @param {Map<string, object>} blocks the blocks by name
 * @param {Set<string>} used instructions seen so far (changed)
 * @returns {(string|null)}
 */
function validateBlockUse(key, name, blocks, used) {
    const block = blocks.get(name);
    if (!block) {
        return 'unknown block ' + name;
    }
    if (!BLOCK_OF[key].includes(block.type)) {
        return 'wrong block ' + name;
    }
    // A timer is driven by one instruction; a counter by at most one ctu, one ctd and one cres.
    const slot = LEAVES[key] === 'timer' ? 'timer' : key;
    if (used.has(slot + ':' + name)) {
        return 'block used twice ' + name;
    }
    used.add(slot + ':' + name);
    return null;
}

/**
 * Validate one node of a rung.
 *
 * @param {*} node series, parallel or leaf
 * @param {{names: Map<string, string>, blocks: Map<string, object>, used: Set<string>}} known tags with their addresses,
 *        blocks and the function block instructions seen so far
 * @param {number} depth nesting depth
 * @returns {(string|null)}
 */
function validateNode(node, known, depth) {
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
            const problem = validateNode(child, known, depth + 1);
            if (problem !== null) {
                return problem;
            }
        }
        return null;
    }
    if (!Object.prototype.hasOwnProperty.call(LEAVES, key)) {
        return 'unknown instruction ' + key;
    }
    if (isWordKind(key)) {
        return validateWords(key, node[key], known);
    }
    return validateLeaf(key, node[key], known);
}

/**
 * Validate the operands of a word instruction: a literal, an INT tag, or NAME.ET / NAME.CV of a block. The destination
 * must be an INT tag that is not an input word.
 *
 * @param {string} key instruction
 * @param {*} operands the operand list
 * @param {{names: Map<string, string>, blocks: Map<string, object>}} known what the program defines
 * @returns {(string|null)}
 */
function validateWords(key, operands, known) {
    const slots = WORD_SLOTS[LEAVES[key]];
    if (!Array.isArray(operands) || operands.length !== slots.length) {
        return 'operands ' + key;
    }
    for (let i = 0; i < slots.length; i++) {
        const op = operands[i];
        const dest = slots[i] === 'dest';
        if (Number.isInteger(op) && !dest && Math.abs(op) <= LITERAL_MAX) {
            continue;
        }
        if (typeof op !== 'string') {
            return 'operand ' + slots[i];
        }
        const addr = known.names.get(op);
        if (addr !== undefined && isWordAddr(addr) && !(dest && addr.charAt(0) === 'I')) {
            continue;
        }
        const field = /^(.+)\.(ET|CV)$/.exec(op);
        const block = field && !dest ? known.blocks.get(field[1]) : null;
        if (block && BLOCK_TYPES[block.type] === (field[2] === 'ET' ? 'timer' : 'counter')) {
            continue;
        }
        return (dest && addr !== undefined ? 'cannot write ' : 'unknown operand ') + op;
    }
    return null;
}

/**
 * Validate the operand of a leaf: a tag (a contact may also read a block), or a block for a function block instruction.
 *
 * @param {string} key instruction
 * @param {*} name tag or block name
 * @param {{names: Map<string, string>, blocks: Map<string, object>, used: Set<string>}} known what the program defines
 * @returns {(string|null)}
 */
function validateLeaf(key, name, known) {
    const {names, blocks, used} = known;
    const role = LEAVES[key];
    if (role === 'timer' || role === 'counter') {
        return validateBlockUse(key, name, blocks, used);
    }
    if (!names.has(name) && !(role === 'contact' && blocks.has(name))) {
        return 'unknown tag ' + name;
    }
    if (names.has(name) && isWordAddr(names.get(name))) {
        return 'not a bit tag ' + name;
    }
    if (role === 'coil' && names.get(name).charAt(0) === 'I') {
        return 'cannot write input ' + name;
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
    if (node.reset !== undefined) {
        return '(R ' + node.reset + ' )';
    }
    const kind = leafKind(node);
    return '[' + kind.toUpperCase() + ' ' + (Array.isArray(node[kind]) ? node[kind].join(', ') : node[kind]) + ']';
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
