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
 * The PLCLab workspace: toolbar, ladder editor, scan simulation and tag monitor.
 *
 * @module     filter_plclab/ui/workspace-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import Templates from 'core/templates';
import Notification from 'core/notification';
import {
    validate, LEAVES, BLOCK_TYPES, BLOCK_OF, WORD_SLOTS, isWordKind, isWordAddr, ANALOG_MAX,
} from '../engine/program-lazy';
import {diagnose} from '../engine/diagnostics-lazy';
import {compile, createState, scan, snapshot} from '../engine/scan-lazy';
import {createProcess} from '../engine/process/models-lazy';
import {readOutputs} from '../engine/process/closedloop-lazy';
import {MAX_WIRES} from '../engine/wiring-lazy';
import {MAX_PANEL_ELEMENTS} from '../engine/panel-lazy';
import * as Edit from '../engine/edit-lazy';
import {renderRung, updateFlow, updateBlocks, leafElement} from './ladder-lazy';
import {renderScene, updateScene} from './scene-lazy';
import {renderWiring} from './wiring-lazy';
import {renderPanel, updatePanel, compatibleTags, fillTagOptions} from './panel-lazy';
import {themeButton} from '../theme-lazy';
import {fullscreenButton} from '../fullscreen-lazy';
import {Trace, drawTiming, readout, LABEL_W, PLOT_W} from './timing-lazy';
import {History} from './history-lazy';
import {PRESETS, findPreset} from './presets-lazy';
import {t} from './strings-lazy';

const FRAME_MS = 50;
const KINDS = Object.keys(LEAVES);
const SYMBOLS = {
    no: 'NO', nc: 'NC', p: 'P', n: 'N', coil: '( )', ncoil: '(/)', set: '(S)', reset: '(R)',
    ton: 'TON', tof: 'TOF', tp: 'TP', tonoff: 'TON/OF', blink: 'BLK', ctu: 'CTU', ctd: 'CTD', cres: 'CRES',
    eq: '=', ne: '<>', gt: '>', ge: '>=', lt: '<', le: '<=', add: '+', sub: '-', mul: '*', div: '/', mod: 'MOD', mov: 'MOV',
    scale: 'SCL',
};
const KIND_GROUPS = [
    {key: 'contacts', open: true, kinds: ['no', 'nc', 'p', 'n', 'coil', 'ncoil', 'set', 'reset']},
    {key: 'timers', open: false, kinds: ['ton', 'tof', 'tp', 'tonoff', 'blink']},
    {key: 'counters', open: false, kinds: ['ctu', 'ctd', 'cres']},
    {key: 'words', open: false, kinds: ['eq', 'ne', 'gt', 'ge', 'lt', 'le', 'add', 'sub', 'mul', 'div', 'mod', 'mov', 'scale']},
];
const COUNTER_TYPES = ['CTU', 'CTD', 'CTUD'];
const MAX_FRAME_SCANS = 500;
const AREAS = ['I', 'Q', 'M', 'IW', 'QW', 'MW'];

let counter = 0;

/**
 * Context of the workspace template: the exercise menu grouped by topic.
 *
 * @param {string} selected id of the selected preset
 * @returns {object[]} presetGroups
 */
function presetGroups(selected) {
    const groups = [];
    PRESETS.forEach((preset) => {
        let group = groups.find((g) => g.key === preset.group);
        if (!group) {
            group = {key: preset.group, label: t('presetgroup_' + preset.group), presets: []};
            groups.push(group);
        }
        group.presets.push({id: preset.id, label: t('preset_' + preset.id), selected: preset.id === selected});
    });
    return groups;
}

/**
 * Whether an instruction writes its tag.
 *
 * @param {string} kind instruction
 * @returns {boolean}
 */
const isCoil = (kind) => LEAVES[kind] === 'coil';

/**
 * Whether an instruction is a function block (timer or counter) that needs a block, not a tag.
 *
 * @param {string} kind instruction
 * @returns {boolean}
 */
const isBlockKind = (kind) => LEAVES[kind] === 'timer' || LEAVES[kind] === 'counter';

export class Workspace {
    /**
     * @param {Element} root container to fill
     * @param {object} [options] {program, preset, showPresets, readOnly, monitor, onChange}
     */
    constructor(root, options = {}) {
        this.root = root;
        this.options = options;
        this.editable = options.readOnly !== true;
        this.simulate = options.simulate !== false;
        this.showMonitor = options.monitor !== false;
        this.allowForce = options.allowForce !== false && this.editable;
        this.program = null;
        this.original = null;
        this.compiled = null;
        this.state = null;
        this.timer = null;
        this.history = new History();
        this.selection = {rung: -1, path: null};
        this.insertMode = 'series';
        this.tagName = '';
        this.switches = {};
        this.pushes = {};
        this.analog = {};
        this.forced = {};
        this.traced = null;
        this.token = 0;
        this.speed = 1;
        this.carry = 0;
        this.windowMs = 10000;
        this.cursor = null;
        this.trace = null;
        this.process = null;
        this.selectedPin = null;
        this.wiringChecked = false;
        this.ready = this.render().catch(Notification.exception);
    }

    /**
     * A region of the workspace.
     *
     * @param {string} name data-region value
     * @returns {Element}
     */
    region(name) {
        return this.root.querySelector(`[data-region="${name}"]`);
    }

    /**
     * Render the frame, attach the events and show the first program.
     *
     * @returns {Promise<void>}
     */
    async render() {
        const preset = this.options.preset && findPreset(this.options.preset) ? this.options.preset : PRESETS[0].id;
        const html = await Templates.renderForPromise('filter_plclab/workspace', {
            showPresets: this.options.showPresets !== false,
            editable: this.editable,
            simulate: this.simulate,
            showMonitor: this.showMonitor,
            uniq: 'u' + (++counter),
            presetGroups: presetGroups(preset),
            kindGroups: KIND_GROUPS.map((group) => ({
                key: group.key,
                label: t('palette_' + group.key),
                open: group.open,
                kinds: group.kinds.map((kind) => {
                    const idx = KINDS.indexOf(kind);
                    return {
                        kind,
                        symbol: SYMBOLS[kind],
                        label: t('instr_' + kind),
                        key: idx >= 0 && idx < 8 ? String(idx + 1) : '',
                    };
                }),
            })),
        });
        Templates.replaceNodeContents(this.root, html.html, html.js);
        this.uniq = 'u' + counter;
        this.mountToolbarTools();
        this.bind();
        await this.load(this.options.program || findPreset(preset).program, this.options.original || null);
    }

    /**
     * Mount the colour theme and full-screen buttons into the toolbar.
     */
    mountToolbarTools() {
        const tools = this.region('tools');
        const box = this.region('plclab');
        if (!tools || !box) {
            return;
        }
        tools.replaceChildren(
            themeButton({
                root: box,
                label: t('theme'),
                names: {vs: t('theme_vs'), 'vs-dark': t('theme_vs_dark'), 'hc-black': t('theme_hc_black')},
                className: 'btn btn-outline-secondary',
            }),
            fullscreenButton({
                root: box,
                label: t('fullscreen'),
                exitLabel: t('exitfullscreen'),
                className: 'btn btn-outline-secondary',
            })
        );
    }

