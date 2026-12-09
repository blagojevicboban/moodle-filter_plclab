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
 * Strings for component 'filter_plclab', language 'sr_cr'.
 *
 * @package    filter_plclab
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

defined('MOODLE_INTERNAL') || die();

$string['addrung'] = 'Додај степеницу';
$string['addtag'] = 'Додај таг';
$string['area_I'] = 'Улаз (I)';
$string['area_M'] = 'Маркер (M)';
$string['area_Q'] = 'Излаз (Q)';
$string['coilinput'] = 'Калем не може да уписује у улаз. Изаберите излазни таг или маркер.';
$string['control'] = 'Улаз';
$string['deleteleaf'] = 'Обриши изабрану инструкцију';
$string['deletetagof'] = 'Обриши таг {$a}';
$string['doublecoil'] = 'Упозорење: таг {$a} уписује више од једног калема. Побеђује каснији.';
$string['empty'] = 'Овај програм још нема степеница.';
$string['emptyrung'] = 'Празна степеница. Изаберите инструкцију коју желите да додате.';
$string['filtername'] = 'PLCLab симулатор програмабилних логичких контролера';
$string['insertmode'] = 'Уметни';
$string['insertpalette'] = 'Инструкције';
$string['instr_coil'] = 'Калем';
$string['instr_n'] = 'Контакт силазне ивице';
$string['instr_nc'] = 'Нормално затворен контакт';
$string['instr_ncoil'] = 'Негирани калем';
$string['instr_no'] = 'Нормално отворен контакт';
$string['instr_p'] = 'Контакт узлазне ивице';
$string['instr_reset'] = 'Reset калем';
$string['instr_set'] = 'Set калем';
$string['invalid'] = 'PLCLab програм није исправан: {$a}';
$string['keyshelp'] = 'Тастери: стрелице бирају, 1 до 8 умећу инструкцију, Shift са 1 до 8 умеће грану, Delete брише, Ctrl+Z поништава.';
$string['ladderlabel'] = 'Лествичасти дијаграм програма, једна линија по степеници';
$string['leaflabel'] = '{$a->kind} {$a->tag}, {$a->power}';
$string['locked'] = 'Ова степеница је закључана у овој вежби.';
$string['maxrungs'] = 'Ова вежба дозвољава највише {$a} степеница.';
$string['mode_branch'] = 'Паралелно (нова грана)';
$string['mode_series'] = 'Серијски';
$string['newtag'] = 'Назив новог тага';
$string['notag'] = 'Нема тага за ову инструкцију. Прво додајте таг.';
$string['notallowed'] = 'Ова инструкција није дозвољена у овој вежби.';
$string['pluginname'] = 'PLCLab симулатор';
$string['power_off'] = 'без струје';
$string['power_on'] = 'под струјом';
$string['preset'] = 'Вежба';
$string['preset_p01_start_stop'] = 'Старт-стоп са самоодржањем';
$string['preset_p02_interlock'] = 'Два мотора са закључавањем';
$string['preset_p03_set_reset'] = 'Set и reset калемови';
$string['preset_p04_two_hand'] = 'Дворучно управљање';
$string['preset_p05_toggle'] = 'Један тастер пали и гаси лампу';
$string['preset_p06_alarm'] = 'Аларм са потврдом';
$string['presetgroup_basic'] = 'Бит логика';
$string['privacy:metadata'] = 'PLCLab филтер не чува никакве личне податке.';
$string['push'] = 'Притисни';
$string['pushof'] = 'Тастер {$a} (активан док је притиснут)';
$string['readonlynote'] = 'Овај програм је само за читање. Можете да га покренете и мењате улазе.';
$string['redo'] = 'Понови';
$string['removerung'] = 'Обриши изабрану степеницу';
$string['reset'] = 'Ресетуј';
$string['run'] = 'Покрени';
$string['rung'] = 'Степеница {$a}';
$string['rungdown'] = 'Помери степеницу надоле';
$string['rungselect'] = 'Степеница {$a}: изабери степеницу';
$string['rungup'] = 'Помери степеницу нагоре';
$string['scancount'] = 'Скенова: {$a}';
$string['status_running'] = 'Ради';
$string['status_stopped'] = 'Заустављен';
$string['step'] = 'Корак';
$string['stop'] = 'Заустави';
$string['switch'] = 'Прекидач';
$string['switchof'] = 'Прекидач {$a}';
$string['tagaddress'] = 'Адреса';
$string['tagarea'] = 'Област';
$string['tagexists'] = 'Назив није исправан или таг са тим називом већ постоји.';
$string['taglabel'] = 'Таг';
$string['tagname'] = 'Назив';
$string['tags'] = 'Тагови';
$string['tagsfull'] = 'У тој области нема слободних адреса.';
$string['tagtype'] = 'Тип';
$string['tagused'] = 'Таг {$a} се користи у програму и не може да се обрише.';
$string['timems'] = 'Време: {$a} мс';
$string['toolbar'] = 'PLCLab трака са алатима';
$string['undo'] = 'Опозови';
$string['value'] = 'Вредност';
