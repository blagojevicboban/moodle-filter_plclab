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
 * Unit tests for the pure editing operations.
 *
 * @module     filter_plclab/tests/edit.test
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {validate, rungText} from '../../amd/src/engine/program-lazy.js';
import {insertAfter, insertBranch, replaceLeaf, removeLeaf, addRung, removeRung, moveRung, addTag, removeTag, nextAddress,
    leafPaths, usedTags, nodeAt, isLocked, isAllowed, blockFor, drivesBlock, changeBlock, removeBlock} from '../../amd/src/engine/edit-lazy.js';

const base = () => ({
    schema: 'plclab-v1',
    tags: [{name: 'A', addr: 'I0.0', type: 'BOOL'}, {name: 'B', addr: 'I0.1', type: 'BOOL'}, {name: 'Q', addr: 'Q0.0', type: 'BOOL'}],
    rungs: [{logic: {series: []}}],
});
const text = (program, r = 0) => rungText(program.rungs[r]);

test('building a rung one instruction at a time', () => {
    let program = base();
    let res = insertAfter(program, 0, null, {no: 'A'});
    assert.deepEqual(res.path, [0]);
    res = insertAfter(res.program, 0, res.path, {coil: 'Q'});
    assert.deepEqual(res.path, [1]);
    assert.equal(text(res.program), '|--[ A ]--( Q )--|');
    assert.equal(validate(res.program), null);
    program = res.program;
    res = insertAfter(program, 0, [0], {nc: 'B'});
    assert.equal(text(res.program), '|--[ A ]--[/ B ]--( Q )--|');
    assert.deepEqual(res.path, [1]);
});

test('input is not changed and the program stays valid after every edit', () => {
    const program = base();
    const copy = JSON.stringify(program);
    insertAfter(program, 0, null, {no: 'A'});
    assert.equal(JSON.stringify(program), copy);
});

test('a branch is added around a node and extended', () => {
    let res = insertAfter(base(), 0, null, {no: 'A'});
    res = insertAfter(res.program, 0, res.path, {coil: 'Q'});
    res = insertBranch(res.program, 0, [0], {no: 'Q'});
    assert.equal(text(res.program), '|--{[ A ] | [ Q ]}--( Q )--|');
    assert.deepEqual(res.path, [0, 1]);
    res = insertBranch(res.program, 0, [0, 1], {no: 'B'});
    assert.equal(text(res.program), '|--{[ A ] | [ Q ] | [ B ]}--( Q )--|');
    // Series after a node inside a branch makes a series inside the branch.
    res = insertAfter(res.program, 0, [0, 0], {nc: 'B'});
    assert.equal(text(res.program), '|--{[ A ]--[/ B ] | [ Q ] | [ B ]}--( Q )--|');
    assert.equal(validate(res.program), null);
});

test('a branch around the whole rung', () => {
    let res = insertAfter(base(), 0, null, {no: 'A'});
    res = insertAfter(res.program, 0, res.path, {coil: 'Q'});
    res = insertBranch(res.program, 0, null, {no: 'B'});
    assert.equal(text(res.program), '|--{[ A ]--( Q ) | [ B ]}--|');
});

test('replace and remove', () => {
    let res = insertAfter(base(), 0, null, {no: 'A'});
    res = insertAfter(res.program, 0, res.path, {no: 'B'});
    res = insertAfter(res.program, 0, res.path, {coil: 'Q'});
    res = replaceLeaf(res.program, 0, [1], {nc: 'B'});
    assert.equal(text(res.program), '|--[ A ]--[/ B ]--( Q )--|');
    res = removeLeaf(res.program, 0, [1]);
    assert.equal(text(res.program), '|--[ A ]--( Q )--|');
    assert.deepEqual(res.path, [0]);
    res = removeLeaf(res.program, 0, [0]);
    assert.deepEqual(res.path, [0]);
    res = removeLeaf(res.program, 0, [0]);
    assert.equal(res.path, null);
    assert.equal(validate(res.program), null);
    assert.deepEqual(res.program.rungs[0].logic, {series: []});
});

test('removing from a branch collapses it', () => {
    let res = insertAfter(base(), 0, null, {no: 'A'});
    res = insertBranch(res.program, 0, [0], {no: 'B'});
    res = removeLeaf(res.program, 0, [0, 1]);
    assert.equal(text(res.program), '|--[ A ]--|');
    res = insertBranch(res.program, 0, [0], {no: 'B'});
    res = removeLeaf(res.program, 0, [0, 0]);
    assert.equal(text(res.program), '|--[ B ]--|');
});

