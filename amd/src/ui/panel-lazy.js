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
 * Live HMI operator panel and element editor for PLCLab (phase F).
 *
 * Renders buttons (push/toggle), pilot lamps, numeric displays, SVG analogue gauges and bargraphs bound directly to
 * PLC tags and function blocks, synchronized with the workspace simulation and process scenes.
 *
 * @module     filter_plclab/ui/panel-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {PANEL_KINDS, tagFitsKind} from '../engine/panel-lazy';
import {BLOCK_TYPES} from '../engine/program-lazy';
import {t} from './strings-lazy';

const NS = 'http://www.w3.org/2000/svg';

/**
 * Create an SVG element with attributes.
 *
 * @param {string} tag SVG tag name
 * @param {object} [attrs] attributes
 * @returns {SVGElement}
 */
function svgEl(tag, attrs = {}) {
    const el = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
        el.setAttribute(k, String(v));
    }
    return el;
}

/**
 * List all valid tag/block references for a given HMI element kind in a program.
 *
 * @param {object} program valid plclab-v1 program
 * @param {string} kind HMI element kind
 * @returns {string[]}
 */
export function compatibleTags(program, kind) {
    const names = new Map(program.tags.map((tag) => [tag.name, tag.addr]));
    const blocks = new Map((program.blocks || []).map((b) => [b.name, b]));
    const candidates = [...names.keys()];
    (program.blocks || []).forEach((b) => {
        candidates.push(b.name);
        candidates.push(b.name + (BLOCK_TYPES[b.type] === 'timer' ? '.ET' : '.CV'));
    });
    return candidates.filter((ref) => tagFitsKind(kind, ref, names, blocks));
}

/**
 * Build the live widget body for one HMI element.
 *
 * @param {object} el HMI element definition
 * @param {Object<string, boolean>} switches current switch states
 * @returns {Element}
 */
function buildWidget(el, switches) {
    if (el.kind === 'button') {
        const btn = document.createElement('button');
        btn.type = 'button';
        const isToggle = el.mode === 'toggle';
        btn.className = 'btn btn-sm ' + (isToggle ? 'btn-outline-primary' : 'btn-primary') + ' plclab-hmi-btn';
        btn.setAttribute('data-action', isToggle ? 'scenetoggle' : 'push');
        btn.setAttribute('data-tag', el.tag);
        btn.textContent = el.label || el.tag;
        if (isToggle) {
            btn.setAttribute('aria-pressed', switches[el.tag] ? 'true' : 'false');
            btn.classList.toggle('active', Boolean(switches[el.tag]));
        }
        return btn;
    }
    if (el.kind === 'lamp') {
        const lamp = document.createElement('div');
        lamp.className = 'plclab-hmi-lamp plclab-hmi-lamp-' + (el.color || 'green');
        lamp.setAttribute('data-hmi-part', 'lamp');
        return lamp;
    }
    if (el.kind === 'numeric') {
        const box = document.createElement('div');
        box.className = 'plclab-hmi-num';
        box.setAttribute('data-hmi-part', 'num');
        box.textContent = '0' + (el.unit ? ' ' + el.unit : '');
        return box;
    }
    if (el.kind === 'gauge') {
        const wrap = document.createElement('div');
        wrap.className = 'plclab-hmi-gauge';
        const svg = svgEl('svg', {viewBox: '0 0 120 74', 'class': 'plclab-hmi-gauge-svg'});
        svg.append(
            svgEl('path', {d: 'M 14 62 A 46 46 0 0 1 106 62', 'class': 'plclab-hmi-arc'}),
            svgEl('line', {x1: 60, y1: 62, x2: 20, y2: 62, 'class': 'plclab-hmi-needle', 'data-hmi-part': 'needle'}),
            svgEl('circle', {cx: 60, cy: 62, r: 4, 'class': 'plclab-hmi-hub'})
        );
        const val = document.createElement('div');
        val.className = 'plclab-hmi-gval';
        val.setAttribute('data-hmi-part', 'gval');
        val.textContent = '0' + (el.unit ? ' ' + el.unit : '');
        wrap.append(svg, val);
        return wrap;
    }
    const barWrap = document.createElement('div');
    barWrap.className = 'plclab-hmi-bar';
    const track = document.createElement('div');
    track.className = 'plclab-hmi-bar-track';
    const fill = document.createElement('div');
    fill.className = 'plclab-hmi-bar-fill';
    fill.setAttribute('data-hmi-part', 'barfill');
    track.appendChild(fill);
    const bval = document.createElement('div');
    bval.className = 'plclab-hmi-gval';
    bval.setAttribute('data-hmi-part', 'bval');
    bval.textContent = '0' + (el.unit ? ' ' + el.unit : '');
    barWrap.append(track, bval);
    return barWrap;
}

/**
 * Build the inline editor bar for adding new HMI elements.
 *
 * @param {object} program current program
 * @returns {Element}
 */
