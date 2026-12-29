/**
 * Inside the old launch station (docs/specs/drive-communist-insides.md): the round pit under the last
 * rocket, where its fire was to go. It never flew. Its engines hang over the pit, and under them, over the
 * old drain, Saturn stands in the air as a hologram: where they meant to go. Sand has come in by the mouth
 * at +z. All round the wall, in small stones, is the way there. Metres; Saturn is over 0, 0.
 */

import * as THREE from 'three';
import { ball, box, inAt, lathe } from '@/components/jazz/furniture';
import { beam } from '@/components/jazz/skins';
import { bend, hoop, type Kit, place, type Stuff, TAU, tube, V } from '@/components/lake/kit';
import { DESK, dunes, PIT, sand, WALK } from '@/lib/art/communist-insides';
import { Frieze, longWay } from './frieze';
import { type Many, Mirror, mosaic, odd, PAINT, Room, starPlate, worked } from './room';
import { saturn } from './saturn';
import { SHOWS, screen } from './screens';

const { oxblood, green, ochre, blue, cream, iron, steel, brass, red, plank } = PAINT;
const BONE: Stuff = { colour: '#c2ad88', metal: 0.25, rough: 0.5, wood: -0.6 };
const COPPER: Stuff = { colour: '#a85e30', metal: 1, rough: 0.34 };
const HEAT: Stuff = { colour: '#5e4436', metal: 1, rough: 0.36 };

const wallLook = `float a = cFbm(w * 0.5); float b = cFbm(w * 5.0); float an = atan(w.x, w.z) * ${PIT.r.toFixed(1)}; vec2 q = vec2(an / 1.9, w.y / 1.25); vec2 f = fract(q); vec2 rim = min(f, 1.0 - f) * vec2(1.9, 1.25);
  float seam = smoothstep(0.02, 0.008, min(rim.x, rim.y)); vec2 hole = abs(f - 0.5) - vec2(0.3, 0.26); float peg = smoothstep(0.045, 0.03, length(hole * vec2(1.9, 1.25)));
  c = mix(vec3(0.33, 0.25, 0.18), vec3(0.52, 0.41, 0.3), a) * (0.6 + 0.5 * b + 0.15 * cHash(vec3(floor(q), 1.0)));
  float strip = step(abs(w.y - 1.55), 0.42); float worn = smoothstep(0.42, 0.5, cFbm(w * 1.5 + 4.0)); c = mix(c, vec3(0.15, 0.29, 0.25), strip * worn * 0.9); c = mix(c, vec3(0.62, 0.42, 0.13), step(abs(w.y - 2.02), 0.05) * worn);
  float drip = smoothstep(0.52, 0.8, cFbm(vec3(an * 1.6, w.y * 0.16, 1.0))); c = mix(c, c * vec3(0.6, 0.36, 0.22), drip); c *= mix(1.0, 0.5, smoothstep(5.5, 9.5, w.y + a * 2.0)); c *= 1.0 - 0.6 * max(seam, peg); r = 0.93; h = -max(seam, peg) * 0.012 + b * 0.005;`;

const floorLook = `float a = cFbm(vec3(w.xz * 0.6, 1.0)); float b = cFbm(vec3(w.xz * 6.0, 3.0)); float R = length(w.xz); float ring = smoothstep(0.03, 0.015, abs(R - 3.4)) + smoothstep(0.03, 0.015, abs(R - 6.3));
  float an = atan(w.x, w.z) / 6.2831 * 24.0; float spoke = smoothstep(0.02, 0.008, abs(fract(an) - 0.5) * R * 0.26) * step(3.4, R);
  c = mix(vec3(0.22, 0.16, 0.12), vec3(0.4, 0.31, 0.22), a) * (0.65 + 0.5 * b); c *= mix(0.42, 1.0, smoothstep(1.0, 4.2, R + a)); c *= 1.0 - 0.6 * min(1.0, ring + spoke);
  float wet = smoothstep(0.56, 0.62, cFbm(vec3(w.xz * 0.55 + 3.0, 7.0))); c *= 1.0 - 0.7 * wet; r = mix(0.85, 0.2, wet); h = (b * 0.006 - (ring + spoke) * 0.006) * (1.0 - wet); shine = wet;`;

