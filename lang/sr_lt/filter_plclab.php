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
$string['analogof'] = 'Analogna vrednost za {$a}';
$string['area_I'] = 'Ulaz (I)';
$string['area_IW'] = 'Analogni ulaz (IW)';
$string['area_M'] = 'Marker (M)';
$string['area_MW'] = 'Memorijska reč (MW)';
$string['area_Q'] = 'Izlaz (Q)';
$string['area_QW'] = 'Analogni izlaz (QW)';
$string['bittagneeded'] = 'Ova instrukcija traži bitski tag, a ne tag tipa reč.';
$string['blockinvalid'] = 'Ta vrednost nije dozvoljena za blok.';
$string['blockname'] = 'Blok';
$string['blockout'] = 'Izlaz';
$string['blockpreset'] = 'Podešena vrednost';
$string['blockpreset2'] = 'Druga podešena vrednost';
$string['blocks'] = 'Funkcijski blokovi';
$string['blocktype'] = 'Tip';
$string['blocktypeof'] = 'Tip bloka {$a}';
$string['blockused'] = 'Blok {$a} se koristi u programu i ne može se obrisati.';
$string['blockvalue'] = 'Vrednost';
$string['coilblock'] = 'Kalem ne može da upisuje u funkcijski blok.';
$string['coilinput'] = 'Kalem ne može da upisuje u ulaz. Izaberite izlazni tag ili marker.';
$string['control'] = 'Ulaz';
$string['cursorat'] = 'U trenutku {$a} ms:';
$string['cursorclear'] = 'Prati izvršavanje';
$string['deleteblockof'] = 'Obriši blok {$a}';
$string['deleteleaf'] = 'Obriši izabranu instrukciju';
$string['deletetagof'] = 'Obriši tag {$a}';
$string['doublecoil'] = 'Upozorenje: tag {$a} upisuje više od jednog kalema. Pobeđuje kasniji.';
$string['empty'] = 'Ovaj program još nema stepenica.';
$string['emptyrung'] = 'Prazna stepenica. Izaberite instrukciju koju želite da dodate.';
$string['filtername'] = 'PLCLab simulator programabilnih logičkih kontrolera';
$string['insertmode'] = 'Umetni';
$string['insertpalette'] = 'Instrukcije';
$string['instr_add'] = 'Sabiranje (ADD)';
$string['instr_blink'] = 'Generator impulsa (BLINK)';
$string['instr_coil'] = 'Kalem';
$string['instr_cres'] = 'Resetovanje brojača (CRES)';
$string['instr_ctd'] = 'Brojanje naniže (CTD)';
$string['instr_ctu'] = 'Brojanje naviše (CTU)';
$string['instr_div'] = 'Deljenje (DIV)';
$string['instr_eq'] = 'Jednako (=)';
$string['instr_ge'] = 'Veće ili jednako (>=)';
$string['instr_gt'] = 'Veće od (>)';
$string['instr_le'] = 'Manje ili jednako (<=)';
$string['instr_lt'] = 'Manje od (<)';
$string['instr_mod'] = 'Ostatak pri deljenju (MOD)';
$string['instr_mov'] = 'Prepisivanje vrednosti (MOV)';
$string['instr_mul'] = 'Množenje (MUL)';
$string['instr_n'] = 'Kontakt silazne ivice';
$string['instr_nc'] = 'Normalno zatvoren kontakt';
$string['instr_ncoil'] = 'Negirani kalem';
$string['instr_ne'] = 'Različito (<>)';
$string['instr_no'] = 'Normalno otvoren kontakt';
$string['instr_p'] = 'Kontakt uzlazne ivice';
$string['instr_reset'] = 'Reset kalem';
$string['instr_scale'] = 'Skaliranje vrednosti (SCALE)';
$string['instr_set'] = 'Set kalem';
$string['instr_sub'] = 'Oduzimanje (SUB)';
$string['instr_tof'] = 'Tajmer sa kašnjenjem isključenja (TOF)';
$string['instr_ton'] = 'Tajmer sa kašnjenjem uključenja (TON)';
$string['instr_tonoff'] = 'Tajmer sa kašnjenjem uključenja i isključenja (TONOFF)';
$string['instr_tp'] = 'Impulsni tajmer (TP)';
$string['invalid'] = 'PLCLab program nije ispravan: {$a}';
$string['keyshelp'] = 'Tasteri: strelice biraju, 1 do 8 umeću instrukciju, Shift sa 1 do 8 umeće granu, Delete briše, Ctrl+Z poništava.';
$string['ladderlabel'] = 'Lestvičasti dijagram programa, jedna linija po stepenici';
$string['lbl_counter'] = 'Br {$a->value}/{$a->preset}';
$string['lbl_timer'] = 'Vr {$a->value}/{$a->preset} ms';
$string['leaflabel'] = '{$a->kind} {$a->tag}, {$a->power}';
$string['locked'] = 'Ova stepenica je zaključana u ovoj vežbi.';
$string['maxrungs'] = 'Ova vežba dozvoljava najviše {$a} stepenica.';
$string['mode_branch'] = 'Paralelno (nova grana)';
$string['mode_series'] = 'Serijski';
$string['newtag'] = 'Naziv novog taga';
$string['noblocks'] = 'Ima previše funkcijskih blokova.';
$string['notag'] = 'Nema taga za ovu instrukciju. Prvo dodajte tag.';
$string['notallowed'] = 'Ova instrukcija nije dozvoljena u ovoj vežbi.';
$string['nowordtag'] = 'Program nema tag tipa reč. Dodata je memorijska reč.';
$string['op_a'] = 'Vrednost A';
$string['op_b'] = 'Vrednost B';
$string['op_dest'] = 'Rezultat ide u';
$string['op_inhi'] = 'Ulaz, gornja granica';
$string['op_inlo'] = 'Ulaz, donja granica';
$string['op_outhi'] = 'Izlaz, gornja granica';
$string['op_outlo'] = 'Izlaz, donja granica';
$string['op_src'] = 'Izvorna vrednost';
$string['operandinvalid'] = 'Taj operand ovde nije dozvoljen. Upotrebite broj, tag tipa reč ili vrednost bloka, na primer T1.ET ili C1.CV.';
$string['operandsof'] = 'Operandi izabrane instrukcije';
$string['pluginname'] = 'PLCLab simulator';
$string['power_off'] = 'bez struje';
$string['power_on'] = 'pod strujom';
$string['preset'] = 'Vežba';
$string['preset2of'] = 'Druga podešena vrednost bloka {$a}';
$string['preset_p01_start_stop'] = 'Start-stop sa samoodržanjem';
$string['preset_p02_interlock'] = 'Dva motora sa zaključavanjem';
$string['preset_p03_set_reset'] = 'Set i reset kalemovi';
$string['preset_p04_two_hand'] = 'Dvoručno upravljanje';
$string['preset_p05_toggle'] = 'Jedan taster pali i gasi lampu';
$string['preset_p06_alarm'] = 'Alarm sa potvrdom';
$string['preset_p09_on_delay'] = 'Kašnjenje uključenja: motor se pokreće 3 sekunde posle tastera';
$string['preset_p10_off_delay'] = 'Kašnjenje isključenja: svetlo na stepeništu svetli 5 sekundi';
$string['preset_p11_both_delays'] = 'Kašnjenje uključenja i isključenja: filtriran senzor';
$string['preset_p12_flasher'] = 'Trepćuće svetlo: lampa trepće dok je uključena';
$string['preset_p13_up_down_counter'] = 'Brojač naviše i naniže: slobodna mesta na parkingu';
$string['preset_p14_pulse'] = 'Impulsni tajmer: ventil se otvara na 2 sekunde';
$string['preset_p15_batch'] = 'Brojač serije: traka staje posle 5 komada';
$string['preset_p16_threshold'] = 'Analogni nivo: pumpa radi iznad 60 procenata';
$string['preset_p17_counting_by_five'] = 'Aritmetika: dodaj 5 pri svakom pritisku i obriši';
$string['preset_p18_scale_percent'] = 'Skaliranje senzora sa 0 do 4095 u procente';
$string['preset_p19_level_hysteresis'] = 'Nivo u rezervoaru sa histerezisom: pumpa radi ispod 20, staje iznad 80 procenata';
$string['preset_p20_alarm_acknowledge'] = 'Temperaturni alarm sa potvrdom';
$string['preset_p21_tank'] = 'Rezervoar (histerezis nivoa)';
$string['preset_p22_parking'] = 'Parking (rampa i brojač mesta)';
$string['preset_p23_traffic'] = 'Semafor sa pešačkim prelazom';
$string['preset_p24_packing'] = 'Pakovanje u kutiju';
$string['preset_p25_garage'] = 'Garažna vrata sa fotoćelijom';
$string['preset_p26_heater'] = 'Grejač u komori (regulacija)';
$string['preset_p27_conveyor'] = 'Transportna traka (serija i STOP u nuždi)';
$string['preset_p28_wiring_power_di'] = 'Napajanje 24 VDC i NO/NC tasteri';
$string['preset_p29_wiring_pnp_npn'] = 'Trožični PNP senzor na PNP ulaz';
$string['preset_p30_wiring_outputs'] = 'Relejni izlaz sa 230 VAC kontaktorom';
$string['preset_p31_wiring_analog'] = 'Analogni senzor 4-20 mA (strujna petlja)';
$string['presetgroup_basic'] = 'Bit logika';
$string['presetgroup_process'] = 'Procesne scene';
$string['presetgroup_timers'] = 'Tajmeri i brojači';
$string['presetgroup_wiring'] = 'Povezivanje hardvera';
$string['presetgroup_words'] = 'Aritmetika i analogni signali';
$string['presetof'] = 'Podešena vrednost bloka {$a}';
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
$string['scene_boxes_done'] = 'Gotove kutije: {$a}';
$string['scene_conveyor'] = 'Transportna traka';
$string['scene_ctrl_car_in'] = 'Ulaz vozila';
$string['scene_ctrl_car_out'] = 'Izlaz vozila';
$string['scene_ctrl_close'] = 'Zatvori';
$string['scene_ctrl_door'] = 'Otvorena vrata komore';
$string['scene_ctrl_drain'] = 'Ručni ispust';
$string['scene_ctrl_estop'] = 'Zaustavljanje u nuždi';
$string['scene_ctrl_open'] = 'Otvori';
$string['scene_ctrl_ped'] = 'Taster za pešake';
$string['scene_ctrl_photo'] = 'Prepreka (fotoćelija)';
$string['scene_ctrl_start'] = 'Start';
$string['scene_ctrl_stop'] = 'Stop';
$string['scene_garage'] = 'Garažna vrata';
$string['scene_heater'] = 'Grejač u komori';
$string['scene_items_done'] = 'Završeni komadi: {$a}';
$string['scene_packing'] = 'Pakovanje u kutiju';
$string['scene_parking'] = 'Parking';
$string['scene_ped_wait'] = 'Čeka...';
$string['scene_tank'] = 'Rezervoar';
$string['scene_traffic'] = 'Semafor';
$string['scene_warn_collision'] = 'Prekoračen kapacitet!';
$string['scene_warn_conflict'] = 'Konflikt signala!';
$string['scene_warn_dropped'] = 'Komad ispao!';
$string['scene_warn_estop'] = 'Prekršaj STOP u nuždi!';
$string['scene_warn_interlock'] = 'Greška blokade motora!';
$string['scene_warn_jam'] = 'Zaglavljenje kutije!';
$string['scene_warn_obstacle'] = 'Udar u prepreku!';
$string['scene_warn_overflow'] = 'Prepunjen!';
$string['scene_warn_overtemp'] = 'Previsoka temperatura!';
$string['speedx'] = '{$a}x';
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
$string['timing'] = 'Vremenski dijagram';
$string['timingaria'] = 'Vremenski dijagram signala. Kliknite na njega ili koristite tastere sa strelicama levo i desno da pomerite kursor.';
$string['timingempty'] = 'Pokrenite program da se signali snime.';
$string['timingspeed'] = 'Brzina';
$string['timingwindow'] = 'Prozor';
$string['toolbar'] = 'PLCLab traka sa alatima';
$string['undo'] = 'Opozovi';
$string['value'] = 'Vrednost';
$string['windowsec'] = '{$a} s';
$string['wiring_check'] = 'Proveri povezivanje';
$string['wiring_clear'] = 'Obriši žice';
$string['wiring_err_ac_load_on_transistor'] = '{$a}: 230 VAC opterećenje ne može da se poveže na 24 VDC tranzistorski izlaz.';
$string['wiring_err_ac_on_24v_input'] = '{$a}: napon 230 VAC povezan na 24 VDC digitalni ulaz.';
$string['wiring_err_ac_on_analog_input'] = '{$a}: 230 VAC povezano na analogni ulaz.';
$string['wiring_err_ac_on_dc_load'] = '{$a}: 230 VAC povezano na 24 VDC opterećenje.';
$string['wiring_err_ac_on_transistor_output'] = '{$a}: 230 VAC povezano na 24 VDC tranzistorski izlaz.';
$string['wiring_err_analog_mode_mismatch'] = '{$a}: tip analognog senzora ne odgovara režimu analognog ulaza PLC-a.';
$string['wiring_err_dc_on_ac_load'] = '{$a}: 24 VDC povezano na 230 VAC opterećenje.';
$string['wiring_err_missing_ai_neg'] = '{$a}: referentni analogni terminal (AI-) nije povezan na 0 V (-).';
$string['wiring_err_missing_in_com'] = '{$a}: zajednički terminal digitalnih ulaza (COM) nije povezan.';
$string['wiring_err_missing_out_com'] = '{$a}: zajednički terminal izlaza nije povezan.';
$string['wiring_err_missing_plc_power'] = '{$a}: napajanje PLC-a nije povezano.';
$string['wiring_err_mix_ac_dc'] = '{$a}: 230 VAC je direktno povezano na 24 VDC kolo.';
$string['wiring_err_npn_on_pnp_input'] = '{$a}: NPN senzor povezan na ulaz za PNP.';
$string['wiring_err_pnp_on_npn_input'] = '{$a}: PNP senzor povezan na ulaz za NPN.';
$string['wiring_err_reversed_polarity'] = '{$a}: obrnut polaritet 24 VDC na napajanju PLC-a.';
$string['wiring_err_sensor_no_power'] = '{$a}: napajanje senzora (BN/BU) nije povezano na 24 VDC.';
$string['wiring_err_sensor_reversed_polarity'] = '{$a}: polaritet napajanja senzora je obrnut.';
$string['wiring_err_short_230v'] = '{$a}: kratak spoj između faze L i nule N (230 VAC).';
$string['wiring_err_short_24v'] = '{$a}: kratak spoj između +24 V i 0 V.';
$string['wiring_err_unconnected_analog'] = '{$a}: signal analognog senzora nije povezan na analogni ulaz.';
$string['wiring_err_unconnected_device'] = '{$a}: ulazni uređaj nije povezan na ulaz PLC-a.';
$string['wiring_err_unconnected_load'] = '{$a}: opterećenje nije povezano između izlaza PLC-a i povratne šine.';
$string['wiring_err_wrong_button_rail'] = '{$a}: taster je povezan na pogrešnu DC šinu za ovaj tip ulaza.';
$string['wiring_err_wrong_in_com_npn'] = '{$a}: zajednički terminal NPN ulaza mora biti na +24 V, ne na 0 V (-).';
$string['wiring_err_wrong_in_com_pnp'] = '{$a}: zajednički terminal PNP ulaza mora biti na 0 V (-), ne na +24 V.';
$string['wiring_err_wrong_out_com_dc'] = '{$a}: zajednički terminal tranzistorskog izlaza mora biti na +24 V.';
$string['wiring_err_wrong_supply_230_on_24'] = '{$a}: napajanje 230 VAC povezano na 24 VDC ulaz napajanja PLC-a.';
$string['wiring_err_wrong_supply_24_on_230'] = '{$a}: napajanje 24 VDC povezano na 230 VAC ulaz napajanja PLC-a.';
$string['wiring_hint'] = 'Klikni dva terminala da povežeš žicu, ili klikni žicu da je ukloniš.';
$string['wiring_ok'] = 'Povezivanje je ispravno: polaritet, napajanje i opterećenja se slažu.';
$string['wiring_pick_second'] = 'Izabran {$a}: klikni drugi terminal za povezivanje.';
$string['wiring_title'] = 'Povezivanje hardvera ({$a})';
$string['wrongblock'] = 'Izaberite blok odgovarajućeg tipa koji ovu vrstu instrukcije još ne koristi.';