    /**
     * Attach the event handlers.
     */
    bind() {
        this.root.addEventListener('click', (e) => this.onClick(e));
        this.root.addEventListener('change', (e) => this.onChange(e));
        this.root.addEventListener('input', (e) => this.onInput(e));
        this.root.addEventListener('keydown', (e) => this.onKeydown(e));
        this.root.addEventListener('keyup', (e) => this.onKeyup(e));
        this.root.addEventListener('pointerdown', (e) => this.onPointer(e, 1));
        ['pointerup', 'pointercancel', 'pointerleave'].forEach((type) => {
            this.root.addEventListener(type, (e) => this.onPointer(e, 0), true);
        });
    }

    /**
     * Show a program (a new one: the history is cleared and the run stops).
     *
     * @param {object} program plclab-v1 program
     * @param {?object} [original=null] optional starting program for Restore original
     * @returns {Promise<void>}
     */
    async load(program, original = null) {
        this.stop();
        this.history.clear();
        this.selection = {rung: -1, path: null};
        const problem = validate(program);
        if (problem !== null) {
            this.program = null;
            const ladder = this.region('ladder');
            const message = document.createElement('p');
            message.className = 'alert alert-danger';
            message.textContent = t('invalid', problem);
            ladder.replaceChildren(message);
            return;
        }
        this.program = Edit.prepare(program);
        this.original = original && validate(original) === null ? Edit.prepare(original) :
            JSON.parse(JSON.stringify(this.program));
        this.tagName = '';
        this.switches = {};
        this.pushes = {};
        this.analog = {};
        this.forced = {};
        this.traced = null;
        this.selectedPin = null;
        this.wiringChecked = false;
        await this.show();
    }

    /**
     * The program being shown, or null when the last one loaded was not valid.
     *
     * @returns {(object|null)}
     */
    getProgram() {
        return this.program;
    }

    /**
     * Compile the program, start a fresh run and redraw everything.
     *
     * @returns {Promise<void>}
     */
    async show() {
        const token = ++this.token;
        this.compiled = compile(this.program);
        this.state = createState(this.compiled);
        this.process = this.program.process ? createProcess(this.program.process) : null;
        this.trace = new Trace(this.compiled);
        if (this.traced === null) {
            this.traced = new Set([
                ...this.program.tags.filter((tg) => tg.type === 'BOOL').map((tg) => tg.name),
                ...(this.program.blocks || []).map((b) => b.name),
            ]);
        }
        this.cursor = null;
        this.renderSceneBox();
        this.renderPanelBox();
        this.renderWiringBox();
        this.buildLadder();
        this.updatePaletteConstraints();
        this.fillTagSelect();
        this.showWarnings();
        await this.renderMonitor();
        if (token === this.token) {
            this.applySelection(false);
            this.refresh();
            this.updateButtons();
        }
    }

    /**
     * Render or hide the process scene region for the current program.
     */
    renderSceneBox() {
        const box = this.region('scene');
        if (!box) {
            return;
        }
        if (this.process && this.simulate) {
            renderScene(box, this.process, this.switches);
        } else {
            box.hidden = true;
            box.replaceChildren();
        }
    }

    /**
     * Render or hide the HMI operator panel for the current program.
     */
    renderPanelBox() {
        const box = this.region('panel');
        if (!box) {
            return;
        }
        if (this.program && this.program.panel && this.simulate) {
            renderPanel(box, this.program, {editable: this.editable, switches: this.switches});
        } else {
            box.hidden = true;
            box.replaceChildren();
        }
    }

    /**
     * Render or hide the hardware wiring board for the current program.
     */
    renderWiringBox() {
        const box = this.region('wiring');
        if (!box) {
            return;
        }
        if (this.program && this.program.wiring) {
            renderWiring(box, this.program.wiring, {
                editable: this.editable,
                selectedPin: this.selectedPin,
                showCheck: this.wiringChecked,
            });
        } else {
            box.hidden = true;
            box.replaceChildren();
        }
    }

    /**
     * Draw the rungs.
     */
    buildLadder() {
        const ladder = this.region('ladder');
        ladder.replaceChildren();
        if (this.program.rungs.length === 0) {
            const empty = document.createElement('p');
            empty.textContent = t('empty');
            ladder.appendChild(empty);
        }
        this.compiled.rungs.forEach((rung, r) => {
            const row = document.createElement('div');
            row.className = 'plclab-rung';
            row.setAttribute('data-rung', r);
            const head = document.createElement('button');
            head.type = 'button';
            head.className = 'btn btn-sm btn-link plclab-rung-label';
            head.setAttribute('data-action', 'selectrung');
            head.setAttribute('data-rung', r);
            head.setAttribute('aria-label', t('rungselect', r + 1));
            head.textContent = t('rung', r + 1);
            const holder = document.createElement('div');
            holder.className = 'plclab-rung-scroll';
            const svg = renderRung(rung, r, {compiled: this.compiled});
            svg.querySelectorAll('.plclab-leaf').forEach((leaf) => this.labelLeaf(leaf, false));
            holder.appendChild(svg);
            row.append(head, holder);
            if (rung.children.length === 0 && this.editable) {
                const hint = document.createElement('span');
                hint.className = 'plclab-empty text-muted';
                hint.textContent = t('emptyrung');
                row.appendChild(hint);
            }
            ladder.appendChild(row);
        });
    }

    /**
     * Set the accessible name of a leaf from its instruction, tag and power state.
     *
     * @param {Element} leaf leaf element
     * @param {boolean} on whether power passes
     */
    labelLeaf(leaf, on) {
        leaf.setAttribute('aria-label', t('leaflabel', {
            kind: t('instr_' + leaf.getAttribute('data-kind')),
            tag: leaf.getAttribute('data-tag'),
            power: t(on ? 'power_on' : 'power_off'),
        }));
    }

    /**
     * Fill the tag menu of the palette.
     */
    fillTagSelect() {
        const select = this.region('tagselect');
        if (!select) {
            return;
        }
        select.replaceChildren();
        this.program.tags.forEach((tag) => {
            const option = document.createElement('option');
            option.value = tag.name;
            option.textContent = tag.name + ' (' + tag.addr + ')';
            select.appendChild(option);
        });
        (this.program.blocks || []).forEach((block) => {
            const option = document.createElement('option');
            option.value = block.name;
            option.textContent = block.name + ' (' + block.type + ')';
            select.appendChild(option);
        });
        if (!this.hasName(this.tagName)) {
            this.tagName = this.program.tags.length > 0 ? this.program.tags[0].name : '';
        }
        select.value = this.tagName;
    }

    /**
     * Whether a name is a tag or a function block of the program.
     *
     * @param {string} name name
     * @returns {boolean}
     */
    hasName(name) {
        return this.program.tags.some((tag) => tag.name === name) || (this.program.blocks || []).some((b) => b.name === name);
    }

    /**
     * Show a warning for every tag that is written by two coils.
     */
    showWarnings() {
        const box = this.region('warnings');
        box.replaceChildren();
        diagnose(this.program).forEach((f) => {
            const warning = document.createElement('p');
            warning.className = 'alert alert-warning plclab-warning';
            if (f.code === 'double_coil') {
                warning.textContent = t('doublecoil', f.tag);
            } else if (f.code === 'unreachable_rung') {
                warning.textContent = t('diag_unreachable_rung', {rung: f.rung, tag: f.tag});
            } else {
                warning.textContent = t('diag_' + f.code, f.tag);
            }
            box.appendChild(warning);
        });
    }

