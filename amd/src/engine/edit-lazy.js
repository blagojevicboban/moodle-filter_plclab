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
 * Pure editing operations on a plclab-v1 program. Every function returns a new program and never changes its
 * argument. A position in a rung is a path: the list of child indexes from the root series of the rung down to a node.
 *
 * @module     filter_plclab/engine/edit-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {LEAVES, BLOCK_TYPES, BLOCK_OF, MAX_BLOCKS, WORD_SLOTS, validate, isWordAddr} from './program-lazy';

const AREAS = ['I', 'Q', 'M', 'IW', 'QW', 'MW'];
const MAX_WORDS = 32;
/** The default second operand by role: compare with 0, add 1. */
const LITERALS = {compare: 0, math: 1};

/**
 * Deep copy of a JSON-like value.
 *
 * @param {*} value value
 * @returns {*}
 */
const clone = (value) => JSON.parse(JSON.stringify(value));

/**
 * A copy of a program that is ready for editing: every rung has a series as its root.
 *
 * @param {object} program a valid program
 * @returns {object}
 */
export function prepare(program) {
    const next = clone(program);
    next.rungs.forEach((rung) => {
        withRoot(rung);
        rung.logic = normalise(rung.logic, true);
    });
    return next;
}

/**
 * Whether a node is a series or a parallel list.
 *
 * @param {object} node a node
 * @returns {boolean}
 */
const isList = (node) => Boolean(node.series || node.parallel);

/**
 * The key of a list node.
 *
 * @param {object} node series or parallel
 * @returns {string}
 */
const listKey = (node) => (node.series ? 'series' : 'parallel');

/**
 * Flatten nested lists of the same kind and unwrap lists with one child, keeping the leaf objects themselves.
 *
 * @param {object} node a node
 * @param {boolean} isRoot the root series of a rung is never unwrapped
 * @returns {object}
 */
function normalise(node, isRoot) {
    if (!isList(node)) {
        return node;
    }
    const key = listKey(node);
    const children = [];
    node[key].forEach((child) => {
        const flat = normalise(child, false);
        if (isList(flat) && listKey(flat) === key) {
            children.push(...flat[key]);
        } else {
            children.push(flat);
        }
    });
    if (!isRoot && children.length === 1) {
        return children[0];
    }
    return {[key]: children};
}

/**
 * A rung whose root is a series (a rung with just one contact or coil is wrapped).
 *
 * @param {object} rung program.rungs[i]
 * @returns {object} the same rung with a series root
 */
function withRoot(rung) {
    if (!rung.logic.series) {
        rung.logic = {series: [rung.logic]};
    }
    return rung;
}

/**
 * The node at a path.
 *
 * @param {object} logic root of a rung
 * @param {number[]} path child indexes
 * @returns {(object|null)}
 */
export function nodeAt(logic, path) {
    let node = logic;
    for (const i of path) {
        if (!isList(node) || !node[listKey(node)][i]) {
            return null;
        }
        node = node[listKey(node)][i];
    }
    return node;
}

/**
 * Paths of all leaves of a rung in reading order (left to right, top to bottom inside a branch).
 *
 * @param {object} logic root of a rung
 * @returns {number[][]}
 */
export function leafPaths(logic) {
    const out = [];
    const walk = (node, path) => {
        if (isList(node)) {
            node[listKey(node)].forEach((child, i) => walk(child, path.concat(i)));
        } else {
            out.push(path);
        }
    };
    walk(logic, []);
    return out;
}

/**
 * The path of a node object inside a tree, or null.
 *
 * @param {object} root root node
 * @param {object} target node object to find
 * @returns {(number[]|null)}
 */
function pathOf(root, target) {
    if (root === target) {
        return [];
    }
    if (!isList(root)) {
        return null;
    }
    const children = root[listKey(root)];
    for (let i = 0; i < children.length; i++) {
        const sub = pathOf(children[i], target);
        if (sub !== null) {
            return [i].concat(sub);
        }
    }
    return null;
}

