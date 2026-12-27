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
 * Validation and editing of the word instructions (phase C).
 *
 * @module     filter_plclab/tests/words.test
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {validate, nodeText} from '../../amd/src/engine/program-lazy.js';
import * as Edit from '../../amd/src/engine/edit-lazy.js';

const base = () => ({
    schema: 'plclab-v1',
    tags: [
        {name: 'A', addr: 'I0.0', type: 'BOOL'}, {name: 'Q', addr: 'Q0.0', type: 'BOOL'},
        {name: 'X', addr: 'IW0', type: 'INT'}, {name: 'R', addr: 'MW0', type: 'INT'},
    ],
    blocks: [{name: 'T1', type: 'TON', pt: 1000}, {name: 'C1', type: 'CTU', pt: 3}],
    rungs: [],
});
const withRung = (node) => ({...base(), rungs: [{logic: {series: [node]}}]});

test('word instructions with good operands are valid', () => {
    assert.equal(validate(withRung({add: ['X', 5, 'R']})), null);
    assert.equal(validate(withRung({gt: ['T1.ET', 500]})), null);
    assert.equal(validate(withRung({ge: ['C1.CV', 'R']})), null);
    assert.equal(validate(withRung({scale: ['X', 'R', 0, 4095, 0, 100]})), null);
    assert.equal(validate(withRung({mov: [-7, 'R']})), null);
});

test('bad operands are refused with a short reason', () => {
    assert.equal(validate(withRung({add: ['X', 5]})), 'rung 1: operands add');
    assert.equal(validate(withRung({add: ['X', 5, 'X']})), 'rung 1: cannot write X');
    assert.equal(validate(withRung({add: ['X', 5, 7]})), 'rung 1: operand dest');
    assert.equal(validate(withRung({add: ['A', 5, 'R']})), 'rung 1: unknown operand A');
    assert.equal(validate(withRung({add: ['NOPE', 5, 'R']})), 'rung 1: unknown operand NOPE');
    assert.equal(validate(withRung({gt: ['C1.ET', 5]})), 'rung 1: unknown operand C1.ET');
    assert.equal(validate(withRung({gt: ['X', 3600001]})), 'rung 1: operand b');
    assert.equal(validate(withRung({gt: ['X', 1.5]})), 'rung 1: operand b');
    assert.equal(validate(withRung({add: 'R'})), 'rung 1: operands add');
});

test('bit instructions refuse word tags and tags need a matching address', () => {
    assert.equal(validate(withRung({no: 'X'})), 'rung 1: not a bit tag X');
    assert.equal(validate(withRung({coil: 'R'})), 'rung 1: not a bit tag R');
    const wrong = base();
    wrong.tags.push({name: 'Z', addr: 'MW1.0', type: 'INT'});
    assert.equal(validate(wrong), 'tag Z');
    const wrong2 = base();
    wrong2.tags.push({name: 'Z', addr: 'M0.0', type: 'INT'});
    assert.equal(validate(wrong2), 'tag Z');
});

test('nodeText shows the operands', () => {
    assert.equal(nodeText({add: ['X', 5, 'R']}), '[ADD X, 5, R]');
});

test('word tags get word addresses and block operands count as use of the block', () => {
    const program = base();
    const next = Edit.addTag(program, 'W9', 'QW');
    assert.deepEqual(next.tags[next.tags.length - 1], {name: 'W9', addr: 'QW0', type: 'INT'});
    assert.equal(Edit.nextAddress(program, 'IW'), 'IW1');
    assert.equal(Edit.nextAddress(program, 'MW'), 'MW1');
    const used = Edit.usedTags(withRung({gt: ['T1.ET', 'R']}));
    assert.ok(used.has('T1') && used.has('R'));
    assert.equal(Edit.removeBlock(withRung({gt: ['T1.ET', 5]}), 'T1'), null);
});

test('a new word instruction gets operands, and a marker word when there is none', () => {
    const made = Edit.defaultOperands(base(), 'add');
    assert.equal(made.program.tags.length, 4);
    assert.deepEqual(made.operands, ['X', 1, 'R']);
    const bare = {schema: 'plclab-v1', tags: [{name: 'A', addr: 'I0.0', type: 'BOOL'}], rungs: []};
    const created = Edit.defaultOperands(bare, 'scale');
    assert.deepEqual(created.program.tags[1], {name: 'W1', addr: 'MW0', type: 'INT'});
    assert.deepEqual(created.operands, ['W1', 'W1', 0, 4095, 0, 100]);
    const leaf = Edit.makeLeaf('scale', created.operands);
    assert.equal(validate({...created.program, rungs: [{logic: {series: [leaf]}}]}), null);
});

test('setOperand changes one operand and refuses a bad one', () => {
    const program = withRung({gt: ['X', 5]});
    const prepared = Edit.prepare(program);
    const next = Edit.setOperand(prepared, 0, [0], 1, 100);
    assert.deepEqual(next.rungs[0].logic.series[0], {gt: ['X', 100]});
    assert.deepEqual(prepared.rungs[0].logic.series[0], {gt: ['X', 5]});
    assert.equal(Edit.setOperand(prepared, 0, [0], 1, 'NOPE'), null);
    assert.equal(Edit.setOperand(withRung({no: 'A'}), 0, [0], 0, 'X'), null);
});
