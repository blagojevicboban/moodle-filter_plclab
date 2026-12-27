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
 * The PLCLab scan engine. It follows docs/SEMANTICS.md; the PHP twin is classes/local/engine.php of qtype_plclab.
 *
 * compile() turns a valid program into a tree with numbered nodes, createState() makes the memory of a run and scan()
 * runs one scan cycle. Nothing here touches the DOM or the clock.
 *
 * @module     filter_plclab/engine/scan-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {LEAVES, BLOCK_TYPES, MAX_COUNT, WORD_SLOTS, isWordKind, isWordAddr, ANALOG_MAX} from './program-lazy';

export const DEFAULT_SCAN_MS = 10;

/**
 * Compile a valid program.
 *
 * @param {object} program a program that passed validate()
 * @returns {{tags: object[], index: Object<string, number>, blocks: object[], bindex: Object<string, number>,
 *            rungs: object[], nodes: number, edges: number, scanMs: number}}
 */
export function compile(program) {
    const index = {};
    program.tags.forEach((tag, i) => {
        index[tag.name] = i;
    });
    const blocks = (program.blocks || []).map((block) => ({...block}));
    const bindex = {};
    blocks.forEach((block, i) => {
        bindex[block.name] = i;
    });
    let nodes = 0;
    let edges = 0;
    const build = (node) => {
        const key = Object.keys(node)[0];
        const id = nodes++;
        if (key === 'series' || key === 'parallel') {
            return {id, kind: key, children: node[key].map(build)};
        }
        const name = node[key];
        const leaf = {id, kind: key, tag: name in index ? index[name] : -1, block: name in bindex ? bindex[name] : -1, edge: -1};
        if (key === 'p' || key === 'n') {
            leaf.edge = edges++;
        }
        if (isWordKind(key)) {
            leaf.args = name.map(resolveOperand(index, bindex));
        }
        return leaf;
    };
    const rungs = program.rungs.map((rung) => build(rung.logic));
    const scanMs = program.meta && Number.isInteger(program.meta.scanMs) && program.meta.scanMs > 0 ?
        program.meta.scanMs : DEFAULT_SCAN_MS;
    return {tags: program.tags, index, blocks, bindex, rungs, nodes, edges, scanMs};
}

/**
 * Resolve an operand of a word instruction once, at compile time.
 *
 * @param {Object<string, number>} index tag positions
 * @param {Object<string, number>} bindex block positions
 * @returns {function(*): object} {c: literal} | {t: tag position} | {b: block position, f: 'et' or 'cv'}
 */
const resolveOperand = (index, bindex) => (op) => {
    if (typeof op === 'number') {
        return {c: op};
    }
    if (op in index) {
        return {t: index[op]};
    }
    const field = /^(.+)\.(ET|CV)$/.exec(op);
    return {b: bindex[field[1]], f: field[2].toLowerCase()};
};

/**
 * A fresh run: every tag 0, time 0, no scan done yet.
 *
 * @param {object} compiled result of compile()
 * @returns {{values: number[], memory: number[], blocks: object[], flow: number[], rungPower: number[], scans: number,
 *            time: number}}
 */
export function createState(compiled) {
    return {
        values: compiled.tags.map(() => 0),
        blocks: compiled.blocks.map(freshBlock),
        memory: new Array(compiled.edges).fill(0),
        flow: new Array(compiled.nodes).fill(0),
        rungPower: new Array(compiled.rungs.length).fill(0),
        scans: 0,
        time: 0,
        defs: compiled.blocks,
        dt: compiled.scanMs,
    };
}

/**
 * The memory of a function block at the start of a run.
 *
 * @param {object} def block definition {name, type, pt, pt2}
 * @returns {{et: number, q: number, prev: number, run: number, cv: number, pu: number, pd: number}}
 */
function freshBlock(def) {
    const down = def.type === 'CTD';
    return {
        et: def.type === 'TOF' ? def.pt : 0, q: down && def.pt <= 0 ? 1 : 0, prev: 0, run: 0, cv: down ? def.pt : 0, pu: 0, pd: 0,
    };
}

