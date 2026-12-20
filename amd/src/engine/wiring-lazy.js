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
 * Hardware wiring model and diagnostic rule checker for PLCLab (phase E).
 *
 * The exact JavaScript twin of qtype_plclab/classes/local/wiring.php. Checks polarity, supply voltage, PNP/NPN
 * compatibility, relay vs transistor outputs, and 0-10 V / 4-20 mA analogue wiring using integer/graph logic only.
 *
 * @module     filter_plclab/engine/wiring-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

export const SUPPLIES = ['24VDC', '230VAC'];
export const INPUT_TYPES = ['PNP', 'NPN'];
export const OUTPUT_TYPES = ['RELAY', 'TRANSISTOR'];
export const ANALOG_MODES = ['0-10V', '4-20mA'];
export const PLC_ROLES = ['pwr_pos', 'pwr_neg', 'pwr_l', 'pwr_n', 'in_com', 'di', 'out_com', 'do', 'ai_pos', 'ai_neg'];
export const DEVICE_KINDS = [
    'psu_24vdc', 'psu_230vac', 'btn_no', 'btn_nc', 'sensor_pnp', 'sensor_npn',
    'load_dc', 'load_ac', 'analog_0_10v', 'analog_4_20ma',
];
export const MAX_WIRES = 64;

/**
 * Collect all valid endpoint identifiers ("PLC.TERM" and "DEV.TERM") from a wiring spec.
 *
 * @param {object} wiring wiring object
 * @returns {Set<string>}
 */
export function collectEndpoints(wiring) {
    const endpoints = new Set();
    for (const term of wiring.plc.terminals) {
        endpoints.add('PLC.' + term.id);
    }
    for (const dev of wiring.devices) {
        for (const term of dev.terminals) {
            endpoints.add(dev.id + '.' + term.id);
        }
    }
    return endpoints;
}

/**
 * Validate the PLC terminal block of a wiring spec.
 *
 * @param {*} plc wiring.plc
 * @returns {(string|null)}
 */
function validatePlc(plc) {
    if (!plc || typeof plc !== 'object' || !SUPPLIES.includes(plc.supply) ||
            !INPUT_TYPES.includes(plc.inputType) || !OUTPUT_TYPES.includes(plc.outputType)) {
        return 'wiring plc';
    }
    if (plc.analogMode !== undefined && !ANALOG_MODES.includes(plc.analogMode)) {
        return 'wiring analogMode';
    }
    if (!Array.isArray(plc.terminals) || plc.terminals.length === 0) {
        return 'wiring plc terminals';
    }
    const seen = new Set();
    for (const t of plc.terminals) {
        if (!t || typeof t.id !== 'string' || !t.id || seen.has(t.id) || !PLC_ROLES.includes(t.role)) {
            return 'wiring plc terminal';
        }
        seen.add(t.id);
    }
    return null;
}

/**
 * Validate the field devices of a wiring spec.
 *
 * @param {*} devices wiring.devices
 * @returns {(string|null)}
 */
function validateDevices(devices) {
    if (!Array.isArray(devices) || devices.length === 0) {
        return 'wiring devices';
    }
    const ids = new Set(['PLC']);
    for (const dev of devices) {
        if (!dev || typeof dev.id !== 'string' || !/^[A-Za-z0-9_]+$/.test(dev.id) || ids.has(dev.id) ||
                !DEVICE_KINDS.includes(dev.kind) || !Array.isArray(dev.terminals) || dev.terminals.length === 0) {
            return 'wiring device';
        }
        ids.add(dev.id);
        const tids = new Set();
        for (const t of dev.terminals) {
            if (!t || typeof t.id !== 'string' || !t.id || tids.has(t.id)) {
                return 'wiring device terminal';
            }
            tids.add(t.id);
        }
    }
    return null;
}

/**
 * Validate an optional program.wiring specification.
 *
 * @param {*} wiring wiring object
 * @returns {(string|null)} null when valid, otherwise a short English problem description
 */