    /**
     * Render the tag monitor with its template.
     *
     * @returns {Promise<void>}
     */
    async renderMonitor() {
        const box = this.region('monitor');
        if (!this.showMonitor) {
            box.hidden = true;
            return;
        }
        const used = Edit.usedTags(this.program);
        const html = await Templates.renderForPromise('filter_plclab/monitor', {
            editable: this.editable,
            uniq: this.uniq,
            hasForces: this.allowForce && Object.keys(this.forced).length > 0,
            tags: this.program.tags.map((tag) => {
                const isWord = isWordAddr(tag.addr);
                const isIn = tag.addr.charAt(0) === 'I';
                const isForced = Object.prototype.hasOwnProperty.call(this.forced, tag.name);
                return {
                    name: tag.name,
                    addr: tag.addr,
                    type: tag.type,
                    isWord,
                    isInput: isIn && !isWord,
                    isAnalogIn: isIn && isWord,
                    canForce: this.allowForce && !isIn,
                    forced: isForced,
                    forceVal: isForced ? this.forced[tag.name] : 0,
                    forceLabel: t('forceof', tag.name),
                    forceValLabel: t('forcevalof', tag.name),
                    traceable: !isWord,
                    traced: !this.traced || this.traced.has(tag.name),
                    traceLabel: t('traceof', tag.name),
                    analog: this.analog[tag.name] || 0,
                    analogMax: ANALOG_MAX,
                    analogLabel: t('analogof', tag.name),
                    on: Boolean(this.switches[tag.name]),
                    deletable: this.editable && !used.has(tag.name),
                    switchLabel: t('switchof', tag.name),
                    pushLabel: t('pushof', tag.name),
                    deleteLabel: t('deletetagof', tag.name),
                };
            }),
            areas: AREAS.map((value) => ({value, label: t('area_' + value)})),
            hasBlocks: (this.program.blocks || []).length > 0,
            blocks: (this.program.blocks || []).map((block) => ({
                name: block.name,
                type: block.type,
                isCounter: BLOCK_TYPES[block.type] === 'counter',
                typeOptions: COUNTER_TYPES.map((value) => ({value, selected: value === block.type})),
                pt: block.pt,
                pt2: block.pt2,
                hasPt2: block.pt2 !== undefined,
                deletable: this.editable && !used.has(block.name),
                typeLabel: t('blocktypeof', block.name),
                presetLabel: t('presetof', block.name),
                preset2Label: t('preset2of', block.name),
                deleteLabel: t('deleteblockof', block.name),
            })),
        });
        Templates.replaceNodeContents(box, html.html, html.js);
    }

    /**
     * The values of the input tags: a switch or a held push button makes an input 1.
     *
     * @returns {Object<string, number>}
     */
    effectiveInputs() {
        const inputs = {};
        this.program.tags.forEach((tag) => {
            if (isWordAddr(tag.addr)) {
                inputs[tag.name] = this.analog[tag.name] || 0;
            } else if (tag.addr.charAt(0) === 'I') {
                inputs[tag.name] = this.switches[tag.name] || this.pushes[tag.name] ? 1 : 0;
            }
        });
        return inputs;
    }

    /**
     * Run some scans and show the result.
     *
     * @param {number} count number of scans
     */
    tick(count) {
        if (!this.program) {
            return;
        }
        const ext = this.effectiveInputs();
        const forced = this.allowForce && Object.keys(this.forced).length > 0 ? this.forced : null;
        for (let i = 0; i < count; i++) {
            const inputs = this.process ? {...ext, ...this.process.sensors()} : ext;
            scan(this.compiled, this.state, inputs, forced);
            if (this.process) {
                this.process.step({...ext, ...readOutputs(this.compiled, this.state)}, this.compiled.scanMs);
            }
            this.trace.record(this.state);
        }
        this.refresh();
    }

    /**
     * Colour the ladder, update the values and the counters from the run state.
     */
    refresh() {
        if (!this.program) {
            return;
        }
        updateFlow(this.region('ladder'), this.state.flow, (leaf, on) => this.labelLeaf(leaf, on));
        updateBlocks(this.region('ladder'), this.compiled.blocks, this.state.blocks);
        this.refreshBlockRows();
        this.refreshTiming();
        if (this.process && this.region('scene')) {
            updateScene(this.region('scene'), this.process, this.switches);
        }
        if (this.program.panel && this.region('panel')) {
            updatePanel(this.region('panel'), this.program.panel, snapshot(this.compiled, this.state), this.switches);
        }
        this.root.querySelectorAll('tr[data-tag] .plclab-value').forEach((cell) => {
            const tag = cell.closest('tr').getAttribute('data-tag');
            const index = this.compiled.index[tag];
            const value = this.state.values[index];
            cell.textContent = String(value);
            cell.classList.toggle('plclab-value-on', value === 1 && this.compiled.tags[index].type === 'BOOL');
        });
        const counterBox = this.region('counter');
        if (counterBox) {
            counterBox.textContent = [t(this.timer ? 'status_running' : 'status_stopped'), t('scancount', this.state.scans),
                t('timems', this.state.time)].join(' | ');
        }
    }

    /**
     * Update the output and the value cells of the function block table.
     */
    refreshBlockRows() {
        this.root.querySelectorAll('tr[data-block]').forEach((row) => {
            const i = this.compiled.bindex[row.getAttribute('data-block')];
            if (i === undefined) {
                return;
            }
            const st = this.state.blocks[i];
            const timer = BLOCK_TYPES[this.compiled.blocks[i].type] === 'timer';
            const out = row.querySelector('.plclab-block-q');
            out.textContent = String(st.q);
            out.classList.toggle('plclab-value-on', st.q === 1);
            row.querySelector('.plclab-block-v').textContent = String(timer ? st.et : st.cv);
        });
    }

    /**
     * Draw the timing diagram and its readout (only while the section is open).
     */
    refreshTiming() {
        const box = this.region('timing');
        const section = this.region('timingbox');
        if (!box || !section || !section.open) {
            return;
        }
        const drawn = drawTiming(box, this.trace, {windowMs: this.windowMs, cursor: this.cursor, visibleTags: this.traced});
        this.region('timingreadout').textContent = readout(this.trace, drawn.cursor);
        this.region('timingfollow').hidden = this.cursor === null;
    }

    /**
     * Move the cursor of the timing diagram to a time (null: follow the latest scan).
     *
     * @param {(number|null)} time ms
     */
    moveCursor(time) {
        this.cursor = time;
        this.refreshTiming();
    }

    /**
     * Click on the timing diagram: put the cursor at the time under the pointer.
     *
     * @param {MouseEvent} e click
     */
    timingClick(e) {
        const svg = e.target.closest('.plclab-timing-svg');
        if (!svg || this.trace.length === 0) {
            return;
        }
        const box = svg.getBoundingClientRect();
        const vb = svg.viewBox.baseVal;
        const x = ((e.clientX - box.left) / box.width) * vb.width;
        const {last} = this.trace.span();
        const end = Math.max(last + this.trace.scanMs, this.windowMs);
        const time = end - this.windowMs + ((x - LABEL_W) / PLOT_W) * this.windowMs;
        this.moveCursor(Math.floor(time / this.trace.scanMs) * this.trace.scanMs);
    }

