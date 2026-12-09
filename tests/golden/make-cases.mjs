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
const ton = (x) => ({ton: x});
const tof = (x) => ({tof: x});
const tp = (x) => ({tp: x});
const tonoff = (x) => ({tonoff: x});
const blink = (x) => ({blink: x});
const ctu = (x) => ({ctu: x});
const ctd = (x) => ({ctd: x});
const cres = (x) => ({cres: x});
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

/** A program with function blocks: [name, type, pt, pt2] rows. */
const withBlocks = (program, rows, scanMs = 10) => ({
    ...program,
    meta: {scanMs},
    blocks: rows.map(([name, type, pt, pt2]) => (pt2 === undefined ? {name, type, pt} : {name, type, pt, pt2})),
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

// Function blocks (phase B). One scan is 10 ms unless a program says otherwise; ET is the elapsed time of a timer and
// CV the count of a counter. A timer output rises when ET has reached PT, so a delay is rounded up to whole scans.
const timerRungs = (kind) => [S(no('A'), kind), S(no('T1'), coil('Q'))];
add('ton_delay', 'On-delay timer', withBlocks(prog('A', 'Q', '', ...timerRungs(ton('T1'))), [['T1', 'TON', 30]]), [
    st('A=1', 'Q=0 T1.ET=0'), st('', 'Q=0 T1.ET=10'), st('', 'Q=0 T1.ET=20'), st('', 'Q=1 T1=1 T1.ET=30'),
    st('', 'Q=1 T1.ET=30'), st('A=0', 'Q=0 T1=0 T1.ET=0'), st('A=1', 'Q=0 T1.ET=0'),
]);
add('ton_short_input', 'An input that ends too early restarts the on-delay', withBlocks(prog('A', 'Q', '',
    ...timerRungs(ton('T1'))), [['T1', 'TON', 30]]), [
    st('A=1', 'T1.ET=0'), st('', 'T1.ET=10'), st('A=0', 'T1.ET=0 Q=0'), st('A=1', 'T1.ET=0'), st('', 'T1.ET=10 Q=0'),
    st('', 'T1.ET=20 Q=0'), st('', 'T1.ET=30 Q=1'),
]);
add('ton_zero_preset', 'An on-delay of 0 ms passes at once', withBlocks(prog('A', 'Q', '', ...timerRungs(ton('T1'))),
    [['T1', 'TON', 0]]), [st('', 'Q=0'), st('A=1', 'Q=1'), st('A=0', 'Q=0')]);
add('ton_scan_rounding', 'The delay is rounded up to whole scans (scan time 20 ms, preset 50 ms)', withBlocks(prog('A', 'Q', '',
    ...timerRungs(ton('T1'))), [['T1', 'TON', 50]], 20), [
    st('A=1', 'Q=0 T1.ET=0'), st('', 'Q=0 T1.ET=20'), st('', 'Q=0 T1.ET=40'), st('', 'Q=1 T1.ET=50'),
]);
add('tof_delay', 'Off-delay timer', withBlocks(prog('A', 'Q', '', ...timerRungs(tof('T1'))), [['T1', 'TOF', 20]]), [
    st('', 'Q=0'), st('A=1', 'Q=1 T1.ET=0'), st('A=0', 'Q=1 T1.ET=0'), st('', 'Q=1 T1.ET=10'), st('', 'Q=0 T1.ET=20'),
    st('', 'Q=0 T1.ET=20'), st('A=1', 'Q=1 T1.ET=0'),
]);
add('tof_retrigger', 'The input comes back before the off-delay ends', withBlocks(prog('A', 'Q', '', ...timerRungs(tof('T1'))),
    [['T1', 'TOF', 30]]), [
    st('A=1', 'Q=1'), st('A=0', 'Q=1 T1.ET=0'), st('', 'Q=1 T1.ET=10'), st('A=1', 'Q=1 T1.ET=0'), st('A=0', 'Q=1 T1.ET=0'),
    st('', 'Q=1 T1.ET=10'), st('', 'Q=1 T1.ET=20'), st('', 'Q=0 T1.ET=30'),
]);
add('tp_pulse', 'Pulse timer: a pulse of fixed length on a rising edge', withBlocks(prog('A', 'Q', '', ...timerRungs(tp('T1'))),
    [['T1', 'TP', 30]]), [
    st('A=1', 'Q=1 T1.ET=0'), st('', 'Q=1 T1.ET=10'), st('', 'Q=1 T1.ET=20'), st('', 'Q=0 T1.ET=30'), st('', 'Q=0 T1.ET=30'),
    st('A=0', 'Q=0 T1.ET=0'), st('A=1', 'Q=1 T1.ET=0'),
]);
add('tp_not_retriggerable', 'A new rising edge during the pulse is ignored', withBlocks(prog('A', 'Q', '', ...timerRungs(tp('T1'))),
    [['T1', 'TP', 30]]), [
    st('A=1', 'Q=1 T1.ET=0'), st('A=0', 'Q=1 T1.ET=10'), st('A=1', 'Q=1 T1.ET=20'), st('', 'Q=0 T1.ET=30'), st('', 'Q=0'),
]);
add('tonoff_delays', 'Delay on and delay off in one block', withBlocks(prog('A', 'Q', '', ...timerRungs(tonoff('T1'))),
    [['T1', 'TONOFF', 20, 30]]), [
    st('A=1', 'Q=0'), st('', 'Q=0'), st('', 'Q=1'), st('A=0', 'Q=1'), st('', 'Q=1'), st('', 'Q=1'), st('', 'Q=0'),
    st('A=1', 'Q=0'), st('A=0', 'Q=0'), st('', 'Q=0'),
]);
add('blink_flasher', 'Pulse generator: on for 20 ms, off for 30 ms while enabled', withBlocks(prog('A', 'Q', '',
    ...timerRungs(blink('T1'))), [['T1', 'BLINK', 20, 30]]), [
    st('', 'Q=0'), st('A=1', 'Q=1'), st('', 'Q=1'), st('', 'Q=0'), st('', 'Q=0'), st('', 'Q=0'), st('', 'Q=1'), st('', 'Q=1'),
    st('A=0', 'Q=0'), st('A=1', 'Q=1'),
]);
add('timer_output_edge', 'An edge contact on a timer output gives a one scan pulse', withBlocks(prog('A', 'PULSE', '',
    S(no('A'), ton('T1')), S(p('T1'), coil('PULSE'))), [['T1', 'TON', 20]]), [
    st('A=1', 'PULSE=0'), st('', 'PULSE=0'), st('', 'PULSE=1'), st('', 'PULSE=0'), st('', 'PULSE=0'),
]);
add('timer_in_branch', 'A timer inside a branch is evaluated in every scan', withBlocks(prog('A B', 'Q', '',
    S(P(S(no('A'), ton('T1')), no('B')), coil('Q'))), [['T1', 'TON', 20]]), [
    st('A=1', 'Q=0'), st('', 'Q=0'), st('', 'Q=1'), st('A=0 B=1', 'Q=1'), st('B=0', 'Q=0'),
]);
add('ctu_count', 'Up counter with reset', withBlocks(prog('CLK RST', 'Q', '',
    S(no('CLK'), ctu('C1')), S(no('C1'), coil('Q')), S(no('RST'), cres('C1'))), [['C1', 'CTU', 3]]), [
    st('', 'C1.CV=0 Q=0'), st('CLK=1', 'C1.CV=1'), st('', 'C1.CV=1'), st('CLK=0', 'C1.CV=1'), st('CLK=1', 'C1.CV=2 Q=0'),
    st('CLK=0', 'C1.CV=2'), st('CLK=1', 'C1.CV=3 C1=1 Q=1'), st('CLK=0', 'C1.CV=3 Q=1'), st('CLK=1', 'C1.CV=4 Q=1'),
    st('RST=1 CLK=0', 'C1.CV=0 C1=0 Q=1'), st('', 'C1.CV=0 Q=0'), st('RST=0 CLK=1', 'C1.CV=1 Q=0'),
]);
add('ctu_reset_wins', 'Reset placed after the counter wins in the same scan', withBlocks(prog('CLK RST', 'Q', '',
    S(no('CLK'), ctu('C1')), S(no('RST'), cres('C1'))), [['C1', 'CTU', 2]]), [
    st('CLK=1', 'C1.CV=1'), st('CLK=0 RST=1', 'C1.CV=0'), st('CLK=1', 'C1.CV=0'), st('RST=0 CLK=0', 'C1.CV=0'),
    st('CLK=1', 'C1.CV=1'),
]);
add('ctd_count', 'Down counter loads its preset and counts down to zero', withBlocks(prog('CLK LOAD', 'Q', '',
    S(no('CLK'), ctd('C1')), S(no('LOAD'), cres('C1')), S(no('C1'), coil('Q'))), [['C1', 'CTD', 3]]), [
    st('', 'C1.CV=3 Q=0'), st('CLK=1', 'C1.CV=2 Q=0'), st('CLK=0', 'C1.CV=2'), st('CLK=1', 'C1.CV=1'), st('CLK=0', 'C1.CV=1'),
    st('CLK=1', 'C1.CV=0 C1=1 Q=1'), st('CLK=0', 'C1.CV=0 Q=1'), st('CLK=1', 'C1.CV=0 Q=1'),
    st('LOAD=1 CLK=0', 'C1.CV=3 C1=0 Q=0'),
]);
add('ctud_parking', 'Up-down counter: cars in and out', withBlocks(prog('UP DOWN RST', 'FULL', '',
    S(no('UP'), ctu('C1')), S(no('DOWN'), ctd('C1')), S(no('RST'), cres('C1')), S(no('C1'), coil('FULL'))),
    [['C1', 'CTUD', 2]]), [
    st('UP=1', 'C1.CV=1 FULL=0'), st('UP=0', 'C1.CV=1'), st('UP=1', 'C1.CV=2 FULL=1'), st('UP=0', 'C1.CV=2 FULL=1'),
    st('DOWN=1', 'C1.CV=1 FULL=0'), st('DOWN=0', 'C1.CV=1'), st('DOWN=1', 'C1.CV=0'), st('DOWN=0', 'C1.CV=0'),
    st('DOWN=1', 'C1.CV=0 FULL=0'), st('DOWN=0 UP=1', 'C1.CV=1'), st('UP=0 RST=1', 'C1.CV=0'),
]);
add('ctu_first_scan_counts', 'Power at the first scan counts as an edge', withBlocks(prog('A', '', '', S(no('A'), ctu('C1'))),
    [['C1', 'CTU', 5]]), [st('A=1', 'C1.CV=1'), st('', 'C1.CV=1'), st('A=0', 'C1.CV=1')]);
add('counter_contact_edge', 'A rising edge on a counter output', withBlocks(prog('CLK', 'PULSE', '',
    S(no('CLK'), ctu('C1')), S(p('C1'), coil('PULSE'))), [['C1', 'CTU', 2]]), [
    st('CLK=1', 'PULSE=0'), st('CLK=0', 'PULSE=0'), st('CLK=1', 'PULSE=1'), st('CLK=0', 'PULSE=0'), st('CLK=1', 'PULSE=0'),
]);

// Scenarios: events in time, the state after the scan that starts at t.
// Phase C: word instructions. Expected values are worked out by hand from docs/SEMANTICS.md.
const eq = (a, b) => ({eq: [a, b]});
const ne = (a, b) => ({ne: [a, b]});
const gt = (a, b) => ({gt: [a, b]});
const ge = (a, b) => ({ge: [a, b]});
const lt = (a, b) => ({lt: [a, b]});
const le = (a, b) => ({le: [a, b]});
const wAdd = (a, b, d) => ({add: [a, b, d]});
const sub = (a, b, d) => ({sub: [a, b, d]});
const mul = (a, b, d) => ({mul: [a, b, d]});
const div = (a, b, d) => ({div: [a, b, d]});
const mod = (a, b, d) => ({mod: [a, b, d]});
const mov = (a, d) => ({mov: [a, d]});
const scale = (src, dest, inlo, inhi, outlo, outhi) => ({scale: [src, dest, inlo, inhi, outlo, outhi]});

/** Word tags: "IW:X QW:OUT MW:R" -> INT tags with word addresses counted per area. */
const wordTags = (text) => {
    const next = {};
    return names(text).map((pair) => {
        const [area, name] = pair.split(':');
        next[area] = (next[area] || 0);
        return {name, addr: area + next[area]++, type: 'INT'};
    });
};
/** A program with word tags added to the bit tags. */
const wprog = (I, Q, M, words, ...rungs) => {
    const base = prog(I, Q, M, ...rungs);
    return {...base, tags: [...base.tags, ...wordTags(words)]};
};

add('word_mov_literal', 'MOV copies a literal while power flows', wprog('A', '', '', 'MW:R', S(no('A'), mov(42, 'R'))), [
    st('', 'R=0'), st('A=1', 'R=42'), st('A=0', 'R=42'),
]);
add('word_add_every_scan', 'ADD runs in every scan while power flows', wprog('A', '', '', 'MW:R', S(no('A'), wAdd('R', 5, 'R'))), [
    st('A=1', 'R=5'), st('', 'R=10'), st('A=0', 'R=10'), st('A=1', 'R=15'),
]);
add('word_sub_negative', 'SUB gives a negative result', wprog('A', '', '', 'MW:R', S(no('A'), sub(3, 10, 'R'))), [
    st('A=1', 'R=-7'),
]);
add('word_mul_wraps', 'MUL wraps around at 16 bit', wprog('A', '', '', 'MW:R', S(no('A'), mul(200, 200, 'R'))), [
    st('A=1', 'R=-25536'),
]);
add('word_add_overflow', 'ADD wraps from 32767 to -32768', wprog('A B', '', '', 'MW:R',
    S(no('A'), mov(32767, 'R')), S(no('B'), wAdd('R', 1, 'R'))), [
    st('A=1', 'R=32767'), st('A=0', 'R=32767'), st('B=1', 'R=-32768'),
]);
add('word_div_mod_truncate', 'DIV and MOD truncate toward zero', wprog('A', '', '', 'MW:Q1 MW:R1 MW:Q2 MW:R2',
    S(no('A'), div(-7, 2, 'Q1')), S(no('A'), mod(-7, 2, 'R1')), S(no('A'), div(7, 2, 'Q2')), S(no('A'), mod(7, -2, 'R2'))), [
    st('A=1', 'Q1=-3 R1=-1 Q2=3 R2=1'),
]);
add('word_div_by_zero', 'Division by zero writes nothing and stops the power', wprog('A B', 'OK', '', 'MW:R MW:Z',
    S(no('A'), mov(9, 'R')), S(no('A'), div(100, 'Z', 'R'), coil('OK')), S(no('B'), mov(5, 'Z'))), [
    st('A=1', 'R=9 OK=0 Z=0'), st('B=1', 'R=9 OK=0 Z=5'), st('', 'R=20 OK=1'),
]);
const compares = wprog('', 'EQ NE GT GE LT LE', '', 'IW:X',
    S(eq('X', 10), coil('EQ')), S(ne('X', 10), coil('NE')), S(gt('X', 10), coil('GT')),
    S(ge('X', 10), coil('GE')), S(lt('X', 10), coil('LT')), S(le('X', 10), coil('LE')));
add('word_compare_equal', 'Comparisons with the input word equal to 10', compares, [st('X=10', 'EQ=1 NE=0 GT=0 GE=1 LT=0 LE=1')]);
add('word_compare_above', 'Comparisons with the input word above 10', compares, [st('X=11', 'EQ=0 NE=1 GT=1 GE=1 LT=0 LE=0')]);
add('word_compare_below', 'Comparisons with the input word below 10', compares, [st('X=9', 'EQ=0 NE=1 GT=0 GE=0 LT=1 LE=1')]);
add('word_analog_limits', 'The analogue input is limited to 0 to 4095', wprog('', '', '', 'IW:X MW:R QW:OUT',
    S(mov('X', 'R')), S(mov('R', 'OUT'))), [
    st('X=2000', 'R=2000 OUT=2000'), st('X=5000', 'R=4095 OUT=4095'), st('X=-5', 'R=0 OUT=0'),
]);
add('word_scale_percent', 'SCALE 0..4095 to 0..100 truncates', wprog('', '', '', 'IW:X MW:R', S(scale('X', 'R', 0, 4095, 0, 100))), [
    st('X=0', 'R=0'), st('X=4095', 'R=100'), st('X=2048', 'R=50'), st('X=1000', 'R=24'),
]);
add('word_scale_live_zero', 'SCALE 0..4095 to 4..20', wprog('', '', '', 'IW:X MW:R', S(scale('X', 'R', 0, 4095, 4, 20))), [
    st('X=0', 'R=4'), st('X=2048', 'R=12'), st('X=4095', 'R=20'),
]);
add('word_scale_inverse', 'SCALE with a falling output range truncates toward zero', wprog('', '', '', 'IW:X MW:R',
    S(scale('X', 'R', 0, 4095, 100, 0))), [
    st('X=0', 'R=100'), st('X=1000', 'R=76'), st('X=4095', 'R=0'),
]);
add('word_scale_clamps_source', 'SCALE limits its source to the input range', wprog('A', '', '', 'MW:S MW:R',
    S(no('A'), mov(5000, 'S')), S(scale('S', 'R', 0, 4095, 0, 100))), [
    st('A=1', 'S=5000 R=100'),
]);
add('word_scale_empty_range', 'SCALE with an empty input range stops the power', wprog('', 'OK', '', 'IW:X MW:R',
    S(scale('X', 'R', 5, 5, 0, 10), coil('OK'))), [
    st('X=7', 'R=0 OK=0'),
]);
add('word_compare_timer_et', 'A comparison reads the elapsed time of a timer', withBlocks(wprog('A', 'Q', '', '',
    S(no('A'), ton('T1')), S(ge('T1.ET', 30), coil('Q'))), [['T1', 'TON', 500]]), [
    st('A=1', 'T1.ET=0 Q=0'), st('', 'T1.ET=10 Q=0'), st('', 'T1.ET=20 Q=0'), st('', 'T1.ET=30 Q=1'),
]);
add('word_compare_counter_cv', 'A comparison reads the count of a counter', withBlocks(wprog('CLK', 'Q', '', '',
    S(p('CLK'), ctu('C1')), S(ge('C1.CV', 2), coil('Q'))), [['C1', 'CTU', 100]]), [
    st('CLK=0', 'C1.CV=0 Q=0'), st('CLK=1', 'C1.CV=1 Q=0'), st('CLK=0', 'C1.CV=1 Q=0'), st('CLK=1', 'C1.CV=2 Q=1'),
]);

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
const delayProgram = withBlocks(prog('START', 'Q', '', S(no('START'), ton('T1')), S(no('T1'), coil('Q'))),
    [['T1', 'TON', 3000]]);
sc('scenario_ton_3s', 'An on-delay of 3 seconds', delayProgram, {events: [{t: 100, set: {START: 1}}], duration: 4000}, [
    at(100, 'Q', 0), at(3090, 'Q', 0), at(3100, 'Q', 1), at(4000, 'Q', 1), at(3090, 'T1.ET', 2990), at(3100, 'T1.ET', 3000),
]);
sc('scenario_ton_interrupted', 'The input drops before the delay ends', delayProgram, {
    events: [{t: 0, set: {START: 1}}, {t: 2000, set: {START: 0}}, {t: 2100, set: {START: 1}}], duration: 6000,
}, [at(2000, 'Q', 0), at(2090, 'T1.ET', 0), at(5090, 'Q', 0), at(5100, 'Q', 1), at(5100, 'T1.ET', 3000)]);
sc('scenario_counter', 'Counting button presses', withBlocks(prog('BTN', 'Q', '',
    S(p('BTN'), ctu('C1')), S(no('C1'), coil('Q'))), [['C1', 'CTU', 2]]), {
    events: [{t: 100, set: {BTN: 1}}, {t: 120, set: {BTN: 0}}, {t: 200, set: {BTN: 1}}, {t: 220, set: {BTN: 0}}],
    duration: 300,
}, [at(90, 'C1.CV', 0), at(100, 'C1.CV', 1), at(190, 'C1.CV', 1), at(200, 'C1.CV', 2), at(200, 'Q', 1), at(300, 'C1.CV', 2)]);

sc('scenario_alarm_hysteresis', 'A level alarm latches above 3000 and clears below 2500', wprog('', 'ALARM', '', 'IW:LEVEL',
    S(gt('LEVEL', 3000), set('ALARM')), S(lt('LEVEL', 2500), reset('ALARM'))), {
    events: [{t: 0, set: {LEVEL: 1000}}, {t: 100, set: {LEVEL: 3100}}, {t: 200, set: {LEVEL: 2800}},
        {t: 300, set: {LEVEL: 2400}}, {t: 400, set: {LEVEL: 3500}}],
    duration: 500,
}, [at(50, 'ALARM', 0), at(100, 'ALARM', 1), at(200, 'ALARM', 1), at(300, 'ALARM', 0), at(400, 'ALARM', 1), at(500, 'LEVEL', 3500)]);

fs.writeFileSync(new URL('./cases.json', import.meta.url), JSON.stringify({cases, scenarios}, null, 1) + '\n');
console.log(cases.length + ' cases, ' + scenarios.length + ' scenarios');
