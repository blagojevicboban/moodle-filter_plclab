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
 * Fixed-point integer process models for PLCLab scenes (phase D).
 *
 * Every model exposes a stable interface: createProcess({type, params}) -> {type, params, state, sensors(),
 * step(inputs, dtMs), reset()}. All arithmetic is integer-only (no float), matching qtype_plclab/classes/local/process.php.
 *
 * @module     filter_plclab/engine/process/models-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

const ANALOG_MAX = 4095;

/**
 * Integer division truncated toward zero (matches PHP intdiv).
 *
 * @param {number} a dividend
 * @param {number} b divisor (non-zero)
 * @returns {number}
 */
const idiv = (a, b) => (a - (a % b)) / b + 0;

/**
 * Clamp an integer to [lo, hi].
 *
 * @param {number} v value
 * @param {number} lo lower bound
 * @param {number} hi upper bound
 * @returns {number}
 */
const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);

/**
 * Rate integration in fixed point: trunc(rate * dtMs / 1000).
 *
 * @param {number} rate units per second
 * @param {number} dtMs step duration in milliseconds
 * @returns {number}
 */
const delta = (rate, dtMs) => idiv(rate * dtMs, 1000);

/**
 * Default integer parameters for each process type.
 */
export const DEFAULTS = {
    tank: {level0: 1500, lowAt: 2000, highAt: 8000, fillRate: 1500, drainRate: 1000, leakRate: 0},
    parking: {capacity: 5, cars0: 0, gateSpeed: 2000, pulseMs: 300},
    traffic: {},
    packing: {boxSize: 5, beltSpeed: 1000, pushSpeed: 2500},
    garage: {pos0: 0, doorSpeed: 500},
    heater: {temp0: 2000, ambient: 2000, heatRate: 800, coolRate: 300, fanRate: 600, alarmAt: 8500},
    conveyor: {speed1: 1000, speed2: 1000, autoFeed: 1},
};

/** Known process types. */
export const PROCESS_TYPES = Object.keys(DEFAULTS);

/**
 * Merge user parameters with defaults for a process type.
 *
 * @param {string} type process type
 * @param {object} [params] parameter overrides
 * @returns {object}
 */
export function resolveParams(type, params = {}) {
    return {...DEFAULTS[type], ...(params || {})};
}

/**
 * Validate an optional program.process specification.
 *
 * @param {*} spec process specification
 * @returns {(string|null)} null when valid, otherwise a short English problem description
 */
export function validateProcess(spec) {
    if (spec === undefined || spec === null) {
        return null;
    }
    if (typeof spec !== 'object' || Array.isArray(spec) ||
            !Object.prototype.hasOwnProperty.call(DEFAULTS, spec.type)) {
        return 'process type';
    }
    if (spec.params !== undefined) {
        if (!spec.params || typeof spec.params !== 'object' || Array.isArray(spec.params)) {
            return 'process params';
        }
        const allowed = DEFAULTS[spec.type];
        for (const [key, val] of Object.entries(spec.params)) {
            if (!Object.prototype.hasOwnProperty.call(allowed, key) || !Number.isInteger(val) || val < 0 || val > 100000) {
                return 'process param ' + key;
            }
        }
    }
    return null;
}

/**
 * Tank model: filling pump, drain valve / manual drain, level sensors LOW and HIGH, analogue LEVEL.
 */
const TANK = {
    init: (p) => ({level: clamp(p.level0, 0, 10000), overflow: 0, pumpOn: 0, valveOn: 0, drainOn: 0}),
    sensors: (s, p) => ({
        LOW: s.level >= p.lowAt ? 1 : 0,
        HIGH: s.level >= p.highAt ? 1 : 0,
        LEVEL: idiv(s.level * ANALOG_MAX, 10000),
    }),
    step: (s, p, inp, dtMs) => {
        s.pumpOn = inp.PUMP ? 1 : 0;
        s.valveOn = inp.VALVE ? 1 : 0;
        s.drainOn = inp.DRAIN ? 1 : 0;
        const inflow = s.pumpOn ? delta(p.fillRate, dtMs) : 0;
        const outflow = (s.valveOn || s.drainOn ? delta(p.drainRate, dtMs) : 0) + delta(p.leakRate, dtMs);
        let next = s.level + inflow - outflow;
        if (next > 10000) {
            s.overflow = 1;
            next = 10000;
        } else {
            s.overflow = 0;
        }
        s.level = next < 0 ? 0 : next;
    },
};

/**
 * Car park model: entry/exit sensors, barrier gate, car counter, full/free lamps.
 */
