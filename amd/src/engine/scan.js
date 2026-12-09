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
 * @module     filter_plclab/engine/scan
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {LEAVES} from './program';

export const DEFAULT_SCAN_MS = 10;

/**
 * Compile a valid program.
 *
 * @param {object} program a program that passed validate()
 * @returns {{tags: object[], index: Object<string, number>, rungs: object[], nodes: number, edges: number, scanMs: number}}
 */
export function compile(program) {
    const index = {};
    program.tags.forEach((tag, i) => {
        index[tag.name] = i;
    });
    let nodes = 0;
    let edges = 0;
    const build = (node) => {
        const key = Object.keys(node)[0];
        const id = nodes++;
        if (key === 'series' || key === 'parallel') {
            return {id, kind: key, children: node[key].map(build)};
        }
        const leaf = {id, kind: key, tag: index[node[key]], edge: -1};
        if (key === 'p' || key === 'n') {
            leaf.edge = edges++;
        }
        return leaf;
    };
    const rungs = program.rungs.map((rung) => build(rung.logic));
    const scanMs = program.meta && Number.isInteger(program.meta.scanMs) && program.meta.scanMs > 0 ?
        program.meta.scanMs : DEFAULT_SCAN_MS;
    return {tags: program.tags, index, rungs, nodes, edges, scanMs};
}

/**
 * A fresh run: every tag 0, time 0, no scan done yet.
 *
 * @param {object} compiled result of compile()
 * @returns {{values: number[], memory: number[], flow: number[], rungPower: number[], scans: number, time: number}}
 */
export function createState(compiled) {
    return {
        values: compiled.tags.map(() => 0),
        memory: new Array(compiled.edges).fill(0),
        flow: new Array(compiled.nodes).fill(0),
        rungPower: new Array(compiled.rungs.length).fill(0),
        scans: 0,
        time: 0,
    };
}

/**
 * Evaluate one leaf: a contact or a coil.
 *
 * @param {object} node compiled leaf
 * @param {number} power incoming power, 0 or 1
 * @param {object} state the run state
 * @returns {number} outgoing power
 */
function evaluateLeaf(node, power, state) {
    const values = state.values;
    const value = values[node.tag];
    switch (node.kind) {
        case 'no':
            return power && value ? 1 : 0;
        case 'nc':
            return power && !value ? 1 : 0;
        case 'p':
        case 'n': {
            const before = state.memory[node.edge];
            state.memory[node.edge] = value;
            const edge = node.kind === 'p' ? value === 1 && before === 0 : value === 0 && before === 1;
            return power && edge ? 1 : 0;
        }
        case 'coil':
            values[node.tag] = power;
            break;
        case 'ncoil':
            values[node.tag] = power ? 0 : 1;
            break;
        case 'set':
            if (power) {
                values[node.tag] = 1;
            }
            break;
        default:
            if (power) {
                values[node.tag] = 0;
            }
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
 * Run one scan. The inputs are written into the input image first; the first scan primes the edge memory so it
 * makes no edge.
 *
 * @param {object} compiled result of compile()
 * @param {object} state run state (changed in place)
 * @param {Object<string, number>} inputs values of the input tags by name; tags not named keep their value
 */
export function scan(compiled, state, inputs) {
    for (const name of Object.keys(inputs)) {
        const i = compiled.index[name];
        if (i !== undefined && compiled.tags[i].addr.charAt(0) === 'I') {
            state.values[i] = inputs[name] ? 1 : 0;
        }
    }
    if (state.scans === 0) {
        primeEdges(compiled, state);
    }
    compiled.rungs.forEach((rung, r) => {
        state.rungPower[r] = evaluate(rung, 1, state);
    });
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
            state.memory[node.edge] = state.values[node.tag];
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
    return out;
}

/**
 * True when the instruction exists in this engine.
 *
 * @param {string} kind instruction
 * @returns {boolean}
 */
export const isInstruction = (kind) => Object.prototype.hasOwnProperty.call(LEAVES, kind);