/**
 * Where a node lives: its parent list, its index there and the path of the parent.
 *
 * @param {object} logic root of a rung
 * @param {number[]} path path of the node (not empty)
 * @returns {{parent: object, index: number, parentPath: number[]}}
 */
function locate(logic, path) {
    const parentPath = path.slice(0, -1);
    return {parent: nodeAt(logic, parentPath), index: path[path.length - 1], parentPath};
}

/**
 * Apply a change to a copy of a rung and normalise it.
 *
 * @param {object} program program
 * @param {number} r rung index
 * @param {function(object): object} change gets the root series of the copy, returns the node object to select or null
 * @returns {{program: object, path: (number[]|null)}} new program and the path of the selected node
 */
function editRung(program, r, change) {
    const next = clone(program);
    const rung = withRoot(next.rungs[r]);
    const picked = change(rung.logic);
    rung.logic = normalise(rung.logic, true);
    return {program: next, path: picked ? pathOf(rung.logic, picked) : null};
}

/**
 * A leaf object: kind is a key of LEAVES, tag a tag name.
 *
 * @param {string} kind instruction
 * @param {string} tag tag name
 * @returns {object}
 */
export function makeLeaf(kind, tag) {
    return {[kind]: tag};
}

/**
 * Insert a leaf after the node at a path, in series. With a null path the leaf goes to the end of the rung.
 * Inside a branch the node and the new leaf become a series of the branch.
 *
 * @param {object} program program
 * @param {number} r rung index
 * @param {(number[]|null)} path where, or null for the end of the rung
 * @param {object} leaf the new leaf
 * @returns {{program: object, path: (number[]|null)}}
 */
export function insertAfter(program, r, path, leaf) {
    return editRung(program, r, (logic) => {
        const fresh = clone(leaf);
        if (path === null || path.length === 0) {
            logic.series.push(fresh);
            return fresh;
        }
        const {parent, index} = locate(logic, path);
        if (parent.series) {
            parent.series.splice(index + 1, 0, fresh);
        } else {
            parent.parallel[index] = {series: [parent.parallel[index], fresh]};
        }
        return fresh;
    });
}

/**
 * Insert a leaf in parallel with the node at a path (a new branch below it).
 *
 * @param {object} program program
 * @param {number} r rung index
 * @param {(number[]|null)} path the node to branch around; null or [] takes the whole rung
 * @param {object} leaf the new leaf
 * @returns {{program: object, path: (number[]|null)}}
 */
export function insertBranch(program, r, path, leaf) {
    return editRung(program, r, (logic) => {
        const fresh = clone(leaf);
        if (path === null || path.length === 0) {
            const old = logic.series;
            logic.series = old.length === 0 ? [fresh] : [{parallel: [{series: old}, fresh]}];
            return fresh;
        }
        const {parent, index} = locate(logic, path);
        if (parent.parallel) {
            parent.parallel.splice(index + 1, 0, fresh);
        } else {
            parent.series[index] = {parallel: [parent.series[index], fresh]};
        }
        return fresh;
    });
}

/**
 * Change the kind or the tag of the leaf at a path.
 *
 * @param {object} program program
 * @param {number} r rung index
 * @param {number[]} path the leaf
 * @param {object} leaf the replacement leaf
 * @returns {{program: object, path: (number[]|null)}}
 */
export function replaceLeaf(program, r, path, leaf) {
    return editRung(program, r, (logic) => {
        const fresh = clone(leaf);
        const {parent, index} = locate(logic, path);
        parent[listKey(parent)][index] = fresh;
        return fresh;
    });
}

/**
 * Remove the leaf at a path. The selection moves to the leaf before it (or after it, when it was the first).
 *
 * @param {object} program program
 * @param {number} r rung index
 * @param {number[]} path the leaf
 * @returns {{program: object, path: (number[]|null)}} path null when the rung is now empty
 */
