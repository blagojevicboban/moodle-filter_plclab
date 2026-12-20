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
 * Animated SVG process scenes for PLCLab (phase D).
 *
 * Each process type builds an SVG diagram once and updates its moving elements, indicator lamps and numeric readouts
 * on every simulation refresh. Interactive scene controls drive the workspace switches and push buttons.
 *
 * @module     filter_plclab/ui/scene-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {t} from './strings-lazy';

const NS = 'http://www.w3.org/2000/svg';

/**
 * Create an SVG element with attributes and optional text.
 *
 * @param {string} tag SVG tag name
 * @param {object} [attrs] attributes
 * @param {string} [text] textContent
 * @returns {SVGElement}
 */
function svgEl(tag, attrs = {}, text = '') {
    const el = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
        el.setAttribute(k, String(v));
    }
    if (text !== '') {
        el.textContent = text;
    }
    return el;
}

/**
 * Add a small status lamp (circle + label) to an SVG parent.
 *
 * @param {SVGElement} parent container
 * @param {number} cx center x
 * @param {number} cy center y
 * @param {string} role data-part name
 * @param {string} label visible text
 */
function addLamp(parent, cx, cy, role, label) {
    parent.append(
        svgEl('circle', {cx, cy, r: 8, 'class': 'plclab-sc-lamp', 'data-part': role}),
        svgEl('text', {x: cx + 14, y: cy + 4, 'class': 'plclab-sc-txt'}, label)
    );
}

/**
 * Build the Tank SVG scene.
 *
 * @param {SVGElement} svg root SVG
 */
function buildTank(svg) {
    svg.append(
        svgEl('rect', {x: 160, y: 24, width: 160, height: 150, rx: 4, 'class': 'plclab-sc-frame'}),
        svgEl('rect', {x: 162, y: 172, width: 156, height: 0, 'class': 'plclab-sc-water', 'data-part': 'water'}),
        svgEl('line', {x1: 155, y1: 54, x2: 325, y2: 54, 'class': 'plclab-sc-mark'}),
        svgEl('line', {x1: 155, y1: 144, x2: 325, y2: 144, 'class': 'plclab-sc-mark'}),
        svgEl('line', {x1: 70, y1: 40, x2: 160, y2: 40, 'class': 'plclab-sc-pipe'}),
        svgEl('circle', {cx: 70, cy: 40, r: 18, 'class': 'plclab-sc-act', 'data-part': 'pump'}),
        svgEl('text', {x: 70, y: 44, 'text-anchor': 'middle', 'class': 'plclab-sc-txt'}, 'P'),
        svgEl('line', {x1: 320, y1: 160, x2: 420, y2: 160, 'class': 'plclab-sc-pipe'}),
        svgEl('rect', {x: 360, y: 148, width: 26, height: 24, rx: 3, 'class': 'plclab-sc-act', 'data-part': 'valve'}),
        svgEl('text', {x: 373, y: 164, 'text-anchor': 'middle', 'class': 'plclab-sc-txt'}, 'V'),
        svgEl('text', {x: 240, y: 105, 'text-anchor': 'middle', 'class': 'plclab-sc-big', 'data-part': 'readout'}, '0%'),
        svgEl('text', {x: 240, y: 196, 'text-anchor': 'middle', 'class': 'plclab-sc-warn', 'data-part': 'warn'}, '')
    );
    addLamp(svg, 342, 54, 'high', 'HIGH');
    addLamp(svg, 342, 144, 'low', 'LOW');
}

/**
 * Update the Tank SVG scene.
 *
 * @param {SVGElement} svg root SVG
 * @param {object} s process state
 */
function updateTank(svg, s) {
    const h = Math.round((s.level / 10000) * 146);
    const water = svg.querySelector('[data-part="water"]');
    water.setAttribute('y', String(172 - h));
    water.setAttribute('height', String(h));
    svg.querySelector('[data-part="pump"]').classList.toggle('plclab-sc-on', s.pumpOn === 1);
    svg.querySelector('[data-part="valve"]').classList.toggle('plclab-sc-on', s.valveOn === 1 || s.drainOn === 1);
    svg.querySelector('[data-part="high"]').classList.toggle('plclab-sc-on', s.level >= 8000);
    svg.querySelector('[data-part="low"]').classList.toggle('plclab-sc-on', s.level >= 2000);
    svg.querySelector('[data-part="readout"]').textContent = Math.floor(s.level / 100) + '%';
    svg.querySelector('[data-part="warn"]').textContent = s.overflow ? t('scene_warn_overflow') : '';
}

