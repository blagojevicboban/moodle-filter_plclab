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
 * Texts used by JavaScript. Only the English fallback lives here (for Node tests and as a safety net); Moodle
 * strings come from lang/en/filter_plclab.php and replace these in langload.js. Templates use {{#str}} directly.
 *
 * @module     filter_plclab/ui/strings-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

/* eslint-disable camelcase */
export const STR = {
    analogof: 'Analogue value of {$a}',
    area_I: 'Input (I)',
    area_IW: 'Analogue input (IW)',
    area_M: 'Marker (M)',
    area_MW: 'Word marker (MW)',
    area_Q: 'Output (Q)',
    area_QW: 'Analogue output (QW)',
    bittagneeded: 'This instruction needs a bit tag, not a word tag.',
    blockinvalid: 'That value is not allowed for the block.',
    blocktypeof: 'Type of block {$a}',
    blockused: 'Block {$a} is used in the program and cannot be deleted.',
    coilblock: 'A coil cannot write a function block.',
    coilinput: 'A coil cannot write an input. Choose an output or a marker tag.',
    copiedjson: 'Program JSON copied to clipboard.',
    cursorat: 'At {$a} ms:',
    cursorclear: 'Follow the run',
    deleteblockof: 'Delete block {$a}',
    deletetagof: 'Delete tag {$a}',
    diag_reset_without_set: 'Tag {$a} has RESET without a matching SET instruction.',
    diag_set_without_reset: 'Tag {$a} is set with SET but has no RESET instruction.',
    diag_unreachable_rung: 'Rung {$a->rung} is unreachable: NO and NC of {$a->tag} are in series.',
    doublecoil: 'Warning: {$a} is written by more than one coil. The later one wins.',
    empty: 'This program has no rungs yet.',
    emptyrung: 'Empty rung. Choose an instruction to add.',
    exitfullscreen: 'Exit full screen',
    forceof: 'Force tag {$a}',
    forcevalof: 'Forced value of {$a}',
    fullscreen: 'Full screen',
    importbad: 'Could not import program: {$a}',
    instr_add: 'Add (ADD)',
    instr_blink: 'Pulse generator (BLINK)',
    instr_coil: 'Coil',
    instr_cres: 'Counter reset (CRES)',
    instr_ctd: 'Count down (CTD)',
    instr_ctu: 'Count up (CTU)',
    instr_div: 'Divide (DIV)',
    instr_eq: 'Equal (=)',
    instr_ge: 'Greater or equal (>=)',
    instr_gt: 'Greater than (>)',
    instr_le: 'Less or equal (<=)',
    instr_lt: 'Less than (<)',
    instr_mod: 'Remainder (MOD)',
    instr_mov: 'Move a value (MOV)',
    instr_mul: 'Multiply (MUL)',
    instr_n: 'Falling edge contact',
    instr_nc: 'Normally closed contact',
    instr_ncoil: 'Negated coil',
    instr_ne: 'Not equal (<>)',
    instr_no: 'Normally open contact',
    instr_p: 'Rising edge contact',
    instr_reset: 'Reset coil',
    instr_scale: 'Scale a value (SCALE)',
    instr_set: 'Set coil',
    instr_sub: 'Subtract (SUB)',
    instr_tof: 'Off-delay timer (TOF)',
    instr_ton: 'On-delay timer (TON)',
    instr_tonoff: 'Timer with on-delay and off-delay (TONOFF)',
    instr_tp: 'Pulse timer (TP)',
    invalid: 'The PLCLab program is not valid: {$a}',
    lbl_counter: 'CV {$a->value}/{$a->preset}',
    lbl_timer: 'ET {$a->value}/{$a->preset} ms',
    leaflabel: '{$a->kind} {$a->tag}, {$a->power}',
    locked: 'This rung is locked in this exercise.',
    maxrungs: 'This exercise allows at most {$a} rungs.',
    noblocks: 'There are too many function blocks.',
    notag: 'There is no tag for this instruction. Add one first.',
    notallowed: 'This instruction is not allowed in this exercise.',
    nowordtag: 'The program has no word tag. A marker word was added.',
    op_a: 'Value A',
    op_b: 'Value B',
    op_dest: 'Result goes to',
    op_inhi: 'Input high',
    op_inlo: 'Input low',
    op_outhi: 'Output high',
    op_outlo: 'Output low',
    op_src: 'Source value',
    operandinvalid: 'That operand is not allowed here. Use a number, a word tag or a block value such as T1.ET or C1.CV.',
    operandsof: 'Operands of the selected instruction',
    palette_contacts: 'Contacts & coils',
    palette_counters: 'Counters',
    palette_timers: 'Timers',
    palette_words: 'Words & compare',
    panel_add: 'Add element',
    panel_bind: 'Bind tag for {$a}',
    panel_delete: 'Remove {$a}',
    panel_kind: 'Element type',
    panel_kind_bar: 'Bar meter',
    panel_kind_button: 'Button',
    panel_kind_gauge: 'Analogue gauge',
    panel_kind_lamp: 'Lamp',
    panel_kind_numeric: 'Numeric display',
    panel_label: 'Label',
    panel_title: 'HMI operator panel',
    power_off: 'no power',
    power_on: 'power on',
    preset2of: 'Second preset of {$a}',
    preset_p01_start_stop: 'Start-stop with a latch',
    preset_p02_interlock: 'Two motors with an interlock',
    preset_p03_set_reset: 'Set and reset coils',
    preset_p04_two_hand: 'Two-hand control',
    preset_p05_toggle: 'One button toggles a lamp',
    preset_p06_alarm: 'Alarm with acknowledge',
    preset_p09_on_delay: 'On-delay: the motor starts 3 seconds after the button',
    preset_p10_off_delay: 'Off-delay: a stair light stays on for 5 seconds',
    preset_p11_both_delays: 'Delay on and off: a filtered sensor',
    preset_p12_flasher: 'Flasher: a lamp that blinks while enabled',
    preset_p13_up_down_counter: 'Up-down counter: free places in a car park',
    preset_p14_pulse: 'Pulse timer: a valve opens for 2 seconds',
    preset_p15_batch: 'Batch counter: the conveyor stops after 5 items',
    preset_p16_threshold: 'Analogue level: the pump runs above 60 percent',
    preset_p17_counting_by_five: 'Arithmetic: add 5 on every press and clear',
    preset_p18_scale_percent: 'Scale a sensor from 0 to 4095 to percent',
    preset_p19_level_hysteresis: 'Tank level with hysteresis: pump on below 20, off above 80 percent',
    preset_p20_alarm_acknowledge: 'Temperature alarm with acknowledge',
    preset_p21_tank: 'Tank level control (hysteresis)',
    preset_p22_parking: 'Car park gate and counter',
    preset_p23_traffic: 'Traffic light with pedestrian crossing',
    preset_p24_packing: 'Box packing line',
    preset_p25_garage: 'Garage door with photocell',
    preset_p26_heater: 'Chamber heater regulation',
    preset_p27_conveyor: 'Two-stage conveyor with E-STOP',
    preset_p28_wiring_power_di: 'PLC 24 VDC power and NO/NC buttons',
    preset_p29_wiring_pnp_npn: '3-wire PNP sensor on PNP input',
    preset_p30_wiring_outputs: 'Relay output with 230 VAC contactor',
    preset_p31_wiring_analog: '4-20 mA analogue sensor loop',
    preset_p32_hmi_motor: 'Motor start-stop HMI panel',
    preset_p33_hmi_tank: 'Tank scene with HMI panel',
    preset_p34_hmi_heater: 'Chamber heater with HMI gauge',
    preset_p35_bug_missing_reset: 'Bug: forgotten reset',
    preset_p36_bug_no_instead_nc: 'Bug: NO instead of NC on STOP',
    preset_p37_bug_double_coil: 'Bug: double coil',
    preset_p38_bug_unreachable: 'Bug: unreachable rung',
    presetgroup_basic: 'Bit logic',
    presetgroup_debug: 'Find the bug',
    presetgroup_hmi: 'HMI operator panel',
    presetgroup_process: 'Process scenes',
    presetgroup_timers: 'Timers and counters',
    presetgroup_wiring: 'Hardware wiring',
    presetgroup_words: 'Arithmetic and analogue signals',
    presetof: 'Preset of {$a}',
    pushof: 'Push button {$a} (held while pressed)',
    restoreoriginal: 'Restore original',
    rung: 'Rung {$a}',
    rungselect: 'Rung {$a}: select the rung',
    scancount: 'Scans: {$a}',
    scene_boxes_done: 'Boxes done: {$a}',
    scene_conveyor: 'Conveyor belt',
    scene_ctrl_car_in: 'Car enters',
    scene_ctrl_car_out: 'Car leaves',
    scene_ctrl_close: 'Close',
    scene_ctrl_door: 'Chamber door open',
    scene_ctrl_drain: 'Manual drain',
    scene_ctrl_estop: 'Emergency stop',
    scene_ctrl_open: 'Open',
    scene_ctrl_ped: 'Pedestrian button',
    scene_ctrl_photo: 'Obstacle (photocell)',
    scene_ctrl_start: 'Start',
    scene_ctrl_stop: 'Stop',
    scene_garage: 'Garage door',
    scene_heater: 'Chamber heater',
    scene_items_done: 'Items completed: {$a}',
    scene_packing: 'Box packing',
    scene_parking: 'Car park',
    scene_ped_wait: 'Waiting...',
    scene_tank: 'Tank',
    scene_traffic: 'Traffic light',
    scene_warn_collision: 'Over capacity!',
    scene_warn_conflict: 'Signal conflict!',
    scene_warn_dropped: 'Item dropped!',
    scene_warn_estop: 'E-STOP violation!',
    scene_warn_interlock: 'Motor interlock fault!',
    scene_warn_jam: 'Box jam!',
    scene_warn_obstacle: 'Obstacle hit!',
    scene_warn_overflow: 'Overflow!',
    scene_warn_overtemp: 'Over temperature!',
    speedx: '{$a}x',
    status_running: 'Running',
    status_stopped: 'Stopped',
    switchof: 'Switch {$a}',
    tagexists: 'The name is not valid or a tag with that name already exists.',
    tagsfull: 'There is no free address left in that area.',
    tagused: 'Tag {$a} is used in the program and cannot be deleted.',
    theme: 'Colour theme',
    theme_hc_black: 'High contrast',
    theme_vs: 'Light',
    theme_vs_dark: 'Dark',
    timems: 'Time: {$a} ms',
    timingaria: 'Timing diagram of the signals. Click it, or use the left and right arrow keys, to move the cursor.',
    timingempty: 'Run the program to record the signals.',
    traceof: 'Show {$a} in timing diagram',
    windowsec: '{$a} s',
    wiring_check: 'Check wiring',
    wiring_clear: 'Clear wires',
    wiring_err_ac_load_on_transistor: '{$a}: 230 VAC load cannot be driven by a 24 VDC transistor output.',
    wiring_err_ac_on_24v_input: '{$a}: 230 VAC connected to a 24 VDC digital input.',
    wiring_err_ac_on_analog_input: '{$a}: 230 VAC connected to an analogue input.',
    wiring_err_ac_on_dc_load: '{$a}: 230 VAC wired to a 24 VDC load.',
    wiring_err_ac_on_transistor_output: '{$a}: 230 VAC connected to a 24 VDC transistor output.',
    wiring_err_analog_mode_mismatch: '{$a}: analogue sensor type does not match the PLC analogue input mode.',
    wiring_err_dc_on_ac_load: '{$a}: 24 VDC wired to a 230 VAC load.',
    wiring_err_missing_ai_neg: '{$a}: analogue reference terminal (AI-) is not connected to 0 V (-).',
    wiring_err_missing_in_com: '{$a}: digital input common (COM) is not connected.',
    wiring_err_missing_out_com: '{$a}: output common terminal is not connected.',
    wiring_err_missing_plc_power: '{$a}: PLC power supply is not connected.',
    wiring_err_mix_ac_dc: '{$a}: 230 VAC is directly connected to the 24 VDC circuit.',
    wiring_err_npn_on_pnp_input: '{$a}: NPN sensor connected to a PNP PLC input.',
    wiring_err_pnp_on_npn_input: '{$a}: PNP sensor connected to an NPN PLC input.',
    wiring_err_reversed_polarity: '{$a}: reversed 24 VDC polarity on PLC power terminals.',
    wiring_err_sensor_no_power: '{$a}: sensor power (BN/BU) is not connected to 24 VDC.',
    wiring_err_sensor_reversed_polarity: '{$a}: sensor power polarity is reversed.',
    wiring_err_short_230v: '{$a}: short circuit between 230 VAC L and N.',
    wiring_err_short_24v: '{$a}: short circuit between 24 VDC + and -.',
    wiring_err_unconnected_analog: '{$a}: analogue sensor signal is not connected to the analogue input.',
    wiring_err_unconnected_device: '{$a}: input device is not connected to a PLC input.',
    wiring_err_unconnected_load: '{$a}: output load is not wired between a PLC output and return rail.',
    wiring_err_wrong_button_rail: '{$a}: button is wired to the wrong DC rail for this input type.',
    wiring_err_wrong_in_com_npn: '{$a}: NPN input common must be connected to +24 V, not 0 V (-).',
    wiring_err_wrong_in_com_pnp: '{$a}: PNP input common must be connected to 0 V (-), not +24 V.',
    wiring_err_wrong_out_com_dc: '{$a}: transistor output common must be connected to +24 V.',
    wiring_err_wrong_supply_230_on_24: '{$a}: 230 VAC supply wired to 24 VDC PLC power terminals.',
    wiring_err_wrong_supply_24_on_230: '{$a}: 24 VDC supply wired to 230 VAC PLC power terminals.',
    wiring_hint: 'Click two terminals to connect a wire, or click a wire to remove it.',
    wiring_ok: 'Wiring is correct: polarity, supply and loads match.',
    wiring_pick_second: 'Selected {$a}: click a second terminal to connect.',
    wiring_title: 'Hardware wiring ({$a})',
    wrongblock: 'Choose a block of the right type that this kind of instruction does not use yet.',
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
 * Text of a key, with the {$a} placeholder (or {$a->name} for an object) filled.
 *
 * @param {string} key string key
 * @param {(string|number|object)} [a] placeholder value
 * @returns {string}
 */
export function t(key, a) {
    let text = current[key] === undefined ? key : current[key];
    if (a !== undefined && a !== null && typeof a === 'object') {
        Object.keys(a).forEach((name) => {
            text = text.split('{$a->' + name + '}').join(String(a[name]));
        });
    } else if (a !== undefined) {
        text = text.split('{$a}').join(String(a));
    }
    return text;
}