function buildAddBar(program) {
    const bar = document.createElement('div');
    bar.className = 'plclab-hmi-add';

    const kindSel = document.createElement('select');
    kindSel.className = 'custom-select custom-select-sm plclab-hmi-kind';
    kindSel.setAttribute('data-action', 'paneladdkind');
    kindSel.setAttribute('aria-label', t('panel_kind'));
    PANEL_KINDS.forEach((k) => {
        const opt = document.createElement('option');
        opt.value = k;
        opt.textContent = t('panel_kind_' + k);
        kindSel.appendChild(opt);
    });

    const labelIn = document.createElement('input');
    labelIn.type = 'text';
    labelIn.className = 'form-control form-control-sm plclab-hmi-label-in';
    labelIn.setAttribute('data-region', 'panellabel');
    labelIn.setAttribute('placeholder', t('panel_label'));
    labelIn.setAttribute('aria-label', t('panel_label'));

    const tagSel = document.createElement('select');
    tagSel.className = 'custom-select custom-select-sm plclab-hmi-tag-in';
    tagSel.setAttribute('data-region', 'paneltag');
    tagSel.setAttribute('aria-label', t('taglabel'));
    fillTagOptions(tagSel, compatibleTags(program, PANEL_KINDS[0]), '');

    const addBtn = document.createElement('button');
    addBtn.type = 'button';
    addBtn.className = 'btn btn-sm btn-outline-primary';
    addBtn.setAttribute('data-action', 'paneladd');
    addBtn.textContent = t('panel_add');

    bar.append(kindSel, labelIn, tagSel, addBtn);
    return bar;
}

/**
 * Populate a <select> with compatible tag options.
 *
 * @param {HTMLSelectElement} sel select element
 * @param {string[]} tags compatible tags
 * @param {string} current selected value
 */
export function fillTagOptions(sel, tags, current) {
    sel.replaceChildren();
    tags.forEach((name) => {
        const opt = document.createElement('option');
        opt.value = name;
        opt.textContent = name;
        if (name === current) {
            opt.selected = true;
        }
        sel.appendChild(opt);
    });
}

/**
 * Render the HMI operator panel into container.
 *
 * @param {Element} container target container
 * @param {object} program valid program with program.panel
 * @param {{editable: boolean, switches: Object<string, boolean>}} opts options
 */
export function renderPanel(container, program, opts) {
    const panel = program.panel;
    if (!panel) {
        container.hidden = true;
        container.replaceChildren();
        return;
    }
    container.hidden = false;
    const head = document.createElement('div');
    head.className = 'plclab-panel-head';
    head.textContent = panel.title || t('panel_title');

    const grid = document.createElement('div');
    grid.className = 'plclab-hmi-grid';
    panel.elements.forEach((el) => {
        const card = document.createElement('div');
        card.className = 'plclab-hmi-card';
        card.setAttribute('data-hmi-id', el.id);
        card.setAttribute('data-hmi-kind', el.kind);
        card.setAttribute('data-hmi-tag', el.tag);

        const cap = document.createElement('div');
        cap.className = 'plclab-hmi-cap';
        cap.textContent = el.label || el.tag;
        card.append(cap, buildWidget(el, opts.switches));

        if (opts.editable) {
            const foot = document.createElement('div');
            foot.className = 'plclab-hmi-edit';
            const sel = document.createElement('select');
            sel.className = 'custom-select custom-select-sm';
            sel.setAttribute('data-action', 'panelrebind');
            sel.setAttribute('data-hmi-id', el.id);
            sel.setAttribute('aria-label', t('panel_bind', el.label || el.id));
            fillTagOptions(sel, compatibleTags(program, el.kind), el.tag);

            const del = document.createElement('button');
            del.type = 'button';
            del.className = 'btn btn-sm btn-outline-danger';
            del.setAttribute('data-action', 'paneldel');
            del.setAttribute('data-hmi-id', el.id);
            del.setAttribute('aria-label', t('panel_delete', el.label || el.id));
            del.textContent = 'x';
            foot.append(sel, del);
            card.appendChild(foot);
        }
        grid.appendChild(card);
    });

    const parts = [head, grid];
    if (opts.editable) {
        parts.push(buildAddBar(program));
    }
    container.replaceChildren(...parts);
}

/**
 * Update all live HMI widgets from the latest PLC snapshot and switch states.
 *
 * @param {Element} container panel container
 * @param {object} panel program.panel
 * @param {Object<string, number>} snap snapshot(compiled, state)
 * @param {Object<string, boolean>} switches current switch states
 */
export function updatePanel(container, panel, snap, switches) {
    if (!panel) {
        return;
    }
    panel.elements.forEach((el) => {
        const card = container.querySelector(`.plclab-hmi-card[data-hmi-id="${el.id}"]`);
        if (!card) {
            return;
        }
        const val = snap[el.tag] !== undefined ? snap[el.tag] : 0;
        const suffix = el.unit ? ' ' + el.unit : '';
        if (el.kind === 'button' && el.mode === 'toggle') {
            const btn = card.querySelector('.plclab-hmi-btn');
            const on = Boolean(switches[el.tag]);
            btn.setAttribute('aria-pressed', on ? 'true' : 'false');
            btn.classList.toggle('active', on);
        } else if (el.kind === 'lamp') {
            card.querySelector('[data-hmi-part="lamp"]').classList.toggle('plclab-hmi-on', val === 1);
        } else if (el.kind === 'numeric') {
            card.querySelector('[data-hmi-part="num"]').textContent = String(val) + suffix;
        } else if (el.kind === 'gauge') {
            const min = el.min !== undefined ? el.min : 0;
            const max = el.max !== undefined ? el.max : 100;
            const frac = Math.min(Math.max((val - min) / (max - min), 0), 1);
            const angle = Math.round(frac * 180);
            card.querySelector('[data-hmi-part="needle"]').setAttribute('transform', `rotate(${angle} 60 62)`);
            card.querySelector('[data-hmi-part="gval"]').textContent = String(val) + suffix;
        } else if (el.kind === 'bar') {
            const min = el.min !== undefined ? el.min : 0;
            const max = el.max !== undefined ? el.max : 100;
            const pct = Math.round(Math.min(Math.max((val - min) / (max - min), 0), 1) * 100);
            card.querySelector('[data-hmi-part="barfill"]').style.width = pct + '%';
            card.querySelector('[data-hmi-part="bval"]').textContent = String(val) + suffix;
        }
    });
}
