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
 * @module     filter_plclab/ui/workspace
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import Templates from 'core/templates';
import Notification from 'core/notification';
import {validate, doubleCoils, LEAVES} from '../engine/program';
import {compile, createState, scan} from '../engine/scan';
import * as Edit from '../engine/edit';
import {renderRung, updateFlow, leafElement} from './ladder';
import {History} from './history';
import {PRESETS, findPreset} from './presets';
import {t} from './strings';

const FRAME_MS = 50;
const KINDS = Object.keys(LEAVES);
const SYMBOLS = {no: 'NO', nc: 'NC', p: 'P', n: 'N', coil: '( )', ncoil: '(/)', set: '(S)', reset: '(R)'};
const AREAS = ['I', 'Q', 'M'];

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

export class Workspace {
    /**
     * @param {Element} root container to fill
     * @param {object} [options] {program, preset, showPresets, readOnly, monitor, onChange}
     */
    constructor(root, options = {}) {
        this.root = root;
        this.options = options;
        this.editable = options.readOnly !== true;
        this.simulate = options.monitor !== false;
        this.program = null;
        this.compiled = null;
        this.state = null;
        this.timer = null;
        this.history = new History();
        this.selection = {rung: -1, path: null};
        this.insertMode = 'series';
        this.tagName = '';
        this.switches = {};
        this.pushes = {};
        this.token = 0;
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
            uniq: 'u' + (++counter),
            presetGroups: presetGroups(preset),
            kinds: KINDS.map((kind, i) => ({kind, symbol: SYMBOLS[kind], label: t('instr_' + kind), key: String(i + 1)})),
        });
        Templates.replaceNodeContents(this.root, html.html, html.js);
        this.uniq = 'u' + counter;
        this.bind();
        await this.load(this.options.program || findPreset(preset).program);
    }

    /**
     * Attach the event handlers.
     */
    bind() {
        this.root.addEventListener('click', (e) => this.onClick(e));
        this.root.addEventListener('change', (e) => this.onChange(e));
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
     * @returns {Promise<void>}
     */
    async load(program) {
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
        this.tagName = '';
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
        this.buildLadder();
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
        if (!this.program.tags.some((tag) => tag.name === this.tagName)) {
            this.tagName = this.program.tags.length > 0 ? this.program.tags[0].name : '';
        }
        select.value = this.tagName;
    }

    /**
     * Show a warning for every tag that is written by two coils.
     */
    showWarnings() {
        const box = this.region('warnings');
        box.replaceChildren();
        doubleCoils(this.program).forEach((name) => {
            const warning = document.createElement('p');
            warning.className = 'alert alert-warning plclab-warning';
            warning.textContent = t('doublecoil', name);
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
        if (!this.simulate) {
            box.hidden = true;
            return;
        }
        const used = Edit.usedTags(this.program);
        const html = await Templates.renderForPromise('filter_plclab/monitor', {
            editable: this.editable,
            uniq: this.uniq,
            tags: this.program.tags.map((tag) => ({
                name: tag.name,
                addr: tag.addr,
                type: tag.type,
                isInput: tag.addr.charAt(0) === 'I',
                on: Boolean(this.switches[tag.name]),
                deletable: this.editable && !used.has(tag.name),
                switchLabel: t('switchof', tag.name),
                pushLabel: t('pushof', tag.name),
                deleteLabel: t('deletetagof', tag.name),
            })),
            areas: AREAS.map((value) => ({value, label: t('area_' + value)})),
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
            if (tag.addr.charAt(0) === 'I') {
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
        const inputs = this.effectiveInputs();
        for (let i = 0; i < count; i++) {
            scan(this.compiled, this.state, inputs);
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
        this.root.querySelectorAll('tr[data-tag] .plclab-value').forEach((cell) => {
            const tag = cell.closest('tr').getAttribute('data-tag');
            const value = this.state.values[this.compiled.index[tag]];
            cell.textContent = String(value);
            cell.classList.toggle('plclab-value-on', value === 1);
        });
        const counterBox = this.region('counter');
        if (counterBox) {
            counterBox.textContent = [t(this.timer ? 'status_running' : 'status_stopped'), t('scancount', this.state.scans),
                t('timems', this.state.time)].join(' | ');
        }
    }

    /**
     * Start the run: scans are done in real time (a frame every 50 ms, several scans per frame).
     */
    run() {
        if (this.timer || !this.program) {
            return;
        }
        const perFrame = Math.max(1, Math.round(FRAME_MS / this.compiled.scanMs));
        this.timer = window.setInterval(() => {
            if (!this.root.isConnected) {
                this.stop();
                return;
            }
            this.tick(perFrame);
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
        if (undo) {
            undo.disabled = !can.undo;
            redo.disabled = !can.redo;
        }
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
            insert: () => this.insertKind(target.getAttribute('data-kind'), this.insertMode === 'branch'),
            'delete': () => this.removeSelected(),
            addrung: () => this.addRungOp(),
            removerung: () => this.removeRungOp(),
            rungup: () => this.moveRungOp(-1),
            rungdown: () => this.moveRungOp(1),
            selectrung: () => this.select(Number(target.getAttribute('data-rung')), null, false),
            addtag: () => this.addTagOp(),
            deltag: () => this.removeTagOp(target.getAttribute('data-tag')),
        };
        if (handlers[action]) {
            Promise.resolve(handlers[action]()).catch(Notification.exception);
        }
    }

    /**
     * Change handler: exercise menu, tag menu, insert mode and the input switches.
     *
     * @param {Event} e change
     */
    onChange(e) {
        const target = e.target;
        const action = target.getAttribute('data-action');
        if (action === 'preset') {
            this.load(findPreset(target.value).program).catch(Notification.exception);
        } else if (action === 'mode') {
            this.insertMode = target.value;
        } else if (action === 'switch') {
            this.switches[target.getAttribute('data-tag')] = target.checked;
        } else if (target.getAttribute('data-region') === 'tagselect') {
            this.tagChosen(target.value).catch(Notification.exception);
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
        if (e.target.matches('input[type="text"], select, textarea')) {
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
        const tag = this.program.tags.find((candidate) => candidate.name === this.tagName);
        if (!tag) {
            this.say(t('notag'));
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
        const tag = this.tagFor(kind);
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
        if (this.tagFor(kind) === null) {
            this.applySelection(false);
            return;
        }
        const result = Edit.replaceLeaf(this.program, rung, path, Edit.makeLeaf(kind, name));
        await this.commit(result.program, {rung, path: result.path});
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
}