    /**
     * Keys on the timing diagram: arrows move the cursor by a scan (Shift: ten scans), Home and End go to the ends,
     * Escape follows the run again.
     *
     * @param {KeyboardEvent} e key down
     * @returns {boolean} whether the key was used
     */
    timingKey(e) {
        if (this.trace.length === 0) {
            return false;
        }
        const {first, last} = this.trace.span();
        const now = this.cursor === null ? last : this.cursor;
        const step = this.trace.scanMs * (e.shiftKey ? 10 : 1);
        const moves = {
            ArrowLeft: Math.max(first, now - step), ArrowRight: Math.min(last, now + step), Home: first, End: last,
        };
        if (e.key === 'Escape') {
            this.moveCursor(null);
        } else if (moves[e.key] !== undefined) {
            this.moveCursor(moves[e.key]);
        } else {
            return false;
        }
        return true;
    }

    /**
     * Start the run: scans are done in real time (a frame every 50 ms, several scans per frame).
     */
    run() {
        if (this.timer || !this.program) {
            return;
        }
        this.timer = window.setInterval(() => {
            if (!this.root.isConnected) {
                this.stop();
                return;
            }
            // Virtual time runs at "speed" times real time; the fraction of a scan is carried to the next frame.
            this.carry += (FRAME_MS * this.speed) / this.compiled.scanMs;
            const count = Math.min(Math.floor(this.carry), MAX_FRAME_SCANS);
            this.carry = Math.min(this.carry - count, 1);
            if (count > 0) {
                this.tick(count);
            }
        }, FRAME_MS);
        this.refresh();
    }

    /**
     * Stop the run (the state stays).
     */
    stop() {
        if (this.timer) {
            window.clearInterval(this.timer);
            this.timer = null;
            this.refresh();
        }
    }

    /**
     * Start from the beginning: every tag 0, time 0.
     */
    restart() {
        if (!this.program) {
            return;
        }
        this.state = createState(this.compiled);
        if (this.process) {
            this.process.reset();
        }
        this.trace = new Trace(this.compiled);
        if (this.traced === null) {
            this.traced = new Set([
                ...this.program.tags.filter((tg) => tg.type === 'BOOL').map((tg) => tg.name),
                ...(this.program.blocks || []).map((b) => b.name),
            ]);
        }
        this.cursor = null;
        this.carry = 0;
        this.refresh();
    }

    /**
     * Say something in the status region (an empty text clears it).
     *
     * @param {string} text message
     */
    say(text) {
        this.region('status').textContent = text;
    }

    /**
     * Enable or disable the undo and redo buttons.
     */
    updateButtons() {
        const can = this.history.can();
        const undo = this.root.querySelector('[data-action="undo"]');
        const redo = this.root.querySelector('[data-action="redo"]');
        const restore = this.root.querySelector('[data-action="restore"]');
        if (undo) {
            undo.disabled = !can.undo;
            redo.disabled = !can.redo;
        }
        if (restore) {
            restore.disabled = !this.original || !this.program ||
                JSON.stringify(this.program) === JSON.stringify(this.original);
        }
    }

    /**
     * Restore the program to the starting state of the current exercise or question.
     *
     * @returns {Promise<void>}
     */
    async restoreOriginal() {
        if (!this.editable || !this.original) {
            return;
        }
        this.stop();
        this.history.clear();
        this.selection = {rung: -1, path: null};
        this.program = JSON.parse(JSON.stringify(this.original));
        this.switches = {};
        this.pushes = {};
        this.analog = {};
        this.forced = {};
        this.traced = null;
        this.selectedPin = null;
        this.wiringChecked = false;
        this.say('');
        await this.show();
        this.changed();
    }

    /**
     * Notify the owner (the question attempt) about a changed program.
     */
    changed() {
        if (this.options.onChange) {
            this.options.onChange(JSON.parse(JSON.stringify(this.program)));
        }
    }

    /**
     * Make a program the current one after an edit, with undo.
     *
     * @param {object} program the new program
     * @param {{rung: number, path: (number[]|null)}} selection what to select afterwards
     * @returns {Promise<void>}
     */
    async commit(program, selection) {
        this.history.push(this.program);
        this.program = program;
        this.selection = selection;
        this.say('');
        await this.show();
        this.applySelection(true);
        this.changed();
    }

    /**
     * Go back or forward in the history.
     *
     * @param {boolean} forward true for redo
     * @returns {Promise<void>}
     */
    async travel(forward) {
        const program = forward ? this.history.redo(this.program) : this.history.undo(this.program);
        if (program === null) {
            return;
        }
        this.program = program;
        this.selection = {rung: Math.min(this.selection.rung, program.rungs.length - 1), path: null};
        await this.show();
        this.changed();
    }

    /**
     * Mark the selected rung and leaf, keep one leaf in the tab order and optionally move the focus there.
     *
     * @param {boolean} focus whether to focus the selected element
     */
    applySelection(focus) {
        const ladder = this.region('ladder');
        if (!ladder || !this.program) {
            return;
        }
        if (this.selection.rung >= this.program.rungs.length) {
            this.selection = {rung: -1, path: null};
        }
        ladder.querySelectorAll('.plclab-selected, .plclab-rung-selected').forEach((node) => {
            node.classList.remove('plclab-selected', 'plclab-rung-selected');
        });
        const leaves = ladder.querySelectorAll('.plclab-leaf');
        leaves.forEach((leaf) => leaf.setAttribute('tabindex', '-1'));
        const {rung, path} = this.selection;
        const row = rung >= 0 ? ladder.querySelector(`.plclab-rung[data-rung="${rung}"]`) : null;
        const leaf = row && path !== null ? leafElement(ladder, rung, path) : null;
        if (row) {
            row.classList.add('plclab-rung-selected');
        }
        if (leaf) {
            leaf.classList.add('plclab-selected');
            leaf.setAttribute('tabindex', '0');
            this.tagName = leaf.getAttribute('data-tag');
            this.fillTagSelect();
        } else if (leaves.length > 0) {
            leaves[0].setAttribute('tabindex', '0');
        }
        this.renderOperands();
        if (focus) {
            const target = leaf || (row && row.querySelector('.plclab-rung-label'));
            if (target) {
                target.focus();
            }
        }
    }

    /**
     * Select a rung, or a leaf of a rung.
     *
     * @param {number} rung rung index
     * @param {(number[]|null)} path path of the leaf, or null for the whole rung
     * @param {boolean} focus whether to move the focus
     */
    select(rung, path, focus) {
        this.selection = {rung, path};
        this.applySelection(focus);
    }

    /**
     * Click handler for the whole workspace (event delegation).
     *
     * @param {Event} e click
     */
    onClick(e) {
        if (e.target.closest('.plclab-timing-svg')) {
            this.timingClick(e);
            return;
        }
        const target = e.target.closest('[data-action], .plclab-leaf');
        if (!target || !this.root.contains(target)) {
            return;
        }
        if (target.classList.contains('plclab-leaf')) {
            const path = target.getAttribute('data-path');
            this.select(Number(target.getAttribute('data-rung')), path === '' ? [] : path.split('.').map(Number), true);
            return;
        }
        const action = target.getAttribute('data-action');
        const handlers = {
            run: () => this.run(),
            stop: () => this.stop(),
            step: () => {
                this.stop();
                this.tick(1);
            },
            reset: () => this.restart(),
            undo: () => this.travel(false),
            redo: () => this.travel(true),
            restore: () => this.restoreOriginal(),
            exportjson: () => this.exportJson(),
            copyjson: () => this.copyJson(),
            exportsvg: () => this.exportSvg(),
            importjson: () => this.triggerImport(),
            insert: () => this.insertKind(target.getAttribute('data-kind'), this.insertMode === 'branch'),
            'delete': () => this.removeSelected(),
            addrung: () => this.addRungOp(),
            removerung: () => this.removeRungOp(),
            rungup: () => this.moveRungOp(-1),
            rungdown: () => this.moveRungOp(1),
            selectrung: () => this.select(Number(target.getAttribute('data-rung')), null, false),
            addtag: () => this.addTagOp(),
            deltag: () => this.removeTagOp(target.getAttribute('data-tag')),
            delblock: () => this.removeBlockOp(target.getAttribute('data-block')),
            timingfollow: () => this.moveCursor(null),
            scenetoggle: () => this.toggleSceneSwitch(target.getAttribute('data-tag')),
            wiringpin: () => this.wiringPinOp(target.getAttribute('data-ep')),
            wiringdel: () => this.wiringDeleteOp(Number(target.getAttribute('data-wire'))),
            wiringclear: () => this.wiringClearOp(),
            wiringcheck: () => {
                this.wiringChecked = true;
                this.renderWiringBox();
            },
            paneladd: () => this.panelAddOp(),
            paneldel: () => this.panelDeleteOp(target.getAttribute('data-hmi-id')),
            clearforce: () => this.clearForceOp(),
            forceval: () => target.tagName === 'BUTTON' ? this.flipForceBool(target.getAttribute('data-tag')) : null,
        };
        if (handlers[action]) {
            Promise.resolve(handlers[action]()).catch(Notification.exception);
        }
    }

