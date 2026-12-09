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
 * Texts used by JavaScript. Only the English fallback lives here (for Node tests and as a safety net); Moodle
 * strings come from lang/en/filter_plclab.php and replace these in langload.js. Templates use {{#str}} directly.
 *
 * @module     filter_plclab/ui/strings
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

/* eslint-disable camelcase */
export const STR = {
    empty: 'This program has no rungs yet.',
    invalid: 'The PLCLab program is not valid: {$a}',
    presetgroup_basic: 'Bit logic',
    rung: 'Rung {$a}',
    preset_p01_start_stop: 'Start-stop with a latch',
    preset_p02_interlock: 'Two motors with an interlock',
    preset_p03_set_reset: 'Set and reset coils',
};
/* eslint-enable camelcase */

let current = STR;

/**
 * Replace the English fallback with the strings loaded from Moodle.
 *
 * @param {object} map key to text
 */
export function setStrings(map) {
    current = Object.assign({}, STR, map);
}

/**
 * Text of a key, with the {$a} placeholder filled.
 *
 * @param {string} key string key
 * @param {(string|number)} [a] placeholder value
 * @returns {string}
 */
export function t(key, a) {
    let text = current[key] === undefined ? key : current[key];
    if (a !== undefined) {
        text = text.split('{$a}').join(String(a));
    }
    return text;
}