const sandLook = `float b = cFbm(w * 3.0); float d = cHash(floor(w * 260.0)); float rip = sin(w.z * 21.0 + sin(w.x * 2.3) * 2.0 + b * 5.0); c = mix(vec3(0.56, 0.29, 0.14), vec3(0.76, 0.46, 0.25), b * 0.7 + 0.15 * rip) * (0.86 + 0.2 * d); r = 0.98; h = rip * 0.006 + d * 0.0015;`;

/** A rocket's engine from below: its throat, the bell, hoops, the pipes round it. Its lip is at 0. */
function engine(k: Kit, at: THREE.Matrix4, r: number, high: number) {
  const a = inAt(k, at);
  const line: [number, number][] = [];
  for (let i = 0; i <= 18; i++) {
    const u = i / 18;
    line.push([r * (0.27 + 0.73 * (1 - u) ** 0.62), u * high]);
  }
  line.push([r * 0.42, high * 1.12], [r * 0.46, high * 1.4], [0, high * 1.42]);
  a.add(lathe(line, 56), HEAT);
  a.add(
    lathe(
      line.slice(0, 19).map(([x, y]): [number, number] => [x * 0.95, y]),
      56,
    ),
    { ...COPPER, colour: '#4a2a1c', rough: 0.5 },
  );
  for (let i = 0; i < 7; i++) {
    const [x, y] = line[i * 2 + 1];
    a.add(hoop(x + 0.01, 0.022, 56), COPPER, 0, y);
  }
  a.add(hoop(r, 0.04, 56), steel, 0, 0);
  a.add(hoop(r * 0.62, 0.09, 40), COPPER, 0, high * 0.86);
  for (let i = 0; i < 5; i++) {
    const t = (i / 5) * TAU;
    const p = (d: number, y: number, e = 0) => V(Math.sin(t + e) * d, y, Math.cos(t + e) * d);
    a.add(
      bend(
        [
          p(r * 0.64, high * 0.88),
          p(r * 0.9, high * 1.05),
          p(r * 0.8, high * 1.3, 0.3),
          p(r * 0.5, high * 1.5, 0.4),
        ],
        0.05,
        0.1,
        10,
      ),
      i % 2 ? steel : COPPER,
    );
  }
}

/** All of the rocket you can see from below. */
function rocket(k: Kit) {
  const { high, body } = PIT;
  k.add(tube(body - 0.15, body, 7, 80, true), BONE, place(0, high + 2.6, 0));
  k.add(tube(body + 0.02, body + 0.02, 0.5, 80, true), red, place(0, high + 0.2, 0));
  k.add(
    new THREE.CircleGeometry(body, 72).rotateX(Math.PI / 2),
    { colour: '#6a5344', metal: 0.7, rough: 0.5 },
    place(0, high - 0.85, 0),
  );
  for (const r of [body, 3.2, 1.35]) k.add(hoop(r, 0.09, 80), iron, place(0, high - 0.88, 0));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    k.add(box(0.12, 0.2, 2.9), iron, place(Math.sin(a) * 2.8, high - 0.92, Math.cos(a) * 2.8, a));
    k.add(
      box(0.5, 0.9, 0.5),
      ochre,
      place(
        Math.sin(a + 0.26) * (body + 0.15),
        high - 0.3,
        Math.cos(a + 0.26) * (body + 0.15),
        a + 0.26,
      ),
    );
  }
  for (let i = 0; i < 4; i++) {
    const a = ((i + 0.5) / 4) * TAU;
    engine(k, place(Math.sin(a) * 2.75, high - 3.15, Math.cos(a) * 2.75), 1.12, 1.75);
  }
  engine(k, place(0, high - 3.15, 0), 1.35, 1.9);
}

