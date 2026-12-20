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
 * Every string the JavaScript and the templates use exists in lang/en, sr_lt and sr_cr, and the three files have
 * the same keys.
 *
 * @module     filter_plclab/tests/strings.test
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {STR} from '../../amd/src/ui/strings-lazy.js';
import {KINDS} from '../../amd/src/engine/edit-lazy.js';

const root = new URL('../../', import.meta.url);
const keys = (lang) => {
    const text = fs.readFileSync(new URL(`lang/${lang}/filter_plclab.php`, root), 'utf8');
    return [...text.matchAll(/\$string\['([^']+)'\]/g)].map((m) => m[1]);
};
const en = keys('en');

test('the three language files have the same keys, sorted', () => {
    assert.deepEqual(keys('sr_lt'), en);
    assert.deepEqual(keys('sr_cr'), en);
    assert.deepEqual([...en].sort(), en);
});

test('every JavaScript string has a language string', () => {
    for (const key of Object.keys(STR)) {
        assert.ok(en.includes(key), 'missing in lang/en: ' + key);
    }
});

test('every {{#str}} of the templates has a language string', () => {
    for (const name of fs.readdirSync(new URL('templates/', root))) {
        const text = fs.readFileSync(new URL('templates/' + name, root), 'utf8');
        for (const m of text.matchAll(/\{\{#str\}\}\s*([A-Za-z0-9_:]+),\s*filter_plclab/g)) {
            assert.ok(en.includes(m[1]), name + ': ' + m[1]);
        }
    }
});

test('strings built from names exist: instruction names, power states, areas', () => {
    for (const kind of KINDS) {
        assert.ok(en.includes('instr_' + kind), kind);
    }
    for (const key of ['power_on', 'power_off', 'area_I', 'area_Q', 'area_M', 'status_running', 'status_stopped']) {
        assert.ok(en.includes(key), key);
    }
});

test('Serbian texts are ekavian', () => {
    for (const lang of ['sr_lt', 'sr_cr']) {
        const text = fs.readFileSync(new URL(`lang/${lang}/filter_plclab.php`, root), 'utf8');
        assert.equal(/(?:vrijed|rješ|poslije|mijenj|cijel)/i.test(text), false, lang);
    }
});
