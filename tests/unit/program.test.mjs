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
 * Node unit tests for the plclab-v1 program model and the built-in presets.
 *
 * @module     filter_plclab/tests/program.test
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {validate, rungText} from '../../amd/src/engine/program-lazy.js';
import {PRESETS} from '../../amd/src/ui/presets-lazy.js';
import {STR} from '../../amd/src/ui/strings-lazy.js';

const tags = [{name: 'A', addr: 'I0.0', type: 'BOOL'}, {name: 'Q', addr: 'Q0.0', type: 'BOOL'}];
const program = (rungs, extra = tags) => ({schema: 'plclab-v1', tags: extra, rungs});

test('every preset is valid and has a title and a group string', () => {
    assert.ok(PRESETS.length >= 3);
    for (const preset of PRESETS) {
        assert.equal(validate(preset.program), null, preset.id);
        assert.ok(STR['preset_' + preset.id], preset.id);
        assert.ok(STR['presetgroup_' + preset.group], preset.group);
    }
});

test('validate accepts a simple rung and an empty program', () => {
    assert.equal(validate(program([{logic: {series: [{no: 'A'}, {coil: 'Q'}]}}])), null);
    assert.equal(validate(program([])), null);
});

test('validate rejects wrong schema, structure and tags', () => {
    assert.equal(validate(null), 'schema');
    assert.equal(validate({schema: 'x'}), 'schema');
    assert.equal(validate({schema: 'plclab-v1'}), 'structure');
    assert.match(validate(program([], [{name: '1x', addr: 'I0.0', type: 'BOOL'}])), /tag name/);
    assert.match(validate(program([], [tags[0], tags[0]])), /duplicate tag/);
    assert.match(validate(program([], [tags[0], {name: 'B', addr: 'I0.0', type: 'BOOL'}])), /duplicate address/);
    assert.match(validate(program([], [{name: 'B', addr: 'X9', type: 'BOOL'}])), /tag B/);
});

test('validate rejects bad rungs', () => {
    assert.match(validate(program([{logic: {series: [{no: 'ZZZ'}]}}])), /unknown tag ZZZ/);
    assert.match(validate(program([{logic: {series: [{foo: 'A'}]}}])), /unknown instruction foo/);
    assert.match(validate(program([{logic: {parallel: []}}])), /parallel/);
    assert.match(validate(program([{logic: {series: [{series: []}]}}])), /series/);
    assert.equal(validate(program([{logic: {series: []}}])), null);
    assert.match(validate(program([{logic: {no: 'A', nc: 'A'}}])), /node/);
    assert.match(validate(program([{}])), /rung 1/);
});

test('rungText draws the power rails, contacts, branches and coils', () => {
    const rung = {logic: {series: [{parallel: [{no: 'A'}, {no: 'Q'}]}, {nc: 'A'}, {coil: 'Q'}]}};
    assert.equal(rungText(rung), '|--{[ A ] | [ Q ]}--[/ A ]--( Q )--|');
    assert.equal(rungText({logic: {series: [{no: 'A'}, {set: 'Q'}]}}), '|--[ A ]--(S Q )--|');
    assert.equal(rungText({logic: {series: [{no: 'A'}, {reset: 'Q'}]}}), '|--[ A ]--(R Q )--|');
});

test('validate checks function blocks like the PHP twin', () => {
    const blocks = [{name: 'T1', type: 'TON', pt: 3000}, {name: 'C1', type: 'CTU', pt: 2}];
    const rungs = [{logic: {series: [{no: 'A'}, {ton: 'T1'}]}}, {logic: {series: [{no: 'T1'}, {coil: 'Q'}]}},
        {logic: {series: [{p: 'A'}, {ctu: 'C1'}]}}];
    const make = (extra = {}, list = rungs) => ({...program(list), blocks, ...extra});
    assert.equal(validate(make()), null);
    assert.equal(validate(make({blocks: [{name: 'T1', type: 'TON', pt: -1}]})), 'block preset T1');
    assert.equal(validate(make({blocks: [{name: 'A', type: 'TON', pt: 1}]})), 'duplicate tag A');
    assert.equal(validate(make({blocks: [{name: 'T1', type: 'XYZ', pt: 1}]})), 'block T1');
    assert.equal(validate(make({blocks: [{name: 'B1', type: 'BLINK', pt: 0, pt2: 10}]})), 'block preset B1');
    assert.equal(validate(make({blocks: [{name: 'B1', type: 'TONOFF', pt: 10}]})), 'block preset B1');
    assert.equal(validate(make({}, [{logic: {series: [{no: 'A'}, {tof: 'T1'}]}}])), 'rung 1: wrong block T1');
    assert.equal(validate(make({}, [{logic: {series: [{no: 'A'}, {ton: 'NOPE'}]}}])), 'rung 1: unknown block NOPE');
    assert.equal(validate(make({}, [...rungs, {logic: {series: [{no: 'A'}, {ton: 'T1'}]}}])), 'rung 4: block used twice T1');
    assert.equal(validate(make({}, [{logic: {series: [{no: 'A'}, {coil: 'T1'}]}}])), 'rung 1: unknown tag T1');
    assert.equal(validate(make({}, [{logic: {series: [{no: 'A'}, {ctd: 'C1'}]}}])), 'rung 1: wrong block C1');
    assert.equal(validate(make({blocks: [{name: 'C1', type: 'CTUD', pt: 2}]}, [{logic: {series: [{no: 'A'}, {ctd: 'C1'}]}}])), null);
    assert.equal(validate(make({}, [{logic: {series: [{no: 'A'}, {ctu: 'C1'}, {ctu: 'C1'}]}}])), 'rung 1: block used twice C1');
    assert.equal(rungText(rungs[0]), '|--[ A ]--[TON T1]--|');
});