/** The desks from which it was to be sent: taller than a man, two great round screens in each. */
function desk(o: Room, a: number, nr: number) {
  const { kit: k } = o;
  const { r, wide } = DESK;
  const at = place(Math.sin(a) * r, 0, Math.cos(a) * r, a + Math.PI);
  const b = inAt(k, at);
  const paint = nr % 2 ? green : blue;
  b.add(box(wide, 0.86, 0.9), paint, 0, 0.43);
  for (const x of [-1, 0, 1])
    b.add(box(wide / 3 - 0.08, 0.6, 0.03), { ...paint, rough: 0.7 }, (x * wide) / 3, 0.45, 0.455);
  b.add(box(wide + 0.06, 0.07, 1.2), cream, 0, 0.9, 0.14);
  const face = new THREE.Matrix4().makeRotationX(-0.2).setPosition(0, 2.1, -0.18);
  b.put(box(wide, 2.4, 0.4), paint, face);
  b.put(box(wide + 0.1, 0.12, 0.5), cream, face.clone().multiply(place(0, 1.23, 0.02)));
  const on = (g: THREE.BufferGeometry, s: Stuff, x: number, y: number, z = 0.21) =>
    b.put(g, s, face.clone().multiply(place(x, y, z)));
  for (const [i, x] of [-0.775, 0.775].entries()) {
    on(new THREE.TorusGeometry(0.705, 0.05, 14, 64), iron, x, 0.4);
    on(new THREE.TorusGeometry(0.72, 0.014, 8, 64), brass, x, 0.4, 0.245);
    const glass = screen(SHOWS[(nr * 2 + i) % SHOWS.length]);
    glass.applyMatrix4(
      at
        .clone()
        .multiply(face)
        .multiply(place(x, 0.4, 0.2)),
    );
    glass.scale.multiplyScalar(1.4);
    o.group.add(glass);
  }
  const lit = (q: number) => odd(q, nr + 11) > 0.45;
  for (let i = 0; i < 30; i++) {
    const [x, y] = [-1.36 + (i % 15) * 0.194, -0.55 - Math.floor(i / 15) * 0.13];
    on(
      box(0.12, 0.07, 0.04),
      {
        colour: ['#ffb347', '#62ffa8', '#ff5a1c', '#f2dfb0'][Math.floor(odd(i, nr) * 4)],
        metal: 0,
        rough: 0.5,
        glow: lit(i) ? 1.9 : 0.06,
        wood: -1,
      },
      x,
      y,
    );
  }
  for (const y of [1.02, -0.24]) {
    on(tube(0.085, 0.085, 0.04, 26).rotateX(Math.PI / 2), brass, 0, y);
    on(
      tube(0.07, 0.07, 0.01, 26).rotateX(Math.PI / 2),
      { colour: '#ecdfc0', metal: 0, rough: 0.4 },
      0,
      y,
      0.232,
    );
    on(box(0.008, 0.06, 0.004), red, 0.01, y + 0.02, 0.24);
  }
  for (let i = 0; i < 44; i++)
    b.add(
      box(0.075, 0.03, 0.06),
      i % 5 ? cream : ochre,
      -1.0 + (i % 22) * 0.092,
      0.945,
      0.36 + Math.floor(i / 22) * 0.1,
    );
  for (let i = 0; i < 5; i++) {
    b.put(
      tube(0.013, 0.013, 0.16, 8),
      steel,
      new THREE.Matrix4()
        .makeRotationX(0.35 * (i % 2 ? 1 : -1))
        .setPosition(1.12 + i * 0.075, 1.0, 0.42),
    );
    b.add(
      ball(0.026, 12),
      i % 2 ? red : cream,
      1.12 + i * 0.075,
      1.08,
      0.42 + (i % 2 ? 0.03 : -0.03),
    );
  }
  // The big switch, never thrown.
  if (nr === 1) {
    b.add(box(0.26, 0.06, 0.34), red, -1.25, 0.95, 0.42);
    b.put(
      tube(0.022, 0.022, 0.42, 10),
      steel,
      new THREE.Matrix4().makeRotationX(0.5).setPosition(-1.25, 1.12, 0.5),
    );
    b.add(ball(0.055, 14), { ...red, rough: 0.15 }, -1.25, 1.3, 0.6);
  }
}