/** Timer blocks: each steps the memory st by one scan of dt ms with the incoming power and returns Q. */
const TIMERS = {
    TON: (def, st, power, dt) => {
        st.et = power && st.prev ? Math.min(st.et + dt, def.pt) : 0;
        st.q = power && st.et >= def.pt ? 1 : 0;
        return st.q;
    },
    TOF: (def, st, power, dt) => {
        st.et = power || st.prev ? 0 : Math.min(st.et + dt, def.pt);
        st.q = power || st.et < def.pt ? 1 : 0;
        return st.q;
    },
    TP: (def, st, power, dt) => {
        if (st.run) {
            st.et = Math.min(st.et + dt, def.pt);
            st.run = st.et >= def.pt ? 0 : 1;
        } else if (power && !st.prev && def.pt > 0) {
            st.run = 1;
            st.et = 0;
        } else if (!power) {
            st.et = 0;
        }
        st.q = st.run;
        return st.q;
    },
    TONOFF: (def, st, power, dt) => {
        if (power) {
            st.et = st.prev ? Math.min(st.et + dt, def.pt) : 0;
            st.q = st.et >= def.pt ? 1 : st.q;
        } else {
            st.et = st.prev ? 0 : Math.min(st.et + dt, def.pt2);
            st.q = st.et >= def.pt2 ? 0 : st.q;
        }
        return st.q;
    },
    // On for pt, off for pt2 while the input is 1; it starts with the on phase.
    BLINK: (def, st, power, dt) => {
        if (!power) {
            st.q = 0;
            st.et = 0;
        } else if (!st.prev) {
            st.q = 1;
            st.et = 0;
        } else {
            st.et += dt;
            if (st.et >= (st.q ? def.pt : def.pt2)) {
                st.q = st.q ? 0 : 1;
                st.et = 0;
            }
        }
        return st.q;
    },
};

/**
 * Step a timer block by one scan.
 *
 * @param {object} def block definition
 * @param {object} st block memory (changed in place)
 * @param {number} power incoming power, 0 or 1
 * @param {number} dt scan time in ms
 * @returns {number} the output Q
 */
function stepTimer(def, st, power, dt) {
    const q = TIMERS[def.type](def, st, power, dt);
    st.prev = power;
    return q;
}

/**
 * Evaluate a counter instruction: ctu counts up and ctd counts down on a rising edge of the power, cres resets.
 * The done bit is Q: the preset reached (CTU, CTUD) or zero reached (CTD).
 *
 * @param {object} node compiled leaf
 * @param {number} power incoming power
 * @param {object} state run state
 * @returns {number} outgoing power: the done bit of the count direction, or the incoming power for cres
 */
function stepCounter(node, power, state) {
    const def = state.defs[node.block];
    const st = state.blocks[node.block];
    let out = power;
    if (node.kind === 'ctu') {
        st.cv = power && !st.pu ? Math.min(st.cv + 1, MAX_COUNT) : st.cv;
        st.pu = power;
        out = st.cv >= def.pt ? 1 : 0;
    } else if (node.kind === 'ctd') {
        st.cv = power && !st.pd ? Math.max(st.cv - 1, 0) : st.cv;
        st.pd = power;
        out = st.cv <= 0 ? 1 : 0;
    } else if (power) {
        st.cv = def.type === 'CTD' ? def.pt : 0;
    }
    st.q = def.type === 'CTD' ? Number(st.cv <= 0) : Number(st.cv >= def.pt);
    return out;
}

/**
 * Wrap a number into the range of a 16 bit INT tag (two's complement).
 *
 * @param {number} value integer
 * @returns {number}
 */
const wrap16 = (value) => (((value + 32768) % 65536) + 65536) % 65536 - 32768;

/**
 * Integer division that truncates toward zero, exact for the operand sizes of PLCLab.
 *
 * @param {number} a dividend
 * @param {number} b divisor, not 0
 * @returns {number}
 */
const trunc = (a, b) => (a - (a % b)) / b + 0;

/**
 * The value of an operand of a word instruction.
 *
 * @param {object} op resolved operand
 * @param {object} state run state
 * @returns {number}
 */
function readOperand(op, state) {
    if (op.t !== undefined) {
        return state.values[op.t];
    }
    return op.b !== undefined ? state.blocks[op.b][op.f] : op.c;
}

const COMPARE = {
    eq: (a, b) => a === b, ne: (a, b) => a !== b, gt: (a, b) => a > b, ge: (a, b) => a >= b, lt: (a, b) => a < b,
    le: (a, b) => a <= b,
};

