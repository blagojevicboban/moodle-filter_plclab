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
 * Drawing of ladder rungs as SVG. A rung is laid out from the compiled tree of the scan engine, so node numbers match
 * the flow of power that scan() records, and updateFlow() colours the wires and elements without rebuilding anything.
 *
 * @module     filter_plclab/ui/ladder-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {t} from './strings-lazy';

const NS = 'http://www.w3.org/2000/svg';
const BOX_HALF = 26;
const BOX_LABELS = {ton: 'TON', tof: 'TOF', tp: 'TP', tonoff: 'TOF/N', blink: 'BLINK', ctu: 'CTU', ctd: 'CTD', cres: 'RES'};
const WORD_LABELS = {
    eq: '=', ne: '<>', gt: '>', ge: '>=', lt: '<', le: '<=', add: '+', sub: '-', mul: '*', div: '/', mod: 'MOD', mov: 'MOV',
    scale: 'SCALE',
};
const MAX_TEXT = 15;
const LEAF_W = 104;
const LEAF_H = 64;
const WIRE_Y = 32;
const PAD = 14;
const RAIL = 10;
const MARGIN = 8;
const EMPTY_W = 120;

/**
 * Create an SVG element with attributes.
 *
 * @param {string} name element name
 * @param {Object<string, (string|number)>} [attrs] attributes
 * @param {string} [text] text content
 * @returns {SVGElement}
 */
function el(name, attrs = {}, text = undefined) {
    const node = document.createElementNS(NS, name);
    Object.keys(attrs).forEach((key) => node.setAttribute(key, String(attrs[key])));
    if (text !== undefined) {
        node.textContent = text;
    }
    return node;
}

/**
 * Size of a compiled node and the place of its children: {w, h, wy, items}, where wy is the height of the wire.
 *
 * @param {object} node compiled node
 * @returns {object}
 */
export function layoutNode(node) {
    if (!node.children) {
        return {node, w: LEAF_W, h: LEAF_H, wy: WIRE_Y, items: []};
    }
    if (node.children.length === 0) {
        return {node, w: EMPTY_W, h: LEAF_H, wy: WIRE_Y, items: []};
    }
    const boxes = node.children.map(layoutNode);
    if (node.kind === 'series') {
        const top = Math.max(...boxes.map((b) => b.wy));
        const bottom = Math.max(...boxes.map((b) => b.h - b.wy));
        let x = 0;
        const items = boxes.map((box) => {
            const item = {box, x, y: top - box.wy};
            x += box.w;
            return item;
        });
        return {node, w: x, h: top + bottom, wy: top, items};
    }
    const inner = Math.max(...boxes.map((b) => b.w));
    let y = 0;
    const items = boxes.map((box) => {
        const item = {box, x: PAD, y};
        y += box.h;
        return item;
    });
    return {node, w: inner + 2 * PAD, h: y, wy: boxes[0].wy, items, inner};
}

/**
 * A wire segment that shows the power leaving the node with the given id (-1: always powered).
 *
 * @param {SVGElement} parent where to add it
 * @param {number[]} points x1, y1, x2, y2
 * @param {number} src id of the node whose output power it shows
 */
function wire(parent, [x1, y1, x2, y2], src) {
    parent.appendChild(el('line', {x1, y1, x2, y2, 'class': 'plclab-wire', 'data-src': src}));
}

/**
 * Text of one resolved operand of a word instruction: a number, a tag name or NAME.ET / NAME.CV.
 *
 * @param {object} op resolved operand {c} | {t} | {b, f}
 * @param {object} compiled compiled program
 * @returns {string}
 */
function operandText(op, compiled) {
    if (op.t !== undefined) {
        return compiled.tags[op.t].name;
    }
    return op.b !== undefined ? compiled.blocks[op.b].name + '.' + op.f.toUpperCase() : String(op.c);
}

/**
 * The text of a word instruction: two short lines for the leaf (top, bottom) and the full text for the label.
 *
 * @param {object} node compiled leaf with args
 * @param {object} compiled compiled program
 * @returns {{top: string, bottom: string, full: string}}
 */
export function wordText(node, compiled) {
    const v = node.args.map((op) => operandText(op, compiled));
    const kind = node.kind;
    let top = v[0];
    let bottom = '> ' + v[1];
    if (WORD_LABELS[kind] && v.length === 2 && kind !== 'mov') {
        bottom = v[1];
    } else if (v.length === 3) {
        top = v[0] + ', ' + v[1];
        bottom = '> ' + v[2];
    }
    let full = kind.toUpperCase() + ' ' + v.join(', ');
    if (v.length === 3) {
        full = v[0] + ' ' + WORD_LABELS[kind] + ' ' + v[1] + ' > ' + v[2];
    } else if (v.length === 2 && kind !== 'mov') {
        full = v[0] + ' ' + WORD_LABELS[kind] + ' ' + v[1];
    }
    const cut = (text) => (text.length > MAX_TEXT ? text.slice(0, MAX_TEXT - 1) + '...' : text);
    return {top: cut(top), bottom: cut(bottom), full};
}