/**
 * Build the Car Park SVG scene.
 *
 * @param {SVGElement} svg root SVG
 */
function buildParking(svg) {
    svg.append(
        svgEl('rect', {x: 220, y: 24, width: 310, height: 150, rx: 4, 'class': 'plclab-sc-frame'}),
        svgEl('line', {x1: 20, y1: 140, x2: 220, y2: 140, 'class': 'plclab-sc-pipe'}),
        svgEl('rect', {x: 118, y: 120, width: 16, height: 40, 'class': 'plclab-sc-frame'}),
        svgEl('line', {x1: 126, y1: 124, x2: 206, y2: 124, 'class': 'plclab-sc-arm', 'data-part': 'arm'}),
        svgEl('text', {x: 375, y: 50, 'text-anchor': 'middle', 'class': 'plclab-sc-big', 'data-part': 'readout'}, '0 / 5'),
        svgEl('text', {x: 375, y: 196, 'text-anchor': 'middle', 'class': 'plclab-sc-warn', 'data-part': 'warn'}, '')
    );
    for (let i = 0; i < 5; i++) {
        svg.append(svgEl('rect', {
            x: 242 + i * 56, y: 74, width: 44, height: 76, rx: 4,
            'class': 'plclab-sc-slot', 'data-part': 'slot' + i,
        }));
    }
    addLamp(svg, 40, 44, 'free', 'FREE');
    addLamp(svg, 40, 74, 'full', 'FULL');
    addLamp(svg, 40, 104, 'sin', 'SENS_IN');
}

/**
 * Update the Car Park SVG scene.
 *
 * @param {SVGElement} svg root SVG
 * @param {object} s process state
 * @param {object} p process params
 */
function updateParking(svg, s, p) {
    const angle = -Math.round((s.gatePos / 1000) * 85);
    svg.querySelector('[data-part="arm"]').setAttribute('transform', `rotate(${angle} 126 124)`);
    svg.querySelector('[data-part="free"]').classList.toggle('plclab-sc-on', s.freeLamp === 1);
    svg.querySelector('[data-part="full"]').classList.toggle('plclab-sc-red', s.fullLamp === 1);
    svg.querySelector('[data-part="sin"]').classList.toggle('plclab-sc-on', s.entryPulse > 0);
    svg.querySelector('[data-part="readout"]').textContent = `${s.cars} / ${p.capacity}`;
    for (let i = 0; i < 5; i++) {
        svg.querySelector('[data-part="slot' + i + '"]').classList.toggle('plclab-sc-car', i < s.cars);
    }
    svg.querySelector('[data-part="warn"]').textContent = s.collision ? t('scene_warn_collision') : '';
}

/**
 * Build the Traffic Light SVG scene.
 *
 * @param {SVGElement} svg root SVG
 */
function buildTraffic(svg) {
    svg.append(
        svgEl('rect', {x: 110, y: 24, width: 70, height: 150, rx: 10, 'class': 'plclab-sc-housing'}),
        svgEl('circle', {cx: 145, cy: 54, r: 18, 'class': 'plclab-sc-lens', 'data-part': 'cr'}),
        svgEl('circle', {cx: 145, cy: 99, r: 18, 'class': 'plclab-sc-lens', 'data-part': 'cy'}),
        svgEl('circle', {cx: 145, cy: 144, r: 18, 'class': 'plclab-sc-lens', 'data-part': 'cg'}),
        svgEl('text', {x: 145, y: 192, 'text-anchor': 'middle', 'class': 'plclab-sc-txt'}, 'CAR'),
        svgEl('rect', {x: 330, y: 44, width: 70, height: 110, rx: 10, 'class': 'plclab-sc-housing'}),
        svgEl('circle', {cx: 365, cy: 76, r: 18, 'class': 'plclab-sc-lens', 'data-part': 'pr'}),
        svgEl('circle', {cx: 365, cy: 122, r: 18, 'class': 'plclab-sc-lens', 'data-part': 'pg'}),
        svgEl('text', {x: 365, y: 192, 'text-anchor': 'middle', 'class': 'plclab-sc-txt'}, 'PED'),
        svgEl('text', {x: 255, y: 104, 'text-anchor': 'middle', 'class': 'plclab-sc-txt', 'data-part': 'req'}, ''),
        svgEl('text', {x: 255, y: 196, 'text-anchor': 'middle', 'class': 'plclab-sc-warn', 'data-part': 'warn'}, '')
    );
}