/**
 * Evaluate a math instruction. Division and modulo by zero do nothing and stop the power.
 *
 * @param {string} kind add, sub, mul, div or mod
 * @param {number} a first operand
 * @param {number} b second operand
 * @returns {(number|null)} the result, or null when it cannot be computed
 */
function calculate(kind, a, b) {
    switch (kind) {
        case 'add':
            return wrap16(a + b);
        case 'sub':
            return wrap16(a - b);
        case 'mul':
            return wrap16(a * b);
        case 'div':
            return b === 0 ? null : wrap16(trunc(a, b));
        default:
            return b === 0 ? null : wrap16(a % b + 0);
    }
}

/**
 * Scale a value linearly from an input range to an output range (integer maths, truncated toward zero). The value is
 * limited to the input range first.
 *
 * @param {number[]} v src, dest (unused), inlo, inhi, outlo, outhi as numbers (slot 1 is ignored)
 * @returns {(number|null)} the scaled value, or null when the input range is empty
 */
function scaleValue(v) {
    const [src, , inlo, inhi, outlo, outhi] = v;
    if (inlo === inhi) {
        return null;
    }
    const x = Math.min(Math.max(src, Math.min(inlo, inhi)), Math.max(inlo, inhi));
    return wrap16(outlo + trunc((x - inlo) * (outhi - outlo), inhi - inlo));
}

/**
 * Evaluate a word instruction: a comparison passes the power when it holds; math, move and scale run when power
 * arrives, write their destination tag and pass the power on (they stop it when they cannot be computed).
 *
 * @param {object} node compiled leaf
 * @param {number} power incoming power
 * @param {object} state run state
 * @returns {number} outgoing power
 */
function stepWords(node, power, state) {
    const role = LEAVES[node.kind];
    const v = node.args.map((op) => readOperand(op, state));
    if (role === 'compare') {
        return power && COMPARE[node.kind](v[0], v[1]) ? 1 : 0;
    }
    if (!power) {
        return 0;
    }
    let result;
    if (role === 'math') {
        result = calculate(node.kind, v[0], v[1]);
    } else {
        result = role === 'move' ? wrap16(v[0]) : scaleValue(v);
    }
    if (result === null) {
        return 0;
    }
    state.values[node.args[WORD_SLOTS[role].indexOf('dest')].t] = result;
    return 1;
}

/**
 * The value a contact reads: a tag, or the output of a block.
 *
 * @param {object} node compiled leaf
 * @param {object} state run state
 * @returns {number}
 */
function readValue(node, state) {
    return node.tag >= 0 ? state.values[node.tag] : state.blocks[node.block].q;
}

/**
 * Evaluate a contact.
 *
 * @param {object} node compiled leaf (no, nc, p, n)
 * @param {number} power incoming power, 0 or 1
 * @param {object} state the run state
 * @returns {number} outgoing power
 */
function evaluateContact(node, power, state) {
    const value = readValue(node, state);
    if (node.kind === 'no') {
        return power && value ? 1 : 0;
    }
    if (node.kind === 'nc') {
        return power && !value ? 1 : 0;
    }
    const before = state.memory[node.edge];
    state.memory[node.edge] = value;
    const edge = node.kind === 'p' ? value === 1 && before === 0 : value === 0 && before === 1;
    return power && edge ? 1 : 0;
}

/**
 * Evaluate one leaf: a contact, a coil or a function block.
 *
 * @param {object} node compiled leaf
 * @param {number} power incoming power, 0 or 1
 * @param {object} state the run state
 * @returns {number} outgoing power
 */
function evaluateLeaf(node, power, state) {
    const role = LEAVES[node.kind];
    if (role === 'timer') {
        return stepTimer(state.defs[node.block], state.blocks[node.block], power, state.dt);
    }
    if (role === 'counter') {
        return stepCounter(node, power, state);
    }
    if (role === 'contact') {
        return evaluateContact(node, power, state);
    }
    if (node.args) {
        return stepWords(node, power, state);
    }
    const values = state.values;
    if (node.kind === 'coil') {
        values[node.tag] = power;
    } else if (node.kind === 'ncoil') {
        values[node.tag] = power ? 0 : 1;
    } else if (power) {
        values[node.tag] = node.kind === 'set' ? 1 : 0;
    }
    return power;
}