export function removeLeaf(program, r, path) {
    return editRung(program, r, (logic) => {
        const order = leafPaths(logic).map((p) => nodeAt(logic, p));
        const here = order.indexOf(nodeAt(logic, path));
        const {parent, index} = locate(logic, path);
        parent[listKey(parent)].splice(index, 1);
        // A list that became empty is removed from its parent, upwards.
        let current = path.slice(0, -1);
        while (current.length > 0 && nodeAt(logic, current)[listKey(nodeAt(logic, current))].length === 0) {
            const up = locate(logic, current);
            up.parent[listKey(up.parent)].splice(up.index, 1);
            current = up.parentPath;
        }
        const rest = order.filter((_, i) => i !== here);
        return rest.length === 0 ? null : rest[Math.max(0, here - 1)];
    });
}

/**
 * A program with an empty rung added at a position.
 *
 * @param {object} program program
 * @param {number} at index to insert at (the end when larger than the number of rungs)
 * @returns {object}
 */
export function addRung(program, at) {
    const next = clone(program);
    next.rungs.splice(Math.min(at, next.rungs.length), 0, {logic: {series: []}});
    return next;
}

/**
 * A program without one rung.
 *
 * @param {object} program program
 * @param {number} r rung index
 * @returns {object}
 */
export function removeRung(program, r) {
    const next = clone(program);
    next.rungs.splice(r, 1);
    return next;
}

/**
 * A program with a rung moved up (delta -1) or down (delta 1).
 *
 * @param {object} program program
 * @param {number} r rung index
 * @param {number} delta -1 or 1
 * @returns {object} the same program when the move is not possible
 */
export function moveRung(program, r, delta) {
    const to = r + delta;
    if (to < 0 || to >= program.rungs.length) {
        return program;
    }
    const next = clone(program);
    [next.rungs[r], next.rungs[to]] = [next.rungs[to], next.rungs[r]];
    return next;
}

/**
 * Names of the tags a program uses in its rungs.
 *
 * @param {object} program program
 * @returns {Set<string>}
 */
export function usedTags(program) {
    const used = new Set();
    const walk = (node) => {
        if (isList(node)) {
            node[listKey(node)].forEach(walk);
        } else if (Array.isArray(Object.values(node)[0])) {
            Object.values(node)[0].forEach((op) => {
                // NAME.ET and NAME.CV use the block NAME.
                used.add(typeof op === 'string' ? op.replace(/\.(ET|CV)$/, '') : op);
            });
        } else {
            used.add(Object.values(node)[0]);
        }
    };
    program.rungs.forEach((rung) => walk(rung.logic));
    return used;
}

/**
 * The first free address of an area, for example I0.3.
 *
 * @param {object} program program
 * @param {string} area I, Q, M (bits) or IW, QW, MW (words)
 * @returns {(string|null)} null when the area is full (64 bytes, 32 words)
 */
export function nextAddress(program, area) {
    const taken = new Set(program.tags.map((tag) => tag.addr));
    if (area.length === 2) {
        for (let i = 0; i < MAX_WORDS; i++) {
            if (!taken.has(area + i)) {
                return area + i;
            }
        }
        return null;
    }
    for (let i = 0; i < 64 * 8; i++) {
        const addr = area + Math.floor(i / 8) + '.' + (i % 8);
        if (!taken.has(addr)) {
            return addr;
        }
    }
    return null;
}

/**
 * Add a tag (BOOL, or INT in a word area) with the first free address.
 *
 * @param {object} program program
 * @param {string} name tag name
 * @param {string} area I, Q, M, IW, QW or MW
 * @returns {(object|null)} the new program, or null when the name is not valid or taken, or the area is full
 */
export function addTag(program, name, area) {
    if (!AREAS.includes(area) || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(name) || program.tags.some((tag) => tag.name === name)) {
        return null;
    }
    const addr = nextAddress(program, area);
    if (addr === null) {
        return null;
    }
    const next = clone(program);
    next.tags.push({name, addr, type: area.length === 2 ? 'INT' : 'BOOL'});
    return next;
}

