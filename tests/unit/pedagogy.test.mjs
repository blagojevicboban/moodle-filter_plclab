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
 * Tests for Phase G: sandbox force, static diagnostics, find-the-bug presets, reference comparison and classlive.
 *
 * @module     filter_plclab/tests/pedagogy.test
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {validate} from '../../amd/src/engine/program-lazy.js';
import {compile, createState, scan, snapshot} from '../../amd/src/engine/scan-lazy.js';
import {runScenario} from '../../amd/src/engine/scenario-lazy.js';
import {diagnose, compareRuns} from '../../amd/src/engine/diagnostics-lazy.js';
import {nextDelay, workKey, timeText, createLiveSession} from '../../amd/src/classlive-lazy.js';
import {findPreset} from '../../amd/src/ui/presets-lazy.js';

test('sandbox force overrides Q and M tags while ignoring I tags', () => {
    const program = findPreset('p01_start_stop').program;
    const compiled = compile(program);
    const state = createState(compiled);
    scan(compiled, state, {START: 0, STOP: 0}, {MOTOR: 1, START: 1});
    const snap = snapshot(compiled, state);
    assert.equal(snap.MOTOR, 1);
    assert.equal(snap.START, 0);
});

test('diagnose catches bugs in presets p35..p38 and is clean on p01', () => {
    assert.deepEqual(diagnose(findPreset('p01_start_stop').program), []);
    assert.ok(diagnose(findPreset('p35_bug_missing_reset').program).some((f) => f.code === 'set_without_reset'));
    assert.ok(diagnose(findPreset('p37_bug_double_coil').program).some((f) => f.code === 'double_coil'));
    assert.ok(diagnose(findPreset('p38_bug_unreachable').program).some((f) => f.code === 'unreachable_rung'));
    for (const id of ['p35_bug_missing_reset', 'p36_bug_no_instead_nc', 'p37_bug_double_coil', 'p38_bug_unreachable']) {
        assert.equal(validate(findPreset(id).program), null, id);
    }
});

test('compareRuns matches identical programs and locates the first divergence on a buggy one', () => {
    const ref = findPreset('p01_start_stop').program;
    const bug = findPreset('p36_bug_no_instead_nc').program;
    const scenario = {events: [{t: 0, set: {START: 1, STOP: 0}}, {t: 20, set: {START: 0}}], duration: 50};
    const rRef = runScenario(ref, scenario);
    const rBug = runScenario(bug, scenario);
    assert.equal(compareRuns(rRef, rRef, ['MOTOR']).match, true);
    const diff = compareRuns(rBug, rRef, ['MOTOR']);
    assert.equal(diff.match, false);
    assert.deepEqual(diff.firstDiff, {t: 0, tag: 'MOTOR', expected: 1, actual: 0});
});

test('classlive helpers: nextDelay, workKey, timeText and createLiveSession', () => {
    assert.equal(nextDelay(0, false), 5000);
    assert.equal(nextDelay(0, true), 1500);
    assert.equal(nextDelay(1, true), 5000);
    assert.equal(nextDelay(2, true), 10000);
    assert.equal(nextDelay(5, true), 30000);
    assert.equal(workKey('abc'), workKey('abc'));
    assert.notEqual(workKey('abc'), workKey('abd'));
    assert.match(timeText(1000, 2000), /^\d\d:\d\d$/);
    assert.match(timeText(1000, 200000), /^\d+\.\d+\.$/);

    let state = '{"a":1}';
    const statuses = [];
    const session = createLiveSession('testkey', {
        getState: () => state,
        setState: (s) => {
            state = s;
        },
        onStatus: (st) => statuses.push(st),
    });
    session.startBroadcast();
    session.stopBroadcast();
    session.follow();
    session.stopFollow();
    session.close();
    assert.deepEqual(statuses, ['broadcasting', 'idle', 'following', 'idle']);
});