export function validateWiring(wiring) {
    if (wiring === undefined || wiring === null) {
        return null;
    }
    if (typeof wiring !== 'object' || Array.isArray(wiring)) {
        return 'wiring';
    }
    const plcProblem = validatePlc(wiring.plc);
    if (plcProblem !== null) {
        return plcProblem;
    }
    const devProblem = validateDevices(wiring.devices);
    if (devProblem !== null) {
        return devProblem;
    }
    if (!Array.isArray(wiring.wires) || wiring.wires.length > MAX_WIRES) {
        return 'wiring wires';
    }
    const endpoints = collectEndpoints(wiring);
    for (const wire of wiring.wires) {
        if (!wire || typeof wire.from !== 'string' || typeof wire.to !== 'string' ||
                wire.from === wire.to || !endpoints.has(wire.from) || !endpoints.has(wire.to)) {
            return 'wiring wire';
        }
    }
    return null;
}

/**
 * Build connected components (nets) from the wire list and annotate each net with power rail flags.
 *
 * @param {object} wiring valid wiring spec
 * @returns {{netOf: Map<string, number>, rails: object[], plcByRole: Map<string, string[]>}}
 */
function buildNets(wiring) {
    const adj = new Map();
    const addNode = (ep) => {
        if (!adj.has(ep)) {
            adj.set(ep, []);
        }
    };
    const plcByRole = new Map();
    for (const term of wiring.plc.terminals) {
        const ep = 'PLC.' + term.id;
        addNode(ep);
        if (!plcByRole.has(term.role)) {
            plcByRole.set(term.role, []);
        }
        plcByRole.get(term.role).push(ep);
    }
    for (const dev of wiring.devices) {
        for (const term of dev.terminals) {
            addNode(dev.id + '.' + term.id);
        }
    }
    for (const w of wiring.wires) {
        adj.get(w.from).push(w.to);
        adj.get(w.to).push(w.from);
    }
    const netOf = new Map();
    const rails = [];
    for (const ep of adj.keys()) {
        if (netOf.has(ep)) {
            continue;
        }
        const id = rails.length;
        rails.push({p24: false, n24: false, l230: false, n230: false});
        const queue = [ep];
        netOf.set(ep, id);
        while (queue.length > 0) {
            const cur = queue.shift();
            for (const nxt of adj.get(cur)) {
                if (!netOf.has(nxt)) {
                    netOf.set(nxt, id);
                    queue.push(nxt);
                }
            }
        }
    }
    for (const dev of wiring.devices) {
        if (dev.kind === 'psu_24vdc') {
            rails[netOf.get(dev.id + '.+')].p24 = true;
            rails[netOf.get(dev.id + '.-')].n24 = true;
        } else if (dev.kind === 'psu_230vac') {
            rails[netOf.get(dev.id + '.L')].l230 = true;
            rails[netOf.get(dev.id + '.N')].n230 = true;
        }
    }
    return {netOf, rails, plcByRole};
}

/**
 * Helper: rail flags for an endpoint.
 *
 * @param {object} ctx net context
 * @param {string} ep endpoint id
 * @returns {{p24: boolean, n24: boolean, l230: boolean, n230: boolean}}
 */
const railOf = (ctx, ep) => ctx.rails[ctx.netOf.get(ep)];

/**
 * Helper: whether endpoint ep shares a net with any PLC terminal of a given role.
 *
 * @param {object} ctx net context
 * @param {string} ep endpoint id
 * @param {string} role PLC terminal role
 * @returns {boolean}
 */
function connectedToRole(ctx, ep, role) {
    const net = ctx.netOf.get(ep);
    const list = ctx.plcByRole.get(role) || [];
    return list.some((p) => ctx.netOf.get(p) === net);
}

/**
 * Check global short circuits and AC/DC mixing.
 *
 * @param {object} ctx net context
 * @param {object[]} issues issue accumulator
 */
function checkShorts(ctx, issues) {
    let s24 = false;
    let s230 = false;
    let mix = false;
    for (const r of ctx.rails) {
        if (r.p24 && r.n24) {
            s24 = true;
        }
        if (r.l230 && r.n230) {
            s230 = true;
        }
        if ((r.p24 || r.n24) && (r.l230 || r.n230)) {
            mix = true;
        }
    }
    if (s24) {
        issues.push({code: 'short_24v', device: 'PSU'});
    }
    if (s230) {
        issues.push({code: 'short_230v', device: 'PSU'});
    }
    if (mix) {
        issues.push({code: 'mix_ac_dc', device: 'PLC'});
    }
}

