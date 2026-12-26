/**
 * The miners' pit above its floor (lib/art/miners-pit.ts): the stone seats round the ring, the people
 * on them, and the market on the level behind, under cloth and corrugated iron.
 */

import * as THREE from 'three';
import {
  type Bay,
  BOWLS,
  BOX,
  bays,
  chance,
  clearOfWay,
  crowd,
  LOW_STEPS,
  MARKET,
  rowAt,
  SEATS,
  SHAFT,
  TUNNEL,
  WAY,
} from '@/lib/art/miners-pit';
import { NOISE_ONLY, TAU } from './arena-kit';
import { PULSE } from './copper';
import { type P3, PIT_LIGHT, PitKit, TINT } from './pit-kit';

/** A band of stone from one ring to another, on both sides of the ways. */
function band(kit: PitKit, [r0, y0]: [number, number], [r1, y1]: [number, number]) {
  for (const side of [0, Math.PI]) {
    const [a0, a1] = [clearOfWay(r0), clearOfWay(r1)];
    const n = Math.ceil(((Math.PI * r1) / 1.5) * kit.fine);
    const g = new THREE.PlaneGeometry(1, 1, n, 1);
    const { position: p, uv } = g.attributes;
    for (let i = 0; i < p.count; i++) {
      const [u, v] = [uv.getX(i), uv.getY(i)];
      const [r, y, clear] = v < 0.5 ? [r0, y0, a0] : [r1, y1, a1];
      // From one way round to the other: the ways lie at -π/2 and π/2.
      const a = side - Math.PI / 2 + clear + (Math.PI - 2 * clear) * u;
      p.setXYZ(i, Math.cos(a) * r, y, Math.sin(a) * r);
    }
    kit.put(g, TINT.stone, 'stone');
  }
}

/** The seats, from the kerb of the ring up to the market's level, and the cut sides of the ways. */
function seats(kit: PitKit) {
  const steps: [number, number][] = [
    ...LOW_STEPS.map((s): [number, number] => [s.r, s.y]),
    ...Array.from({ length: SEATS.rows }, (_, k): [number, number] => [rowAt(k).r, rowAt(k).y]),
  ];
  let below = 0;
  steps.forEach(([r, y], i) => {
    band(kit, [r, below], [r, y]);
    const next = steps[i + 1]?.[0] ?? SHAFT.r + 1;
    band(kit, [r, y], [next, y]);
    // The sides of the ways, upright.
    for (const x of [-WAY, WAY])
      for (const s of [-1, 1]) {
        const z = (q: number) => s * Math.sqrt(q * q - WAY * WAY);
        const [z0, z1] = [z(r), z(next)];
        const cut = Math.max(1, Math.round((next - r) * 0.8));
        kit.sheet(
          [
            [x, 0, z0],
            [x, 0, z1],
            [x, y, z0],
            [x, y, z1],
          ],
          [cut, Math.max(1, Math.round(y * 0.8))],
          () => [0, 0, 0],
          TINT.stone,
          'stone',
          { open: 0.7 },
        );
      }
    below = y;
  });
  // The ring's own low kerb: old rail sleepers, open where the ways come in.
  const n = 44;
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * TAU;
    if (Math.abs(Math.cos(a)) * 13.9 < 1.5) continue;
    kit.here = new THREE.Matrix4()
      .makeRotationY(-a)
      .setPosition(Math.cos(a) * 13.95, 0, Math.sin(a) * 13.95);
    kit.box([0.3, 0.42 + 0.06 * chance(i, 1), 1.9], [0, 0, 0], TINT.timber, {
      turn: 0.03 * (chance(i, 2) - 0.5),
    });
  }
  kit.here = new THREE.Matrix4();
}

