<?php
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
 * Strings for component 'filter_plclab', language 'en'.
 *
 * @package    filter_plclab
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

defined('MOODLE_INTERNAL') || die();

$string['addrung'] = 'Add rung';
$string['addtag'] = 'Add tag';
$string['analogof'] = 'Analogue value of {$a}';
$string['area_I'] = 'Input (I)';
$string['area_IW'] = 'Analogue input (IW)';
$string['area_M'] = 'Marker (M)';
$string['area_MW'] = 'Word marker (MW)';
$string['area_Q'] = 'Output (Q)';
$string['area_QW'] = 'Analogue output (QW)';
$string['bittagneeded'] = 'This instruction needs a bit tag, not a word tag.';
$string['blockinvalid'] = 'That value is not allowed for the block.';
$string['blockname'] = 'Block';
$string['blockout'] = 'Output';
$string['blockpreset'] = 'Preset';
$string['blockpreset2'] = 'Second preset';
$string['blocks'] = 'Function blocks';
$string['blocktype'] = 'Type';
$string['blocktypeof'] = 'Type of block {$a}';
$string['blockused'] = 'Block {$a} is used in the program and cannot be deleted.';
$string['blockvalue'] = 'Value';
$string['coilblock'] = 'A coil cannot write a function block.';
$string['coilinput'] = 'A coil cannot write an input. Choose an output or a marker tag.';
$string['control'] = 'Input';
$string['cursorat'] = 'At {$a} ms:';
$string['cursorclear'] = 'Follow the run';
$string['deleteblockof'] = 'Delete block {$a}';
$string['deleteleaf'] = 'Delete the selected instruction';
$string['deletetagof'] = 'Delete tag {$a}';
$string['doublecoil'] = 'Warning: {$a} is written by more than one coil. The later one wins.';
$string['empty'] = 'This program has no rungs yet.';
$string['emptyrung'] = 'Empty rung. Choose an instruction to add.';
$string['filtername'] = 'PLCLab programmable logic controller simulator';
$string['insertmode'] = 'Insert';
$string['insertpalette'] = 'Instructions';
$string['instr_add'] = 'Add (ADD)';
$string['instr_blink'] = 'Pulse generator (BLINK)';
$string['instr_coil'] = 'Coil';
$string['instr_cres'] = 'Counter reset (CRES)';
$string['instr_ctd'] = 'Count down (CTD)';
$string['instr_ctu'] = 'Count up (CTU)';
$string['instr_div'] = 'Divide (DIV)';
$string['instr_eq'] = 'Equal (=)';
$string['instr_ge'] = 'Greater or equal (>=)';
$string['instr_gt'] = 'Greater than (>)';
$string['instr_le'] = 'Less or equal (<=)';
$string['instr_lt'] = 'Less than (<)';
$string['instr_mod'] = 'Remainder (MOD)';
$string['instr_mov'] = 'Move a value (MOV)';
$string['instr_mul'] = 'Multiply (MUL)';
$string['instr_n'] = 'Falling edge contact';
$string['instr_nc'] = 'Normally closed contact';
$string['instr_ncoil'] = 'Negated coil';
$string['instr_ne'] = 'Not equal (<>)';
$string['instr_no'] = 'Normally open contact';
$string['instr_p'] = 'Rising edge contact';
$string['instr_reset'] = 'Reset coil';
$string['instr_scale'] = 'Scale a value (SCALE)';
$string['instr_set'] = 'Set coil';
$string['instr_sub'] = 'Subtract (SUB)';
$string['instr_tof'] = 'Off-delay timer (TOF)';
$string['instr_ton'] = 'On-delay timer (TON)';
$string['instr_tonoff'] = 'Timer with on-delay and off-delay (TONOFF)';
$string['instr_tp'] = 'Pulse timer (TP)';
$string['invalid'] = 'The PLCLab program is not valid: {$a}';
$string['keyshelp'] = 'Keys: arrows select, 1 to 8 insert an instruction, Shift with 1 to 8 inserts a branch, Delete removes, Ctrl+Z undoes.';
$string['ladderlabel'] = 'Ladder diagram of the program, one line per rung';
$string['lbl_counter'] = 'CV {$a->value}/{$a->preset}';
$string['lbl_timer'] = 'ET {$a->value}/{$a->preset} ms';
$string['leaflabel'] = '{$a->kind} {$a->tag}, {$a->power}';
$string['locked'] = 'This rung is locked in this exercise.';
$string['maxrungs'] = 'This exercise allows at most {$a} rungs.';
$string['mode_branch'] = 'In parallel (new branch)';
$string['mode_series'] = 'In series';
$string['newtag'] = 'New tag name';
$string['noblocks'] = 'There are too many function blocks.';
$string['notag'] = 'There is no tag for this instruction. Add one first.';
$string['notallowed'] = 'This instruction is not allowed in this exercise.';
$string['nowordtag'] = 'The program has no word tag. A marker word was added.';
$string['op_a'] = 'Value A';
$string['op_b'] = 'Value B';
$string['op_dest'] = 'Result goes to';
$string['op_inhi'] = 'Input high';
$string['op_inlo'] = 'Input low';
$string['op_outhi'] = 'Output high';
$string['op_outlo'] = 'Output low';
$string['op_src'] = 'Source value';
$string['operandinvalid'] = 'That operand is not allowed here. Use a number, a word tag or a block value such as T1.ET or C1.CV.';
$string['operandsof'] = 'Operands of the selected instruction';
$string['pluginname'] = 'PLCLab simulator';
$string['power_off'] = 'no power';
$string['power_on'] = 'power on';
$string['preset'] = 'Exercise';
$string['preset2of'] = 'Second preset of {$a}';
$string['preset_p01_start_stop'] = 'Start-stop with a latch';
$string['preset_p02_interlock'] = 'Two motors with an interlock';
$string['preset_p03_set_reset'] = 'Set and reset coils';
$string['preset_p04_two_hand'] = 'Two-hand control';
$string['preset_p05_toggle'] = 'One button toggles a lamp';
$string['preset_p06_alarm'] = 'Alarm with acknowledge';
$string['preset_p09_on_delay'] = 'On-delay: the motor starts 3 seconds after the button';
$string['preset_p10_off_delay'] = 'Off-delay: a stair light stays on for 5 seconds';
$string['preset_p11_both_delays'] = 'Delay on and off: a filtered sensor';
$string['preset_p12_flasher'] = 'Flasher: a lamp that blinks while enabled';
$string['preset_p13_up_down_counter'] = 'Up-down counter: free places in a car park';
$string['preset_p14_pulse'] = 'Pulse timer: a valve opens for 2 seconds';
$string['preset_p15_batch'] = 'Batch counter: the conveyor stops after 5 items';
$string['preset_p16_threshold'] = 'Analogue level: the pump runs above 60 percent';
$string['preset_p17_counting_by_five'] = 'Arithmetic: add 5 on every press and clear';
$string['preset_p18_scale_percent'] = 'Scale a sensor from 0 to 4095 to percent';
$string['preset_p19_level_hysteresis'] = 'Tank level with hysteresis: pump on below 20, off above 80 percent';
$string['preset_p20_alarm_acknowledge'] = 'Temperature alarm with acknowledge';
$string['preset_p21_tank'] = 'Tank level control (hysteresis)';
$string['preset_p22_parking'] = 'Car park gate and counter';
$string['preset_p23_traffic'] = 'Traffic light with pedestrian crossing';
$string['preset_p24_packing'] = 'Box packing line';
$string['preset_p25_garage'] = 'Garage door with photocell';
$string['preset_p26_heater'] = 'Chamber heater regulation';
$string['preset_p27_conveyor'] = 'Two-stage conveyor with E-STOP';
$string['presetgroup_basic'] = 'Bit logic';
$string['presetgroup_process'] = 'Process scenes';
$string['presetgroup_timers'] = 'Timers and counters';
$string['presetgroup_words'] = 'Arithmetic and analogue signals';
$string['presetof'] = 'Preset of {$a}';
$string['privacy:metadata'] = 'The PLCLab filter does not store any personal data.';
$string['push'] = 'Push';
$string['pushof'] = 'Push button {$a} (held while pressed)';
$string['readonlynote'] = 'This program is read-only. You can run it and change the inputs.';
$string['redo'] = 'Redo';
$string['removerung'] = 'Delete the selected rung';
$string['reset'] = 'Reset';
$string['run'] = 'Run';
$string['rung'] = 'Rung {$a}';
$string['rungdown'] = 'Move the rung down';
$string['rungselect'] = 'Rung {$a}: select the rung';
$string['rungup'] = 'Move the rung up';
$string['scancount'] = 'Scans: {$a}';
$string['scene_boxes_done'] = 'Boxes done: {$a}';
$string['scene_conveyor'] = 'Conveyor belt';
$string['scene_ctrl_car_in'] = 'Car enters';
$string['scene_ctrl_car_out'] = 'Car leaves';
$string['scene_ctrl_close'] = 'Close';
$string['scene_ctrl_door'] = 'Chamber door open';
$string['scene_ctrl_drain'] = 'Manual drain';
$string['scene_ctrl_estop'] = 'Emergency stop';
$string['scene_ctrl_open'] = 'Open';
$string['scene_ctrl_ped'] = 'Pedestrian button';
$string['scene_ctrl_photo'] = 'Obstacle (photocell)';
$string['scene_ctrl_start'] = 'Start';
$string['scene_ctrl_stop'] = 'Stop';
$string['scene_garage'] = 'Garage door';
$string['scene_heater'] = 'Chamber heater';
$string['scene_items_done'] = 'Items completed: {$a}';
$string['scene_packing'] = 'Box packing';
$string['scene_parking'] = 'Car park';
$string['scene_ped_wait'] = 'Waiting...';
$string['scene_tank'] = 'Tank';
$string['scene_traffic'] = 'Traffic light';
$string['scene_warn_collision'] = 'Over capacity!';
$string['scene_warn_conflict'] = 'Signal conflict!';
$string['scene_warn_dropped'] = 'Item dropped!';
$string['scene_warn_estop'] = 'E-STOP violation!';
$string['scene_warn_interlock'] = 'Motor interlock fault!';
$string['scene_warn_jam'] = 'Box jam!';
$string['scene_warn_obstacle'] = 'Obstacle hit!';
$string['scene_warn_overflow'] = 'Overflow!';
$string['scene_warn_overtemp'] = 'Over temperature!';
$string['speedx'] = '{$a}x';
$string['status_running'] = 'Running';
$string['status_stopped'] = 'Stopped';
$string['step'] = 'Step';
$string['stop'] = 'Stop';
$string['switch'] = 'Switch';
$string['switchof'] = 'Switch {$a}';
$string['tagaddress'] = 'Address';
$string['tagarea'] = 'Area';
$string['tagexists'] = 'The name is not valid or a tag with that name already exists.';
$string['taglabel'] = 'Tag';
$string['tagname'] = 'Name';
$string['tags'] = 'Tags';
$string['tagsfull'] = 'There is no free address left in that area.';
$string['tagtype'] = 'Type';
$string['tagused'] = 'Tag {$a} is used in the program and cannot be deleted.';
$string['timems'] = 'Time: {$a} ms';
$string['timing'] = 'Timing diagram';
$string['timingaria'] = 'Timing diagram of the signals. Click it, or use the left and right arrow keys, to move the cursor.';
$string['timingempty'] = 'Run the program to record the signals.';
$string['timingspeed'] = 'Speed';
$string['timingwindow'] = 'Window';
$string['toolbar'] = 'PLCLab toolbar';
$string['undo'] = 'Undo';
$string['value'] = 'Value';
$string['windowsec'] = '{$a} s';
$string['wrongblock'] = 'Choose a block of the right type that this kind of instruction does not use yet.';