const PARKING = {
    init: (p) => ({
        cars: clamp(p.cars0, 0, p.capacity), gatePos: 0, entryPulse: 0, exitPulse: 0,
        prevIn: 0, prevOut: 0, collision: 0, gateCmd: 0, fullLamp: 0, freeLamp: 0,
    }),
    sensors: (s) => ({
        SENS_IN: s.entryPulse > 0 ? 1 : 0,
        SENS_OUT: s.exitPulse > 0 ? 1 : 0,
        GATE_OPEN: s.gatePos >= 1000 ? 1 : 0,
        GATE_CLOSED: s.gatePos <= 0 ? 1 : 0,
    }),
    step: (s, p, inp, dtMs) => {
        s.gateCmd = inp.GATE ? 1 : 0;
        s.fullLamp = inp.FULL ? 1 : 0;
        s.freeLamp = inp.FREE ? 1 : 0;
        const move = delta(p.gateSpeed, dtMs);
        s.gatePos = clamp(s.gatePos + (s.gateCmd ? move : -move), 0, 1000);
        s.entryPulse = Math.max(0, s.entryPulse - dtMs);
        s.exitPulse = Math.max(0, s.exitPulse - dtMs);
        const carIn = inp.CAR_IN ? 1 : 0;
        const carOut = inp.CAR_OUT ? 1 : 0;
        s.collision = 0;
        if (carIn && !s.prevIn) {
            s.entryPulse = p.pulseMs;
            s.cars++;
            if (s.cars > p.capacity) {
                s.collision = 1;
            }
        }
        if (carOut && !s.prevOut) {
            s.exitPulse = p.pulseMs;
            s.cars = Math.max(0, s.cars - 1);
        }
        s.prevIn = carIn;
        s.prevOut = carOut;
    },
};

/**
 * Traffic light + pedestrian crossing model: monitors signal states and safety conflicts.
 */
const TRAFFIC = {
    init: () => ({
        carRed: 0, carYellow: 0, carGreen: 0, pedRed: 0, pedGreen: 0,
        pedRequest: 0, conflict: 0, pedWaitMs: 0, greenMs: 0,
    }),
    sensors: () => ({}),
    step: (s, _p, inp, dtMs) => {
        s.carRed = inp.CAR_R ? 1 : 0;
        s.carYellow = inp.CAR_Y ? 1 : 0;
        s.carGreen = inp.CAR_G ? 1 : 0;
        s.pedRed = inp.PED_R ? 1 : 0;
        s.pedGreen = inp.PED_G ? 1 : 0;
        if (inp.PED_BTN) {
            s.pedRequest = 1;
        }
        if (s.pedGreen) {
            s.pedRequest = 0;
            s.pedWaitMs = 0;
        } else if (s.pedRequest) {
            s.pedWaitMs += dtMs;
        }
        s.greenMs = s.carGreen ? s.greenMs + dtMs : 0;
        s.conflict = (s.carGreen && s.pedGreen) || (s.carRed && s.carGreen) || (s.pedRed && s.pedGreen) ? 1 : 0;
    },
};

/**
 * Box packing line model: conveyor feeds items past a drop sensor into a box; pusher ejects full boxes.
 */
const PACKING = {
    init: () => ({itemPos: 0, sensorPulse: 0, inBox: 0, boxesDone: 0, pusherPos: 0, beltOn: 0, pusherOn: 0, jam: 0}),
    sensors: (s) => ({
        ITEM_SENS: s.sensorPulse > 0 ? 1 : 0,
        PUSH_EXT: s.pusherPos >= 1000 ? 1 : 0,
        PUSH_RET: s.pusherPos <= 0 ? 1 : 0,
    }),
    step: (s, p, inp, dtMs) => {
        s.beltOn = inp.BELT ? 1 : 0;
        s.pusherOn = inp.PUSHER ? 1 : 0;
        s.sensorPulse = Math.max(0, s.sensorPulse - dtMs);
        if (s.beltOn) {
            s.itemPos += delta(p.beltSpeed, dtMs);
            if (s.itemPos >= 1000) {
                s.itemPos -= 1000;
                s.inBox++;
                s.sensorPulse = 150;
            }
        }
        const pushStep = delta(p.pushSpeed, dtMs);
        s.pusherPos = clamp(s.pusherPos + (s.pusherOn ? pushStep : -pushStep), 0, 1000);
        if (s.pusherPos >= 1000 && s.inBox > 0) {
            s.boxesDone++;
            s.inBox = 0;
        }
        s.jam = s.inBox > p.boxSize ? 1 : 0;
    },
};

/**
 * Garage door model: two-direction motor, top/bottom limit switches, photocell obstacle safety.
 */