/**
 * Update the Traffic Light SVG scene.
 *
 * @param {SVGElement} svg root SVG
 * @param {object} s process state
 */
function updateTraffic(svg, s) {
    svg.querySelector('[data-part="cr"]').classList.toggle('plclab-sc-red', s.carRed === 1);
    svg.querySelector('[data-part="cy"]').classList.toggle('plclab-sc-yellow', s.carYellow === 1);
    svg.querySelector('[data-part="cg"]').classList.toggle('plclab-sc-on', s.carGreen === 1);
    svg.querySelector('[data-part="pr"]').classList.toggle('plclab-sc-red', s.pedRed === 1);
    svg.querySelector('[data-part="pg"]').classList.toggle('plclab-sc-on', s.pedGreen === 1);
    svg.querySelector('[data-part="req"]').textContent = s.pedRequest ? t('scene_ped_wait') : '';
    svg.querySelector('[data-part="warn"]').textContent = s.conflict ? t('scene_warn_conflict') : '';
}

/**
 * Build the Box Packing SVG scene.
 *
 * @param {SVGElement} svg root SVG
 */
function buildPacking(svg) {
    svg.append(
        svgEl('rect', {x: 30, y: 80, width: 260, height: 22, rx: 10, 'class': 'plclab-sc-act', 'data-part': 'belt'}),
        svgEl('rect', {x: 40, y: 54, width: 26, height: 24, rx: 3, 'class': 'plclab-sc-item', 'data-part': 'item'}),
        svgEl('rect', {x: 310, y: 106, width: 90, height: 64, rx: 3, 'class': 'plclab-sc-frame'}),
        svgEl('rect', {x: 420, y: 128, width: 70, height: 18, rx: 3, 'class': 'plclab-sc-frame'}),
        svgEl('rect', {x: 420, y: 132, width: 10, height: 10, 'class': 'plclab-sc-act', 'data-part': 'pusher'}),
        svgEl('text', {x: 355, y: 144, 'text-anchor': 'middle', 'class': 'plclab-sc-big', 'data-part': 'inbox'}, '0 / 5'),
        svgEl('text', {x: 160, y: 150, 'text-anchor': 'middle', 'class': 'plclab-sc-txt', 'data-part': 'done'}, ''),
        svgEl('text', {x: 280, y: 196, 'text-anchor': 'middle', 'class': 'plclab-sc-warn', 'data-part': 'warn'}, '')
    );
    addLamp(svg, 286, 42, 'sens', 'ITEM_SENS');
}

/**
 * Update the Box Packing SVG scene.
 *
 * @param {SVGElement} svg root SVG
 * @param {object} s process state
 * @param {object} p process params
 */
function updatePacking(svg, s, p) {
    svg.querySelector('[data-part="belt"]').classList.toggle('plclab-sc-on', s.beltOn === 1);
    svg.querySelector('[data-part="item"]').setAttribute('x', String(36 + Math.round((s.itemPos / 1000) * 234)));
    const ext = Math.round((s.pusherPos / 1000) * 46);
    const pusher = svg.querySelector('[data-part="pusher"]');
    pusher.setAttribute('x', String(420 - ext));
    pusher.setAttribute('width', String(10 + ext));
    pusher.classList.toggle('plclab-sc-on', s.pusherOn === 1);
    svg.querySelector('[data-part="sens"]').classList.toggle('plclab-sc-on', s.sensorPulse > 0);
    svg.querySelector('[data-part="inbox"]').textContent = `${s.inBox} / ${p.boxSize}`;
    svg.querySelector('[data-part="done"]').textContent = t('scene_boxes_done', s.boxesDone);
    svg.querySelector('[data-part="warn"]').textContent = s.jam ? t('scene_warn_jam') : '';
}