/** One stall, with what stands on its roof. */
function stall(kit: PitKit, b: Bay, storeys: number) {
  const id = b.seed;
  kit.here = new THREE.Matrix4().makeBasis(
    new THREE.Vector3(-Math.sin(b.a), 0, Math.cos(b.a)),
    new THREE.Vector3(0, 1, 0),
    new THREE.Vector3(Math.cos(b.a), 0, Math.sin(b.a)),
  );
  const w = 2 * MARKET.r * Math.tan(Math.PI / MARKET.bays) * 0.98;
  const [y0, zf, zb] = [MARKET.y, MARKET.r + 1.1, MARKET.back - 0.3];
  const top = y0 + 2.7 + 0.3 * chance(id, 1);
  const back = top + 0.7 + 0.3 * chance(id, 2);
  const cloth = (k: number): P3 => (chance(id, k) > 0.34 ? TINT.burgundy : TINT.canvas);
  for (const s of [-w / 2, w / 2]) {
    kit.rod([s, y0, zf], [s, top, zf], 0.075);
    kit.rod([s * 1.08, y0, zb], [s * 1.08, back, zb], 0.08, TINT.iron, 0.5);
    kit.rod([s, top - 0.05, zf], [s * 1.08, back - 0.05, zb], 0.05, TINT.iron, 0.6);
  }
  kit.rod([-w / 2, top - 0.04, zf], [w / 2, top - 0.04, zf], 0.055);
  if (b.roof === 'tole') kit.tole(-w * 0.54, w * 0.54, [top, zf - 0.6], [back, zb], id);
  else kit.awning(-w * 0.52, w * 0.52, [top + 0.05, zf - 0.55], [back, zb], cloth(4), id);
  if (b.open) {
    kit.box([w * 0.78, 0.92, 0.7], [0, y0, zf + 0.9], TINT.timber, { open: 0.75 });
    kit.box([w * 0.84, 0.07, 0.9], [0, y0 + 0.92, zf + 0.9], TINT.rust, { open: 0.85 });
    for (let k = 0; k < 5; k++) {
      const q = chance(id, k + 30);
      const x = (k / 4 - 0.5) * w * 0.66;
      const c = q > 0.75 ? TINT.rust : q > 0.45 ? TINT.ash : TINT.zinc;
      kit.box([0.26 + 0.24 * q, 0.2 + 0.32 * q, 0.32], [x, y0 + 0.99, zf + 0.9], c, {
        open: 0.8,
        turn: q * 2,
      });
    }
  } else kit.curtain([-w * 0.5, w * 0.5], [y0 + 0.05, top - 0.1], zf + 0.45, TINT.burgundy, id);
  kit.box([0.8, 0.75, 0.8], [-w * 0.3, y0, zb - 0.8], TINT.timber, { open: 0.5, turn: 0.3 });
  kit.box([1.1, 1.6, 0.7], [w * 0.3, y0, zb - 0.6], TINT.iron, { open: 0.5 });
  kit.lamp((chance(id, 6) - 0.5) * w * 0.4, top - 0.45, zf + 0.7);

  for (let k = 1; k <= Math.min(b.up, storeys); k++) {
    const y = y0 + k * MARKET.storey;
    const z = zf + 1.1 + 0.9 * (k - 1);
    const zw = SHAFT.r + 0.6;
    const high = 2.45;
    const side = Math.cos(b.a) > 0 ? 1 : -1;
    kit.box([w * 1.1, 0.12, zw - z], [0, y - 0.12, (z + zw) / 2], TINT.timber, { open: 0.8 });
    for (const s of [-w * 0.55, w * 0.55]) {
      kit.rod([s, y - MARKET.storey, z + 0.1], [s, y + high, z + 0.1], 0.06);
      kit.rod([s, y + high - 0.05, z + 0.1], [s, y + high + 0.6, zw], 0.05);
    }
    for (const h of [0.5, 1])
      kit.rod([-w * 0.55, y + h, z + 0.1], [w * 0.55, y + h, z + 0.1], 0.03);
    kit.rod(
      [-side * w * 0.55, y - MARKET.storey + 0.2, z + 0.1],
      [side * w * 0.55, y, z + 0.1],
      0.03,
    );
    const roof: [[number, number], [number, number]] = [
      [y + high, z - 0.35],
      [y + high + 0.65, zw],
    ];
    if ((id + k) % 2) kit.tole(-w * 0.58, w * 0.58, ...roof, id + k * 50);
    else kit.awning(-w * 0.57, w * 0.57, ...roof, cloth(k + 11), id + k);
    const shut = (id + k) % 3 === 0;
    kit.curtain(
      [-w * 0.55, w * (shut ? 0.55 : 0.12)],
      [y + 0.1, y + high - 0.1],
      z + 1.3,
      cloth(k + 14),
      id + k,
    );
    if (!shut) kit.lamp(w * 0.28, y + high - 0.45, z + 0.8);
  }
  kit.here = new THREE.Matrix4();
}

/** The box of honour: a timber floor over the seats, rugs hung over its front, a bench with cushions,
 * and three lengths of cloth on leaning poles that keep the sun off. */