/**
 * Draw the symbol of a leaf: contact bars or coil brackets with a letter.
 *
 * @param {SVGElement} g group of the leaf
 * @param {object} node compiled leaf
 */
function symbol(g, node) {
    const cx = LEAF_W / 2;
    const y = WIRE_Y;
    const boxLabel = BOX_LABELS[node.kind] || WORD_LABELS[node.kind];
    if (boxLabel) {
        g.appendChild(el('rect', {x: cx - BOX_HALF, y: y - 15, width: 2 * BOX_HALF, height: 30, rx: 3, 'class': 'plclab-sym'}));
        g.appendChild(el('text', {x: cx, y: y + 4, 'text-anchor': 'middle', 'class': 'plclab-sym-text'}, boxLabel));
        return;
    }
    if (node.kind === 'coil' || node.kind === 'ncoil' || node.kind === 'set' || node.kind === 'reset') {
        g.appendChild(el('path', {d: `M ${cx - 7} ${y - 13} Q ${cx - 17} ${y} ${cx - 7} ${y + 13}`, 'class': 'plclab-sym'}));
        g.appendChild(el('path', {d: `M ${cx + 7} ${y - 13} Q ${cx + 17} ${y} ${cx + 7} ${y + 13}`, 'class': 'plclab-sym'}));
        const letter = {ncoil: '/', set: 'S', reset: 'R'}[node.kind];
        if (letter) {
            g.appendChild(el('text', {x: cx, y: y + 4, 'text-anchor': 'middle', 'class': 'plclab-sym-text'}, letter));
        }
        return;
    }
    g.appendChild(el('line', {x1: cx - 9, y1: y - 13, x2: cx - 9, y2: y + 13, 'class': 'plclab-sym'}));
    g.appendChild(el('line', {x1: cx + 9, y1: y - 13, x2: cx + 9, y2: y + 13, 'class': 'plclab-sym'}));
    const letter = {nc: '/', p: 'P', n: 'N'}[node.kind];
    if (letter) {
        g.appendChild(el('text', {x: cx, y: y + 4, 'text-anchor': 'middle', 'class': 'plclab-sym-text'}, letter));
    }
}

/**
 * Draw one node and everything below it.
 *
 * @param {SVGElement} parent where to add it
 * @param {object} box layout of the node
 * @param {number} x left edge
 * @param {number} y top edge
 * @param {number} inSrc id of the node whose output power enters this one (-1 for the left rail)
 * @param {{rung: number, path: number[], ctx: object}} where rung index, path of the node, drawing context
 */
function drawNode(parent, box, x, y, inSrc, where) {
    const node = box.node;
    const g = el('g', {transform: `translate(${x} ${y})`});
    parent.appendChild(g);
    if (!node.children) {
        drawLeaf(g, box, inSrc, where);
        return;
    }
    if (node.kind === 'series') {
        let src = inSrc;
        box.items.forEach((item, i) => {
            drawNode(g, item.box, item.x, item.y, src, {rung: where.rung, path: where.path.concat(i), ctx: where.ctx});
            src = item.box.node.id;
        });
        return;
    }
    const first = box.items[0];
    const last = box.items[box.items.length - 1];
    wire(g, [0, first.y + first.box.wy, 0, last.y + last.box.wy], inSrc);
    wire(g, [box.w, first.y + first.box.wy, box.w, last.y + last.box.wy], node.id);
    box.items.forEach((item, i) => {
        const wy = item.y + item.box.wy;
        wire(g, [0, wy, PAD, wy], inSrc);
        wire(g, [PAD + item.box.w, wy, box.w, wy], item.box.node.id);
        drawNode(g, item.box, item.x, item.y, inSrc, {rung: where.rung, path: where.path.concat(i), ctx: where.ctx});
    });
}

/**
 * Draw a leaf: wires, symbol, tag name, address and the invisible hit area.
 *
 * @param {SVGElement} g group of the leaf
 * @param {object} box layout of the leaf
 * @param {number} inSrc id of the node whose output power enters the leaf
 * @param {{rung: number, path: number[], ctx: object}} where place of the leaf
 */
