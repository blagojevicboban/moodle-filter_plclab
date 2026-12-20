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
 * The timing diagram: a record of the signals of a run and its drawing as an SVG with a cursor. The record is made from
 * virtual time (scans), so the speed of the run and pauses never change it.
 *
 * @module     filter_plclab/ui/timing-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {t} from './strings-lazy';

const NS = 'http://www.w3.org/2000/svg';
export const LABEL_W = 92;
export const PLOT_W = 560;
const ROW_H = 24;
const TOP = 18;
const PAD = 4;
const RIGHT = 20;
export const MAX_SCANS = 6000;

/**
 * An SVG element with attributes.
 *
 * @param {string} name element name
 * @param {Object<string, (string|number)>} attrs attributes
 * @param {string} [text] text content
 * @returns {SVGElement}
 */
function el(name, attrs, text = undefined) {
    const node = document.createElementNS(NS, name);
    Object.keys(attrs).forEach((key) => node.setAttribute(key, String(attrs[key])));
    if (text !== undefined) {
        node.textContent = text;
    }
    return node;
}

/**
 * The record of one run: one sample per scan, the last MAX_SCANS scans are kept.
 */
export class Trace {
    /**
     * @param {object} compiled result of compile()
     */
    constructor(compiled) {
        this.scanMs = compiled.scanMs;
        this.rows = [
            // Only bit tags are drawn as pulses; word tags have values, not levels.
            ...compiled.tags.map((tag, i) => ({name: tag.name, index: i, block: false, bit: tag.type === 'BOOL'}))
                .filter((row) => row.bit),
            ...compiled.blocks.map((block, i) => ({name: block.name, index: i, block: true, type: block.type})),
        ];
        this.samples = [];
        this.dropped = 0;
    }

    /**
     * Record the state after a scan.
     *
     * @param {object} state run state
     */
    record(state) {
        this.samples.push(this.rows.map((row) => {
            if (!row.block) {
                return {v: state.values[row.index]};
            }
            const st = state.blocks[row.index];
            const timer = row.type !== 'CTU' && row.type !== 'CTD' && row.type !== 'CTUD';
            return {v: st.q, n: timer ? st.et : st.cv};
        }));
        if (this.samples.length > MAX_SCANS) {
            this.samples.shift();
            this.dropped++;
        }
    }

    /**
     * Number of samples kept.
     *
     * @returns {number}
     */
    get length() {
        return this.samples.length;
    }

    /**
     * Start time (ms) of the scan of a sample.
     *
     * @param {number} k sample index
     * @returns {number}
     */
    timeOf(k) {
        return (this.dropped + k) * this.scanMs;
    }

    /**
     * Time (ms) of the first and last sample kept.
     *
     * @returns {{first: number, last: number}}
     */
    span() {
        return {first: this.timeOf(0), last: this.timeOf(Math.max(this.samples.length - 1, 0))};
    }

    /**
     * Index of the sample whose scan contains the time, clamped to the samples kept.
     *
     * @param {number} time ms
     * @returns {number}
     */
    indexAt(time) {
        return Math.min(Math.max(Math.floor(time / this.scanMs) - this.dropped, 0), this.samples.length - 1);
    }
}

/**
 * Draw the diagram into a container (its content is replaced).
 *
 * @param {Element} host container
 * @param {Trace} trace the record
 * @param {{windowMs: number, cursor: (number|null)}} options window in ms and the cursor time (null: latest scan)
 * @returns {{cursor: number, start: number, end: number}} the cursor time that was drawn and the visible time range
 */