    /**
     * Toggle an input switch from a process scene control button and sync the monitor checkbox.
     *
     * @param {string} tag input tag name
     */
    toggleSceneSwitch(tag) {
        this.switches[tag] = !this.switches[tag];
        const box = this.root.querySelector(`input[data-action="switch"][data-tag="${tag}"]`);
        if (box) {
            box.checked = this.switches[tag];
        }
        if (this.process && this.region('scene')) {
            updateScene(this.region('scene'), this.process, this.switches);
        }
        if (this.program && this.program.panel && this.region('panel')) {
            updatePanel(this.region('panel'), this.program.panel, snapshot(this.compiled, this.state), this.switches);
        }
    }

    /**
     * Add a new HMI element from the inline panel editor bar.
     *
     * @returns {Promise<void>}
     */
    async panelAddOp() {
        if (!this.editable || !this.program || !this.program.panel) {
            return;
        }
        if (this.program.panel.elements.length >= MAX_PANEL_ELEMENTS) {
            return;
        }
        const kind = this.root.querySelector('[data-action="paneladdkind"]')?.value || 'lamp';
        const tag = this.region('paneltag')?.value || '';
        if (!tag) {
            return;
        }
        const label = (this.region('panellabel')?.value || '').trim().slice(0, 40) || tag;
        const copy = JSON.parse(JSON.stringify(this.program));
        const used = new Set(copy.panel.elements.map((e) => e.id));
        let n = copy.panel.elements.length + 1;
        while (used.has('e' + n)) {
            n++;
        }
        const item = {id: 'e' + n, kind, label, tag};
        if (kind === 'gauge' || kind === 'bar') {
            item.min = 0;
            item.max = 100;
        }
        copy.panel.elements.push(item);
        await this.commit(copy, this.selection);
    }

    /**
     * Delete an HMI element by id.
     *
     * @param {string} id element id
     * @returns {Promise<void>}
     */
    async panelDeleteOp(id) {
        if (!this.editable || !this.program || !this.program.panel) {
            return;
        }
        const copy = JSON.parse(JSON.stringify(this.program));
        copy.panel.elements = copy.panel.elements.filter((e) => e.id !== id);
        await this.commit(copy, this.selection);
    }

    /**
     * Rebind an HMI element to a different tag.
     *
     * @param {string} id element id
     * @param {string} tag new tag name
     * @returns {Promise<void>}
     */
    async panelRebindOp(id, tag) {
        if (!this.editable || !this.program || !this.program.panel || !tag) {
            return;
        }
        const copy = JSON.parse(JSON.stringify(this.program));
        const el = copy.panel.elements.find((e) => e.id === id);
        if (el) {
            el.tag = tag;
            await this.commit(copy, this.selection);
        }
    }

    /**
     * Select a wiring terminal pin or add a wire between two selected pins.
     *
     * @param {string} ep endpoint id ("PLC.L+", "PSU.+", ...)
     * @returns {Promise<void>}
     */
    async wiringPinOp(ep) {
        if (!this.editable || !this.program || !this.program.wiring || !ep) {
            return;
        }
        if (!this.selectedPin || this.selectedPin === ep) {
            this.selectedPin = this.selectedPin === ep ? null : ep;
            this.renderWiringBox();
            return;
        }
        const first = this.selectedPin;
        this.selectedPin = null;
        const copy = JSON.parse(JSON.stringify(this.program));
        const exists = copy.wiring.wires.some((w) =>
            (w.from === first && w.to === ep) || (w.from === ep && w.to === first));
        if (!exists && copy.wiring.wires.length < MAX_WIRES) {
            copy.wiring.wires.push({from: first, to: ep});
            await this.commit(copy, this.selection);
        } else {
            this.renderWiringBox();
        }
    }

    /**
     * Remove one wire from the wiring diagram by index.
     *
     * @param {number} idx wire index
     * @returns {Promise<void>}
     */
    async wiringDeleteOp(idx) {
        if (!this.editable || !this.program || !this.program.wiring) {
            return;
        }
        const copy = JSON.parse(JSON.stringify(this.program));
        if (idx >= 0 && idx < copy.wiring.wires.length) {
            copy.wiring.wires.splice(idx, 1);
            await this.commit(copy, this.selection);
        }
    }

    /**
     * Clear all wires from the wiring diagram.
     *
     * @returns {Promise<void>}
     */
    async wiringClearOp() {
        if (!this.editable || !this.program || !this.program.wiring) {
            return;
        }
        const copy = JSON.parse(JSON.stringify(this.program));
        copy.wiring.wires = [];
        this.selectedPin = null;
        await this.commit(copy, this.selection);
    }

    /**
     * Enable or disable forcing a tag in sandbox mode.
     *
     * @param {string} tag tag name
     * @param {boolean} on whether forced
     * @returns {Promise<void>}
     */
    async toggleForceOp(tag, on) {
        if (!this.allowForce || !tag) {
            return;
        }
        if (on) {
            const def = this.program.tags.find((tg) => tg.name === tag);
            this.forced[tag] = def && def.type === 'BOOL' ? 1 : 0;
        } else {
            delete this.forced[tag];
        }
        await this.renderMonitor();
        this.refresh();
    }

    /**
     * Toggle a forced BOOL tag value between 0 and 1.
     *
     * @param {string} tag tag name
     * @returns {Promise<void>}
     */
    async flipForceBool(tag) {
        if (!this.allowForce || !Object.prototype.hasOwnProperty.call(this.forced, tag)) {
            return;
        }
        this.forced[tag] = this.forced[tag] ? 0 : 1;
        await this.renderMonitor();
        this.refresh();
    }

    /**
     * Remove all active tag forces.
     *
     * @returns {Promise<void>}
     */
    async clearForceOp() {
        this.forced = {};
        await this.renderMonitor();
        this.refresh();
    }

    /**
     * Show or hide a tag in the timing diagram trace.
     *
     * @param {string} tag tag name
     * @param {boolean} on whether visible
     */
    toggleTrace(tag, on) {
        if (!this.traced) {
            return;
        }
        if (on) {
            this.traced.add(tag);
        } else {
            this.traced.delete(tag);
        }
        this.refreshTiming();
    }