/**
 * Build the Garage Door SVG scene.
 *
 * @param {SVGElement} svg root SVG
 */
function buildGarage(svg) {
    svg.append(
        svgEl('rect', {x: 150, y: 24, width: 220, height: 146, rx: 3, 'class': 'plclab-sc-frame'}),
        svgEl('rect', {x: 154, y: 28, width: 212, height: 138, 'class': 'plclab-sc-door', 'data-part': 'door'}),
        svgEl('line', {x1: 154, y1: 158, x2: 366, y2: 158, 'class': 'plclab-sc-beam', 'data-part': 'beam'}),
        svgEl('text', {x: 260, y: 196, 'text-anchor': 'middle', 'class': 'plclab-sc-warn', 'data-part': 'warn'}, '')
    );
    addLamp(svg, 40, 44, 'openm', 'OPEN_M');
    addLamp(svg, 40, 74, 'closem', 'CLOSE_M');
    addLamp(svg, 40, 104, 'lamp', 'LAMP');
    addLamp(svg, 394, 44, 'lsopen', 'LS_OPEN');
    addLamp(svg, 394, 154, 'lsclosed', 'LS_CLOSED');
}

/**
 * Update the Garage Door SVG scene.
 *
 * @param {SVGElement} svg root SVG
 * @param {object} s process state
 */
function updateGarage(svg, s) {
    const closedH = Math.round(((1000 - s.pos) / 1000) * 138);
    svg.querySelector('[data-part="door"]').setAttribute('height', String(Math.max(8, closedH)));
    svg.querySelector('[data-part="beam"]').classList.toggle('plclab-sc-red', s.obstacle === 1);
    svg.querySelector('[data-part="openm"]').classList.toggle('plclab-sc-on', s.motorOpen === 1);
    svg.querySelector('[data-part="closem"]').classList.toggle('plclab-sc-on', s.motorClose === 1);
    svg.querySelector('[data-part="lamp"]').classList.toggle('plclab-sc-yellow', s.lampOn === 1);
    svg.querySelector('[data-part="lsopen"]').classList.toggle('plclab-sc-on', s.pos >= 1000);
    svg.querySelector('[data-part="lsclosed"]').classList.toggle('plclab-sc-on', s.pos <= 0);
    let warn = '';
    if (s.interlockFault) {
        warn = t('scene_warn_interlock');
    } else if (s.hitObstacle) {
        warn = t('scene_warn_obstacle');
    }
    svg.querySelector('[data-part="warn"]').textContent = warn;
}

/**
 * Build the Chamber Heater SVG scene.
 *
 * @param {SVGElement} svg root SVG
 */
function buildHeater(svg) {
    svg.append(
        svgEl('rect', {x: 130, y: 24, width: 220, height: 146, rx: 6, 'class': 'plclab-sc-frame', 'data-part': 'chamber'}),
        svgEl('rect', {x: 160, y: 138, width: 160, height: 18, rx: 4, 'class': 'plclab-sc-act', 'data-part': 'coil'}),
        svgEl('rect', {x: 380, y: 30, width: 20, height: 134, rx: 6, 'class': 'plclab-sc-frame'}),
        svgEl('rect', {x: 384, y: 160, width: 12, height: 0, rx: 4, 'class': 'plclab-sc-heat', 'data-part': 'bar'}),
        svgEl('text', {x: 240, y: 92, 'text-anchor': 'middle', 'class': 'plclab-sc-big', 'data-part': 'readout'}, '20.0 C'),
        svgEl('text', {x: 240, y: 196, 'text-anchor': 'middle', 'class': 'plclab-sc-warn', 'data-part': 'warn'}, '')
    );
    addLamp(svg, 424, 52, 'heater', 'HEATER');
    addLamp(svg, 424, 84, 'fan', 'FAN');
    addLamp(svg, 424, 116, 'alarm', 'ALARM');
}

/**
 * Update the Chamber Heater SVG scene.
 *
 * @param {SVGElement} svg root SVG
 * @param {object} s process state
 */