function honour(kit: PitKit) {
  const { a, r, wide, deep, y } = BOX;
  kit.here = new THREE.Matrix4()
    .makeBasis(
      new THREE.Vector3(-Math.sin(a), 0, Math.cos(a)),
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(Math.cos(a), 0, Math.sin(a)),
    )
    .setPosition(Math.cos(a) * r, 0, Math.sin(a) * r);
  const w = wide / 2;
  const shade = { open: 0.3 };
  kit.box([wide, 0.26, deep], [0, y - 0.26, deep / 2], TINT.timber, shade);
  kit.box([wide + 0.3, 0.2, 0.3], [0, y - 0.1, 0.05], TINT.timber);
  for (let i = 0; i <= 6; i++) {
    const x = (i / 6 - 0.5) * (wide - 0.3);
    kit.rod([x, 0.6, 0.35], [x, y - 0.2, 0.2], 0.1, TINT.timber, 0.7);
    if (i < 6)
      kit.rod(
        [x, i % 2 ? 0.8 : y - 0.4, 0.3],
        [x + (wide - 0.3) / 6, i % 2 ? y - 0.4 : 0.8, 0.3],
        0.05,
        TINT.timber,
        0.7,
      );
  }
  // Rugs over the edge, the middle one the longest.
  for (const [x, half, drop, c] of [
    [-2.6, 0.85, 1.25, TINT.canvas],
    [0, 1.15, 1.8, TINT.burgundy],
    [2.6, 0.85, 1.25, TINT.canvas],
  ] as [number, number, number, P3][])
    kit.sheet(
      [
        [x - half, y - drop, -0.16],
        [x + half, y - drop, -0.16],
        [x - half, y + 0.14, -0.12],
        [x + half, y + 0.14, -0.12],
      ],
      [16, 6],
      (u, v) => [0, 0, -0.05 * (1 - v) * Math.sin(u * 14 + x)],
      c,
      'cloth',
      { hang: (_, v) => (1 - v) * 0.05 },
    );
  kit.rod([-w, y + 0.85, 0.12], [w, y + 0.85, 0.12], 0.045, TINT.rust);
  for (const x of [-w, -w / 2, w / 2, w])
    kit.rod([x, y, 0.12], [x, y + 0.85, 0.12], 0.045, TINT.rust);
  kit.box([wide * 0.74, 0.42, 0.8], [0, y, 2.2], TINT.timber, shade);
  for (const x of [-2.5, -1.35, 0, 1.35, 2.5])
    kit.box([0.95, 0.14, 0.75], [x, y + 0.42, 2.2], x ? TINT.canvas : TINT.burgundy, shade);
  kit.box([1.5, 1.95, 0.16], [0, y + 0.42, 2.75], TINT.timber, shade);
  // The cloth: up at the front, so the ring stays in view, and down behind.
  const top = y + BOX.cloth;
  for (const x of [-w - 0.1, -w / 3, w / 3, w + 0.1]) {
    kit.rod([x * 0.97, y - 0.2, 0.2], [x * 1.04, top + 0.15, -0.1], 0.07, TINT.timber);
    kit.rod([x, y - 0.2, deep], [x, top - 0.5, deep], 0.07, TINT.timber, 0.4);
  }
  kit.rod([-w * 1.05, top, -0.1], [w * 1.05, top, -0.1], 0.05, TINT.timber);
  for (const [i, c] of [TINT.burgundy, TINT.canvas, TINT.burgundy].entries()) {
    const x = -w * 1.05 + i * w * 0.7;
    kit.awning(x, x + w * 0.7, [top + 0.05, -0.35], [top - 0.5, deep + 0.2], c, 60 + i);
  }
  kit.curtain([-w, w], [y, top - 0.75], deep - 0.1, TINT.burgundy, 5);
  for (const s of [-1, 1])
    kit.curtain([s * w - 0.45, s * w + 0.45], [y + 0.1, top - 0.1], 0.05, TINT.burgundy, 9 + s);
  for (const x of [-2.4, 2.4]) {
    kit.rod([x, top - 0.45, 1.2], [x, top - 1, 1.2], 0.015);
    kit.lamp(x, top - 1.1, 1.2);
  }
  kit.here = new THREE.Matrix4();
}

/** An ore cart, standing on the rails at z. */
function cart(kit: PitKit, z: number, load: boolean) {
  kit.box([1.15, 0.85, 1.75], [0, 0.42, z], TINT.rust);
  kit.box([1.3, 0.09, 1.9], [0, 1.25, z], TINT.iron);
  for (const x of [-TUNNEL.gauge / 2, TUNNEL.gauge / 2])
    for (const s of [-0.6, 0.6]) {
      const wheel = new THREE.CylinderGeometry(0.24, 0.24, 0.1, 16).rotateZ(Math.PI / 2);
      kit.put(wheel.translate(x, 0.24, z + s), TINT.iron, 'solid');
    }
  for (let k = 0; load && k < 9; k++) {
    const lump = new THREE.IcosahedronGeometry(0.24 + 0.1 * chance(k, 1), 0);
    lump.translate(
      (chance(k, 2) - 0.5) * 0.7,
      1.33 + 0.1 * chance(k, 3),
      z + (chance(k, 4) - 0.5) * 1.3,
    );
    kit.put(lump, TINT.ash, 'solid');
  }
}

