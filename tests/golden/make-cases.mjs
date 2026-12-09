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
 * Writes cases.json: the golden cases of the scan engine. The expected values are written by hand from
 * docs/SEMANTICS.md, never taken from an engine. Both engines (JavaScript here, PHP in qtype_plclab) must reproduce them.
 * Run: node tests/golden/make-cases.mjs   (then copy cases.json to qtype_plclab/tests/fixtures/).
 *
 * @module     filter_plclab/tests/golden/make-cases
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import fs from 'node:fs';

const no = (x) => ({no: x});
const nc = (x) => ({nc: x});
const p = (x) => ({p: x});
const n = (x) => ({n: x});
const coil = (x) => ({coil: x});
const ncoil = (x) => ({ncoil: x});
const set = (x) => ({set: x});
const reset = (x) => ({reset: x});
const S = (...c) => ({series: c});
const P = (...c) => ({parallel: c});

const names = (text) => (text ? text.split(' ') : []);
const addresses = (area, list) => list.map((name, i) => ({name, addr: area + Math.floor(i / 8) + '.' + (i % 8), type: 'BOOL'}));

/**
 * A program: I, Q, M are space separated tag names; rungs are logic trees.
 */
const prog = (I, Q, M, ...rungs) => ({
    schema: 'plclab-v1',
    meta: {scanMs: 10},
    tags: [...addresses('I', names(I)), ...addresses('Q', names(Q)), ...addresses('M', names(M))],
    rungs: rungs.map((logic) => ({logic})),
});

const values = (text) => {
    const out = {};
    names(text).forEach((pair) => {
        const [k, v] = pair.split('=');
        out[k] = Number(v);
    });
    return out;
};
/** One scan: inputs set before it (they stay), expected tag values after it. */
const st = (inputs, expect) => ({in: values(inputs), out: values(expect)});

const cases = [];
const add = (id, title, program, steps) => cases.push({id, title, program, steps});

