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
 * The built-in exercises of PLCLab. Each preset is a plclab-v1 program; the group and the title come from the
 * strings (presetgroup_* and preset_<id>).
 *
 * @module     filter_plclab/ui/presets
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

const bool = (name, addr) => ({name, addr, type: 'BOOL'});

export const PRESETS = [
    {
        id: 'p01_start_stop',
        group: 'basic',
        program: {
            schema: 'plclab-v1',
            meta: {scanMs: 10},
            tags: [bool('START', 'I0.0'), bool('STOP', 'I0.1'), bool('MOTOR', 'Q0.0')],
            rungs: [{logic: {series: [{parallel: [{no: 'START'}, {no: 'MOTOR'}]}, {nc: 'STOP'}, {coil: 'MOTOR'}]}}],
        },
    },
    {
        id: 'p02_interlock',
        group: 'basic',
        program: {
            schema: 'plclab-v1',
            meta: {scanMs: 10},
            tags: [bool('START1', 'I0.0'), bool('START2', 'I0.1'), bool('STOP', 'I0.2'), bool('M1', 'Q0.0'),
                bool('M2', 'Q0.1')],
            rungs: [
                {logic: {series: [{parallel: [{no: 'START1'}, {no: 'M1'}]}, {nc: 'STOP'}, {nc: 'M2'}, {coil: 'M1'}]}},
                {logic: {series: [{parallel: [{no: 'START2'}, {no: 'M2'}]}, {nc: 'STOP'}, {nc: 'M1'}, {coil: 'M2'}]}},
            ],
        },
    },
    {
        id: 'p03_set_reset',
        group: 'basic',
        program: {
            schema: 'plclab-v1',
            meta: {scanMs: 10},
            tags: [bool('OPEN', 'I0.0'), bool('CLOSE', 'I0.1'), bool('VALVE', 'Q0.0')],
            rungs: [{logic: {series: [{no: 'OPEN'}, {set: 'VALVE'}]}}, {logic: {series: [{no: 'CLOSE'}, {reset: 'VALVE'}]}}],
        },
    },
    {
        id: 'p04_two_hand',
        group: 'basic',
        program: {
            schema: 'plclab-v1',
            meta: {scanMs: 10},
            tags: [bool('LEFT', 'I0.0'), bool('RIGHT', 'I0.1'), bool('PRESS', 'Q0.0')],
            rungs: [{logic: {series: [{no: 'LEFT'}, {no: 'RIGHT'}, {coil: 'PRESS'}]}}],
        },
    },
    {
        id: 'p05_toggle',
        group: 'basic',
        program: {
            schema: 'plclab-v1',
            meta: {scanMs: 10},
            tags: [bool('BUTTON', 'I0.0'), bool('LAMP', 'Q0.0'), bool('TURN_ON', 'M0.0'), bool('TURN_OFF', 'M0.1')],
            rungs: [
                {logic: {series: [{p: 'BUTTON'}, {nc: 'LAMP'}, {coil: 'TURN_ON'}]}},
                {logic: {series: [{p: 'BUTTON'}, {no: 'LAMP'}, {coil: 'TURN_OFF'}]}},
                {logic: {series: [{no: 'TURN_ON'}, {set: 'LAMP'}]}},
                {logic: {series: [{no: 'TURN_OFF'}, {reset: 'LAMP'}]}},
            ],
        },
    },
    {
        id: 'p06_alarm',
        group: 'basic',
        program: {
            schema: 'plclab-v1',
            meta: {scanMs: 10},
            tags: [bool('FAULT', 'I0.0'), bool('ACK', 'I0.1'), bool('HORN', 'Q0.0'), bool('ALARM', 'M0.0')],
            rungs: [
                {logic: {series: [{no: 'FAULT'}, {set: 'ALARM'}]}},
                {logic: {series: [{no: 'ACK'}, {nc: 'FAULT'}, {reset: 'ALARM'}]}},
                {logic: {series: [{no: 'ALARM'}, {coil: 'HORN'}]}},
            ],
        },
    },
];

/**
 * A preset by id.
 *
 * @param {string} id preset id
 * @returns {(object|undefined)}
 */
export function findPreset(id) {
    return PRESETS.find((preset) => preset.id === id);
}