export function drawTiming(host, trace, options) {
    host.replaceChildren();
    if (trace.length === 0) {
        const note = document.createElement('p');
        note.className = 'text-muted';
        note.textContent = t('timingempty');
        host.appendChild(note);
        return {cursor: 0, start: 0, end: 0};
    }
    const {last} = trace.span();
    const end = Math.max(last + trace.scanMs, options.windowMs);
    const start = end - options.windowMs;
    const cursor = options.cursor === null ? last : Math.min(Math.max(options.cursor, trace.span().first), last);
    const rows = options.visibleTags ? trace.rows.filter((r) => options.visibleTags.has(r.name)) : trace.rows;
    const width = LABEL_W + PLOT_W + RIGHT;
    const height = TOP + Math.max(rows.length, 1) * ROW_H + PAD;
    const svg = el('svg', {
        viewBox: `0 0 ${width} ${height}`, width, height, 'class': 'plclab-timing-svg', role: 'group', tabindex: 0,
        'aria-label': t('timingaria'),
    });
    const x = (time) => LABEL_W + ((time - start) / options.windowMs) * PLOT_W;
    drawAxis(svg, start, end, options.windowMs, x, height);
    rows.forEach((row, i) => drawRow(svg, trace, row, i, {start, end, x}));
    svg.appendChild(el('line', {x1: x(cursor), y1: TOP - 4, x2: x(cursor), y2: height - PAD, 'class': 'plclab-cursor'}));
    host.appendChild(svg);
    return {cursor, start, end};
}

/**
 * Draw the time axis with a tick about every fifth of the window.
 *
 * @param {SVGElement} svg drawing
 * @param {number} start start of the window in ms
 * @param {number} end end of the window in ms
 * @param {number} windowMs width of the window in ms
 * @param {function(number): number} x time to x
 * @param {number} height height of the drawing
 */
function drawAxis(svg, start, end, windowMs, x, height) {
    const step = windowMs / 5;
    for (let time = Math.ceil(start / step) * step; time <= end; time += step) {
        svg.appendChild(el('line', {x1: x(time), y1: TOP - 2, x2: x(time), y2: height - PAD, 'class': 'plclab-grid'}));
        svg.appendChild(el('text', {x: x(time), y: 10, 'text-anchor': 'middle', 'class': 'plclab-axis'},
            t('windowsec', Math.round(time / 100) / 10)));
    }
}

/**
 * Draw the label and the step line of one signal.
 *
 * @param {SVGElement} svg drawing
 * @param {Trace} trace the record
 * @param {object} row the signal
 * @param {number} i row number
 * @param {{start: number, end: number, x: function(number): number}} view visible range and scale
 */
function drawRow(svg, trace, row, i, view) {
    const top = TOP + i * ROW_H;
    const high = top + 4;
    const low = top + ROW_H - 6;
    svg.appendChild(el('text', {x: LABEL_W - 6, y: top + ROW_H / 2 + 4, 'text-anchor': 'end', 'class': 'plclab-signal'}, row.name));
    const first = trace.indexAt(view.start);
    const last = trace.indexAt(view.end);
    let path = '';
    let before = null;
    for (let k = first; k <= last; k++) {
        const value = trace.samples[k][i].v;
        const px = Math.max(view.x(trace.timeOf(k)), LABEL_W);
        if (before === null) {
            path += `M ${px} ${value ? high : low}`;
        } else if (value !== before) {
            path += ` H ${px} V ${value ? high : low}`;
        }
        before = value;
    }
    path += ` H ${LABEL_W + PLOT_W}`;
    svg.appendChild(el('path', {d: path, 'class': 'plclab-trace' + (row.block ? ' plclab-trace-block' : '')}));
}

/**
 * The text of the readout: the time and the value of every signal at the cursor.
 *
 * @param {Trace} trace the record
 * @param {number} time cursor time in ms
 * @returns {string}
 */
export function readout(trace, time) {
    if (trace.length === 0) {
        return '';
    }
    const sample = trace.samples[trace.indexAt(time)];
    const parts = trace.rows.map((row, i) => {
        const cell = sample[i];
        return row.name + '=' + cell.v + (cell.n === undefined ? '' : ' (' + cell.n + ')');
    });
    return t('cursorat', time) + ' ' + parts.join(', ');
}