/** The round walk under the ceiling, its rail, its ladder, washing on a line. */
function walk(k: Kit) {
  const { r, y } = WALK;
  const [from, to] = [0.62, TAU - 0.62];
  const wide = 1.3;
  const deck = new THREE.RingGeometry(r - wide / 2, r + wide / 2, 120, 1, 0, to - from).rotateX(
    -Math.PI / 2,
  );
  // A ring starts at x; turned so that the gap is over the mouth.
  k.add(deck, { ...iron, colour: '#5a4638' }, place(0, y, 0, from - Math.PI / 2));
  const at = (a: number, d: number, h: number) => V(Math.sin(a) * d, h, Math.cos(a) * d);
  const round = (d: number, h: number, t: number, s: Stuff) =>
    k.add(
      bend(
        Array.from({ length: 41 }, (_, i) => at(from + ((to - from) * i) / 40, d, h)),
        t,
        0.35,
        6,
      ),
      s,
    );
  round(r - wide / 2, y - 0.08, 0.09, ochre);
  round(r + wide / 2 - 0.05, y - 0.08, 0.07, ochre);
  for (const h of [0.5, 1.02]) round(r - wide / 2, y + h, 0.022, ochre);
  for (let i = 0; i <= 26; i++) {
    const a = from + ((to - from) * i) / 26;
    const [p, q] = [at(a, r - wide / 2, y), at(a, r - wide / 2, y + 1.02)];
    k.add(bend([p, q], 0.022, 0.6, 6), ochre);
    if (i % 2 === 0)
      k.add(bend([at(a, r - wide / 2, y - 0.1), at(a, PIT.r, y - 0.75)], 0.045, 1, 6), iron);
  }
  const la = 0.95;
  for (const e of [-0.03, 0.03])
    k.add(bend([at(la + e, r - 1.6, 0), at(la + e, r - wide / 2, y + 1)], 0.035, 1, 8), ochre);
  for (let i = 1; i < 17; i++) {
    const u = i / 19;
    const d = r - 1.6 + u * (1.6 - wide / 2) * (y / (y + 1)) * 1.18;
    k.add(
      bend([at(la - 0.032, d, u * (y + 1)), at(la + 0.032, d, u * (y + 1))], 0.02, 0.2, 6),
      ochre,
    );
  }
}