/**
 * Remove a tag that no rung uses.
 *
 * @param {object} program program
 * @param {string} name tag name
 * @returns {(object|null)} the new program, or null when the tag is used
 */
export function removeTag(program, name) {
    if (usedTags(program).has(name)) {
        return null;
    }
    const next = clone(program);
    next.tags = next.tags.filter((tag) => tag.name !== name);
    return next;
}

/** Preset values of a new block, by type: pt (ms for a timer, a count for a counter) and pt2 where the type has one. */
const DEFAULT_PRESETS = {
    TON: {pt: 1000}, TOF: {pt: 1000}, TP: {pt: 1000}, TONOFF: {pt: 1000, pt2: 1000}, BLINK: {pt: 500, pt2: 500},
    CTU: {pt: 5}, CTD: {pt: 5}, CTUD: {pt: 5},
};

/**
 * The first free name for a new block: T1, T2, ... for timers and C1, C2, ... for counters.
 *
 * @param {object} program program
 * @param {string} type block type
 * @returns {string}
 */
export function nextBlockName(program, type) {
    const prefix = BLOCK_TYPES[type] === 'timer' ? 'T' : 'C';
    const taken = new Set([...program.tags.map((tag) => tag.name), ...(program.blocks || []).map((block) => block.name)]);
    let i = 1;
    while (taken.has(prefix + i)) {
        i++;
    }
    return prefix + i;
}

/**
 * Whether an instruction of a kind already drives a block (a timer by one instruction, a counter by one per kind).
 *
 * @param {object} program program
 * @param {string} kind instruction (ton, ctu, ...)
 * @param {string} name block name
 * @returns {boolean}
 */
export function drivesBlock(program, kind, name) {
    const timer = LEAVES[kind] === 'timer';
    let found = false;
    const walk = (node) => {
        if (isList(node)) {
            node[listKey(node)].forEach(walk);
            return;
        }
        const key = Object.keys(node)[0];
        if (node[key] === name && (timer ? LEAVES[key] === 'timer' : key === kind)) {
            found = true;
        }
    };
    program.rungs.forEach((rung) => walk(rung.logic));
    return found;
}

/**
 * Choose the block for a new function block instruction: the named block when its type fits and it is not driven by
 * the same kind of instruction yet, otherwise the first such block, otherwise a new block with default presets.
 *
 * @param {object} program program
 * @param {string} kind instruction (ton, ctu, ...)
 * @param {string} preferred name of the block the user chose (may be a tag name or empty)
 * @returns {(object|null)} {program, name}, or null when there are too many blocks
 */
export function blockFor(program, kind, preferred) {
    const free = (block) => BLOCK_OF[kind].includes(block.type) && !drivesBlock(program, kind, block.name);
    const blocks = program.blocks || [];
    const chosen = blocks.find((block) => block.name === preferred && free(block)) || blocks.find(free);
    if (chosen) {
        return {program, name: chosen.name};
    }
    if (blocks.length >= MAX_BLOCKS) {
        return null;
    }
    const type = BLOCK_OF[kind][0];
    const name = nextBlockName(program, type);
    const next = clone(program);
    next.blocks = blocks.concat([{name, type, ...DEFAULT_PRESETS[type]}]);
    return {program: next, name};
}

/**
 * A block as a different type, or with another preset. Returns null when the result is not a valid program.
 *
 * @param {object} program program
 * @param {string} name block name
 * @param {object} change fields to set: type, pt or pt2
 * @returns {(object|null)}
 */
export function changeBlock(program, name, change) {
    const next = clone(program);
    const block = (next.blocks || []).find((candidate) => candidate.name === name);
    if (!block) {
        return null;
    }
    Object.assign(block, change);
    if (change.type !== undefined) {
        const defaults = DEFAULT_PRESETS[change.type];
        block.pt = Number.isInteger(block.pt) ? block.pt : defaults.pt;
        if (defaults.pt2 === undefined) {
            delete block.pt2;
        } else if (!Number.isInteger(block.pt2)) {
            block.pt2 = defaults.pt2;
        }
    }
    return validate(next) === null ? next : null;
}

