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
$string['analogof'] = 'Аналогна вредност за {$a}';
$string['area_I'] = 'Улаз (I)';
$string['area_IW'] = 'Аналогни улаз (IW)';
$string['area_M'] = 'Маркер (M)';
$string['area_MW'] = 'Меморијска реч (MW)';
$string['area_Q'] = 'Излаз (Q)';
$string['area_QW'] = 'Аналогни излаз (QW)';
$string['bittagneeded'] = 'Ова инструкција тражи битски таг, а не таг типа реч.';
$string['blockinvalid'] = 'Та вредност није дозвољена за блок.';
$string['blockname'] = 'Блок';
$string['blockout'] = 'Излаз';
$string['blockpreset'] = 'Подешена вредност';
$string['blockpreset2'] = 'Друга подешена вредност';
$string['blocks'] = 'Функцијски блокови';
$string['blocktype'] = 'Тип';
$string['blocktypeof'] = 'Тип блока {$a}';
$string['blockused'] = 'Блок {$a} се користи у програму и не може се обрисати.';
$string['blockvalue'] = 'Вредност';
$string['coilblock'] = 'Калем не може да уписује у функцијски блок.';
$string['coilinput'] = 'Калем не може да уписује у улаз. Изаберите излазни таг или маркер.';
$string['control'] = 'Улаз';
$string['cursorat'] = 'У тренутку {$a} мс:';
$string['cursorclear'] = 'Прати извршавање';
$string['deleteblockof'] = 'Обриши блок {$a}';
$string['deleteleaf'] = 'Обриши изабрану инструкцију';
$string['deletetagof'] = 'Обриши таг {$a}';
$string['doublecoil'] = 'Упозорење: таг {$a} уписује више од једног калема. Побеђује каснији.';
$string['empty'] = 'Овај програм још нема степеница.';
$string['emptyrung'] = 'Празна степеница. Изаберите инструкцију коју желите да додате.';
$string['filtername'] = 'PLCLab симулатор програмабилних логичких контролера';
$string['insertmode'] = 'Уметни';
$string['insertpalette'] = 'Инструкције';
$string['instr_add'] = 'Сабирање (ADD)';
$string['instr_blink'] = 'Генератор импулса (BLINK)';
$string['instr_coil'] = 'Калем';
$string['instr_cres'] = 'Ресетовање бројача (CRES)';
$string['instr_ctd'] = 'Бројање наниже (CTD)';
$string['instr_ctu'] = 'Бројање навише (CTU)';
$string['instr_div'] = 'Дељење (DIV)';
$string['instr_eq'] = 'Једнако (=)';
$string['instr_ge'] = 'Веће или једнако (>=)';
$string['instr_gt'] = 'Веће од (>)';
$string['instr_le'] = 'Мање или једнако (<=)';
$string['instr_lt'] = 'Мање од (<)';
$string['instr_mod'] = 'Остатак при дељењу (MOD)';
$string['instr_mov'] = 'Преписивање вредности (MOV)';
$string['instr_mul'] = 'Множење (MUL)';
$string['instr_n'] = 'Контакт силазне ивице';
$string['instr_nc'] = 'Нормално затворен контакт';
$string['instr_ncoil'] = 'Негирани калем';
$string['instr_ne'] = 'Различито (<>)';
$string['instr_no'] = 'Нормално отворен контакт';
$string['instr_p'] = 'Контакт узлазне ивице';
$string['instr_reset'] = 'Reset калем';
$string['instr_scale'] = 'Скалирање вредности (SCALE)';
$string['instr_set'] = 'Set калем';
$string['instr_sub'] = 'Одузимање (SUB)';
$string['instr_tof'] = 'Тајмер са кашњењем искључења (TOF)';
$string['instr_ton'] = 'Тајмер са кашњењем укључења (TON)';
$string['instr_tonoff'] = 'Тајмер са кашњењем укључења и искључења (TONOFF)';
$string['instr_tp'] = 'Импулсни тајмер (TP)';
$string['invalid'] = 'PLCLab програм није исправан: {$a}';
$string['keyshelp'] = 'Тастери: стрелице бирају, 1 до 8 умећу инструкцију, Shift са 1 до 8 умеће грану, Delete брише, Ctrl+Z поништава.';
$string['ladderlabel'] = 'Лествичасти дијаграм програма, једна линија по степеници';
$string['lbl_counter'] = 'Бр {$a->value}/{$a->preset}';
$string['lbl_timer'] = 'Вр {$a->value}/{$a->preset} мс';
$string['leaflabel'] = '{$a->kind} {$a->tag}, {$a->power}';
$string['locked'] = 'Ова степеница је закључана у овој вежби.';
$string['maxrungs'] = 'Ова вежба дозвољава највише {$a} степеница.';
$string['mode_branch'] = 'Паралелно (нова грана)';
$string['mode_series'] = 'Серијски';
$string['newtag'] = 'Назив новог тага';
$string['noblocks'] = 'Има превише функцијских блокова.';
$string['notag'] = 'Нема тага за ову инструкцију. Прво додајте таг.';
$string['notallowed'] = 'Ова инструкција није дозвољена у овој вежби.';
$string['nowordtag'] = 'Програм нема таг типа реч. Додата је меморијска реч.';
$string['op_a'] = 'Вредност А';
$string['op_b'] = 'Вредност Б';
$string['op_dest'] = 'Резултат иде у';
$string['op_inhi'] = 'Улаз, горња граница';
$string['op_inlo'] = 'Улаз, доња граница';
$string['op_outhi'] = 'Излаз, горња граница';
$string['op_outlo'] = 'Излаз, доња граница';
$string['op_src'] = 'Изворна вредност';
$string['operandinvalid'] = 'Тај операнд овде није дозвољен. Употребите број, таг типа реч или вредност блока, на пример Т1.ET или Ц1.CV.';
$string['operandsof'] = 'Операнди изабране инструкције';
$string['pluginname'] = 'PLCLab симулатор';
$string['power_off'] = 'без струје';
$string['power_on'] = 'под струјом';
$string['preset'] = 'Вежба';
$string['preset2of'] = 'Друга подешена вредност блока {$a}';
$string['preset_p01_start_stop'] = 'Старт-стоп са самоодржањем';
$string['preset_p02_interlock'] = 'Два мотора са закључавањем';
$string['preset_p03_set_reset'] = 'Set и reset калемови';
$string['preset_p04_two_hand'] = 'Дворучно управљање';
$string['preset_p05_toggle'] = 'Један тастер пали и гаси лампу';
$string['preset_p06_alarm'] = 'Аларм са потврдом';
$string['preset_p09_on_delay'] = 'Кашњење укључења: мотор се покреће 3 секунде после тастера';
$string['preset_p10_off_delay'] = 'Кашњење искључења: светло на степеништу светли 5 секунди';
$string['preset_p11_both_delays'] = 'Кашњење укључења и искључења: филтриран сензор';
$string['preset_p12_flasher'] = 'Трепћуће светло: лампа трепће док је укључена';
$string['preset_p13_up_down_counter'] = 'Бројач навише и наниже: слободна места на паркингу';
$string['preset_p14_pulse'] = 'Импулсни тајмер: вентил се отвара на 2 секунде';
$string['preset_p15_batch'] = 'Бројач серије: трака стаје после 5 комада';
$string['preset_p16_threshold'] = 'Аналогни ниво: пумпа ради изнад 60 процената';
$string['preset_p17_counting_by_five'] = 'Аритметика: додај 5 при сваком притиску и обриши';
$string['preset_p18_scale_percent'] = 'Скалирање сензора са 0 до 4095 у проценте';
$string['preset_p19_level_hysteresis'] = 'Ниво у резервоару са хистерезисом: пумпа ради испод 20, стаје изнад 80 процената';
$string['preset_p20_alarm_acknowledge'] = 'Температурни аларм са потврдом';
$string['preset_p21_tank'] = 'Резервоар (хистерезис нивоа)';
$string['preset_p22_parking'] = 'Паркинг (рампа и бројач места)';
$string['preset_p23_traffic'] = 'Семафор са пешачким прелазом';
$string['preset_p24_packing'] = 'Паковање у кутију';
$string['preset_p25_garage'] = 'Гаражна врата са фотоћелијом';
$string['preset_p26_heater'] = 'Грејач у комори (регулација)';
$string['preset_p27_conveyor'] = 'Транспортна трака (серија и STOP у нужди)';
$string['preset_p28_wiring_power_di'] = 'Напајање 24 VDC и NO/NC тастери';
$string['preset_p29_wiring_pnp_npn'] = 'Трожични PNP сензор на PNP улаз';
$string['preset_p30_wiring_outputs'] = 'Релејни излаз са 230 VAC контактором';
$string['preset_p31_wiring_analog'] = 'Аналогни сензор 4-20 мА (струјна петља)';
$string['presetgroup_basic'] = 'Бит логика';
$string['presetgroup_process'] = 'Процесне сцене';
$string['presetgroup_timers'] = 'Тајмери и бројачи';
$string['presetgroup_wiring'] = 'Повезивање хардвера';
$string['presetgroup_words'] = 'Аритметика и аналогни сигнали';
$string['presetof'] = 'Подешена вредност блока {$a}';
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
$string['scene_boxes_done'] = 'Готове кутије: {$a}';
$string['scene_conveyor'] = 'Транспортна трака';
$string['scene_ctrl_car_in'] = 'Улаз возила';
$string['scene_ctrl_car_out'] = 'Излаз возила';
$string['scene_ctrl_close'] = 'Затвори';
$string['scene_ctrl_door'] = 'Отворена врата коморе';
$string['scene_ctrl_drain'] = 'Ручни испуст';
$string['scene_ctrl_estop'] = 'Заустављање у нужди';
$string['scene_ctrl_open'] = 'Отвори';
$string['scene_ctrl_ped'] = 'Тастер за пешаке';
$string['scene_ctrl_photo'] = 'Препрека (фотоћелија)';
$string['scene_ctrl_start'] = 'Старт';
$string['scene_ctrl_stop'] = 'Стоп';
$string['scene_garage'] = 'Гаражна врата';
$string['scene_heater'] = 'Грејач у комори';
$string['scene_items_done'] = 'Завршени комади: {$a}';
$string['scene_packing'] = 'Паковање у кутију';
$string['scene_parking'] = 'Паркинг';
$string['scene_ped_wait'] = 'Чека...';
$string['scene_tank'] = 'Резервоар';
$string['scene_traffic'] = 'Семафор';
$string['scene_warn_collision'] = 'Прекорачен капацитет!';
$string['scene_warn_conflict'] = 'Конфликт сигнала!';
$string['scene_warn_dropped'] = 'Комад испао!';
$string['scene_warn_estop'] = 'Прекршај STOP у нужди!';
$string['scene_warn_interlock'] = 'Грешка блокаде мотора!';
$string['scene_warn_jam'] = 'Заглављење кутије!';
$string['scene_warn_obstacle'] = 'Удар у препреку!';
$string['scene_warn_overflow'] = 'Препуњен!';
$string['scene_warn_overtemp'] = 'Превисока температура!';
$string['speedx'] = '{$a}x';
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
$string['timing'] = 'Временски дијаграм';
$string['timingaria'] = 'Временски дијаграм сигнала. Кликните на њега или користите тастере са стрелицама лево и десно да померите курсор.';
$string['timingempty'] = 'Покрените програм да се сигнали сниме.';
$string['timingspeed'] = 'Брзина';
$string['timingwindow'] = 'Прозор';
$string['toolbar'] = 'PLCLab трака са алатима';
$string['undo'] = 'Опозови';
$string['value'] = 'Вредност';
$string['windowsec'] = '{$a} с';
$string['wiring_check'] = 'Провери повезивање';
$string['wiring_clear'] = 'Обриши жице';
$string['wiring_err_ac_load_on_transistor'] = '{$a}: 230 VAC оптерећење не може да се повеже на 24 VDC транзисторски излаз.';
$string['wiring_err_ac_on_24v_input'] = '{$a}: напон 230 VAC повезан на 24 VDC дигитални улаз.';
$string['wiring_err_ac_on_analog_input'] = '{$a}: 230 VAC повезано на аналогни улаз.';
$string['wiring_err_ac_on_dc_load'] = '{$a}: 230 VAC повезано на 24 VDC оптерећење.';
$string['wiring_err_ac_on_transistor_output'] = '{$a}: 230 VAC повезано на 24 VDC транзисторски излаз.';
$string['wiring_err_analog_mode_mismatch'] = '{$a}: тип аналогног сензора не одговара режиму аналогног улаза PLC-а.';
$string['wiring_err_dc_on_ac_load'] = '{$a}: 24 VDC повезано на 230 VAC оптерећење.';
$string['wiring_err_missing_ai_neg'] = '{$a}: референтни аналогни терминал (AI-) није повезан на 0 В (-).';
$string['wiring_err_missing_in_com'] = '{$a}: заједнички терминал дигиталних улаза (COM) није повезан.';
$string['wiring_err_missing_out_com'] = '{$a}: заједнички терминал излаза није повезан.';
$string['wiring_err_missing_plc_power'] = '{$a}: напајање PLC-а није повезано.';
$string['wiring_err_mix_ac_dc'] = '{$a}: 230 VAC је директно повезано на 24 VDC коло.';
$string['wiring_err_npn_on_pnp_input'] = '{$a}: NPN сензор повезан на улаз за PNP.';
$string['wiring_err_pnp_on_npn_input'] = '{$a}: PNP сензор повезан на улаз за NPN.';
$string['wiring_err_reversed_polarity'] = '{$a}: обрнут поларитет 24 VDC на напајању PLC-а.';
$string['wiring_err_sensor_no_power'] = '{$a}: напајање сензора (BN/BU) није повезано на 24 VDC.';
$string['wiring_err_sensor_reversed_polarity'] = '{$a}: поларитет напајања сензора је обрнут.';
$string['wiring_err_short_230v'] = '{$a}: кратак спој између фазе Л и нуле Н (230 VAC).';
$string['wiring_err_short_24v'] = '{$a}: кратак спој између +24 В и 0 В.';
$string['wiring_err_unconnected_analog'] = '{$a}: сигнал аналогног сензора није повезан на аналогни улаз.';
$string['wiring_err_unconnected_device'] = '{$a}: улазни уређај није повезан на улаз PLC-а.';
$string['wiring_err_unconnected_load'] = '{$a}: оптерећење није повезано између излаза PLC-а и повратне шине.';
$string['wiring_err_wrong_button_rail'] = '{$a}: тастер је повезан на погрешну DC шину за овај тип улаза.';
$string['wiring_err_wrong_in_com_npn'] = '{$a}: заједнички терминал NPN улаза мора бити на +24 В, не на 0 В (-).';
$string['wiring_err_wrong_in_com_pnp'] = '{$a}: заједнички терминал PNP улаза мора бити на 0 В (-), не на +24 В.';
$string['wiring_err_wrong_out_com_dc'] = '{$a}: заједнички терминал транзисторског излаза мора бити на +24 В.';
$string['wiring_err_wrong_supply_230_on_24'] = '{$a}: напајање 230 VAC повезано на 24 VDC улаз напајања PLC-а.';
$string['wiring_err_wrong_supply_24_on_230'] = '{$a}: напајање 24 VDC повезано на 230 VAC улаз напајања PLC-а.';
$string['wiring_hint'] = 'Кликни два терминала да повежеш жицу, или кликни жицу да је уклониш.';
$string['wiring_ok'] = 'Повезивање је исправно: поларитет, напајање и оптерећења се слажу.';
$string['wiring_pick_second'] = 'Изабран {$a}: кликни други терминал за повезивање.';
$string['wiring_title'] = 'Повезивање хардвера ({$a})';
$string['wrongblock'] = 'Изаберите блок одговарајућег типа који ову врсту инструкције још не користи.';