const GARAGE = {
    init: (p) => ({
        pos: clamp(p.pos0, 0, 1000), motorOpen: 0, motorClose: 0, lampOn: 0,
        obstacle: 0, interlockFault: 0, hitObstacle: 0, fault: 0,
    }),
    sensors: (s) => ({
        LS_OPEN: s.pos >= 1000 ? 1 : 0,
        LS_CLOSED: s.pos <= 0 ? 1 : 0,
    }),
    step: (s, p, inp, dtMs) => {
        s.motorOpen = inp.OPEN_M ? 1 : 0;
        s.motorClose = inp.CLOSE_M ? 1 : 0;
        s.lampOn = inp.LAMP ? 1 : 0;
        s.obstacle = inp.PHOTO ? 1 : 0;
        s.interlockFault = s.motorOpen && s.motorClose ? 1 : 0;
        s.hitObstacle = s.motorClose && !s.motorOpen && s.obstacle && s.pos > 0 ? 1 : 0;
        s.fault = s.interlockFault || s.hitObstacle ? 1 : 0;
        if (!s.interlockFault) {
            const move = delta(p.doorSpeed, dtMs);
            if (s.motorOpen) {
                s.pos = clamp(s.pos + move, 0, 1000);
            } else if (s.motorClose) {
                s.pos = clamp(s.pos - move, 0, 1000);
            }
        }
    },
};

/**
 * Chamber heater model: temperature in hundredths of deg C (0..10000 = 0..100.00 C), analogue TEMP (0..4095).
 */
const HEATER = {
    init: (p) => ({
        temp: clamp(p.temp0, 0, 10000), heaterOn: 0, coolerOn: 0, alarmOn: 0, doorOpen: 0,
        overtemp: p.temp0 >= p.alarmAt ? 1 : 0,
    }),
    sensors: (s) => ({
        TEMP: idiv(s.temp * ANALOG_MAX, 10000),
    }),
    step: (s, p, inp, dtMs) => {
        s.heaterOn = inp.HEATER ? 1 : 0;
        s.coolerOn = inp.FAN ? 1 : 0;
        s.alarmOn = inp.ALARM ? 1 : 0;
        s.doorOpen = inp.DOOR_OPEN ? 1 : 0;
        const heat = s.heaterOn ? delta(p.heatRate, dtMs) : 0;
        let cool = 0;
        if (s.temp > p.ambient) {
            const passive = p.coolRate * (s.doorOpen ? 2 : 1);
            const active = s.coolerOn ? p.fanRate : 0;
            cool = Math.min(s.temp - p.ambient, delta(passive + active, dtMs));
        }
        s.temp = clamp(s.temp + heat - cool, 0, 10000);
        s.overtemp = s.temp >= p.alarmAt ? 1 : 0;
    },
};

/**
 * Two-stage conveyor belt model: sequential belts, transfer sensors S1/S2/S3, emergency stop.
 */
const CONVEYOR = {
    init: () => ({
        pos1: 0, pos2: -1, completed: 0, belt1On: 0, belt2On: 0, estop: 0, dropped: 0, estopViolation: 0,
    }),
    sensors: (s) => ({
        S1: s.pos1 >= 0 && s.pos1 < 200 ? 1 : 0,
        S2: s.pos1 >= 800 || (s.pos2 >= 0 && s.pos2 < 200) ? 1 : 0,
        S3: s.pos2 >= 800 && s.pos2 < 1000 ? 1 : 0,
    }),
    step: (s, p, inp, dtMs) => {
        s.belt1On = inp.BELT1 ? 1 : 0;
        s.belt2On = inp.BELT2 ? 1 : 0;
        s.estop = inp.ESTOP ? 1 : 0;
        s.estopViolation = s.estop && (s.belt1On || s.belt2On) ? 1 : 0;
        s.dropped = 0;
        if (s.belt2On && s.pos2 >= 0) {
            s.pos2 += delta(p.speed2, dtMs);
            if (s.pos2 >= 1000) {
                s.pos2 = -1;
                s.completed++;
            }
        }
        if (s.pos1 < 0 && ((p.autoFeed && s.belt1On) || inp.FEED)) {
            s.pos1 = 0;
        }
        if (s.belt1On && s.pos1 >= 0) {
            s.pos1 += delta(p.speed1, dtMs);
            if (s.pos1 >= 1000) {
                if (s.belt2On && s.pos2 < 0) {
                    s.pos2 = 0;
                } else {
                    s.dropped = 1;
                }
                s.pos1 = -1;
            }
        }
    },
};

const MODELS = {
    tank: TANK,
    parking: PARKING,
    traffic: TRAFFIC,
    packing: PACKING,
    garage: GARAGE,
    heater: HEATER,
    conveyor: CONVEYOR,
};

/**
 * Create a process instance behind the stable step(inputs, dtMs) -> state interface.
 *
 * @param {{type: string, params?: object}} spec process specification
 * @returns {{type: string, params: object, state: object, sensors: Function, step: Function, reset: Function}}
 */
export function createProcess(spec) {
    const model = MODELS[spec.type];
    if (!model) {
        throw new Error('Unknown process type: ' + spec.type);
    }
    const params = resolveParams(spec.type, spec.params);
    let state = model.init(params);
    return {
        type: spec.type,
        params,
        get state() {
            return state;
        },
        sensors() {
            return model.sensors(state, params);
        },
        step(inputs, dtMs) {
            model.step(state, params, inputs || {}, dtMs);
            return {...state};
        },
        reset() {
            state = model.init(params);
            return {...state};
        },
    };
}
