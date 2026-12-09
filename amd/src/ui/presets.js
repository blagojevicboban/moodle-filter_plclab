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
const word = (name, addr) => ({name, addr, type: 'INT'});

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
    {
        id: 'p09_on_delay',
        group: 'timers',
        program: {
            schema: 'plclab-v1',
            meta: {scanMs: 10},
            tags: [bool('START', 'I0.0'), bool('STOP', 'I0.1'), bool('MOTOR', 'Q0.0'), bool('RUN', 'M0.0')],
            blocks: [{name: 'T1', type: 'TON', pt: 3000}],
            rungs: [
                {logic: {series: [{parallel: [{no: 'START'}, {no: 'RUN'}]}, {nc: 'STOP'}, {coil: 'RUN'}]}},
                {logic: {series: [{no: 'RUN'}, {ton: 'T1'}]}},
                {logic: {series: [{no: 'T1'}, {coil: 'MOTOR'}]}},
            ],
        },
    },
    {
        id: 'p10_off_delay',
        group: 'timers',
        program: {
            schema: 'plclab-v1',
            meta: {scanMs: 10},
            tags: [bool('BUTTON', 'I0.0'), bool('LIGHT', 'Q0.0')],
            blocks: [{name: 'T1', type: 'TOF', pt: 5000}],
            rungs: [
                {logic: {series: [{no: 'BUTTON'}, {tof: 'T1'}]}},
                {logic: {series: [{no: 'T1'}, {coil: 'LIGHT'}]}},
            ],
        },
    },
    {
        id: 'p11_both_delays',
        group: 'timers',
        program: {
            schema: 'plclab-v1',
            meta: {scanMs: 10},
            tags: [bool('SENSOR', 'I0.0'), bool('SIGNAL', 'Q0.0')],
            blocks: [{name: 'T1', type: 'TONOFF', pt: 500, pt2: 2000}],
            rungs: [
                {logic: {series: [{no: 'SENSOR'}, {tonoff: 'T1'}]}},
                {logic: {series: [{no: 'T1'}, {coil: 'SIGNAL'}]}},
            ],
        },
    },
    {
        id: 'p12_flasher',
        group: 'timers',
        program: {
            schema: 'plclab-v1',
            meta: {scanMs: 10},
            tags: [bool('ENABLE', 'I0.0'), bool('LAMP', 'Q0.0')],
            blocks: [{name: 'T1', type: 'BLINK', pt: 500, pt2: 500}],
            rungs: [
                {logic: {series: [{no: 'ENABLE'}, {blink: 'T1'}]}},
                {logic: {series: [{no: 'T1'}, {coil: 'LAMP'}]}},
            ],
        },
    },
    {
        id: 'p13_up_down_counter',
        group: 'timers',
        program: {
            schema: 'plclab-v1',
            meta: {scanMs: 10},
            tags: [bool('ENTER', 'I0.0'), bool('LEAVE', 'I0.1'), bool('CLEAR', 'I0.2'), bool('FULL', 'Q0.0')],
            blocks: [{name: 'C1', type: 'CTUD', pt: 3}],
            rungs: [
                {logic: {series: [{no: 'ENTER'}, {ctu: 'C1'}]}},
                {logic: {series: [{no: 'LEAVE'}, {ctd: 'C1'}]}},
                {logic: {series: [{no: 'CLEAR'}, {cres: 'C1'}]}},
                {logic: {series: [{no: 'C1'}, {coil: 'FULL'}]}},
            ],
        },
    },
    {
        id: 'p14_pulse',
        group: 'timers',
        program: {
            schema: 'plclab-v1',
            meta: {scanMs: 10},
            tags: [bool('BUTTON', 'I0.0'), bool('VALVE', 'Q0.0')],
            blocks: [{name: 'T1', type: 'TP', pt: 2000}],
            rungs: [
                {logic: {series: [{no: 'BUTTON'}, {tp: 'T1'}]}},
                {logic: {series: [{no: 'T1'}, {coil: 'VALVE'}]}},
            ],
        },
    },
    {
        id: 'p15_batch',
        group: 'timers',
        program: {
            schema: 'plclab-v1',
            meta: {scanMs: 10},
            tags: [bool('SENSOR', 'I0.0'), bool('RESET', 'I0.1'), bool('CONVEYOR', 'Q0.0')],
            blocks: [{name: 'C1', type: 'CTU', pt: 5}],
            rungs: [
                {logic: {series: [{no: 'SENSOR'}, {ctu: 'C1'}]}},
                {logic: {series: [{no: 'RESET'}, {cres: 'C1'}]}},
                {logic: {series: [{nc: 'C1'}, {coil: 'CONVEYOR'}]}},
            ],
        },
    },
    {
        id: 'p16_threshold',
        group: 'words',
        program: {
            schema: 'plclab-v1',
            meta: {scanMs: 10},
            tags: [word('LEVEL', 'IW0'), bool('PUMP', 'Q0.0')],
            rungs: [{logic: {series: [{gt: ['LEVEL', 2457]}, {coil: 'PUMP'}]}}],
        },
    },
    {
        id: 'p17_counting_by_five',
        group: 'words',
        program: {
            schema: 'plclab-v1',
            meta: {scanMs: 10},
            tags: [bool('ADD5', 'I0.0'), bool('CLEAR', 'I0.1'), bool('BIG', 'Q0.0'), word('TOTAL', 'MW0')],
            rungs: [
                {logic: {series: [{p: 'ADD5'}, {add: ['TOTAL', 5, 'TOTAL']}]}},
                {logic: {series: [{no: 'CLEAR'}, {mov: [0, 'TOTAL']}]}},
                {logic: {series: [{ge: ['TOTAL', 20]}, {coil: 'BIG'}]}},
            ],
        },
    },
    {
        id: 'p18_scale_percent',
        group: 'words',
        program: {
            schema: 'plclab-v1',
            meta: {scanMs: 10},
            tags: [word('SENSOR', 'IW0'), bool('HIGH', 'Q0.0'), word('GAUGE', 'QW0'), word('PERCENT', 'MW0')],
            rungs: [
                {logic: {series: [{scale: ['SENSOR', 'PERCENT', 0, 4095, 0, 100]}]}},
                {logic: {series: [{mov: ['PERCENT', 'GAUGE']}]}},
                {logic: {series: [{ge: ['PERCENT', 80]}, {coil: 'HIGH'}]}},
            ],
        },
    },
    {
        id: 'p19_level_hysteresis',
        group: 'words',
        program: {
            schema: 'plclab-v1',
            meta: {scanMs: 10},
            tags: [word('LEVEL', 'IW0'), bool('PUMP', 'Q0.0')],
            rungs: [
                {logic: {series: [{lt: ['LEVEL', 820]}, {set: 'PUMP'}]}},
                {logic: {series: [{gt: ['LEVEL', 3276]}, {reset: 'PUMP'}]}},
            ],
        },
    },
    {
        id: 'p20_alarm_acknowledge',
        group: 'words',
        program: {
            schema: 'plclab-v1',
            meta: {scanMs: 10},
            tags: [word('TEMP', 'IW0'), bool('ACK', 'I0.0'), bool('LAMP', 'Q0.0'), bool('HORN', 'Q0.1'), bool('ALARM', 'M0.0'),
                bool('ACKED', 'M0.1')],
            rungs: [
                {logic: {series: [{gt: ['TEMP', 3000]}, {set: 'ALARM'}]}},
                {logic: {series: [{lt: ['TEMP', 2800]}, {no: 'ACK'}, {reset: 'ALARM'}]}},
                {logic: {series: [{no: 'ALARM'}, {p: 'ACK'}, {set: 'ACKED'}]}},
                {logic: {series: [{nc: 'ALARM'}, {reset: 'ACKED'}]}},
                {logic: {series: [{no: 'ALARM'}, {coil: 'LAMP'}]}},
                {logic: {series: [{no: 'ALARM'}, {nc: 'ACKED'}, {coil: 'HORN'}]}},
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
