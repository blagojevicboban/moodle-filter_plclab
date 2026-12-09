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
$string['area_I'] = 'Input (I)';
$string['area_M'] = 'Marker (M)';
$string['area_Q'] = 'Output (Q)';
$string['coilinput'] = 'A coil cannot write an input. Choose an output or a marker tag.';
$string['control'] = 'Input';
$string['deleteleaf'] = 'Delete the selected instruction';
$string['deletetagof'] = 'Delete tag {$a}';
$string['doublecoil'] = 'Warning: {$a} is written by more than one coil. The later one wins.';
$string['empty'] = 'This program has no rungs yet.';
$string['emptyrung'] = 'Empty rung. Choose an instruction to add.';
$string['filtername'] = 'PLCLab programmable logic controller simulator';
$string['insertmode'] = 'Insert';
$string['insertpalette'] = 'Instructions';
$string['instr_coil'] = 'Coil';
$string['instr_n'] = 'Falling edge contact';
$string['instr_nc'] = 'Normally closed contact';
$string['instr_ncoil'] = 'Negated coil';
$string['instr_no'] = 'Normally open contact';
$string['instr_p'] = 'Rising edge contact';
$string['instr_reset'] = 'Reset coil';
$string['instr_set'] = 'Set coil';
$string['invalid'] = 'The PLCLab program is not valid: {$a}';
$string['keyshelp'] = 'Keys: arrows select, 1 to 8 insert an instruction, Shift with 1 to 8 inserts a branch, Delete removes, Ctrl+Z undoes.';
$string['ladderlabel'] = 'Ladder diagram of the program, one line per rung';
$string['leaflabel'] = '{$a->kind} {$a->tag}, {$a->power}';
$string['locked'] = 'This rung is locked in this exercise.';
$string['maxrungs'] = 'This exercise allows at most {$a} rungs.';
$string['mode_branch'] = 'In parallel (new branch)';
$string['mode_series'] = 'In series';
$string['newtag'] = 'New tag name';
$string['notag'] = 'There is no tag for this instruction. Add one first.';
$string['notallowed'] = 'This instruction is not allowed in this exercise.';
$string['pluginname'] = 'PLCLab simulator';
$string['power_off'] = 'no power';
$string['power_on'] = 'power on';
$string['preset'] = 'Exercise';
$string['preset_p01_start_stop'] = 'Start-stop with a latch';
$string['preset_p02_interlock'] = 'Two motors with an interlock';
$string['preset_p03_set_reset'] = 'Set and reset coils';
$string['preset_p04_two_hand'] = 'Two-hand control';
$string['preset_p05_toggle'] = 'One button toggles a lamp';
$string['preset_p06_alarm'] = 'Alarm with acknowledge';
$string['presetgroup_basic'] = 'Bit logic';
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
$string['toolbar'] = 'PLCLab toolbar';
$string['undo'] = 'Undo';
$string['value'] = 'Value';