/**
 * Remove a block that no instruction uses.
 *
 * @param {object} program program
 * @param {string} name block name
 * @returns {(object|null)} the new program, or null when the block is used
 */
export function removeBlock(program, name) {
    if (usedTags(program).has(name)) {
        return null;
    }
    const next = clone(program);
    next.blocks = (next.blocks || []).filter((block) => block.name !== name);
    return next;
}

/**
 * Change one operand of the word instruction at a path. Returns null when the result is not a valid program.
 *
 * @param {object} program program
 * @param {number} r rung index
 * @param {number[]} path the leaf
 * @param {number} slot position of the operand
 * @param {(number|string)} value a number, a word tag name or NAME.ET / NAME.CV
 * @returns {(object|null)}
 */
export function setOperand(program, r, path, slot, value) {
    const next = clone(program);
    const node = nodeAt(next.rungs[r].logic, path);
    const key = node ? Object.keys(node)[0] : null;
    if (!key || !Array.isArray(node[key])) {
        return null;
    }
    node[key][slot] = value;
    return validate(next) === null ? next : null;
}

/**
 * The first free name for a new word tag: W1, W2, ...
 *
 * @param {object} program program
 * @returns {string}
 */
function nextWordName(program) {
    const taken = new Set([...program.tags.map((tag) => tag.name), ...(program.blocks || []).map((block) => block.name)]);
    let i = 1;
    while (taken.has('W' + i)) {
        i++;
    }
    return 'W' + i;
}

/**
 * Operands for a new word instruction: the first word tags of the program and 0 for a second value. When the program
 * has no word tag that can be written, a marker word W1 (area MW) is added.
 *
 * @param {object} program program
 * @param {string} kind word instruction (gt, add, mov, scale, ...)
 * @returns {(object|null)} {program, operands}, or null when no word tag can be added
 */
export function defaultOperands(program, kind) {
    let next = program;
    const words = (list) => list.filter((tag) => isWordAddr(tag.addr));
    if (!words(next.tags).some((tag) => tag.addr.charAt(0) !== 'I')) {
        next = addTag(next, nextWordName(next), 'MW');
        if (next === null) {
            return null;
        }
    }
    const readable = words(next.tags);
    const target = words(next.tags).find((tag) => writable(tag));
    const literal = {b: LITERALS[LEAVES[kind]] || 0, inlo: 0, inhi: 4095, outlo: 0, outhi: 100};
    const operands = WORD_SLOTS[LEAVES[kind]].map((slot) => {
        if (slot === 'dest') {
            return target.name;
        }
        return slot === 'a' || slot === 'src' ? readable[0].name : literal[slot];
    });
    return {program: next, operands};
}

/**
 * Whether a tag may be written by a coil (inputs may not).
 *
 * @param {object} tag a tag
 * @returns {boolean}
 */
export const writable = (tag) => tag.addr.charAt(0) !== 'I';

/**
 * Instruction kinds the editor offers, in palette order.
 */
export const KINDS = Object.keys(LEAVES);

/**
 * Is a rung locked by the constraints?
 *
 * @param {object} program program
 * @param {number} r rung index
 * @returns {boolean}
 */
export function isLocked(program, r) {
    const locked = program.constraints && program.constraints.locked;
    return Array.isArray(locked) && locked.includes(r);
}

/**
 * Is an instruction allowed by the constraints?
 *
 * @param {object} program program
 * @param {string} kind instruction
 * @returns {boolean}
 */
export function isAllowed(program, kind) {
    const allowed = program.constraints && program.constraints.allowed;
    return !Array.isArray(allowed) || allowed.includes(kind);
}