function updateHeater(svg, s) {
    const h = Math.round((s.temp / 10000) * 126);
    const bar = svg.querySelector('[data-part="bar"]');
    bar.setAttribute('y', String(160 - h));
    bar.setAttribute('height', String(h));
    svg.querySelector('[data-part="coil"]').classList.toggle('plclab-sc-red', s.heaterOn === 1);
    svg.querySelector('[data-part="heater"]').classList.toggle('plclab-sc-red', s.heaterOn === 1);
    svg.querySelector('[data-part="fan"]').classList.toggle('plclab-sc-on', s.coolerOn === 1);
    svg.querySelector('[data-part="alarm"]').classList.toggle('plclab-sc-red', s.alarmOn === 1);
    const whole = Math.floor(s.temp / 100);
    const frac = Math.floor((s.temp % 100) / 10);
    svg.querySelector('[data-part="readout"]').textContent = `${whole}.${frac} C`;
    svg.querySelector('[data-part="warn"]').textContent = s.overtemp ? t('scene_warn_overtemp') : '';
}

/**
 * Build the Two-Stage Conveyor SVG scene.
 *
 * @param {SVGElement} svg root SVG
 */
function buildConveyor(svg) {
    svg.append(
        svgEl('rect', {x: 30, y: 90, width: 220, height: 24, rx: 10, 'class': 'plclab-sc-act', 'data-part': 'b1'}),
        svgEl('rect', {x: 274, y: 90, width: 220, height: 24, rx: 10, 'class': 'plclab-sc-act', 'data-part': 'b2'}),
        svgEl('rect', {x: 36, y: 62, width: 26, height: 26, rx: 3, 'class': 'plclab-sc-item', 'data-part': 'p1'}),
        svgEl('rect', {x: 280, y: 62, width: 26, height: 26, rx: 3, 'class': 'plclab-sc-item', 'data-part': 'p2'}),
        svgEl('text', {x: 140, y: 106, 'text-anchor': 'middle', 'class': 'plclab-sc-txt'}, 'BELT1'),
        svgEl('text', {x: 384, y: 106, 'text-anchor': 'middle', 'class': 'plclab-sc-txt'}, 'BELT2'),
        svgEl('text', {x: 262, y: 158, 'text-anchor': 'middle', 'class': 'plclab-sc-big', 'data-part': 'done'}, ''),
        svgEl('text', {x: 262, y: 196, 'text-anchor': 'middle', 'class': 'plclab-sc-warn', 'data-part': 'warn'}, '')
    );
    addLamp(svg, 46, 36, 's1', 'S1');
    addLamp(svg, 248, 36, 's2', 'S2');
    addLamp(svg, 456, 36, 's3', 'S3');
}

/**
 * Update the Two-Stage Conveyor SVG scene.
 *
 * @param {SVGElement} svg root SVG
 * @param {object} s process state
 */
function updateConveyor(svg, s) {
    svg.querySelector('[data-part="b1"]').classList.toggle('plclab-sc-on', s.belt1On === 1);
    svg.querySelector('[data-part="b2"]').classList.toggle('plclab-sc-on', s.belt2On === 1);
    const p1 = svg.querySelector('[data-part="p1"]');
    p1.setAttribute('visibility', s.pos1 >= 0 ? 'visible' : 'hidden');
    if (s.pos1 >= 0) {
        p1.setAttribute('x', String(36 + Math.round((s.pos1 / 1000) * 188)));
    }
    const p2 = svg.querySelector('[data-part="p2"]');
    p2.setAttribute('visibility', s.pos2 >= 0 ? 'visible' : 'hidden');
    if (s.pos2 >= 0) {
        p2.setAttribute('x', String(280 + Math.round((s.pos2 / 1000) * 188)));
    }
    svg.querySelector('[data-part="s1"]').classList.toggle('plclab-sc-on', s.pos1 >= 0 && s.pos1 < 200);
    svg.querySelector('[data-part="s2"]').classList.toggle('plclab-sc-on', s.pos1 >= 800 || (s.pos2 >= 0 && s.pos2 < 200));
    svg.querySelector('[data-part="s3"]').classList.toggle('plclab-sc-on', s.pos2 >= 800 && s.pos2 < 1000);
    svg.querySelector('[data-part="done"]').textContent = t('scene_items_done', s.completed);
    let warn = '';
    if (s.estopViolation) {
        warn = t('scene_warn_estop');
    } else if (s.dropped) {
        warn = t('scene_warn_dropped');
    }
    svg.querySelector('[data-part="warn"]').textContent = warn;
}

