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
 * Strings for component 'filter_plclab', language 'sr_lt'.
 *
 * @package    filter_plclab
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

defined('MOODLE_INTERNAL') || die();

$string['addrung'] = 'Dodaj stepenicu';
$string['addtag'] = 'Dodaj tag';
$string['area_I'] = 'Ulaz (I)';
$string['area_M'] = 'Marker (M)';
$string['area_Q'] = 'Izlaz (Q)';
$string['coilinput'] = 'Kalem ne može da upisuje u ulaz. Izaberite izlazni tag ili marker.';
$string['control'] = 'Ulaz';
$string['deleteleaf'] = 'Obriši izabranu instrukciju';
$string['deletetagof'] = 'Obriši tag {$a}';
$string['doublecoil'] = 'Upozorenje: tag {$a} upisuje više od jednog kalema. Pobeđuje kasniji.';
$string['empty'] = 'Ovaj program još nema stepenica.';
$string['emptyrung'] = 'Prazna stepenica. Izaberite instrukciju koju želite da dodate.';
$string['filtername'] = 'PLCLab simulator programabilnih logičkih kontrolera';
$string['insertmode'] = 'Umetni';
$string['insertpalette'] = 'Instrukcije';
$string['instr_coil'] = 'Kalem';
$string['instr_n'] = 'Kontakt silazne ivice';
$string['instr_nc'] = 'Normalno zatvoren kontakt';
$string['instr_ncoil'] = 'Negirani kalem';
$string['instr_no'] = 'Normalno otvoren kontakt';
$string['instr_p'] = 'Kontakt uzlazne ivice';
$string['instr_reset'] = 'Reset kalem';
$string['instr_set'] = 'Set kalem';
$string['invalid'] = 'PLCLab program nije ispravan: {$a}';
$string['keyshelp'] = 'Tasteri: strelice biraju, 1 do 8 umeću instrukciju, Shift sa 1 do 8 umeće granu, Delete briše, Ctrl+Z poništava.';
$string['ladderlabel'] = 'Lestvičasti dijagram programa, jedna linija po stepenici';
$string['leaflabel'] = '{$a->kind} {$a->tag}, {$a->power}';
$string['locked'] = 'Ova stepenica je zaključana u ovoj vežbi.';
$string['maxrungs'] = 'Ova vežba dozvoljava najviše {$a} stepenica.';
$string['mode_branch'] = 'Paralelno (nova grana)';
$string['mode_series'] = 'Serijski';
$string['newtag'] = 'Naziv novog taga';
$string['notag'] = 'Nema taga za ovu instrukciju. Prvo dodajte tag.';
$string['notallowed'] = 'Ova instrukcija nije dozvoljena u ovoj vežbi.';
$string['pluginname'] = 'PLCLab simulator';
$string['power_off'] = 'bez struje';
$string['power_on'] = 'pod strujom';
$string['preset'] = 'Vežba';
$string['preset_p01_start_stop'] = 'Start-stop sa samoodržanjem';
$string['preset_p02_interlock'] = 'Dva motora sa zaključavanjem';
$string['preset_p03_set_reset'] = 'Set i reset kalemovi';
$string['preset_p04_two_hand'] = 'Dvoručno upravljanje';
$string['preset_p05_toggle'] = 'Jedan taster pali i gasi lampu';
$string['preset_p06_alarm'] = 'Alarm sa potvrdom';
$string['presetgroup_basic'] = 'Bit logika';
$string['privacy:metadata'] = 'PLCLab filter ne čuva nikakve lične podatke.';
$string['push'] = 'Pritisni';
$string['pushof'] = 'Taster {$a} (aktivan dok je pritisnut)';
$string['readonlynote'] = 'Ovaj program je samo za čitanje. Možete da ga pokrenete i menjate ulaze.';
$string['redo'] = 'Ponovi';
$string['removerung'] = 'Obriši izabranu stepenicu';
$string['reset'] = 'Resetuj';
$string['run'] = 'Pokreni';
$string['rung'] = 'Stepenica {$a}';
$string['rungdown'] = 'Pomeri stepenicu nadole';
$string['rungselect'] = 'Stepenica {$a}: izaberi stepenicu';
$string['rungup'] = 'Pomeri stepenicu nagore';
$string['scancount'] = 'Skenova: {$a}';
$string['status_running'] = 'Radi';
$string['status_stopped'] = 'Zaustavljen';
$string['step'] = 'Korak';
$string['stop'] = 'Zaustavi';
$string['switch'] = 'Prekidač';
$string['switchof'] = 'Prekidač {$a}';
$string['tagaddress'] = 'Adresa';
$string['tagarea'] = 'Oblast';
$string['tagexists'] = 'Naziv nije ispravan ili tag sa tim nazivom već postoji.';
$string['taglabel'] = 'Tag';
$string['tagname'] = 'Naziv';
$string['tags'] = 'Tagovi';
$string['tagsfull'] = 'U toj oblasti nema slobodnih adresa.';
$string['tagtype'] = 'Tip';
$string['tagused'] = 'Tag {$a} se koristi u programu i ne može da se obriše.';
$string['timems'] = 'Vreme: {$a} ms';
$string['toolbar'] = 'PLCLab traka sa alatima';
$string['undo'] = 'Opozovi';
$string['value'] = 'Vrednost';
