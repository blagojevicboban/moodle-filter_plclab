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
 * Interactive SVG hardware wiring board for PLCLab (phase E).
 *
 * Renders the PLC terminal block and field devices with clickable/keyboard-accessible terminals, draws orthogonal
 * color-coded wires, and displays live diagnostics from engine/wiring.js.
 *
 * @module     filter_plclab/ui/wiring-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {checkWiring} from '../engine/wiring-lazy';
import {t} from './strings-lazy';

const NS = 'http://www.w3.org/2000/svg';

/**
 * Create an SVG element with attributes and optional text.
 *
 * @param {string} tag SVG tag name
 * @param {object} [attrs] attributes
 * @param {string} [text] textContent
 * @returns {SVGElement}
 */
function svgEl(tag, attrs = {}, text = '') {
    const el = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
        el.setAttribute(k, String(v));
    }
    if (text !== '') {
        el.textContent = text;
    }
    return el;
}

/**
 * Pick a CSS class for a wire based on its endpoints.
 *
 * @param {object} wire {from, to}
 * @returns {string}
 */
function wireClass(wire) {
    const both = wire.from + ' ' + wire.to;
    if (both.includes('.+') || both.includes('.BN') || both.includes('.L+')) {
        return 'plclab-w-wire plclab-w-wire-pos';
    }
    if (both.includes('.-') || both.includes('.BU') || both.includes('.M')) {
        return 'plclab-w-wire plclab-w-wire-neg';
    }
    if (both.includes('.L') || both.includes('.N')) {
        return 'plclab-w-wire plclab-w-wire-ac';
    }
    return 'plclab-w-wire plclab-w-wire-sig';
}

/**
 * Compute terminal coordinates for the PLC block (top row) and field devices (bottom row).
 *
 * @param {object} wiring valid wiring spec
 * @returns {{coords: Map<string, {x: number, y: number}>, plcBox: object, devBoxes: object[]}}
 */
function layout(wiring) {
    const coords = new Map();
    const plcTerms = wiring.plc.terminals;
    const plcW = Math.max(420, plcTerms.length * 64 + 32);
    const plcX = Math.round((640 - Math.min(plcW, 600)) / 2);
    const actualPlcW = Math.min(plcW, 600);
    const step = actualPlcW / (plcTerms.length + 1);
    plcTerms.forEach((term, i) => {
        coords.set('PLC.' + term.id, {x: Math.round(plcX + step * (i + 1)), y: 92});
    });
    const plcBox = {x: plcX, y: 18, w: actualPlcW, h: 74};

    const devs = wiring.devices;
    const count = devs.length;
    const gap = 14;
    const totalW = 608;
    const boxW = Math.floor((totalW - gap * (count - 1)) / count);
    const devBoxes = [];
    devs.forEach((dev, idx) => {
        const bx = 16 + idx * (boxW + gap);
        const by = 224;
        const bh = 86;
        devBoxes.push({dev, x: bx, y: by, w: boxW, h: bh});
        const tstep = boxW / (dev.terminals.length + 1);
        dev.terminals.forEach((term, ti) => {
            coords.set(dev.id + '.' + term.id, {x: Math.round(bx + tstep * (ti + 1)), y: by});
        });
    });
    return {coords, plcBox, devBoxes};
}

/**
 * Build an SVG path connecting two terminal coordinates with a clean orthogonal detour.
 *
 * @param {{x: number, y: number}} a first endpoint
 * @param {{x: number, y: number}} b second endpoint
 * @param {number} idx wire index (used to stagger horizontal lanes)
 * @returns {string}
 */
function wirePath(a, b, idx) {
    const lane = 116 + (idx % 8) * 12;
    return `M ${a.x} ${a.y} L ${a.x} ${lane} L ${b.x} ${lane} L ${b.x} ${b.y}`;
}

/**
 * Draw one clickable terminal pin on the SVG.
 *
 * @param {SVGElement} svg root SVG
 * @param {string} ep endpoint id ("PLC.L+", "PSU.+", ...)
 * @param {string} label short pin label
 * @param {{x: number, y: number}} pos coordinates
 * @param {boolean} topLabel whether label goes above the pin
 * @param {boolean} selected whether pin is currently selected for wiring
 * @param {boolean} editable whether editing is enabled
 */
function addPin(svg, ep, label, pos, topLabel, selected, editable) {
    const g = svgEl('g', {
        'class': 'plclab-pin' + (selected ? ' plclab-pin-sel' : ''),
        'data-action': editable ? 'wiringpin' : '',
        'data-ep': ep,
        tabindex: editable ? '0' : '-1',
        role: editable ? 'button' : 'img',
        'aria-label': ep,
    });
    g.append(
        svgEl('circle', {cx: pos.x, cy: pos.y, r: 8, 'class': 'plclab-pin-dot'}),
        svgEl('text', {
            x: pos.x,
            y: topLabel ? pos.y - 14 : pos.y + 20,
            'text-anchor': 'middle',
            'class': 'plclab-pin-lbl',
        }, label)
    );
    svg.appendChild(g);
}