export function pit(fine = true, many: Many = 'all') {
  const o = new Room(fine, many);
  const mirror = new Mirror();
  const k = o.kit;
  const { r, high, hole, mouth, mouthHigh } = PIT;
  mirror.floor = o.mesh(
    new THREE.CircleGeometry(r + 0.3, 96).rotateX(-Math.PI / 2),
    o.worn(mirror.skin('pit-floor', floorLook, 0.006)),
    false,
  );
  // The sand, in from outside.
  const g = new THREE.PlaneGeometry(46, 44, 190, 190).rotateX(-Math.PI / 2).translate(0, 0, 12.2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, dunes(p.getX(i), p.getZ(i)));
  g.computeVertexNormals();
  o.mesh(g, o.worn(worked('pit-sand', sandLook)));
  // The wall, open where the fire was to leave.
  const gap = Math.asin(mouth / r);
  const wall = o.worn(worked('pit-wall', wallLook));
  o.mesh(
    new THREE.CylinderGeometry(r, r, high, 140, 1, true, gap, TAU - gap * 2).translate(
      0,
      high / 2,
      0,
    ),
    wall,
  );
  o.mesh(
    new THREE.CylinderGeometry(r, r, high - mouthHigh, 40, 1, true, -gap, gap * 2).translate(
      0,
      (high + mouthHigh) / 2,
      0,
    ),
    wall,
  );
  for (const s of [-1, 1])
    o.mesh(
      new THREE.BoxGeometry(0.7, mouthHigh + 0.4, 5).translate(
        s * (mouth + 0.35),
        mouthHigh / 2,
        Math.cos(gap) * r + 2.3,
      ),
      wall,
    );
  o.mesh(
    new THREE.BoxGeometry(mouth * 2 + 1.4, 0.7, 5).translate(
      0,
      mouthHigh + 0.35,
      Math.cos(gap) * r + 2.3,
    ),
    wall,
  );
  k.add(box(mouth * 2, 0.3, 0.35), ochre, place(0, mouthHigh - 0.15, Math.cos(gap) * r - 0.1));
  for (const s of [-1, 1])
    k.add(
      box(0.3, mouthHigh, 0.35),
      ochre,
      place(s * (mouth - 0.1), mouthHigh / 2, Math.cos(gap) * r - 0.1),
    );
  // The table over it: beams from the wall to the ring, daylight between them and the rocket.
  const top = new THREE.RingGeometry(hole, r + 0.4, 96).rotateX(Math.PI / 2).translate(0, high, 0);
  o.mesh(
    top,
    o.worn(
      worked(
        'pit-top',
        'float a = cFbm(w * 1.1); c = vec3(0.2, 0.13, 0.09) * (0.5 + 0.9 * a); r = 0.8; m = 0.3; h = a * 0.01;',
      ),
    ),
  );
  for (let i = 0; i < 24; i++) {
    const a = ((i + 0.5) / 24) * TAU;
    k.add(
      box(0.2, 0.55, r - hole),
      { ...iron, colour: '#5a4032' },
      place((Math.sin(a) * (r + hole)) / 2, high - 0.3, (Math.cos(a) * (r + hole)) / 2, a),
    );
  }
  k.add(tube(hole, hole, 0.8, 96, true), oxblood, place(0, high - 0.1, 0));
  k.add(hoop(hole, 0.1, 96), ochre, place(0, high - 0.5, 0));
  // The sky, over the ring and out of the mouth.
  const day = new THREE.MeshBasicMaterial({
    color: '#f0b478',
    toneMapped: false,
    side: THREE.DoubleSide,
  });
  o.mesh(
    new THREE.RingGeometry(PIT.body - 0.5, hole + 3, 64)
      .rotateX(Math.PI / 2)
      .translate(0, high + 6.5, 0),
    day,
    false,
  );
  const far = new THREE.MeshBasicMaterial({ toneMapped: false, side: THREE.DoubleSide });
  far.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 oP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\noP = position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 oP;')
      .replace(
        '#include <color_fragment>',
        `float ridge = 5.5 + 2.2 * abs(sin(oP.x * 0.16 + 1.0)) + 0.8 * sin(oP.x * 0.55); vec3 sky = mix(vec3(0.98, 0.76, 0.48), vec3(0.8, 0.47, 0.25), clamp(oP.y / 26.0, 0.0, 1.0));
       float bed = 0.9 + 0.12 * sin(oP.y * 4.0 + sin(oP.x) * 0.6); diffuseColor.rgb = mix(vec3(0.68, 0.36, 0.19) * bed, sky, smoothstep(ridge, ridge + 0.4, oP.y));`,
      );
  };
  o.mesh(new THREE.PlaneGeometry(120, 40).translate(0, 18, 34), far, false);
  rocket(k);
  saturn(o);
  DESK.a.forEach((a, i) => desk(o, a, i));
  walk(k);
  // The way there, in small stones, from one side of the mouth all round to the other. Asked 2026-12-29:
  // "keep that wall going like that with the illustration made of little pieces … all the way to the right".
  const turn = TAU - gap * 2 - 0.12;
  const [wide, tall] = [turn * (r - 0.06), 5.0];
  const pic = new THREE.CylinderGeometry(
    r - 0.06,
    r - 0.06,
    tall,
    200,
    1,
    true,
    Math.PI - turn / 2,
    turn,
  );
  const uv = pic.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (1 - uv.getX(i)) * wide, uv.getY(i) * tall);
  o.mesh(
    pic.translate(0, 0.1 + tall / 2, 0),
    o.worn(
      mosaic(wide, tall, (c) => longWay(new Frieze(c, wide, tall)), {
        stone: 0.055,
        lost: 0.12,
        px: many === 'few' ? 70 : 110,
      }),
    ),
    false,
  );
  // Barrels by the mouth, the crates they live out of.
  for (let i = 0; i < 3; i++) {
    const a = 0.66 + i * 0.1;
    const d = 8.3 - 0.5 * (i % 2);
    const at = place(
      Math.sin(a) * d,
      sand(Math.sin(a) * d, Math.cos(a) * d) * 0.5,
      Math.cos(a) * d,
      i,
    );
    k.add(
      tube(0.33, 0.33, 0.95, 28),
      [oxblood, ochre, green, blue][i % 4],
      at.clone().multiply(place(0, 0.47, 0)),
    );
    for (const y of [0.02, 0.33, 0.64, 0.94])
      k.add(hoop(0.335, 0.015, 28), iron, at.clone().multiply(place(0, y, 0)));
  }
  for (const [x, z, a, s] of [
    [5.3, 4.2, 0.4, 0.7],
    [5.9, 3.6, 0.9, 0.62],
    [5.55, 3.95, 0.1, 0.5],
    [-3.9, 5.2, -0.5, 0.62],
  ]) {
    const y = s === 0.5 && x > 0 ? 0.72 : sand(x, z) * 0.7;
    k.add(box(s * 1.3, s, s), plank, place(x, y + s / 2, z, a));
    for (const e of [-1, 1])
      k.add(
        box(s * 1.36, 0.07, s + 0.05),
        PAINT.wood,
        place(x, y + s / 2 + e * (s / 2 - 0.08), z, a),
      );
    k.add(
      starPlate(0.1, 0.005, 0.002),
      red,
      place(x, y + s / 2, z, a).multiply(place(0, 0, s / 2)),
    );
  }
  // Cables that came down when nobody looked, and the lamps they have hung.
  for (let i = 0; i < 4; i++) {
    const a = 0.9 + i * 1.2;
    const [d0, d1] = [6.2 + odd(i), 4.4 + 2.2 * odd(i, 2)];
    const low = 6 + 1.5 * odd(i, 3);
    k.add(
      bend(
        [
          V(Math.sin(a) * d0, high - 0.4, Math.cos(a) * d0),
          V(Math.sin(a + 0.12) * (d0 + d1) * 0.5, low, Math.cos(a + 0.12) * (d0 + d1) * 0.5),
          V(Math.sin(a + 0.3) * d1, high - 1.0, Math.cos(a + 0.3) * d1),
        ],
        0.03,
        0.3,
        7,
      ),
      i % 3 ? iron : COPPER,
    );
  }
  for (const [x, y, z] of [
    [-4.6, 3.1, -2.6],
    [4.7, 3.3, -3.4],
    [-4.9, 3.4, 2.6],
  ]) {
    k.add(tube(0.01, 0.01, high - y - 0.3, 6), iron, place(x, (high + y) / 2, z));
    k.add(
      ball(0.11, 16),
      { colour: '#ffc67a', metal: 0, rough: 1, glow: 3, wood: -1 },
      place(x, y, z),
    );
    for (const e of [0, 1, 2])
      k.add(
        new THREE.TorusGeometry(0.15, 0.008, 6, 24).rotateY((e * Math.PI) / 3),
        brass,
        place(x, y, z),
      );
    k.add(tube(0.08, 0.1, 0.1, 16), brass, place(x, y + 0.17, z));
  }
  // The low sun through the mouth; daylight in a ring round the rocket.
  o.spot('#ffc58e', 620, [3.4, 9.2, 40], [-0.8, 0.8, -1.5], 0.26, 0.25, 90);
  o.spot('#ffdcb0', 330, [2.6, 24, 1.8], [0, 0, 0], 0.3, 0.3, 40);
  for (const [x, y, z] of [
    [-4.6, 3.1, -2.6],
    [4.7, 3.3, -3.4],
    [-4.9, 3.4, 2.6],
  ])
    o.point('#ffc07a', 15, x, y, z, 9);
  for (const a of DESK.a)
    o.point('#6affae', 5, Math.sin(a) * 5.9, 2.1, Math.cos(a) * 5.9, 4.5, 'most');
  o.point('#ffd0a0', 18, 0, 8.0, -4.5, 10);
  o.sky('#ffdcb4', '#7a4e34', 0.4);
  // The ring of light between the rocket and the table.
  const ring = beam(5.0, 5.8, 10.4, '#ffca90', 0.1, o.clock);
  ring.position.set(0, high - 0.2, 0);
  o.group.add(ring);
  o.air(
    [
      { at: [0, 2.6, 7.5], wide: 9, high: 5.5, k: 0.14 },
      { at: [0, 5.4, 0], wide: 6, high: 4, k: 0.13 },
      { at: [-3, 2, -5], wide: 9, high: 4, k: 0.07 },
    ],
    '#ffb880',
  );
  o.close();
  return Object.assign(o, { mirror, eye: [0, 2.6, 4.2] as [number, number, number], env: 0.72 });
}