/**
 * Evaluate one node.
 *
 * @param {object} node compiled node
 * @param {number} power incoming power, 0 or 1
 * @param {object} state the run state
 * @returns {number} outgoing power
 */
function evaluate(node, power, state) {
    let out;
    if (node.kind === 'series') {
        out = power;
        for (const child of node.children) {
            out = evaluate(child, out, state);
        }
    } else if (node.kind === 'parallel') {
        out = 0;
        for (const child of node.children) {
            if (evaluate(child, power, state)) {
                out = 1;
            }
        }
    } else {
        out = evaluateLeaf(node, power, state);
    }
    state.flow[node.id] = out;
    return out;
}

/**
 * The value an input takes: 0 or 1 for a bit, 0 to 4095 for an analogue word.
 *
 * @param {string} addr address of the tag
 * @param {*} value the value that was set
 * @returns {number}
 */
function inputValue(addr, value) {
    if (isWordAddr(addr)) {
        return Math.min(Math.max(Math.trunc(Number(value)) || 0, 0), ANALOG_MAX);
    }
    return value ? 1 : 0;
}

/**
 * Apply forced output/marker tag overrides (sandbox debugging only; never used in server grading).
 *
 * @param {object} compiled result of compile()
 * @param {object} state run state (changed in place)
 * @param {(Object<string, number>|null)} forced map of tag name -> forced integer value
 */
function applyForced(compiled, state, forced) {
    if (!forced) {
        return;
    }
    for (const name of Object.keys(forced)) {
        const i = compiled.index[name];
        if (i !== undefined && compiled.tags[i].addr.charAt(0) !== 'I') {
            if (isWordAddr(compiled.tags[i].addr)) {
                state.values[i] = wrap16(Math.trunc(Number(forced[name])) || 0);
            } else {
                state.values[i] = forced[name] ? 1 : 0;
            }
        }
    }
}

/**
 * Run one scan. The inputs are written into the input image first; the first scan primes the edge memory so it
 * makes no edge.
 *
 * @param {object} compiled result of compile()
 * @param {object} state run state (changed in place)
 * @param {Object<string, number>} inputs values of the input tags by name; tags not named keep their value
 * @param {(Object<string, number>|null)} [forced=null] optional sandbox force overrides for Q/M tags
 */
export function scan(compiled, state, inputs, forced = null) {
    for (const name of Object.keys(inputs)) {
        const i = compiled.index[name];
        if (i !== undefined && compiled.tags[i].addr.charAt(0) === 'I') {
            state.values[i] = inputValue(compiled.tags[i].addr, inputs[name]);
        }
    }
    applyForced(compiled, state, forced);
    if (state.scans === 0) {
        primeEdges(compiled, state);
    }
    compiled.rungs.forEach((rung, r) => {
        state.rungPower[r] = evaluate(rung, 1, state);
    });
    applyForced(compiled, state, forced);
    state.scans++;
    state.time += compiled.scanMs;
}

/**
 * Set the memory of every edge contact to the current value of its tag.
 *
 * @param {object} compiled compiled program
 * @param {object} state run state
 */
function primeEdges(compiled, state) {
    const walk = (node) => {
        if (node.children) {
            node.children.forEach(walk);
        } else if (node.edge >= 0) {
            state.memory[node.edge] = readValue(node, state);
        }
    };
    compiled.rungs.forEach(walk);
}

/**
 * The values of all tags as an object by name.
 *
 * @param {object} compiled compiled program
 * @param {object} state run state
 * @returns {Object<string, number>}
 */
export function snapshot(compiled, state) {
    const out = {};
    compiled.tags.forEach((tag, i) => {
        out[tag.name] = state.values[i];
    });
    compiled.blocks.forEach((block, i) => {
        const st = state.blocks[i];
        out[block.name] = st.q;
        if (BLOCK_TYPES[block.type] === 'timer') {
            out[block.name + '.ET'] = st.et;
        } else {
            out[block.name + '.CV'] = st.cv;
        }
    });
    return out;
}

/**
 * True when the instruction exists in this engine.
 *
 * @param {string} kind instruction
 * @returns {boolean}
 */
export const isInstruction = (kind) => Object.prototype.hasOwnProperty.call(LEAVES, kind);