/**
 * Render the diagnostic status box under the SVG.
 *
 * @param {Element} box container for diagnostics
 * @param {{ok: boolean, issues: object[]}} result result of checkWiring()
 */
function renderResult(box, result) {
    box.replaceChildren();
    if (result.ok) {
        const ok = document.createElement('p');
        ok.className = 'alert alert-success plclab-wiring-ok';
        ok.textContent = t('wiring_ok');
        box.appendChild(ok);
        return;
    }
    const ul = document.createElement('ul');
    ul.className = 'alert alert-danger plclab-wiring-issues';
    result.issues.forEach((issue) => {
        const li = document.createElement('li');
        li.textContent = t('wiring_err_' + issue.code, issue.device);
        ul.appendChild(li);
    });
    box.appendChild(ul);
}

/**
 * Render the complete interactive wiring board into container.
 *
 * @param {Element} container target container
 * @param {object} wiring valid wiring object
 * @param {{editable: boolean, selectedPin: (string|null), showCheck: boolean}} opts UI options
 */
export function renderWiring(container, wiring, opts) {
    container.hidden = false;
    const head = document.createElement('div');
    head.className = 'plclab-wiring-head';
    const spec = [wiring.plc.supply, wiring.plc.inputType, wiring.plc.outputType];
    if (wiring.plc.analogMode) {
        spec.push(wiring.plc.analogMode);
    }
    head.textContent = t('wiring_title', spec.join(' / '));

    const svg = svgEl('svg', {
        viewBox: '0 0 640 324',
        'class': 'plclab-wiring-svg',
        role: 'group',
        'aria-label': t('wiring_title', spec.join(' / ')),
    });
    const {coords, plcBox, devBoxes} = layout(wiring);

    // PLC block.
    svg.append(
        svgEl('rect', {x: plcBox.x, y: plcBox.y, width: plcBox.w, height: plcBox.h, rx: 6, 'class': 'plclab-w-plc'}),
        svgEl('text', {x: plcBox.x + plcBox.w / 2, y: plcBox.y + 24, 'text-anchor': 'middle', 'class': 'plclab-w-title'},
            'PLC (' + spec.join(', ') + ')')
    );

    // Field device blocks.
    devBoxes.forEach(({dev, x, y, w, h}) => {
        svg.append(
            svgEl('rect', {x, y, width: w, height: h, rx: 5, 'class': 'plclab-w-dev'}),
            svgEl('text', {x: x + w / 2, y: y + 48, 'text-anchor': 'middle', 'class': 'plclab-w-title'}, dev.label || dev.id),
            svgEl('text', {x: x + w / 2, y: y + 68, 'text-anchor': 'middle', 'class': 'plclab-w-sub'}, dev.id)
        );
    });

    // Wires.
    wiring.wires.forEach((wire, idx) => {
        const a = coords.get(wire.from);
        const b = coords.get(wire.to);
        if (!a || !b) {
            return;
        }
        const path = svgEl('path', {
            d: wirePath(a, b, idx),
            'class': wireClass(wire),
            'data-action': opts.editable ? 'wiringdel' : '',
            'data-wire': String(idx),
        });
        svg.appendChild(path);
    });

    // Pins on top of wires.
    wiring.plc.terminals.forEach((term) => {
        const ep = 'PLC.' + term.id;
        addPin(svg, ep, term.label || term.id, coords.get(ep), true, opts.selectedPin === ep, opts.editable);
    });
    wiring.devices.forEach((dev) => {
        dev.terminals.forEach((term) => {
            const ep = dev.id + '.' + term.id;
            addPin(svg, ep, term.id, coords.get(ep), false, opts.selectedPin === ep, opts.editable);
        });
    });

    // Toolbar buttons.
    const bar = document.createElement('div');
    bar.className = 'plclab-wiring-bar';
    const checkBtn = document.createElement('button');
    checkBtn.type = 'button';
    checkBtn.className = 'btn btn-sm btn-primary';
    checkBtn.setAttribute('data-action', 'wiringcheck');
    checkBtn.textContent = t('wiring_check');
    bar.appendChild(checkBtn);

    if (opts.editable) {
        const clearBtn = document.createElement('button');
        clearBtn.type = 'button';
        clearBtn.className = 'btn btn-sm btn-outline-danger';
        clearBtn.setAttribute('data-action', 'wiringclear');
        clearBtn.textContent = t('wiring_clear');
        bar.appendChild(clearBtn);

        const hint = document.createElement('span');
        hint.className = 'text-muted small';
        hint.textContent = opts.selectedPin ? t('wiring_pick_second', opts.selectedPin) : t('wiring_hint');
        bar.appendChild(hint);
    }

    const diag = document.createElement('div');
    diag.className = 'plclab-wiring-diag';
    diag.setAttribute('data-region', 'wiringdiag');
    if (opts.showCheck) {
        renderResult(diag, checkWiring(wiring));
    }

    container.replaceChildren(head, svg, bar, diag);
}