test('rungs are added, removed and moved', () => {
    let program = addRung(base(), 5);
    assert.equal(program.rungs.length, 2);
    program = insertAfter(program, 1, null, {no: 'A'}).program;
    assert.equal(text(moveRung(program, 1, -1), 0), '|--[ A ]--|');
    assert.equal(moveRung(program, 0, -1), program);
    assert.equal(removeRung(program, 0).rungs.length, 1);
    assert.equal(addRung(program, 0).rungs.length, 3);
});

test('tags: next address, add, remove', () => {
    const program = base();
    assert.equal(nextAddress(program, 'I'), 'I0.2');
    assert.equal(nextAddress(program, 'M'), 'M0.0');
    const next = addTag(program, 'C', 'I');
    assert.equal(next.tags[3].addr, 'I0.2');
    assert.equal(addTag(program, 'A', 'I'), null);
    assert.equal(addTag(program, '1x', 'I'), null);
    assert.equal(addTag(program, 'Z', 'X'), null);
    const used = insertAfter(program, 0, null, {no: 'A'}).program;
    assert.deepEqual([...usedTags(used)], ['A']);
    assert.equal(removeTag(used, 'A'), null);
    assert.equal(removeTag(used, 'B').tags.length, 2);
    const full = {...program, tags: []};
    for (let i = 0; i < 512; i++) {
        full.tags.push({name: 'T' + i, addr: 'M' + Math.floor(i / 8) + '.' + (i % 8), type: 'BOOL'});
    }
    assert.equal(nextAddress(full, 'M'), null);
    assert.equal(addTag(full, 'X', 'M'), null);
});

test('leaf paths are in reading order; nodeAt finds them', () => {
    let res = insertAfter(base(), 0, null, {no: 'A'});
    res = insertBranch(res.program, 0, [0], {no: 'B'});
    res = insertAfter(res.program, 0, [0, 1], {coil: 'Q'});
    assert.deepEqual(leafPaths(res.program.rungs[0].logic), [[0, 0], [0, 1, 0], [0, 1, 1]]);
    assert.deepEqual(nodeAt(res.program.rungs[0].logic, [0, 1, 1]), {coil: 'Q'});
    assert.equal(nodeAt(res.program.rungs[0].logic, [4]), null);
});

test('constraints', () => {
    const program = {...base(), constraints: {allowed: ['no', 'coil'], locked: [1]}};
    assert.equal(isAllowed(program, 'no'), true);
    assert.equal(isAllowed(program, 'set'), false);
    assert.equal(isAllowed(base(), 'set'), true);
    assert.equal(isLocked(program, 1), true);
    assert.equal(isLocked(program, 0), false);
});

test('function blocks: choose, create, change and remove', () => {
    let program = base();
    let chosen = blockFor(program, 'ton', 'A');
    assert.equal(chosen.name, 'T1');
    assert.deepEqual(chosen.program.blocks, [{name: 'T1', type: 'TON', pt: 1000}]);
    let res = insertAfter(chosen.program, 0, null, {ton: 'T1'});
    program = res.program;
    assert.equal(validate(program), null);
    assert.equal(drivesBlock(program, 'ton', 'T1'), true);
    assert.equal(drivesBlock(program, 'tof', 'T1'), true, 'one timer instruction per block');
    // A second timer gets a new block, a contact on the block is allowed.
    chosen = blockFor(program, 'ton', 'T1');
    assert.equal(chosen.name, 'T2');
    res = insertAfter(chosen.program, 0, [0], {no: 'T2'});
    assert.equal(validate(res.program), null);
    // A counter used by ctu gets a ctd on the same block once it is a CTUD.
    let counter = blockFor(program, 'ctu', '');
    assert.equal(counter.name, 'C1');
    program = insertAfter(counter.program, 0, null, {ctu: 'C1'}).program;
    assert.equal(blockFor(program, 'ctd', 'C1').name, 'C2');
    assert.equal(changeBlock(program, 'C1', {type: 'TON'}), null, 'a counter cannot become a timer in use');
    const updown = changeBlock(program, 'C1', {type: 'CTUD', pt: 7});
    assert.deepEqual(updown.blocks[1], {name: 'C1', type: 'CTUD', pt: 7});
    assert.equal(blockFor(updown, 'ctd', 'C1').name, 'C1');
    assert.equal(changeBlock(program, 'T1', {pt: 99}).blocks[0].pt, 99);
    assert.equal(changeBlock(program, 'T1', {pt: -5}), null);
    assert.equal(changeBlock(program, 'NOPE', {pt: 5}), null);
    const retyped = changeBlock(program, 'T1', {type: 'TONOFF'});
    assert.equal(retyped, null, 'the ton instruction needs a TON block');
    assert.equal(removeBlock(program, 'T1'), null, 'a used block cannot be removed');
    assert.equal(removeBlock(blockFor(base(), 'tp', '').program, 'T1').blocks.length, 0);
});
