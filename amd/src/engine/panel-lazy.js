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
 * HMI operator panel model, validation and binding checker for PLCLab (phase F).
 *
 * The exact JavaScript twin of qtype_plclab/classes/local/panel.php.
 *
 * @module     filter_plclab/engine/panel-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

export const PANEL_KINDS = ['button', 'lamp', 'numeric', 'gauge', 'bar'];
export const BUTTON_MODES = ['push', 'toggle'];
export const LAMP_COLORS = ['green', 'red', 'yellow', 'blue'];
export const MAX_PANEL_ELEMENTS = 24;

const isWordAddr = (addr) => addr.charAt(1) === 'W';

/**
 * Check whether a tag reference is a valid block numeric field (NAME.ET for timers, NAME.CV for counters).
 *
 * @param {string} ref tag reference
 * @param {Map<string, object>} blocks blocks by name
 * @returns {boolean}
 */
function isBlockField(ref, blocks) {
    const m = /^(.+)\.(ET|CV)$/.exec(ref);
    if (!m || !blocks.has(m[1])) {
        return false;
    }
    const type = blocks.get(m[1]).type;
    const isTimer = ['TON', 'TOF', 'TP', 'TONOFF', 'BLINK'].includes(type);
    return isTimer ? m[2] === 'ET' : m[2] === 'CV';
}

/**
 * Check whether an HMI element's tag binding is compatible with its kind.
 *
 * @param {string} kind element kind
 * @param {string} tag tag or block reference
 * @param {Map<string, string>} names tag name -> address
 * @param {Map<string, object>} blocks block name -> block def
 * @returns {boolean}
 */
export function tagFitsKind(kind, tag, names, blocks) {
    const addr = names.get(tag);
    if (kind === 'button') {
        return addr !== undefined && addr.charAt(0) === 'I' && !isWordAddr(addr);
    }
    if (kind === 'lamp') {
        return (addr !== undefined && !isWordAddr(addr)) || blocks.has(tag);
    }
    if (kind === 'numeric') {
        return addr !== undefined || isBlockField(tag, blocks);
    }
    return (addr !== undefined && isWordAddr(addr)) || isBlockField(tag, blocks);
}

/**
 * Validate kind-specific optional properties (mode, color, min/max, unit) of an HMI element.
 *
 * @param {object} el element object
 * @returns {(string|null)}
 */
function validateElementOptions(el) {
    if (el.kind === 'button' && el.mode !== undefined && !BUTTON_MODES.includes(el.mode)) {
        return 'panel element mode ' + el.id;
    }
    if (el.kind === 'lamp' && el.color !== undefined && !LAMP_COLORS.includes(el.color)) {
        return 'panel element color ' + el.id;
    }
    if (el.kind === 'gauge' || el.kind === 'bar') {
        const min = el.min !== undefined ? el.min : 0;
        const max = el.max !== undefined ? el.max : 100;
        if (!Number.isInteger(min) || !Number.isInteger(max) || min >= max) {
            return 'panel element range ' + el.id;
        }
    }
    if (el.unit !== undefined && (typeof el.unit !== 'string' || el.unit.length > 16)) {
        return 'panel element unit ' + el.id;
    }
    return null;
}

/**
 * Validate one HMI element.
 *
 * @param {*} el element object
 * @param {Set<string>} seen seen element ids
 * @param {Map<string, string>} names tag name -> address
 * @param {Map<string, object>} blocks block name -> block def
 * @returns {(string|null)}
 */
function validateElement(el, seen, names, blocks) {
    if (!el || typeof el !== 'object' || typeof el.id !== 'string' || !/^[A-Za-z0-9_]+$/.test(el.id) || seen.has(el.id)) {
        return 'panel element id';
    }
    seen.add(el.id);
    if (!PANEL_KINDS.includes(el.kind)) {
        return 'panel element kind ' + el.id;
    }
    if (typeof el.label !== 'string' || el.label.length > 40) {
        return 'panel element label ' + el.id;
    }
    if (typeof el.tag !== 'string' || !tagFitsKind(el.kind, el.tag, names, blocks)) {
        return 'panel element tag ' + el.id;
    }
    return validateElementOptions(el);
}

/**
 * Validate an optional program.panel object.
 *
 * @param {*} panel program.panel
 * @param {Map<string, string>} names tag name -> address
 * @param {Map<string, object>} blocks block name -> block def
 * @returns {(string|null)} null when valid, otherwise a short English problem description
 */
export function validatePanel(panel, names, blocks) {
    if (panel === undefined || panel === null) {
        return null;
    }
    if (typeof panel !== 'object' || Array.isArray(panel)) {
        return 'panel';
    }
    if (panel.title !== undefined && (typeof panel.title !== 'string' || panel.title.length > 60)) {
        return 'panel title';
    }
    if (!Array.isArray(panel.elements) || panel.elements.length > MAX_PANEL_ELEMENTS) {
        return 'panel elements';
    }
    const seen = new Set();
    for (const el of panel.elements) {
        const problem = validateElement(el, seen, names, blocks);
        if (problem !== null) {
            return problem;
        }
    }
    return null;
}

/**
 * Check whether a panel satisfies a list of panel_binding requirements.
 *
 * @param {(object|null|undefined)} panel program.panel
 * @param {object[]} require list of {kind, tag, mode?, color?}
 * @returns {{passed: boolean, missing: (object|null)}}
 */
export function checkPanelBindings(panel, require) {
    const elements = panel && Array.isArray(panel.elements) ? panel.elements : [];
    for (const req of require) {
        const found = elements.some((el) => {
            if (el.kind !== req.kind || el.tag !== req.tag) {
                return false;
            }
            if (req.mode !== undefined && (el.mode || 'push') !== req.mode) {
                return false;
            }
            if (req.color !== undefined && (el.color || 'green') !== req.color) {
                return false;
            }
            return true;
        });
        if (!found) {
            return {passed: false, missing: req};
        }
    }
    return {passed: true, missing: null};
}