/** The timbered mouth the mine's own tunnel comes out of, at the end of the way behind you. */
function mouth(kit: PitKit) {
  const z = SHAFT.r - 0.5;
  const [x, h] = [TUNNEL.wide / 2 + 0.2, TUNNEL.high];
  for (const s of [-x, x]) {
    kit.box([0.42, h, 0.45], [s, 0, z], TINT.timber);
    kit.box([0.3, h * 0.94, 0.35], [s * 0.93, 0, z + 1.6], TINT.timber, { open: 0.3 });
  }
  kit.box([TUNNEL.wide + 1.4, 0.46, 0.55], [0, h, z], TINT.timber);
  kit.box([TUNNEL.wide + 1, 0.36, 0.4], [0, h - 0.1, z + 1.6], TINT.timber, { open: 0.3 });
  kit.lamp(-x + 0.1, h - 0.35, z - 0.5);
  kit.lamp(x - 0.1, h - 0.35, z - 0.5);
}

/** Great patched cloths strung across the shaft, with the light coming down between them, and two
 * strings of lamps. All of it hangs over the camera. */
function overhead(kit: PitKit) {
  const cloths: [number, number, number, number, number, P3][] = [
    [-26, -7, -21, 9, 17.5, TINT.burgundy],
    [26, 7, -21, 9, 17.5, TINT.burgundy],
    [-34, -12, -4, 13, 22, TINT.canvas],
    [34, 12, -4, 13, 22, TINT.burgundy],
  ];
  for (const [x0, x1, z, d, y, c] of cloths) {
    kit.sheet(
      [
        [x0, y + 3, z - d / 2],
        [x1, y, z - d / 2 + 2],
        [x0, y + 3, z + d / 2],
        [x1, y, z + d / 2 - 2],
      ],
      [36, 20],
      (u, v) => [
        0,
        -1.9 * 4 * v * (1 - v) * (0.6 + 0.4 * u) -
          0.8 * 4 * u * (1 - u) +
          0.05 * Math.sin(u * 26 + y) * Math.sin(v * 9),
        0,
      ],
      c,
      'torn',
      { hang: (u, v) => 0.5 * v * (1 - v) * u },
    );
    if (x0 < 0)
      for (const e of [z - d / 2 + 2, z + d / 2 - 2]) kit.rod([x1, y, e], [-x1, y, e], 0.035);
  }
  for (const [z, y] of [
    [-19, 14.6],
    [17, 14.6],
  ]) {
    const at = (k: number): P3 => {
      const u = k / 12;
      return [(u - 0.5) * 48, y - 2.2 * 4 * u * (1 - u), z];
    };
    for (let k = 0; k < 12; k++) {
      kit.rod(at(k), at(k + 1), 0.02);
      if (k % 2) {
        const [x, h] = at(k);
        kit.lamp(x, h - 0.2, z);
      }
    }
  }
}