/**
 * Check 24 VDC PLC power terminals.
 *
 * @param {object} ctx net context
 * @param {object[]} issues issue accumulator
 */
function checkPlcPower24(ctx, issues) {
    const pos = (ctx.plcByRole.get('pwr_pos') || [])[0];
    const neg = (ctx.plcByRole.get('pwr_neg') || [])[0];
    if (!pos || !neg) {
        return;
    }
    const rp = railOf(ctx, pos);
    const rn = railOf(ctx, neg);
    if (rp.l230 || rp.n230 || rn.l230 || rn.n230) {
        issues.push({code: 'wrong_supply_230_on_24', device: 'PLC'});
    } else if (rp.n24 && rn.p24) {
        issues.push({code: 'reversed_polarity', device: 'PLC'});
    } else if (!rp.p24 || !rn.n24) {
        issues.push({code: 'missing_plc_power', device: 'PLC'});
    }
}

/**
 * Check 230 VAC PLC power terminals.
 *
 * @param {object} ctx net context
 * @param {object[]} issues issue accumulator
 */
function checkPlcPower230(ctx, issues) {
    const l = (ctx.plcByRole.get('pwr_l') || [])[0];
    const n = (ctx.plcByRole.get('pwr_n') || [])[0];
    if (!l || !n) {
        return;
    }
    const rl = railOf(ctx, l);
    const rn = railOf(ctx, n);
    if (rl.p24 || rl.n24 || rn.p24 || rn.n24) {
        issues.push({code: 'wrong_supply_24_on_230', device: 'PLC'});
    } else if (!rl.l230 || !rn.n230) {
        issues.push({code: 'missing_plc_power', device: 'PLC'});
    }
}

/**
 * Check PLC power supply terminals.
 *
 * @param {object} wiring wiring spec
 * @param {object} ctx net context
 * @param {object[]} issues issue accumulator
 */
function checkPlcPower(wiring, ctx, issues) {
    if (wiring.plc.supply === '24VDC') {
        checkPlcPower24(ctx, issues);
    } else {
        checkPlcPower230(ctx, issues);
    }
}

/**
 * Check PLC digital input common and AC protection.
 *
 * @param {object} wiring wiring spec
 * @param {object} ctx net context
 * @param {object[]} issues issue accumulator
 */
function checkDigitalInputCom(wiring, ctx, issues) {
    const dis = ctx.plcByRole.get('di') || [];
    const coms = ctx.plcByRole.get('in_com') || [];
    if (dis.length === 0) {
        return;
    }
    const anyAc = [...dis, ...coms].some((ep) => {
        const r = railOf(ctx, ep);
        return r.l230 || r.n230;
    });
    if (anyAc) {
        issues.push({code: 'ac_on_24v_input', device: 'PLC'});
        return;
    }
    if (coms.length === 0) {
        return;
    }
    const r = railOf(ctx, coms[0]);
    if (wiring.plc.inputType === 'PNP') {
        if (r.p24) {
            issues.push({code: 'wrong_in_com_pnp', device: 'PLC'});
        } else if (!r.n24) {
            issues.push({code: 'missing_in_com', device: 'PLC'});
        }
    } else {
        if (r.n24) {
            issues.push({code: 'wrong_in_com_npn', device: 'PLC'});
        } else if (!r.p24) {
            issues.push({code: 'missing_in_com', device: 'PLC'});
        }
    }
}

/**
 * Check a pushbutton (NO or NC).
 *
 * @param {object} dev device
 * @param {object} wiring wiring spec
 * @param {object} ctx net context
 * @param {object[]} issues issue accumulator
 */
function checkButton(dev, wiring, ctx, issues) {
    const ep1 = dev.id + '.' + dev.terminals[0].id;
    const ep2 = dev.id + '.' + dev.terminals[1].id;
    const r1 = railOf(ctx, ep1);
    const r2 = railOf(ctx, ep2);
    if (r1.l230 || r1.n230 || r2.l230 || r2.n230) {
        issues.push({code: 'ac_on_24v_input', device: dev.id});
        return;
    }
    const wantPos = wiring.plc.inputType === 'PNP';
    const d1 = connectedToRole(ctx, ep1, 'di');
    const d2 = connectedToRole(ctx, ep2, 'di');
    if (!d1 && !d2) {
        issues.push({code: 'unconnected_device', device: dev.id});
        return;
    }
    const otherRail = d1 ? r2 : r1;
    const okRail = wantPos ? otherRail.p24 : otherRail.n24;
    const badRail = wantPos ? otherRail.n24 : otherRail.p24;
    if (badRail) {
        issues.push({code: 'wrong_button_rail', device: dev.id});
    } else if (!okRail) {
        issues.push({code: 'unconnected_device', device: dev.id});
    }
}