    /**
     * Change handler: exercise menu, tag menu, insert mode and the input switches.
     *
     * @param {Event} e change
     */
    onChange(e) {
        const target = e.target;
        const action = target.getAttribute('data-action');
        const handlers = {
            preset: () => this.load(findPreset(target.value).program).then(() => this.changed()),
            importfile: () => this.importFile(target),
            mode: () => {
                this.insertMode = target.value;
            },
            'switch': () => this.switchChanged(target),
            paneladdkind: () => {
                const sel = this.region('paneltag');
                if (sel && this.program) {
                    fillTagOptions(sel, compatibleTags(this.program, target.value), '');
                }
            },
            panelrebind: () => this.panelRebindOp(target.getAttribute('data-hmi-id'), target.value),
            force: () => this.toggleForceOp(target.getAttribute('data-tag'), target.checked),
            forceval: () => {
                if (target.tagName === 'INPUT') {
                    this.forced[target.getAttribute('data-tag')] = Math.trunc(Number(target.value)) || 0;
                }
            },
            trace: () => this.toggleTrace(target.getAttribute('data-tag'), target.checked),
            speed: () => {
                this.speed = Number(target.value);
            },
            window: () => {
                this.windowMs = Number(target.value) * 1000;
                this.refreshTiming();
            },
            operand: () => this.operandChanged(target),
            analog: () => this.setAnalog(target),
            blockpreset: () => this.blockChanged(target),
            blocktype: () => this.blockChanged(target),
        };
        if (handlers[action]) {
            Promise.resolve(handlers[action]()).catch(Notification.exception);
        } else if (target.getAttribute('data-region') === 'tagselect') {
            this.tagChosen(target.value).catch(Notification.exception);
        }
    }

    /**
     * Handle a monitor switch toggle and keep scene/panel toggles synchronized.
     *
     * @param {HTMLInputElement} target switch checkbox
     */
    switchChanged(target) {
        this.switches[target.getAttribute('data-tag')] = target.checked;
        if (this.process && this.region('scene')) {
            updateScene(this.region('scene'), this.process, this.switches);
        }
        if (this.program && this.program.panel && this.region('panel')) {
            updatePanel(this.region('panel'), this.program.panel, snapshot(this.compiled, this.state), this.switches);
        }
    }

    /**
     * Pointer handler for the push buttons: the input is 1 while the button is held.
     *
     * @param {PointerEvent} e pointer event
     * @param {number} value 1 on press, 0 on release
     */
    onPointer(e, value) {
        const button = e.target.closest ? e.target.closest('[data-action="push"]') : null;
        if (value === 1) {
            if (button) {
                this.pushes[button.getAttribute('data-tag')] = 1;
            }
        } else if (e.type !== 'pointerleave' || button) {
            this.pushes = {};
        }
    }

    /**
     * Release a push button that was held with the keyboard.
     *
     * @param {KeyboardEvent} e key up
     */
    onKeyup(e) {
        if (e.target.closest && e.target.closest('[data-action="push"]') && (e.key === ' ' || e.key === 'Enter')) {
            this.pushes = {};
        }
    }

    /**
     * Keyboard handler: push buttons and the ladder.
     *
     * @param {KeyboardEvent} e key down
     */
    onKeydown(e) {
        if (e.target.matches('input[type="text"], input[type="number"], select, textarea')) {
            return;
        }
        if (e.target.closest('.plclab-timing-svg')) {
            if (this.timingKey(e)) {
                e.preventDefault();
            }
            return;
        }
        const pin = e.target.closest('[data-action="wiringpin"]');
        if (pin && (e.key === ' ' || e.key === 'Enter')) {
            e.preventDefault();
            this.wiringPinOp(pin.getAttribute('data-ep')).catch(Notification.exception);
            return;
        }
        const push = e.target.closest('[data-action="push"]');
        if (push && (e.key === ' ' || e.key === 'Enter')) {
            e.preventDefault();
            if (!e.repeat) {
                this.pushes[push.getAttribute('data-tag')] = 1;
            }
            return;
        }
        if (e.target.closest('.plclab-ladder')) {
            this.ladderKey(e);
        }
    }

    /**
     * Keys inside the ladder: arrows, Enter, the digits 1 to 8, Delete, Ctrl+Z and Ctrl+Y.
     *
     * @param {KeyboardEvent} e key down
     */
    ladderKey(e) {
        let handled = true;
        const digit = /^(?:Digit|Numpad)([1-8])$/.exec(e.code);
        if (e.ctrlKey || e.metaKey) {
            const key = e.key.toLowerCase();
            if (this.editable && key === 'z' && !e.shiftKey) {
                this.travel(false);
            } else if (this.editable && (key === 'y' || (key === 'z' && e.shiftKey))) {
                this.travel(true);
            } else {
                handled = false;
            }
        } else if (digit && this.editable) {
            this.insertKind(KINDS[Number(digit[1]) - 1], e.shiftKey).catch(Notification.exception);
        } else if ((e.key === 'Delete' || e.key === 'Backspace') && this.editable) {
            this.removeSelected().catch(Notification.exception);
        } else if (e.key === 'Enter' || e.key === ' ') {
            const leaf = e.target.closest('.plclab-leaf');
            handled = Boolean(leaf);
            if (leaf) {
                leaf.dispatchEvent(new MouseEvent('click', {bubbles: true}));
            }
        } else {
            handled = this.navigate(e);
        }
        if (handled) {
            e.preventDefault();
        }
    }