const SCENES = {
    tank: {build: buildTank, update: updateTank, controls: [{tag: 'DRAIN', kind: 'toggle', key: 'scene_ctrl_drain'}]},
    parking: {
        build: buildParking, update: updateParking,
        controls: [
            {tag: 'CAR_IN', kind: 'push', key: 'scene_ctrl_car_in'},
            {tag: 'CAR_OUT', kind: 'push', key: 'scene_ctrl_car_out'},
        ],
    },
    traffic: {build: buildTraffic, update: updateTraffic, controls: [{tag: 'PED_BTN', kind: 'push', key: 'scene_ctrl_ped'}]},
    packing: {
        build: buildPacking, update: updatePacking,
        controls: [
            {tag: 'START', kind: 'push', key: 'scene_ctrl_start'},
            {tag: 'STOP', kind: 'push', key: 'scene_ctrl_stop'},
        ],
    },
    garage: {
        build: buildGarage, update: updateGarage,
        controls: [
            {tag: 'OPEN_BTN', kind: 'push', key: 'scene_ctrl_open'},
            {tag: 'CLOSE_BTN', kind: 'push', key: 'scene_ctrl_close'},
            {tag: 'STOP', kind: 'push', key: 'scene_ctrl_stop'},
            {tag: 'PHOTO', kind: 'toggle', key: 'scene_ctrl_photo'},
        ],
    },
    heater: {build: buildHeater, update: updateHeater, controls: [{tag: 'DOOR_OPEN', kind: 'toggle', key: 'scene_ctrl_door'}]},
    conveyor: {
        build: buildConveyor, update: updateConveyor,
        controls: [
            {tag: 'START', kind: 'push', key: 'scene_ctrl_start'},
            {tag: 'STOP', kind: 'push', key: 'scene_ctrl_stop'},
            {tag: 'ESTOP', kind: 'toggle', key: 'scene_ctrl_estop'},
        ],
    },
};

/**
 * Render the SVG scene and its interactive control buttons into container.
 *
 * @param {Element} container scene container
 * @param {object} proc process instance from createProcess()
 * @param {Object<string, boolean>} switches current switch states
 */
export function renderScene(container, proc, switches) {
    const def = SCENES[proc.type];
    if (!def) {
        container.hidden = true;
        container.replaceChildren();
        return;
    }
    container.hidden = false;
    const head = document.createElement('div');
    head.className = 'plclab-scene-head';
    head.textContent = t('scene_' + proc.type);

    const svg = svgEl('svg', {
        viewBox: '0 0 560 206',
        'class': 'plclab-scene-svg',
        role: 'img',
        'aria-label': t('scene_' + proc.type),
    });
    def.build(svg);

    const bar = document.createElement('div');
    bar.className = 'plclab-scene-controls';
    def.controls.forEach((ctrl) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn btn-sm btn-outline-secondary plclab-scene-btn';
        btn.setAttribute('data-action', ctrl.kind === 'toggle' ? 'scenetoggle' : 'push');
        btn.setAttribute('data-tag', ctrl.tag);
        btn.textContent = t(ctrl.key);
        if (ctrl.kind === 'toggle') {
            btn.setAttribute('aria-pressed', switches[ctrl.tag] ? 'true' : 'false');
            btn.classList.toggle('active', Boolean(switches[ctrl.tag]));
        }
        bar.appendChild(btn);
    });

    container.replaceChildren(head, svg, bar);
    def.update(svg, proc.state, proc.params);
}

/**
 * Update the rendered SVG scene and toggle button states from the live process state.
 *
 * @param {Element} container scene container
 * @param {object} proc process instance
 * @param {Object<string, boolean>} switches current switch states
 */
export function updateScene(container, proc, switches) {
    const def = SCENES[proc.type];
    const svg = container.querySelector('.plclab-scene-svg');
    if (!def || !svg) {
        return;
    }
    def.update(svg, proc.state, proc.params);
    container.querySelectorAll('[data-action="scenetoggle"]').forEach((btn) => {
        const on = Boolean(switches[btn.getAttribute('data-tag')]);
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        btn.classList.toggle('active', on);
    });
}