const startStop = prog('START STOP', 'MOTOR', '', S(P(no('START'), no('MOTOR')), nc('STOP'), coil('MOTOR')));
add('start_stop', 'Start-stop with a latch', startStop, [
    st('', 'MOTOR=0'), st('START=1', 'MOTOR=1'), st('START=0', 'MOTOR=1'), st('', 'MOTOR=1'),
    st('STOP=1', 'MOTOR=0'), st('STOP=0', 'MOTOR=0'), st('START=1', 'MOTOR=1'),
]);
add('stop_priority', 'Stop wins over start', startStop, [
    st('START=1 STOP=1', 'MOTOR=0'), st('STOP=0', 'MOTOR=1'),
]);
add('start_stop_stop_first', 'Stop contact first in the rung', prog('START STOP', 'MOTOR', '',
    S(nc('STOP'), P(no('START'), no('MOTOR')), coil('MOTOR'))), [
    st('START=1', 'MOTOR=1'), st('START=0', 'MOTOR=1'), st('STOP=1', 'MOTOR=0'),
]);
add('no_contact', 'Normally open contact', prog('A', 'Q', '', S(no('A'), coil('Q'))), [
    st('', 'Q=0'), st('A=1', 'Q=1'), st('A=0', 'Q=0'),
]);
add('nc_contact', 'Normally closed contact', prog('A', 'Q', '', S(nc('A'), coil('Q'))), [
    st('', 'Q=1'), st('A=1', 'Q=0'), st('A=0', 'Q=1'),
]);
add('and', 'Two contacts in series', prog('A B', 'Q', '', S(no('A'), no('B'), coil('Q'))), [
    st('A=1', 'Q=0'), st('B=1', 'Q=1'), st('A=0', 'Q=0'),
]);
add('or', 'Two contacts in parallel', prog('A B', 'Q', '', S(P(no('A'), no('B')), coil('Q'))), [
    st('', 'Q=0'), st('A=1', 'Q=1'), st('B=1', 'Q=1'), st('A=0', 'Q=1'), st('B=0', 'Q=0'),
]);
add('xor', 'Exclusive or', prog('A B', 'Q', '', S(P(S(no('A'), nc('B')), S(nc('A'), no('B'))), coil('Q'))), [
    st('', 'Q=0'), st('A=1', 'Q=1'), st('B=1', 'Q=0'), st('A=0', 'Q=1'), st('B=0', 'Q=0'),
]);
add('nand', 'Not and', prog('A B', 'Q', '', S(P(nc('A'), nc('B')), coil('Q'))), [
    st('', 'Q=1'), st('A=1', 'Q=1'), st('B=1', 'Q=0'), st('A=0', 'Q=1'),
]);
add('nor', 'Not or', prog('A B', 'Q', '', S(nc('A'), nc('B'), coil('Q'))), [
    st('', 'Q=1'), st('A=1', 'Q=0'), st('A=0', 'Q=1'), st('B=1', 'Q=0'),
]);
add('negated_coil', 'Negated coil', prog('A', 'Q', '', S(no('A'), ncoil('Q'))), [
    st('', 'Q=1'), st('A=1', 'Q=0'), st('A=0', 'Q=1'),
]);
add('latch_reset_dominant', 'Set then reset: reset wins', prog('S1 R1', 'Q', '',
    S(no('S1'), set('Q')), S(no('R1'), reset('Q'))), [
    st('S1=1', 'Q=1'), st('S1=0', 'Q=1'), st('R1=1', 'Q=0'), st('S1=1', 'Q=0'), st('R1=0', 'Q=1'),
]);
add('latch_set_dominant', 'Reset then set: set wins', prog('S1 R1', 'Q', '',
    S(no('R1'), reset('Q')), S(no('S1'), set('Q'))), [
    st('S1=1 R1=1', 'Q=1'), st('S1=0', 'Q=0'), st('R1=0', 'Q=0'), st('S1=1', 'Q=1'),
]);
add('set_keeps', 'Set keeps the value without power', prog('A', 'Q', '', S(no('A'), set('Q'))), [
    st('A=1', 'Q=1'), st('A=0', 'Q=1'),
]);
add('marker_same_scan', 'A later rung sees the new value at once', prog('A', 'Q', 'M0',
    S(no('A'), coil('M0')), S(no('M0'), coil('Q'))), [
    st('A=1', 'M0=1 Q=1'), st('A=0', 'M0=0 Q=0'),
]);
add('earlier_rung_old_value', 'An earlier rung sees the value of the previous scan', prog('A', 'Q', 'M0',
    S(no('M0'), coil('Q')), S(no('A'), coil('M0'))), [
    st('A=1', 'Q=0 M0=1'), st('', 'Q=1 M0=1'), st('A=0', 'Q=1 M0=0'), st('', 'Q=0 M0=0'),
]);
add('rising_edge', 'Rising edge contact', prog('A', 'Q', '', S(p('A'), coil('Q'))), [
    st('', 'Q=0'), st('A=1', 'Q=1'), st('', 'Q=0'), st('A=0', 'Q=0'), st('A=1', 'Q=1'),
]);
add('first_scan_no_edge', 'An input already 1 at the first scan makes no edge', prog('A', 'Q', '', S(p('A'), coil('Q'))), [
    st('A=1', 'Q=0'), st('', 'Q=0'), st('A=0', 'Q=0'), st('A=1', 'Q=1'),
]);
add('falling_edge', 'Falling edge contact', prog('A', 'Q', '', S(n('A'), coil('Q'))), [
    st('A=1', 'Q=0'), st('A=0', 'Q=1'), st('', 'Q=0'), st('A=1', 'Q=0'), st('A=0', 'Q=1'),
]);
add('toggle_on_edge', 'One button toggles an output', prog('A', 'Q', 'M1 M2',
    S(p('A'), nc('Q'), coil('M1')), S(p('A'), no('Q'), coil('M2')), S(no('M1'), set('Q')), S(no('M2'), reset('Q'))), [
    st('', 'Q=0'), st('A=1', 'Q=1'), st('A=0', 'Q=1'), st('A=1', 'Q=0'), st('', 'Q=0'), st('A=0', 'Q=0'), st('A=1', 'Q=1'),
]);
add('two_edge_contacts_one_tag', 'Each edge contact has its own memory', prog('A', '', 'M1 M2',
    S(p('A'), coil('M1')), S(p('A'), coil('M2'))), [
    st('', 'M1=0 M2=0'), st('A=1', 'M1=1 M2=1'), st('', 'M1=0 M2=0'),
]);
add('edge_memory_without_power', 'The edge memory is updated while no power reaches the contact', prog('A B', 'Q', '',
    S(no('B'), p('A'), coil('Q'))), [
    st('', 'Q=0'), st('A=1', 'Q=0'), st('B=1', 'Q=0'), st('A=0', 'Q=0'), st('A=1', 'Q=1'),
]);
add('edge_in_parallel', 'Two edge contacts in parallel', prog('A B', 'Q', '', S(P(p('A'), p('B')), coil('Q'))), [
    st('', 'Q=0'), st('A=1', 'Q=1'), st('', 'Q=0'), st('B=1', 'Q=1'), st('', 'Q=0'), st('A=0 B=0', 'Q=0'),
]);
add('both_edges', 'Rising or falling edge', prog('A', 'Q', '', S(P(p('A'), n('A')), coil('Q'))), [
    st('', 'Q=0'), st('A=1', 'Q=1'), st('', 'Q=0'), st('A=0', 'Q=1'), st('', 'Q=0'),
]);
add('edge_after_blocked_contact', 'A blocked contact still tracks the edge memory', prog('A B', 'Q', '',
    S(nc('A'), p('B'), coil('Q'))), [
    st('', 'Q=0'), st('B=1', 'Q=1'), st('', 'Q=0'), st('B=0', 'Q=0'), st('A=1', 'Q=0'), st('B=1', 'Q=0'),
    st('A=0', 'Q=0'), st('B=0', 'Q=0'), st('B=1', 'Q=1'),
]);
add('double_coil_last_wins', 'The same tag written by two coils: the later one wins', prog('A B', 'Q', '',
    S(no('A'), coil('Q')), S(no('B'), coil('Q'))), [
    st('A=1 B=0', 'Q=0'), st('B=1', 'Q=1'), st('A=0', 'Q=1'), st('B=0', 'Q=0'),
]);
add('coil_passes_power', 'A coil passes the power on', prog('A', 'Q', 'M0', S(no('A'), ncoil('M0'), coil('Q'))), [
    st('A=1', 'M0=0 Q=1'), st('A=0', 'M0=1 Q=0'),
]);
add('parallel_coils', 'Two coils in a branch', prog('A', 'Q1 Q2', '', S(no('A'), P(coil('Q1'), coil('Q2')))), [
    st('A=1', 'Q1=1 Q2=1'), st('A=0', 'Q1=0 Q2=0'),
]);
add('nested_branches', 'Branches inside branches', prog('A B C D E', 'Q', '',
    S(P(S(no('A'), no('B')), S(no('C'), P(no('D'), no('E')))), coil('Q'))), [
    st('A=1 B=0', 'Q=0'), st('B=1', 'Q=1'), st('A=0 B=0 C=1', 'Q=0'), st('D=1', 'Q=1'), st('D=0 E=1', 'Q=1'), st('E=0', 'Q=0'),
]);
add('interlock', 'Two motors with an interlock', prog('START1 START2 STOP', 'M1 M2', '',
    S(P(no('START1'), no('M1')), nc('STOP'), nc('M2'), coil('M1')),
    S(P(no('START2'), no('M2')), nc('STOP'), nc('M1'), coil('M2'))), [
    st('START1=1', 'M1=1 M2=0'), st('START1=0 START2=1', 'M1=1 M2=0'), st('STOP=1', 'M1=0 M2=0'),
    st('STOP=0', 'M1=0 M2=1'), st('START1=1', 'M1=0 M2=1'), st('STOP=1', 'M1=0 M2=0'),
    st('STOP=0 START2=0', 'M1=1 M2=0'),
]);
add('interlock_simultaneous', 'Both start buttons at once: the first rung wins', prog('START1 START2 STOP', 'M1 M2', '',
    S(P(no('START1'), no('M1')), nc('STOP'), nc('M2'), coil('M1')),
    S(P(no('START2'), no('M2')), nc('STOP'), nc('M1'), coil('M2'))), [
    st('START1=1 START2=1', 'M1=1 M2=0'), st('', 'M1=1 M2=0'),
]);
add('majority', 'Two out of three', prog('A B C', 'Q', '',
    S(P(S(no('A'), no('B')), S(no('A'), no('C')), S(no('B'), no('C'))), coil('Q'))), [
    st('', 'Q=0'), st('A=1', 'Q=0'), st('B=1', 'Q=1'), st('A=0', 'Q=0'), st('C=1', 'Q=1'), st('B=0', 'Q=0'), st('A=1', 'Q=1'),
]);
add('alarm_latch', 'Alarm with acknowledge', prog('FAULT ACK', 'LAMP', 'ALARM',
    S(no('FAULT'), set('ALARM')), S(no('ACK'), nc('FAULT'), reset('ALARM')), S(no('ALARM'), coil('LAMP'))), [
    st('', 'ALARM=0 LAMP=0'), st('FAULT=1', 'ALARM=1 LAMP=1'), st('FAULT=0', 'ALARM=1 LAMP=1'),
    st('ACK=1', 'ALARM=0 LAMP=0'), st('ACK=0', 'ALARM=0 LAMP=0'), st('FAULT=1', 'ALARM=1 LAMP=1'),
    st('ACK=1', 'ALARM=1 LAMP=1'),
]);
add('edge_set_reset', 'Set and reset on edges', prog('A B', 'Q', '', S(p('A'), set('Q')), S(p('B'), reset('Q'))), [
    st('', 'Q=0'), st('A=1', 'Q=1'), st('A=0', 'Q=1'), st('B=1', 'Q=0'), st('A=1', 'Q=1'),
]);
add('read_after_write', 'A coil is read by the next rung in the same scan', prog('A', 'Q R', '',
    S(no('A'), coil('Q')), S(no('Q'), coil('R'))), [
    st('A=1', 'Q=1 R=1'), st('A=0', 'Q=0 R=0'),
]);
add('one_scan_oscillator', 'An inverted coil on itself flips every scan', prog('', 'Q', '', S(nc('Q'), coil('Q'))), [
    st('', 'Q=1'), st('', 'Q=0'), st('', 'Q=1'), st('', 'Q=0'),
]);
add('negated_coil_then_set', 'A negated coil followed by a set', prog('A B', 'Q', '',
    S(no('A'), ncoil('Q')), S(no('B'), set('Q'))), [
    st('', 'Q=1'), st('B=1', 'Q=1'), st('A=1', 'Q=1'), st('B=0', 'Q=0'),
]);
add('garage_door', 'Up and down with stop and interlock', prog('OPEN CLOSE STOP', 'UP DOWN', '',
    S(P(no('OPEN'), no('UP')), nc('STOP'), nc('DOWN'), coil('UP')),
    S(P(no('CLOSE'), no('DOWN')), nc('STOP'), nc('UP'), coil('DOWN'))), [
    st('OPEN=1', 'UP=1 DOWN=0'), st('OPEN=0', 'UP=1 DOWN=0'), st('CLOSE=1', 'UP=1 DOWN=0'), st('STOP=1', 'UP=0 DOWN=0'),
    st('STOP=0', 'UP=0 DOWN=1'), st('CLOSE=0', 'UP=0 DOWN=1'), st('OPEN=1', 'UP=0 DOWN=1'), st('STOP=1', 'UP=0 DOWN=0'),
]);
add('priority_encoder', 'The highest input wins', prog('I0 I1 I2', 'Q0 Q1 Q2', '',
    S(no('I2'), coil('Q2')), S(no('I1'), nc('I2'), coil('Q1')), S(no('I0'), nc('I1'), nc('I2'), coil('Q0'))), [
    st('I0=1', 'Q0=1 Q1=0 Q2=0'), st('I1=1', 'Q0=0 Q1=1 Q2=0'), st('I2=1', 'Q0=0 Q1=0 Q2=1'),
    st('I2=0', 'Q0=0 Q1=1 Q2=0'), st('I1=0', 'Q0=1 Q1=0 Q2=0'),
]);
add('empty_program', 'No rungs: nothing changes', prog('A', 'Q', ''), [
    st('A=1', 'A=1 Q=0'), st('A=0', 'A=0 Q=0'),
]);
add('input_image_stable', 'An input that is not mentioned keeps its value', prog('A B', 'Q', '', S(no('A'), no('B'), coil('Q'))), [
    st('A=1 B=1', 'Q=1'), st('', 'Q=1'), st('B=0', 'Q=0'), st('', 'Q=0'),
]);