/**
 * Check a 3-wire PNP or NPN sensor.
 *
 * @param {object} dev device
 * @param {object} wiring wiring spec
 * @param {object} ctx net context
 * @param {object[]} issues issue accumulator
 */
function checkSensor(dev, wiring, ctx, issues) {
    const rbn = railOf(ctx, dev.id + '.BN');
    const rbu = railOf(ctx, dev.id + '.BU');
    if (rbn.n24 && rbu.p24) {
        issues.push({code: 'sensor_reversed_polarity', device: dev.id});
    } else if (!rbn.p24 || !rbu.n24) {
        issues.push({code: 'sensor_no_power', device: dev.id});
    }
    if (dev.kind === 'sensor_pnp' && wiring.plc.inputType === 'NPN') {
        issues.push({code: 'pnp_on_npn_input', device: dev.id});
    } else if (dev.kind === 'sensor_npn' && wiring.plc.inputType === 'PNP') {
        issues.push({code: 'npn_on_pnp_input', device: dev.id});
    }
    if (!connectedToRole(ctx, dev.id + '.BK', 'di')) {
        issues.push({code: 'unconnected_device', device: dev.id});
    }
}

/**
 * Check PLC output common and DC/AC loads.
 *
 * @param {object} wiring wiring spec
 * @param {object} ctx net context
 * @param {object[]} issues issue accumulator
 */
function checkOutputs(wiring, ctx, issues) {
    const loads = wiring.devices.filter((d) => d.kind === 'load_dc' || d.kind === 'load_ac');
    if (loads.length === 0) {
        return;
    }
    const coms = ctx.plcByRole.get('out_com') || [];
    const comRail = coms.length > 0 ? railOf(ctx, coms[0]) : {p24: false, n24: false, l230: false, n230: false};
    if (wiring.plc.outputType === 'TRANSISTOR') {
        if (comRail.l230 || comRail.n230) {
            issues.push({code: 'ac_on_transistor_output', device: 'PLC'});
        } else if (comRail.n24) {
            issues.push({code: 'wrong_out_com_dc', device: 'PLC'});
        } else if (!comRail.p24) {
            issues.push({code: 'missing_out_com', device: 'PLC'});
        }
    } else if (!comRail.p24 && !comRail.l230) {
        issues.push({code: 'missing_out_com', device: 'PLC'});
    }
    for (const dev of loads) {
        checkLoad(dev, wiring, ctx, comRail, issues);
    }
}

/**
 * Check one DC or AC load connected to a PLC output.
 *
 * @param {object} dev load device
 * @param {object} wiring wiring spec
 * @param {object} ctx net context
 * @param {object} comRail rail flags of COM_OUT
 * @param {object[]} issues issue accumulator
 */
function checkLoad(dev, wiring, ctx, comRail, issues) {
    if (dev.kind === 'load_ac' && wiring.plc.outputType === 'TRANSISTOR') {
        issues.push({code: 'ac_load_on_transistor', device: dev.id});
        return;
    }
    const ep1 = dev.id + '.' + dev.terminals[0].id;
    const ep2 = dev.id + '.' + dev.terminals[1].id;
    const d1 = connectedToRole(ctx, ep1, 'do');
    const d2 = connectedToRole(ctx, ep2, 'do');
    if (!d1 && !d2) {
        issues.push({code: 'unconnected_load', device: dev.id});
        return;
    }
    const ret = d1 ? railOf(ctx, ep2) : railOf(ctx, ep1);
    if (dev.kind === 'load_dc') {
        if (comRail.l230 || ret.l230 || ret.n230) {
            issues.push({code: 'ac_on_dc_load', device: dev.id});
        } else if (!comRail.p24 || !ret.n24) {
            issues.push({code: 'unconnected_load', device: dev.id});
        }
    } else {
        if (comRail.p24 || ret.p24 || ret.n24) {
            issues.push({code: 'dc_on_ac_load', device: dev.id});
        } else if (!comRail.l230 || !ret.n230) {
            issues.push({code: 'unconnected_load', device: dev.id});
        }
    }
}