    /**
     * Move the selection with the arrow keys, Home and End.
     *
     * @param {KeyboardEvent} e key down
     * @returns {boolean} whether the key was an arrow key
     */
    navigate(e) {
        const leaves = [...this.region('ladder').querySelectorAll('.plclab-leaf')];
        const current = leaves.indexOf(e.target.closest('.plclab-leaf'));
        let next = null;
        if (e.key === 'ArrowRight') {
            next = leaves[current + 1];
        } else if (e.key === 'ArrowLeft') {
            next = leaves[Math.max(current - 1, 0)];
        } else if (e.key === 'Home') {
            next = leaves[0];
        } else if (e.key === 'End') {
            next = leaves[leaves.length - 1];
        } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            const rung = (current >= 0 ? Number(leaves[current].getAttribute('data-rung')) : this.selection.rung) +
                (e.key === 'ArrowDown' ? 1 : -1);
            next = leaves.find((leaf) => Number(leaf.getAttribute('data-rung')) === rung);
            if (!next && rung >= 0 && rung < this.program.rungs.length) {
                this.select(rung, null, true);
                return true;
            }
        } else {
            return false;
        }
        if (next) {
            const path = next.getAttribute('data-path');
            this.select(Number(next.getAttribute('data-rung')), path === '' ? [] : path.split('.').map(Number), true);
        }
        return true;
    }

    /**
     * Is a rung locked? Says so when it is.
     *
     * @param {number} rung rung index
     * @returns {boolean}
     */
    locked(rung) {
        if (Edit.isLocked(this.program, rung)) {
            this.say(t('locked'));
            return true;
        }
        return false;
    }

    /**
     * May another rung be added? Says why not when the exercise limits the number of rungs.
     *
     * @returns {boolean}
     */
    canAddRung() {
        const max = this.program.constraints && this.program.constraints.maxRungs;
        if (Number.isInteger(max) && this.program.rungs.length >= max) {
            this.say(t('maxrungs', max));
            return false;
        }
        return true;
    }

    /**
     * The tag an instruction of a kind would use: the one chosen in the menu. A coil cannot use an input.
     *
     * @param {string} kind instruction
     * @returns {(string|null)} tag name, or null after saying why not
     */
    tagFor(kind) {
        if ((this.program.blocks || []).some((block) => block.name === this.tagName)) {
            if (isCoil(kind)) {
                this.say(t('coilblock'));
                return null;
            }
            return this.tagName;
        }
        const tag = this.program.tags.find((candidate) => candidate.name === this.tagName);
        if (!tag) {
            this.say(t('notag'));
            return null;
        }
        if (isWordAddr(tag.addr)) {
            this.say(t('bittagneeded'));
            return null;
        }
        if (isCoil(kind) && !Edit.writable(tag)) {
            this.say(t('coilinput'));
            return null;
        }
        return tag.name;
    }

    /**
     * Insert an instruction after the selection (or as a new branch).
     *
     * @param {string} kind instruction
     * @param {boolean} branch true to add it in parallel
     * @returns {Promise<void>}
     */
    async insertKind(kind, branch) {
        if (!this.editable || !this.program) {
            return;
        }
        if (!Edit.isAllowed(this.program, kind)) {
            this.say(t('notallowed'));
            return;
        }
        const wordKind = isWordKind(kind);
        let tag = isBlockKind(kind) || wordKind ? '' : this.tagFor(kind);
        if (tag === null) {
            return;
        }
        let program = this.program;
        let {rung, path} = this.selection;
        if (rung < 0 || rung >= program.rungs.length) {
            path = null;
            if (program.rungs.length === 0) {
                if (!this.canAddRung()) {
                    return;
                }
                program = Edit.addRung(program, 0);
                rung = 0;
            } else {
                rung = program.rungs.length - 1;
            }
        }
        if (this.locked(rung)) {
            return;
        }
        if (wordKind) {
            const made = Edit.defaultOperands(program, kind);
            if (made === null) {
                this.say(t('tagsfull'));
                return;
            }
            if (made.program !== program) {
                this.say(t('nowordtag'));
            }
            program = made.program;
            tag = made.operands;
        }
        if (isBlockKind(kind)) {
            const chosen = Edit.blockFor(program, kind, this.tagName);
            if (chosen === null) {
                this.say(t('noblocks'));
                return;
            }
            program = chosen.program;
            tag = chosen.name;
            this.tagName = tag;
        }
        const leaf = Edit.makeLeaf(kind, tag);
        const result = branch ? Edit.insertBranch(program, rung, path, leaf) : Edit.insertAfter(program, rung, path, leaf);
        await this.commit(result.program, {rung, path: result.path});
    }

    /**
     * Delete the selected instruction.
     *
     * @returns {Promise<void>}
     */
    async removeSelected() {
        const {rung, path} = this.selection;
        if (!this.editable || rung < 0 || path === null || path.length === 0 || this.locked(rung)) {
            return;
        }
        const result = Edit.removeLeaf(this.program, rung, path);
        await this.commit(result.program, {rung, path: result.path});
    }

    /**
     * Add an empty rung after the selected one (or at the end).
     *
     * @returns {Promise<void>}
     */
    async addRungOp() {
        if (!this.editable || !this.canAddRung()) {
            return;
        }
        const at = this.selection.rung >= 0 ? this.selection.rung + 1 : this.program.rungs.length;
        await this.commit(Edit.addRung(this.program, at), {rung: at, path: null});
    }

    /**
     * Delete the selected rung.
     *
     * @returns {Promise<void>}
     */
    async removeRungOp() {
        const rung = this.selection.rung;
        if (!this.editable || rung < 0 || this.locked(rung)) {
            return;
        }
        const next = Edit.removeRung(this.program, rung);
        await this.commit(next, {rung: Math.min(rung, next.rungs.length - 1), path: null});
    }

    /**
     * Move the selected rung up or down.
     *
     * @param {number} delta -1 or 1
     * @returns {Promise<void>}
     */
    async moveRungOp(delta) {
        const rung = this.selection.rung;
        if (!this.editable || rung < 0 || this.locked(rung) || this.locked(rung + delta)) {
            return;
        }
        const next = Edit.moveRung(this.program, rung, delta);
        if (next !== this.program) {
            await this.commit(next, {rung: rung + delta, path: this.selection.path});
        }
    }

    /**
     * A tag was chosen in the menu: it is used by the next instruction, and replaces the tag of the selected one.
     *
     * @param {string} name tag name
     * @returns {Promise<void>}
     */
    async tagChosen(name) {
        this.tagName = name;
        const {rung, path} = this.selection;
        const leaf = path !== null && rung >= 0 ? leafElement(this.region('ladder'), rung, path) : null;
        if (!this.editable || !leaf || this.locked(rung)) {
            return;
        }
        const kind = leaf.getAttribute('data-kind');
        if (isWordKind(kind)) {
            return;
        }
        if (isBlockKind(kind)) {
            const block = (this.program.blocks || []).find((candidate) => candidate.name === name);
            const same = name === leaf.getAttribute('data-tag');
            if (!block || !BLOCK_OF[kind].includes(block.type) || (!same && Edit.drivesBlock(this.program, kind, name))) {
                this.say(t('wrongblock'));
                this.applySelection(false);
                return;
            }
        } else if (this.tagFor(kind) === null) {
            this.applySelection(false);
            return;
        }
        const result = Edit.replaceLeaf(this.program, rung, path, Edit.makeLeaf(kind, name));
        await this.commit(result.program, {rung, path: result.path});
    }

    /**
     * Show the operand fields of the selected word instruction (comparison, arithmetic, MOV, SCALE).
     */
    renderOperands() {
        const box = this.region('operands');
        if (!box) {
            return;
        }
        box.replaceChildren();
        const {rung, path} = this.selection;
        const node = path !== null && rung >= 0 ? Edit.nodeAt(this.program.rungs[rung].logic, path) : null;
        const kind = node ? Object.keys(node)[0] : null;
        box.hidden = !this.editable || !kind || !isWordKind(kind);
        if (box.hidden) {
            return;
        }
        const legend = document.createElement('span');
        legend.className = 'plclab-operands-legend';
        legend.textContent = t('operandsof') + ': ' + t('instr_' + kind);
        box.setAttribute('aria-label', legend.textContent);
        const list = document.createElement('datalist');
        list.id = 'plclab-ops-' + this.uniq;
        const names = this.program.tags.filter((tag) => isWordAddr(tag.addr)).map((tag) => tag.name);
        (this.program.blocks || []).forEach((block) => {
            names.push(block.name + (BLOCK_TYPES[block.type] === 'timer' ? '.ET' : '.CV'));
        });
        names.forEach((name) => {
            const option = document.createElement('option');
            option.value = name;
            list.appendChild(option);
        });
        box.append(legend, list);
        WORD_SLOTS[LEAVES[kind]].forEach((slot, i) => {
            const id = 'plclab-op-' + this.uniq + '-' + i;
            const label = document.createElement('label');
            label.className = 'plclab-operand-label';
            label.htmlFor = id;
            label.textContent = t('op_' + slot);
            const input = document.createElement('input');
            input.type = 'text';
            input.id = id;
            input.className = 'form-control form-control-sm plclab-operand';
            input.setAttribute('list', list.id);
            input.setAttribute('data-action', 'operand');
            input.setAttribute('data-slot', i);
            input.value = String(node[kind][i]);
            input.disabled = Edit.isLocked(this.program, rung);
            box.append(label, input);
        });
    }

    /**
     * An operand field of the selected instruction was changed.
     *
     * @param {Element} input the text field
     * @returns {Promise<void>}
     */
    async operandChanged(input) {
        const {rung, path} = this.selection;
        const text = input.value.trim();
        const value = /^-?\d+$/.test(text) ? Number(text) : text;
        const next = rung >= 0 && path !== null ?
            Edit.setOperand(this.program, rung, path, Number(input.getAttribute('data-slot')), value) : null;
        if (next === null) {
            this.say(t('operandinvalid'));
            this.renderOperands();
            return;
        }
        await this.commit(next, this.selection);
    }

    /**
     * An analogue input slider or number field changed: take the value and keep the twin control in step.
     *
     * @param {Element} input the slider or number input
     */
    setAnalog(input) {
        const name = input.getAttribute('data-tag');
        const value = Math.min(Math.max(Math.trunc(Number(input.value)) || 0, 0), ANALOG_MAX);
        this.analog[name] = value;
        this.root.querySelectorAll('[data-action="analog"]').forEach((twin) => {
            if (twin.getAttribute('data-tag') === name && twin !== input) {
                twin.value = String(value);
            }
        });
    }

    /**
     * Live input events: the analogue slider moves the input while it is dragged.
     *
     * @param {Event} e input event
     */
    onInput(e) {
        if (e.target.getAttribute && e.target.getAttribute('data-action') === 'analog') {
            this.setAnalog(e.target);
        }
    }

    /**
     * Add a tag from the form under the monitor.
     *
     * @returns {Promise<void>}
     */
    async addTagOp() {
        const input = this.region('newtag');
        const area = this.region('area').value;
        const next = Edit.addTag(this.program, input.value.trim(), area);
        if (next === null) {
            this.say(Edit.nextAddress(this.program, area) === null ? t('tagsfull') : t('tagexists'));
            return;
        }
        this.tagName = input.value.trim();
        await this.commit(next, this.selection);
    }

    /**
     * Delete a tag that no rung uses.
     *
     * @param {string} name tag name
     * @returns {Promise<void>}
     */
    async removeTagOp(name) {
        const next = Edit.removeTag(this.program, name);
        if (next === null) {
            this.say(t('tagused', name));
            return;
        }
        await this.commit(next, this.selection);
    }

    /**
     * A preset or the type of a function block was changed in the monitor.
     *
     * @param {Element} input the number input or the type menu
     * @returns {Promise<void>}
     */
    async blockChanged(input) {
        const name = input.getAttribute('data-block');
        const change = input.getAttribute('data-action') === 'blocktype' ?
            {type: input.value} : {[input.getAttribute('data-field')]: input.value === '' ? NaN : Number(input.value)};
        const next = Edit.changeBlock(this.program, name, change);
        if (next === null) {
            this.say(t('blockinvalid'));
            await this.renderMonitor();
            return;
        }
        await this.commit(next, this.selection);
    }

    /**
     * Delete a function block that no instruction uses.
     *
     * @param {string} name block name
     * @returns {Promise<void>}
     */
    async removeBlockOp(name) {
        const next = Edit.removeBlock(this.program, name);
        if (next === null) {
            this.say(t('blockused', name));
            return;
        }
        await this.commit(next, this.selection);
    }

    /**
     * Hide instruction buttons and groups disallowed by program constraints.
     */
    updatePaletteConstraints() {
        if (!this.editable || !this.program) {
            return;
        }
        this.root.querySelectorAll('.plclab-kind-group').forEach((group) => {
            let visible = 0;
            group.querySelectorAll('[data-action="insert"]').forEach((btn) => {
                const ok = Edit.isAllowed(this.program, btn.getAttribute('data-kind'));
                btn.hidden = !ok;
                if (ok) {
                    visible++;
                }
            });
            group.hidden = visible === 0;
        });
    }

    /**
     * Close the Export / Import menu after an action.
     */
    closeIoMenu() {
        const menu = this.region('iomenu');
        if (menu) {
            menu.open = false;
        }
    }

    /**
     * Trigger a file download with the given text content.
     *
     * @param {string} filename
     * @param {string} text
     * @param {string} mime
     */
    downloadText(filename, text, mime) {
        const blob = new Blob([text], {type: mime});
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    /**
     * Download the current program as a formatted plclab-v1 JSON file.
     */
    exportJson() {
        this.closeIoMenu();
        if (!this.program) {
            return;
        }
        const raw = (this.program.meta && this.program.meta.title) || 'plclab-program';
        const slug = raw.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'plclab-program';
        this.downloadText(`${slug}.plclab.json`, JSON.stringify(this.program, null, 2), 'application/json');
    }

    /**
     * Copy the current plclab-v1 JSON to the clipboard.
     *
     * @returns {Promise<void>}
     */
    async copyJson() {
        this.closeIoMenu();
        if (!this.program) {
            return;
        }
        const text = JSON.stringify(this.program, null, 2);
        if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(text);
            this.say(t('copiedjson'));
        }
    }

    /**
     * Export the rendered ladder rungs as a standalone SVG file.
     */
    exportSvg() {
        this.closeIoMenu();
        const svgs = Array.from(this.root.querySelectorAll('.plclab-rung-svg'));
        if (!svgs.length) {
            return;
        }
        let y = 12;
        let maxW = 400;
        const parts = [];
        svgs.forEach((svg) => {
            const vb = svg.viewBox && svg.viewBox.baseVal;
            const w = (vb && vb.width) || Number(svg.getAttribute('width')) || 400;
            const h = (vb && vb.height) || Number(svg.getAttribute('height')) || 80;
            maxW = Math.max(maxW, w);
            parts.push(`<g transform="translate(12,${y})">${svg.innerHTML}</g>`);
            y += h + 12;
        });
        const out = `<svg xmlns="http://www.w3.org/2000/svg" width="${maxW + 24}" height="${y}"` +
            ` viewBox="0 0 ${maxW + 24} ${y}"><style>` +
            `.plclab-wire,.plclab-rail,.plclab-sym{fill:none;stroke:#343a40;stroke-width:2}` +
            `.plclab-wire.plclab-on,.plclab-leaf.plclab-on .plclab-sym{stroke:#198754;stroke-width:3}` +
            `.plclab-tag,.plclab-sym-text{font:bold 13px system-ui,sans-serif;fill:#212529}` +
            `.plclab-addr{font:11px system-ui,sans-serif;fill:#495057}` +
            `</style>${parts.join('')}</svg>`;
        this.downloadText('plclab-ladder.svg', out, 'image/svg+xml');
    }

    /**
     * Open the hidden file picker to import a plclab-v1 JSON file.
     */
    triggerImport() {
        this.closeIoMenu();
        const input = this.region('importfile');
        if (input) {
            input.value = '';
            input.click();
        }
    }

    /**
     * Read, validate and load an imported plclab-v1 JSON file.
     *
     * @param {HTMLInputElement} input
     * @returns {Promise<void>}
     */
    async importFile(input) {
        const file = input.files && input.files[0];
        if (!file) {
            return;
        }
        try {
            const text = await file.text();
            const parsed = JSON.parse(text);
            const problem = validate(parsed);
            if (problem !== null) {
                this.say(t('importbad', problem));
                return;
            }
            await this.commit(Edit.prepare(parsed), {rung: -1, path: null});
        } catch (err) {
            this.say(t('importbad', err && err.message ? err.message : 'JSON'));
        }
    }
}