// Scenarios: events in time, the state after the scan that starts at t.
const scenarios = [];
const sc = (id, title, program, scenario, expect) => scenarios.push({id, title, program, scenario, expect});
const at = (t, tag, value) => ({t, tag, value});
sc('scenario_start_stop', 'Start-stop over a time script', startStop, {
    events: [{t: 100, set: {START: 1}}, {t: 150, set: {START: 0}}, {t: 300, set: {STOP: 1}}, {t: 350, set: {STOP: 0}}],
    duration: 500,
}, [at(0, 'MOTOR', 0), at(90, 'MOTOR', 0), at(100, 'MOTOR', 1), at(299, 'MOTOR', 1), at(300, 'MOTOR', 0), at(500, 'MOTOR', 0)]);
sc('scenario_event_between_scans', 'An event between scans is applied at the next scan', prog('A', 'Q', '', S(no('A'), coil('Q'))), {
    events: [{t: 15, set: {A: 1}}, {t: 42, set: {A: 0}}],
    duration: 100,
}, [at(10, 'Q', 0), at(19, 'Q', 0), at(20, 'Q', 1), at(40, 'Q', 1), at(50, 'Q', 0)]);
sc('scenario_scan_time', 'A scan time of 20 ms', {...prog('A', 'Q', '', S(p('A'), coil('Q'))), meta: {scanMs: 20}}, {
    events: [{t: 0, set: {A: 0}}, {t: 20, set: {A: 1}}],
    duration: 100,
}, [at(0, 'Q', 0), at(19, 'Q', 0), at(20, 'Q', 1), at(39, 'Q', 1), at(40, 'Q', 0), at(100, 'Q', 0)]);
sc('scenario_same_time_order', 'Events at the same time are applied in order', prog('A', 'Q', '', S(no('A'), coil('Q'))), {
    events: [{t: 10, set: {A: 1}}, {t: 10, set: {A: 0}}, {t: 30, set: {A: 0}}, {t: 30, set: {A: 1}}],
    duration: 50,
}, [at(10, 'Q', 0), at(20, 'Q', 0), at(30, 'Q', 1), at(50, 'Q', 1)]);

fs.writeFileSync(new URL('./cases.json', import.meta.url), JSON.stringify({cases, scenarios}, null, 1) + '\n');
console.log(cases.length + ' cases, ' + scenarios.length + ' scenarios');
