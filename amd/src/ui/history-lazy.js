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
 * Undo and redo for the editor: a stack of program snapshots.
 *
 * @module     filter_plclab/ui/history-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

const LIMIT = 100;

export class History {
    constructor() {
        this.past = [];
        this.future = [];
    }

    /**
     * Remember a program before it is changed.
     *
     * @param {object} program the program before the change
     */
    push(program) {
        this.past.push(program);
        if (this.past.length > LIMIT) {
            this.past.shift();
        }
        this.future = [];
    }

    /**
     * Go one step back.
     *
     * @param {object} current the program now
     * @returns {(object|null)} the earlier program, or null
     */
    undo(current) {
        if (this.past.length === 0) {
            return null;
        }
        this.future.push(current);
        return this.past.pop();
    }

    /**
     * Go one step forward.
     *
     * @param {object} current the program now
     * @returns {(object|null)} the later program, or null
     */
    redo(current) {
        if (this.future.length === 0) {
            return null;
        }
        this.past.push(current);
        return this.future.pop();
    }

    /**
     * Forget everything (a new program was loaded).
     */
    clear() {
        this.past = [];
        this.future = [];
    }

    /**
     * Whether undo and redo are possible.
     *
     * @returns {{undo: boolean, redo: boolean}}
     */
    can() {
        return {undo: this.past.length > 0, redo: this.future.length > 0};
    }
}
