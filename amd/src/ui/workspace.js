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

/**
 * The PLCLab workspace. Phase 0: a read-only view (exercise menu, the rungs as text, the tag table). The ladder editor,
 * the scan engine and the monitor come in the next phases.
 *
 * @module     filter_plclab/ui/workspace
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import Templates from 'core/templates';
import {validate, rungText} from '../engine/program';
import {PRESETS, findPreset} from './presets';
import {t} from './strings';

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

export class Workspace {
    /**
     * @param {Element} root container to fill
     * @param {object} [options] {program, preset, showPresets}
     */
    constructor(root, options = {}) {
        this.root = root;
        this.options = options;
        this.program = null;
        this.changeCallback = null;
        this.ready = this.render();
    }

    /**
     * Render the frame and show the first program.
     *
     * @returns {Promise<void>}
     */
    async render() {
        const preset = this.options.preset && findPreset(this.options.preset) ? this.options.preset : PRESETS[0].id;
        const html = await Templates.renderForPromise('filter_plclab/workspace', {
            showPresets: this.options.showPresets !== false,
            uniq: 'u' + (++counter),
            presetGroups: presetGroups(preset),
        });
        Templates.replaceNodeContents(this.root, html.html, html.js);
        const menu = this.root.querySelector('[data-action="preset"]');
        if (menu) {
            menu.addEventListener('change', () => this.load(findPreset(menu.value).program));
        }
        this.load(this.options.program || findPreset(preset).program);
    }

    /**
     * Show a program.
     *
     * @param {object} program plclab-v1 program
     */
    load(program) {
        const problem = validate(program);
        const ladder = this.root.querySelector('[data-region="ladder"]');
        const tags = this.root.querySelector('[data-region="tags"]');
        ladder.replaceChildren();
        tags.replaceChildren();
        if (problem !== null) {
            this.program = null;
            const message = document.createElement('p');
            message.className = 'alert alert-danger';
            message.textContent = t('invalid', problem);
            ladder.appendChild(message);
            return;
        }
        this.program = program;
        if (program.rungs.length === 0) {
            const empty = document.createElement('p');
            empty.textContent = t('empty');
            ladder.appendChild(empty);
        }
        program.rungs.forEach((rung, i) => {
            const line = document.createElement('div');
            line.className = 'plclab-rung';
            const label = document.createElement('span');
            label.className = 'plclab-rung-label';
            label.textContent = t('rung', i + 1);
            const text = document.createElement('code');
            text.textContent = rungText(rung);
            line.append(label, text);
            ladder.appendChild(line);
        });
        program.tags.forEach((tag) => {
            const row = document.createElement('tr');
            [tag.name, tag.addr, tag.type].forEach((value) => {
                const cell = document.createElement('td');
                cell.textContent = value;
                row.appendChild(cell);
            });
            tags.appendChild(row);
        });
        if (this.changeCallback) {
            this.changeCallback();
        }
    }

    /**
     * The program being shown, or null when the last one loaded was not valid.
     *
     * @returns {(object|null)}
     */
    getProgram() {
        return this.program;
    }
}
