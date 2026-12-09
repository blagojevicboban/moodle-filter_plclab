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
 * @module     filter_plclab/ui/strings
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

/* eslint-disable camelcase */
export const STR = {
    area_I: 'Input (I)',
    area_M: 'Marker (M)',
    area_Q: 'Output (Q)',
    blockinvalid: 'That value is not allowed for the block.',
    blocktypeof: 'Type of block {$a}',
    blockused: 'Block {$a} is used in the program and cannot be deleted.',
    coilblock: 'A coil cannot write a function block.',
    coilinput: 'A coil cannot write an input. Choose an output or a marker tag.',
    cursorat: 'At {$a} ms:',
    cursorclear: 'Follow the run',
    deleteblockof: 'Delete block {$a}',
    deletetagof: 'Delete tag {$a}',
    doublecoil: 'Warning: {$a} is written by more than one coil. The later one wins.',
    empty: 'This program has no rungs yet.',
    emptyrung: 'Empty rung. Choose an instruction to add.',
    instr_blink: 'Pulse generator (BLINK)',
    instr_coil: 'Coil',
    instr_cres: 'Counter reset (CRES)',
    instr_ctd: 'Count down (CTD)',
    instr_ctu: 'Count up (CTU)',
    instr_n: 'Falling edge contact',
    instr_nc: 'Normally closed contact',
    instr_ncoil: 'Negated coil',
    instr_no: 'Normally open contact',
    instr_p: 'Rising edge contact',
    instr_reset: 'Reset coil',
    instr_set: 'Set coil',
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
    presetgroup_basic: 'Bit logic',
    presetgroup_timers: 'Timers and counters',
    presetof: 'Preset of {$a}',
    pushof: 'Push button {$a} (held while pressed)',
    rung: 'Rung {$a}',
    rungselect: 'Rung {$a}: select the rung',
    scancount: 'Scans: {$a}',
    speedx: '{$a}x',
    status_running: 'Running',
    status_stopped: 'Stopped',
    switchof: 'Switch {$a}',
    tagexists: 'The name is not valid or a tag with that name already exists.',
    tagsfull: 'There is no free address left in that area.',
    tagused: 'Tag {$a} is used in the program and cannot be deleted.',
    timems: 'Time: {$a} ms',
    timingaria: 'Timing diagram of the signals. Click it, or use the left and right arrow keys, to move the cursor.',
    timingempty: 'Run the program to record the signals.',
    windowsec: '{$a} s',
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
