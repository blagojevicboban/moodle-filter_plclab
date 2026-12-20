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
 * Classroom live broadcast and follow-the-teacher helpers for PLCLab (phase G).
 *
 * Mirrors the LogicLab / ElectroLab classlive.js contract (workKey, nextDelay, timeText) and provides a
 * same-origin BroadcastChannel live session adapter so a teacher can broadcast the active ladder program and
 * students can follow, take a copy, or stop following.
 *
 * @module     filter_plclab/classlive-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

/** Milliseconds between student polls and exponential backoff after failures. */
export const POLL = 5000;
export const FOLLOW_POLL = 1500;
export const BACKOFF = [5000, 10000, 30000];

/** Milliseconds between teacher broadcasts while the program changes. */
export const SEND = 1000;
export const MIN_GAP = 250;

/** Milliseconds before saving a student copy and seconds between class view refreshes. */
export const SAVE_DELAY = 2000;
export const REFRESH_SECONDS = 10;

/**
 * Delay (ms) before the next student poll after a sequence of failures.
 *
 * @param {number} failures consecutive failure count
 * @param {boolean} following whether currently following a broadcast
 * @returns {number}
 */
export const nextDelay = (failures, following) => {
    if (failures > 0) {
        return BACKOFF[Math.min(failures, BACKOFF.length) - 1];
    }
    return following ? FOLLOW_POLL : POLL;
};

/**
 * Deterministic exercise key derived from its starting state (shared by teacher and students).
 *
 * @param {string} text serialized starting program
 * @returns {string}
 */
export const workKey = (text) => {
    let h = 7;
    for (let i = 0; i < text.length; i++) {
        h = (h * 31 + text.charCodeAt(i)) % 4294967296;
    }
    return `p${h.toString(16)}`;
};

/**
 * Format a Unix timestamp for the class view (HH:MM within 24 h, otherwise D.M.).
 *
 * @param {number} seconds Unix timestamp in seconds
 * @param {number} [now] current Unix timestamp in seconds
 * @returns {string}
 */
export const timeText = (seconds, now = Date.now() / 1000) => {
    const d = new Date(seconds * 1000);
    const two = (n) => String(n).padStart(2, '0');
    return now - seconds < 86400 ? `${two(d.getHours())}:${two(d.getMinutes())}` : `${d.getDate()}.${d.getMonth() + 1}.`;
};

/**
 * Create a lightweight live broadcast controller over BroadcastChannel (when available in the browser).
 *
 * @param {string} key exercise key from workKey()
 * @param {{getState: Function, setState: Function, onStatus?: Function}} adapter workspace adapter
 * @returns {{startBroadcast: Function, stopBroadcast: Function, follow: Function, takeCopy: Function,
 *            stopFollow: Function, push: Function, close: Function}}
 */
export function createLiveSession(key, adapter) {
    const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('plclab-live-' + key) : null;
    let broadcasting = false;
    let following = false;
    let savedOwn = null;
    let lastSent = 0;

    const notify = (state) => {
        if (adapter.onStatus) {
            adapter.onStatus(state);
        }
    };

    if (channel) {
        channel.onmessage = (ev) => {
            const msg = ev.data || {};
            if (following && msg.type === 'state' && typeof msg.json === 'string') {
                adapter.setState(msg.json);
            } else if (following && msg.type === 'ended') {
                following = false;
                if (savedOwn !== null) {
                    adapter.setState(savedOwn);
                    savedOwn = null;
                }
                notify('ended');
            }
        };
    }

    return {
        startBroadcast() {
            broadcasting = true;
            this.push(true);
            notify('broadcasting');
        },
        stopBroadcast() {
            broadcasting = false;
            if (channel) {
                channel.postMessage({type: 'ended'});
            }
            notify('idle');
        },
        follow() {
            if (!following) {
                savedOwn = adapter.getState();
                following = true;
                notify('following');
            }
        },
        takeCopy() {
            following = false;
            savedOwn = null;
            notify('idle');
        },
        stopFollow() {
            following = false;
            if (savedOwn !== null) {
                adapter.setState(savedOwn);
                savedOwn = null;
            }
            notify('idle');
        },
        push(force = false) {
            if (!broadcasting || !channel) {
                return;
            }
            const now = Date.now();
            if (!force && now - lastSent < MIN_GAP) {
                return;
            }
            lastSent = now;
            channel.postMessage({type: 'state', json: adapter.getState()});
        },
        close() {
            if (broadcasting) {
                this.stopBroadcast();
            }
            if (channel) {
                channel.close();
            }
        },
    };
}