function drawLeaf(g, box, inSrc, where) {
    const node = box.node;
    const compiled = where.ctx.compiled;
    const block = node.block >= 0 ? compiled.blocks[node.block] : null;
    const words = node.args ? wordText(node, compiled) : null;
    let tag = block ? {name: block.name, addr: block.type} : compiled.tags[node.tag];
    if (words) {
        tag = {name: words.full, addr: words.bottom};
    }
    const half = BOX_LABELS[node.kind] || WORD_LABELS[node.kind] ? BOX_HALF : 17;
    wire(g, [0, WIRE_Y, LEAF_W / 2 - half, WIRE_Y], inSrc);
    wire(g, [LEAF_W / 2 + half, WIRE_Y, LEAF_W, WIRE_Y], node.id);
    const leaf = el('g', {
        'class': 'plclab-leaf',
        tabindex: -1,
        role: 'button',
        'data-rung': where.rung,
        'data-path': where.path.join('.'),
        'data-node': node.id,
        'data-kind': node.kind,
        'data-tag': tag.name,
    });
    leaf.appendChild(el('rect', {x: 2, y: 2, width: LEAF_W - 4, height: LEAF_H - 4, rx: 6, 'class': 'plclab-hit'}));
    symbol(leaf, node);
    const top = words ? words.top : tag.name;
    leaf.appendChild(el('text', {x: LEAF_W / 2, y: 14, 'text-anchor': 'middle', 'class': 'plclab-tag'}, top));
    if (words) {
        leaf.appendChild(el('title', {}, words.full));
    }
    const live = el('text', {x: LEAF_W / 2, y: LEAF_H - 5, 'text-anchor': 'middle', 'class': 'plclab-addr'}, tag.addr);
    if (BOX_LABELS[node.kind]) {
        live.setAttribute('class', 'plclab-addr plclab-live');
        live.setAttribute('data-block', node.block);
        live.textContent = liveText(block, {et: block.type === 'TOF' ? block.pt : 0, cv: block.type === 'CTD' ? block.pt : 0});
    }
    leaf.appendChild(live);
    g.appendChild(leaf);
}

/**
 * Draw a whole rung: both rails and the wire to the right rail.
 *
 * @param {object} rung compiled root series of the rung
 * @param {number} index rung index
 * @param {{compiled: object}} ctx drawing context
 * @returns {SVGElement}
 */
export function renderRung(rung, index, ctx) {
    const box = layoutNode(rung);
    const width = RAIL + box.w + RAIL + 2 * MARGIN;
    const height = Math.max(box.h, LEAF_H) + 2 * MARGIN;
    const svg = el('svg', {
        viewBox: `0 0 ${width} ${height}`,
        width,
        height,
        'class': 'plclab-rung-svg',
        role: 'group',
        'data-rung': index,
    });
    const g = el('g', {transform: `translate(${MARGIN + RAIL} ${MARGIN})`});
    svg.appendChild(el('line', {x1: MARGIN, y1: 0, x2: MARGIN, y2: height, 'class': 'plclab-rail'}));
    svg.appendChild(el('line', {x1: width - MARGIN, y1: 0, x2: width - MARGIN, y2: height, 'class': 'plclab-rail'}));
    svg.appendChild(g);
    const wy = box.wy;
    const lead = el('g', {transform: `translate(${MARGIN} ${MARGIN})`});
    svg.appendChild(lead);
    wire(lead, [0, wy, RAIL, wy], -1);
    wire(lead, [RAIL + box.w, wy, RAIL + box.w + RAIL, wy], rung.id);
    if (rung.children.length === 0) {
        wire(lead, [RAIL, wy, RAIL + box.w, wy], rung.id);
    }
    drawNode(g, box, 0, 0, -1, {rung: index, path: [], ctx});
    return svg;
}

/**
 * The text under a function block: elapsed time and preset of a timer, count and preset of a counter.
 *
 * @param {object} def block definition {type, pt}
 * @param {{et: number, cv: number}} st block memory
 * @returns {string}
 */
export function liveText(def, st) {
    const timer = def.type !== 'CTU' && def.type !== 'CTD' && def.type !== 'CTUD';
    return t(timer ? 'lbl_timer' : 'lbl_counter', {value: timer ? st.et : st.cv, preset: def.pt});
}

/**
 * Update the values shown under the function blocks.
 *
 * @param {Element} root container with the rungs
 * @param {object[]} defs block definitions (compiled.blocks)
 * @param {object[]} blocks block memory of the run (state.blocks)
 */
export function updateBlocks(root, defs, blocks) {
    root.querySelectorAll('.plclab-live').forEach((node) => {
        const i = Number(node.getAttribute('data-block'));
        node.textContent = liveText(defs[i], blocks[i]);
    });
}

/**
 * Colour wires and leaves from the flow of power of the last scan.
 *
 * @param {Element} root container with the rungs
 * @param {number[]} flow state.flow: output power per node id
 * @param {function(Element, boolean): void} [leafChanged] called when a leaf changed its power state
 */
export function updateFlow(root, flow, leafChanged = undefined) {
    root.querySelectorAll('.plclab-wire').forEach((line) => {
        const src = Number(line.getAttribute('data-src'));
        const on = src === -1 || (src >= 0 && flow[src] === 1);
        line.classList.toggle('plclab-on', on);
    });
    root.querySelectorAll('.plclab-leaf').forEach((leaf) => {
        const on = flow[Number(leaf.getAttribute('data-node'))] === 1;
        if (leaf.classList.contains('plclab-on') !== on) {
            leaf.classList.toggle('plclab-on', on);
            if (leafChanged) {
                leafChanged(leaf, on);
            }
        }
    });
}

/**
 * The leaf element of a rung and path.
 *
 * @param {Element} root container with the rungs
 * @param {number} rung rung index
 * @param {number[]} path path in the rung
 * @returns {(Element|null)}
 */
export function leafElement(root, rung, path) {
    return root.querySelector(`.plclab-leaf[data-rung="${rung}"][data-path="${path.join('.')}"]`);
}
