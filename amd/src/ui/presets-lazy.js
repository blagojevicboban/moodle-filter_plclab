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
 * @module     filter_plclab/ui/presets-lazy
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
    {
        id: 'p21_tank',
        group: 'process',
        program: {
            schema: 'plclab-v1',
            meta: {scanMs: 10},
            process: {type: 'tank', params: {level0: 1500, lowAt: 2000, highAt: 8000, fillRate: 1500, drainRate: 1000,
                leakRate: 400}},
            tags: [bool('LOW', 'I0.0'), bool('HIGH', 'I0.1'), bool('DRAIN', 'I0.2'), word('LEVEL', 'IW0'),
                bool('PUMP', 'Q0.0'), bool('VALVE', 'Q0.1')],
            rungs: [
                {logic: {series: [{nc: 'LOW'}, {set: 'PUMP'}]}},
                {logic: {series: [{no: 'HIGH'}, {reset: 'PUMP'}]}},
            ],
        },
    },
    {
        id: 'p22_parking',
        group: 'process',
        program: {
            schema: 'plclab-v1',
            meta: {scanMs: 10},
            process: {type: 'parking', params: {capacity: 5, cars0: 0, gateSpeed: 2000, pulseMs: 300}},
            tags: [bool('CAR_IN', 'I0.0'), bool('CAR_OUT', 'I0.1'), bool('SENS_IN', 'I0.2'), bool('SENS_OUT', 'I0.3'),
                bool('GATE_OPEN', 'I0.4'), bool('GATE_CLOSED', 'I0.5'), bool('GATE', 'Q0.0'), bool('FULL', 'Q0.1'),
                bool('FREE', 'Q0.2')],
            blocks: [{name: 'C1', type: 'CTUD', pt: 5}],
            rungs: [
                {logic: {series: [{no: 'SENS_IN'}, {ctu: 'C1'}]}},
                {logic: {series: [{no: 'SENS_OUT'}, {ctd: 'C1'}]}},
                {logic: {series: [{no: 'C1'}, {coil: 'FULL'}]}},
                {logic: {series: [{nc: 'C1'}, {coil: 'FREE'}]}},
                {logic: {series: [{parallel: [{series: [{no: 'SENS_IN'}, {nc: 'C1'}]}, {no: 'SENS_OUT'}]}, {coil: 'GATE'}]}},
            ],
        },
    },
    {
        id: 'p23_traffic',
        group: 'process',
        program: {
            schema: 'plclab-v1',
            meta: {scanMs: 10},
            process: {type: 'traffic', params: {}},
            tags: [bool('PED_BTN', 'I0.0'), bool('CAR_R', 'Q0.0'), bool('CAR_Y', 'Q0.1'), bool('CAR_G', 'Q0.2'),
                bool('PED_R', 'Q0.3'), bool('PED_G', 'Q0.4'), bool('REQ', 'M0.0')],
            blocks: [{name: 'T_YEL', type: 'TON', pt: 1500}, {name: 'T_PED', type: 'TON', pt: 3000}],
            rungs: [
                {logic: {series: [{no: 'PED_BTN'}, {set: 'REQ'}]}},
                {logic: {series: [{no: 'REQ'}, {ton: 'T_YEL'}]}},
                {logic: {series: [{no: 'T_YEL'}, {ton: 'T_PED'}]}},
                {logic: {series: [{no: 'T_PED'}, {reset: 'REQ'}]}},
                {logic: {series: [{nc: 'REQ'}, {coil: 'CAR_G'}]}},
                {logic: {series: [{no: 'REQ'}, {nc: 'T_YEL'}, {coil: 'CAR_Y'}]}},
                {logic: {series: [{no: 'REQ'}, {no: 'T_YEL'}, {coil: 'CAR_R'}]}},
                {logic: {series: [{no: 'REQ'}, {no: 'T_YEL'}, {nc: 'CAR_G'}, {coil: 'PED_G'}]}},
                {logic: {series: [{nc: 'PED_G'}, {coil: 'PED_R'}]}},
            ],
        },
    },
    {
        id: 'p24_packing',
        group: 'process',
        program: {
            schema: 'plclab-v1',
            meta: {scanMs: 10},
            process: {type: 'packing', params: {boxSize: 5, beltSpeed: 1000, pushSpeed: 2500}},
            tags: [bool('START', 'I0.0'), bool('STOP', 'I0.1'), bool('ITEM_SENS', 'I0.2'), bool('PUSH_EXT', 'I0.3'),
                bool('PUSH_RET', 'I0.4'), bool('BELT', 'Q0.0'), bool('PUSHER', 'Q0.1'), bool('RUN', 'M0.0')],
            blocks: [{name: 'C1', type: 'CTU', pt: 5}],
            rungs: [
                {logic: {series: [{parallel: [{no: 'START'}, {no: 'RUN'}]}, {nc: 'STOP'}, {coil: 'RUN'}]}},
                {logic: {series: [{no: 'ITEM_SENS'}, {ctu: 'C1'}]}},
                {logic: {series: [{no: 'RUN'}, {nc: 'C1'}, {no: 'PUSH_RET'}, {coil: 'BELT'}]}},
                {logic: {series: [{no: 'C1'}, {coil: 'PUSHER'}]}},
                {logic: {series: [{no: 'PUSH_EXT'}, {cres: 'C1'}]}},
            ],
        },
    },
    {
        id: 'p25_garage',
        group: 'process',
        program: {
            schema: 'plclab-v1',
            meta: {scanMs: 10},
            process: {type: 'garage', params: {pos0: 0, doorSpeed: 500}},
            tags: [bool('OPEN_BTN', 'I0.0'), bool('CLOSE_BTN', 'I0.1'), bool('STOP', 'I0.2'), bool('LS_OPEN', 'I0.3'),
                bool('LS_CLOSED', 'I0.4'), bool('PHOTO', 'I0.5'), bool('OPEN_M', 'Q0.0'), bool('CLOSE_M', 'Q0.1'),
                bool('LAMP', 'Q0.2')],
            rungs: [
                {logic: {series: [{parallel: [{no: 'CLOSE_BTN'}, {no: 'CLOSE_M'}]}, {nc: 'STOP'}, {nc: 'LS_CLOSED'},
                    {nc: 'PHOTO'}, {nc: 'OPEN_M'}, {coil: 'CLOSE_M'}]}},
                {logic: {series: [{parallel: [{no: 'OPEN_BTN'}, {no: 'OPEN_M'}, {series: [{no: 'PHOTO'}, {nc: 'LS_CLOSED'}]}]},
                    {nc: 'STOP'}, {nc: 'LS_OPEN'}, {nc: 'CLOSE_M'}, {coil: 'OPEN_M'}]}},
                {logic: {series: [{parallel: [{no: 'OPEN_M'}, {no: 'CLOSE_M'}]}, {coil: 'LAMP'}]}},
            ],
        },
    },
    {
        id: 'p26_heater',
        group: 'process',
        program: {
            schema: 'plclab-v1',
            meta: {scanMs: 10},
            process: {type: 'heater', params: {temp0: 2000, ambient: 2000, heatRate: 800, coolRate: 300, fanRate: 600,
                alarmAt: 8500}},
            tags: [word('TEMP', 'IW0'), bool('DOOR_OPEN', 'I0.0'), bool('HEATER', 'Q0.0'), bool('FAN', 'Q0.1'),
                bool('ALARM', 'Q0.2'), word('DEG_C', 'MW0')],
            rungs: [
                {logic: {series: [{scale: ['TEMP', 'DEG_C', 0, 4095, 0, 100]}]}},
                {logic: {series: [{lt: ['DEG_C', 60]}, {set: 'HEATER'}]}},
                {logic: {series: [{ge: ['DEG_C', 70]}, {reset: 'HEATER'}]}},
                {logic: {series: [{ge: ['DEG_C', 75]}, {coil: 'FAN'}]}},
                {logic: {series: [{ge: ['DEG_C', 85]}, {coil: 'ALARM'}]}},
            ],
        },
    },
    {
        id: 'p27_conveyor',
        group: 'process',
        program: {
            schema: 'plclab-v1',
            meta: {scanMs: 10},
            process: {type: 'conveyor', params: {speed1: 1000, speed2: 1000, autoFeed: 1}},
            tags: [bool('START', 'I0.0'), bool('STOP', 'I0.1'), bool('ESTOP', 'I0.2'), bool('S1', 'I0.3'),
                bool('S2', 'I0.4'), bool('S3', 'I0.5'), bool('BELT1', 'Q0.0'), bool('BELT2', 'Q0.1'), bool('RUN', 'M0.0')],
            blocks: [{name: 'T1', type: 'TON', pt: 500}],
            rungs: [
                {logic: {series: [{parallel: [{no: 'START'}, {no: 'RUN'}]}, {nc: 'STOP'}, {nc: 'ESTOP'}, {coil: 'RUN'}]}},
                {logic: {series: [{no: 'RUN'}, {nc: 'ESTOP'}, {coil: 'BELT2'}]}},
                {logic: {series: [{no: 'BELT2'}, {ton: 'T1'}]}},
                {logic: {series: [{no: 'T1'}, {nc: 'ESTOP'}, {coil: 'BELT1'}]}},
            ],
        },
    },
    {
        id: 'p28_wiring_power_di',
        group: 'wiring',
        program: {
            schema: 'plclab-v1',
            meta: {scanMs: 10},
            wiring: {
                plc: {
                    supply: '24VDC', inputType: 'PNP', outputType: 'RELAY',
                    terminals: [
                        {id: 'L+', role: 'pwr_pos', label: 'L+'},
                        {id: 'M', role: 'pwr_neg', label: 'M'},
                        {id: 'COM', role: 'in_com', label: '1M'},
                        {id: 'I0.0', role: 'di', label: 'I0.0'},
                        {id: 'I0.1', role: 'di', label: 'I0.1'},
                    ],
                },
                devices: [
                    {id: 'PSU', kind: 'psu_24vdc', label: '24 VDC', terminals: [{id: '+'}, {id: '-'}]},
                    {id: 'SB1', kind: 'btn_no', label: 'START (NO)', terminals: [{id: '1'}, {id: '2'}]},
                    {id: 'SB2', kind: 'btn_nc', label: 'STOP (NC)', terminals: [{id: '1'}, {id: '2'}]},
                ],
                wires: [
                    {from: 'PSU.+', to: 'PLC.L+'},
                    {from: 'PSU.-', to: 'PLC.M'},
                    {from: 'PSU.-', to: 'PLC.COM'},
                    {from: 'PSU.+', to: 'SB1.1'},
                    {from: 'SB1.2', to: 'PLC.I0.0'},
                    {from: 'PSU.+', to: 'SB2.1'},
                    {from: 'SB2.2', to: 'PLC.I0.1'},
                ],
            },
            tags: [bool('START', 'I0.0'), bool('STOP', 'I0.1'), bool('MOTOR', 'Q0.0')],
            rungs: [{logic: {series: [{parallel: [{no: 'START'}, {no: 'MOTOR'}]}, {nc: 'STOP'}, {coil: 'MOTOR'}]}}],
        },
    },
    {
        id: 'p29_wiring_pnp_npn',
        group: 'wiring',
        program: {
            schema: 'plclab-v1',
            meta: {scanMs: 10},
            wiring: {
                plc: {
                    supply: '24VDC', inputType: 'PNP', outputType: 'TRANSISTOR',
                    terminals: [
                        {id: 'L+', role: 'pwr_pos', label: 'L+'},
                        {id: 'M', role: 'pwr_neg', label: 'M'},
                        {id: 'COM', role: 'in_com', label: '1M'},
                        {id: 'I0.0', role: 'di', label: 'I0.0'},
                    ],
                },
                devices: [
                    {id: 'PSU', kind: 'psu_24vdc', label: '24 VDC', terminals: [{id: '+'}, {id: '-'}]},
                    {id: 'S1', kind: 'sensor_pnp', label: 'PNP Sensor', terminals: [{id: 'BN'}, {id: 'BU'}, {id: 'BK'}]},
                ],
                wires: [
                    {from: 'PSU.+', to: 'PLC.L+'},
                    {from: 'PSU.-', to: 'PLC.M'},
                    {from: 'PSU.-', to: 'PLC.COM'},
                    {from: 'PSU.+', to: 'S1.BN'},
                    {from: 'PSU.-', to: 'S1.BU'},
                    {from: 'S1.BK', to: 'PLC.I0.0'},
                ],
            },
            tags: [bool('SENS', 'I0.0'), bool('LAMP', 'Q0.0')],
            rungs: [{logic: {series: [{no: 'SENS'}, {coil: 'LAMP'}]}}],
        },
    },
    {
        id: 'p30_wiring_outputs',
        group: 'wiring',
        program: {
            schema: 'plclab-v1',
            meta: {scanMs: 10},
            wiring: {
                plc: {
                    supply: '24VDC', inputType: 'PNP', outputType: 'RELAY',
                    terminals: [
                        {id: 'L+', role: 'pwr_pos', label: 'L+'},
                        {id: 'M', role: 'pwr_neg', label: 'M'},
                        {id: '1L', role: 'out_com', label: '1L'},
                        {id: 'Q0.0', role: 'do', label: 'Q0.0'},
                    ],
                },
                devices: [
                    {id: 'PSU', kind: 'psu_24vdc', label: '24 VDC', terminals: [{id: '+'}, {id: '-'}]},
                    {id: 'AC', kind: 'psu_230vac', label: '230 VAC', terminals: [{id: 'L'}, {id: 'N'}]},
                    {id: 'KM1', kind: 'load_ac', label: 'Contactor 230V', terminals: [{id: 'A1'}, {id: 'A2'}]},
                ],
                wires: [
                    {from: 'PSU.+', to: 'PLC.L+'},
                    {from: 'PSU.-', to: 'PLC.M'},
                    {from: 'AC.L', to: 'PLC.1L'},
                    {from: 'PLC.Q0.0', to: 'KM1.A1'},
                    {from: 'KM1.A2', to: 'AC.N'},
                ],
            },
            tags: [bool('RUN', 'I0.0'), bool('KM1', 'Q0.0')],
            rungs: [{logic: {series: [{no: 'RUN'}, {coil: 'KM1'}]}}],
        },
    },
    {
        id: 'p31_wiring_analog',
        group: 'wiring',
        program: {
            schema: 'plclab-v1',
            meta: {scanMs: 10},
            wiring: {
                plc: {
                    supply: '24VDC', inputType: 'PNP', outputType: 'RELAY', analogMode: '4-20mA',
                    terminals: [
                        {id: 'L+', role: 'pwr_pos', label: 'L+'},
                        {id: 'M', role: 'pwr_neg', label: 'M'},
                        {id: 'AI0+', role: 'ai_pos', label: 'AI0+'},
                        {id: 'AI0-', role: 'ai_neg', label: 'AI0-'},
                    ],
                },
                devices: [
                    {id: 'PSU', kind: 'psu_24vdc', label: '24 VDC', terminals: [{id: '+'}, {id: '-'}]},
                    {id: 'PT1', kind: 'analog_4_20ma', label: '4-20 mA Sensor', terminals: [{id: '+'}, {id: '-'}]},
                ],
                wires: [
                    {from: 'PSU.+', to: 'PLC.L+'},
                    {from: 'PSU.-', to: 'PLC.M'},
                    {from: 'PSU.+', to: 'PT1.+'},
                    {from: 'PT1.-', to: 'PLC.AI0+'},
                    {from: 'PLC.AI0-', to: 'PSU.-'},
                ],
            },
            tags: [word('SENSOR', 'IW0'), word('PCT', 'MW0')],
            rungs: [{logic: {series: [{scale: ['SENSOR', 'PCT', 0, 4095, 0, 100]}]}}],
        },
    },
    {
        id: 'p32_hmi_motor',
        group: 'hmi',
        program: {
            schema: 'plclab-v1',
            meta: {scanMs: 10},
            panel: {
                title: 'Motor HMI',
                elements: [
                    {id: 'e1', kind: 'button', label: 'START', tag: 'START', mode: 'push'},
                    {id: 'e2', kind: 'button', label: 'STOP', tag: 'STOP', mode: 'push'},
                    {id: 'e3', kind: 'button', label: 'FAULT', tag: 'FAULT', mode: 'toggle'},
                    {id: 'e4', kind: 'lamp', label: 'MOTOR', tag: 'MOTOR', color: 'green'},
                    {id: 'e5', kind: 'lamp', label: 'ALARM', tag: 'ALARM', color: 'red'},
                ],
            },
            tags: [bool('START', 'I0.0'), bool('STOP', 'I0.1'), bool('FAULT', 'I0.2'), bool('MOTOR', 'Q0.0'),
                bool('ALARM', 'Q0.1')],
            rungs: [
                {logic: {series: [{parallel: [{no: 'START'}, {no: 'MOTOR'}]}, {nc: 'STOP'}, {nc: 'FAULT'}, {coil: 'MOTOR'}]}},
                {logic: {series: [{no: 'FAULT'}, {coil: 'ALARM'}]}},
            ],
        },
    },
    {
        id: 'p33_hmi_tank',
        group: 'hmi',
        program: {
            schema: 'plclab-v1',
            meta: {scanMs: 10},
            process: {type: 'tank', params: {level0: 1500, lowAt: 2000, highAt: 8000, fillRate: 1500, drainRate: 1000,
                leakRate: 400}},
            panel: {
                title: 'Tank HMI',
                elements: [
                    {id: 'e1', kind: 'button', label: 'DRAIN', tag: 'DRAIN', mode: 'toggle'},
                    {id: 'e2', kind: 'lamp', label: 'PUMP', tag: 'PUMP', color: 'green'},
                    {id: 'e3', kind: 'lamp', label: 'HIGH', tag: 'HIGH', color: 'yellow'},
                    {id: 'e4', kind: 'bar', label: 'Level %', tag: 'PCT', min: 0, max: 100, unit: '%'},
                    {id: 'e5', kind: 'numeric', label: 'Level', tag: 'PCT', unit: '%'},
                ],
            },
            tags: [bool('LOW', 'I0.0'), bool('HIGH', 'I0.1'), bool('DRAIN', 'I0.2'), word('LEVEL', 'IW0'),
                bool('PUMP', 'Q0.0'), word('PCT', 'MW0')],
            rungs: [
                {logic: {series: [{scale: ['LEVEL', 'PCT', 0, 4095, 0, 100]}]}},
                {logic: {series: [{nc: 'LOW'}, {set: 'PUMP'}]}},
                {logic: {series: [{no: 'HIGH'}, {reset: 'PUMP'}]}},
            ],
        },
    },
    {
        id: 'p34_hmi_heater',
        group: 'hmi',
        program: {
            schema: 'plclab-v1',
            meta: {scanMs: 10},
            process: {type: 'heater', params: {temp0: 2000, ambient: 2000, heatRate: 800, coolRate: 300, fanRate: 600,
                alarmAt: 8500}},
            panel: {
                title: 'Heater HMI',
                elements: [
                    {id: 'e1', kind: 'button', label: 'DOOR', tag: 'DOOR_OPEN', mode: 'toggle'},
                    {id: 'e2', kind: 'lamp', label: 'HEATER', tag: 'HEATER', color: 'yellow'},
                    {id: 'e3', kind: 'lamp', label: 'ALARM', tag: 'ALARM', color: 'red'},
                    {id: 'e4', kind: 'gauge', label: 'Temp', tag: 'DEG_C', min: 0, max: 100, unit: 'C'},
                    {id: 'e5', kind: 'numeric', label: 'Temp', tag: 'DEG_C', unit: 'C'},
                ],
            },
            tags: [word('TEMP', 'IW0'), bool('DOOR_OPEN', 'I0.0'), bool('HEATER', 'Q0.0'), bool('FAN', 'Q0.1'),
                bool('ALARM', 'Q0.2'), word('DEG_C', 'MW0')],
            rungs: [
                {logic: {series: [{scale: ['TEMP', 'DEG_C', 0, 4095, 0, 100]}]}},
                {logic: {series: [{lt: ['DEG_C', 60]}, {set: 'HEATER'}]}},
                {logic: {series: [{ge: ['DEG_C', 70]}, {reset: 'HEATER'}]}},
                {logic: {series: [{ge: ['DEG_C', 75]}, {coil: 'FAN'}]}},
                {logic: {series: [{ge: ['DEG_C', 85]}, {coil: 'ALARM'}]}},
            ],
        },
    },
    {
        id: 'p35_bug_missing_reset',
        group: 'debug',
        program: {
            schema: 'plclab-v1',
            meta: {scanMs: 10},
            constraints: {locked: [0]},
            tags: [bool('FAULT', 'I0.0'), bool('ACK', 'I0.1'), bool('ALARM', 'Q0.0')],
            rungs: [
                {logic: {series: [{no: 'FAULT'}, {set: 'ALARM'}]}},
            ],
        },
    },
    {
        id: 'p36_bug_no_instead_nc',
        group: 'debug',
        program: {
            schema: 'plclab-v1',
            meta: {scanMs: 10},
            tags: [bool('START', 'I0.0'), bool('STOP', 'I0.1'), bool('MOTOR', 'Q0.0')],
            rungs: [
                {logic: {series: [{parallel: [{no: 'START'}, {no: 'MOTOR'}]}, {no: 'STOP'}, {coil: 'MOTOR'}]}},
            ],
        },
    },
    {
        id: 'p37_bug_double_coil',
        group: 'debug',
        program: {
            schema: 'plclab-v1',
            meta: {scanMs: 10},
            tags: [bool('MANUAL', 'I0.0'), bool('AUTO', 'I0.1'), bool('MOTOR', 'Q0.0')],
            rungs: [
                {logic: {series: [{no: 'MANUAL'}, {coil: 'MOTOR'}]}},
                {logic: {series: [{no: 'AUTO'}, {coil: 'MOTOR'}]}},
            ],
        },
    },
    {
        id: 'p38_bug_unreachable',
        group: 'debug',
        program: {
            schema: 'plclab-v1',
            meta: {scanMs: 10},
            tags: [bool('START', 'I0.0'), bool('LAMP', 'Q0.0')],
            rungs: [
                {logic: {series: [{no: 'START'}, {nc: 'START'}, {coil: 'LAMP'}]}},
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