/**
 * Check analogue sensors (0-10 V and 4-20 mA) and PLC analogue terminals.
 *
 * @param {object} wiring wiring spec
 * @param {object} ctx net context
 * @param {object[]} issues issue accumulator
 */
function checkAnalog(wiring, ctx, issues) {
    const sensors = wiring.devices.filter((d) => d.kind === 'analog_0_10v' || d.kind === 'analog_4_20ma');
    if (sensors.length === 0) {
        return;
    }
    const aip = ctx.plcByRole.get('ai_pos') || [];
    const ain = ctx.plcByRole.get('ai_neg') || [];
    const anyAc = [...aip, ...ain].some((ep) => {
        const r = railOf(ctx, ep);
        return r.l230 || r.n230;
    });
    if (anyAc) {
        issues.push({code: 'ac_on_analog_input', device: 'PLC'});
        return;
    }
    if (ain.length > 0 && !railOf(ctx, ain[0]).n24) {
        issues.push({code: 'missing_ai_neg', device: 'PLC'});
    }
    for (const dev of sensors) {
        checkAnalogSensor(dev, wiring, ctx, issues);
    }
}

/**
 * Check one analogue sensor (0-10 V or 4-20 mA).
 *
 * @param {object} dev analogue sensor device
 * @param {object} wiring wiring spec
 * @param {object} ctx net context
 * @param {object[]} issues issue accumulator
 */
function checkAnalogSensor(dev, wiring, ctx, issues) {
    const mode = wiring.plc.analogMode || '0-10V';
    if ((dev.kind === 'analog_0_10v' && mode !== '0-10V') || (dev.kind === 'analog_4_20ma' && mode !== '4-20mA')) {
        issues.push({code: 'analog_mode_mismatch', device: dev.id});
    }
    if (dev.kind === 'analog_0_10v') {
        const rbn = railOf(ctx, dev.id + '.BN');
        const rbu = railOf(ctx, dev.id + '.BU');
        if (rbn.n24 && rbu.p24) {
            issues.push({code: 'sensor_reversed_polarity', device: dev.id});
        } else if (!rbn.p24 || !rbu.n24) {
            issues.push({code: 'sensor_no_power', device: dev.id});
        }
        if (!connectedToRole(ctx, dev.id + '.OUT', 'ai_pos')) {
            issues.push({code: 'unconnected_analog', device: dev.id});
        }
    } else {
        const rp = railOf(ctx, dev.id + '.+');
        const rm = railOf(ctx, dev.id + '.-');
        if (rm.p24 && connectedToRole(ctx, dev.id + '.+', 'ai_pos')) {
            issues.push({code: 'sensor_reversed_polarity', device: dev.id});
        } else if (!rp.p24 || !connectedToRole(ctx, dev.id + '.-', 'ai_pos')) {
            issues.push({code: 'unconnected_analog', device: dev.id});
        }
    }
}

/**
 * Evaluate all wiring rules on a valid wiring specification.
 *
 * @param {object} wiring valid wiring spec
 * @returns {{ok: boolean, issues: {code: string, device: string}[]}}
 */
export function checkWiring(wiring) {
    const ctx = buildNets(wiring);
    const issues = [];
    checkShorts(ctx, issues);
    if (issues.length > 0) {
        return {ok: false, issues};
    }
    checkPlcPower(wiring, ctx, issues);
    checkDigitalInputCom(wiring, ctx, issues);
    for (const dev of wiring.devices) {
        if (dev.kind === 'btn_no' || dev.kind === 'btn_nc') {
            checkButton(dev, wiring, ctx, issues);
        } else if (dev.kind === 'sensor_pnp' || dev.kind === 'sensor_npn') {
            checkSensor(dev, wiring, ctx, issues);
        }
    }
    checkOutputs(wiring, ctx, issues);
    checkAnalog(wiring, ctx, issues);
    return {ok: issues.length === 0, issues};
}