/** The people: hooded, wrapped in cloth, some with a miner's lamp. They jump up at a heavy blow. */
function people(share: number, cheer: { value: number }): THREE.Object3D[] {
  const all = crowd(share);
  const robe = new THREE.LatheGeometry(
    [
      [0.4, 0],
      [0.41, 0.2],
      [0.33, 0.45],
      [0.31, 0.68],
      [0.27, 0.8],
      [0.14, 0.88],
      [0.16, 0.98],
      [0.155, 1.1],
      [0.09, 1.2],
      [0, 1.23],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
    share < 1 ? 8 : 12,
  );
  const p = robe.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    // Knees forward, a hunched back, folds in the cloth.
    const fold = 1 + (y < 0.7 ? 0.09 * Math.sin(Math.atan2(z, x) * 5) : 0);
    const knees = z > 0 && y < 0.42 ? 1.5 : 1;
    p.setXYZ(i, x * fold, y, z * fold * knees * 0.86 + 0.1 * y * y);
  }
  robe.computeVertexNormals();
  const n = all.length;
  const own = new Float32Array(n * 3);
  const mesh = new THREE.InstancedMesh(
    robe,
    new THREE.ShaderMaterial({
      uniforms: { uT: PULSE, uCheer: cheer },
      vertexShader: `attribute vec3 aOwn; uniform float uT; uniform float uCheer; varying vec3 vO; varying vec3 vN; varying vec3 vP; varying vec3 vOwn; varying vec3 vEye;
        void main(){ vO = position; vOwn = aOwn; vec3 p = position;
          float up = smoothstep(aOwn.x * 0.7, aOwn.x * 0.7 + 0.25, uCheer);
          p.y *= 1.0 + 0.34 * up; p.y += 0.10 * up * abs(sin(uT * 7.0 + aOwn.x * 20.0));
          p.x += 0.03 * p.y * sin(uT * (0.5 + aOwn.x) + aOwn.x * 40.0);
          vec4 w = instanceMatrix * vec4(p, 1.0); vP = w.xyz; vN = mat3(instanceMatrix) * normal;
          vEye = (inverse(modelViewMatrix) * vec4(0.0, 0.0, 0.0, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * w; }`,
      fragmentShader: `varying vec3 vO; varying vec3 vN; varying vec3 vP; varying vec3 vOwn; varying vec3 vEye; ${NOISE_ONLY} ${PIT_LIGHT}
        void main(){ vec3 n = normalize(vN); float k = vOwn.x;
          vec3 c = k < 0.34 ? vec3(0.085, 0.026, 0.024) : (k < 0.62 ? vec3(0.100, 0.066, 0.047) : (k < 0.85 ? vec3(0.066, 0.048, 0.040) : vec3(0.115, 0.066, 0.036)));
          c *= 0.7 + 0.6 * cFbm(vP * 3.0); c = mix(c, vec3(0.2, 0.125, 0.085), 0.25 * smoothstep(0.35, 0.0, vO.y));
          // The face, lost in the shade of the hood.
          float face = smoothstep(0.115, 0.075, length((vO.xy - vec2(0.0, 1.04)) * vec2(1.0, 0.85))) * step(0.0, vO.z); c *= 1.0 - 0.88 * face;
          float r = length(vP.xz); float inward = max(-dot(n.xz, vP.xz) / r, 0.0);
          vec3 lit = vec3(0.80, 0.60, 0.50) * 0.15 * (0.5 + 0.5 * n.y) + vec3(0.36, 0.205, 0.115) * inward * exp(-vP.y * 0.07);
          lit += vec3(3.0, 1.95, 1.15) * sunAt(vP) * max(dot(n, SUN), 0.0) * 0.62 * (1.0 - vOwn.z);
          lit += vec3(1.0, 0.50, 0.19) * 0.5 * smoothstep(${(MARKET.y - 3).toFixed(1)}, ${(MARKET.y + 1).toFixed(1)}, vP.y + 2.5 * vOwn.z) * (0.4 + 0.6 * max(-inward, -n.y + 0.4));
          gl_FragColor = vec4(dusty(c * lit, vP, vEye), 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }),
    n,
  );
  mesh.name = 'crowd';
  const to = new THREE.Object3D();
  const lamps: number[] = [];
  all.forEach(({ at, yaw, tall, tint, lamp, guest }, i) => {
    to.position.set(...at);
    to.rotation.y = yaw;
    to.scale.set(1, tall, 1);
    to.updateMatrix();
    mesh.setMatrixAt(i, to.matrix);
    own.set([tint, chance(i, 8), guest ? 1 : 0], i * 3);
    if (lamp) {
      const [x, z] = [Math.sin(yaw), Math.cos(yaw)];
      lamps.push(at[0] + x * 0.32, at[1] + 1.16 * tall, at[2] + z * 0.32);
    }
  });
  robe.setAttribute('aOwn', new THREE.InstancedBufferAttribute(own, 3));
  mesh.frustumCulled = false;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(lamps, 3));
  const heads = new THREE.Points(
    g,
    new THREE.PointsMaterial({
      color: '#ffb45e',
      size: 0.11,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  heads.frustumCulled = false;
  return [mesh, heads];
}

/** `light`: coarser cloth, fewer people and one storey less, for a phone. */
export function pitMarket(light = false) {
  const kit = new PitKit(light ? 0.55 : 1);
  seats(kit);
  for (const b of bays()) stall(kit, b, light ? 1 : 2);
  cart(kit, -24.2, true);
  cart(kit, -26.7, false);
  mouth(kit);
  honour(kit);
  for (const [x, z] of BOWLS) kit.fires.push(new THREE.Vector3(x, 1.4, z));
  overhead(kit);
  const group = kit.finish();
  const cheer = { value: 0 };
  group.add(...people(light ? 0.6 : 1, cheer));
  return { group, cheer };
}
