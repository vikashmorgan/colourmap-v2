/**
 * The Mars Rally's ground, drawn (docs/specs/drive-space.md, "Round 25: the Mars Rally"): the
 * cracked plain with its rocks' long shadows, blocky layered buttes, loose stones, the shallow lake
 * that mirrors them, and copper dome camps by the way. It is part of the Mars map: you see it from
 * the fight above, and fly down to it. Where everything stands is lib/art/space-rally-land.ts.
 */

import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import { MARS_GROUND } from '@/lib/art/space';
import {
  BUTTE_SHAPES,
  BUTTES,
  butteFoot,
  CAMPS,
  COURSE_LENGTH,
  courseAt,
  GATES,
  LAKE,
  lakeAt,
  nearCourse,
  PLAIN,
  PLAIN_H,
  PLAIN_W,
  plainHeights,
  rallyFloor,
  START_HALF,
  WAY_HALF,
} from '@/lib/art/space-rally-land';
import { copperSkin, Forge, halos, PULSE, UMBER } from './copper';
import { antennaMast, bandDome, domeCluster, domeTower, eyeDome, whips } from './flat-domes';
import { inAir } from './mars-air';
import { SAND, SAND_GLSL } from './mars-dunes';
import { chance, shoreGlsl } from './mars-land';
import { wayMap } from './rally-way';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/* ── The plain ─────────────────────────────────────────────── */

const SHADE = { w: 420, h: 320 };

/** The rocks' long shadows over the sand (red), and the sand banked and darkened at their feet
 * (green): worked out once. */
export function shadeMap(): Uint8Array<ArrayBuffer> {
  const { w, h } = SHADE;
  const out = new Uint8Array(w * h * 4);
  const sx = (PLAIN.x1 - PLAIN.x0) / w;
  const sz = (PLAIN.z1 - PLAIN.z0) / h;
  const flat = Math.hypot(MARS_LIGHT[0], MARS_LIGHT[2]);
  const away = [-MARS_LIGHT[0] / flat, -MARS_LIGHT[2] / flat];
  const fall = MARS_LIGHT[1] / flat;
  for (const b of BUTTES) {
    const reach = b.h / fall;
    const pad = b.r * 1.5;
    const ex = b.x + away[0] * reach;
    const ez = b.z + away[1] * reach;
    const i0 = Math.max(0, Math.floor((Math.min(b.x, ex) - pad - PLAIN.x0) / sx));
    const i1 = Math.min(w - 1, Math.ceil((Math.max(b.x, ex) + pad - PLAIN.x0) / sx));
    const j0 = Math.max(0, Math.floor((Math.min(b.z, ez) - pad - PLAIN.z0) / sz));
    const j1 = Math.min(h - 1, Math.ceil((Math.max(b.z, ez) + pad - PLAIN.z0) / sz));
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        const dx = PLAIN.x0 + (i + 0.5) * sx - b.x;
        const dz = PLAIN.z0 + (j + 0.5) * sz - b.z;
        const k = (j * w + i) * 4;
        const foot = Math.max(0, 1 - Math.max(0, Math.hypot(dx, dz) - b.r) / 42);
        out[k + 1] = Math.max(out[k + 1], foot * 255);
        const along = dx * away[0] + dz * away[1];
        if (along < 0) continue;
        const across = dx * away[1] - dz * away[0];
        // The top edge is broken, so its shadow's end is too.
        const top = reach * (0.86 + 0.14 * Math.sin(across * 0.09 + b.turn * 5));
        const wide = b.r * (1.02 - 0.2 * Math.min(1, along / top));
        const soft = 5 + along * 0.05;
        const side = Math.min(1, Math.max(0, (wide - Math.abs(across)) / soft + 0.5));
        const end = Math.min(1, Math.max(0, (top - along) / soft + 0.5));
        out[k] = Math.max(out[k], side * end * 255);
      }
    }
  }
  for (let k = 3; k < out.length; k += 4) out[k] = 255;
  return out;
}

export function plain(): THREE.Mesh {
  const heights = plainHeights();
  const pos = new Float32Array(PLAIN_W * PLAIN_H * 3);
  for (let j = 0; j < PLAIN_H; j++)
    for (let i = 0; i < PLAIN_W; i++) {
      const k = j * PLAIN_W + i;
      pos.set([PLAIN.x0 + i * PLAIN.cell, heights[k], PLAIN.z0 + j * PLAIN.cell], k * 3);
    }
  const index: number[] = [];
  for (let j = 0; j < PLAIN_H - 1; j++)
    for (let i = 0; i < PLAIN_W - 1; i++) {
      const a = j * PLAIN_W + i;
      const [b, c, d] = [a + 1, a + PLAIN_W, a + PLAIN_W + 1];
      // Nothing is drawn where the plain has sunk under the old desert.
      if (Math.max(heights[a], heights[b], heights[c], heights[d]) < -56) continue;
      index.push(a, c, b, b, c, d);
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  const map = new THREE.DataTexture(shadeMap(), SHADE.w, SHADE.h, THREE.RGBAFormat);
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  const mat = inAir(new THREE.MeshLambertMaterial({ color: 0xffffff }), {
    key: 'rally-plain',
    ownSand: true,
    flat: true,
    uniforms: {
      uDunes: SAND.uDunes,
      uShade: { value: map },
      uWay: { value: wayMap() },
      uPulse: PULSE,
      uLine: { value: new THREE.Vector4(GATES[0].x, GATES[0].z, GATES[0].yaw, START_HALF) },
      uPlain: {
        value: new THREE.Vector4(PLAIN.x0, PLAIN.z0, PLAIN.x1 - PLAIN.x0, PLAIN.z1 - PLAIN.z0),
      },
    },
    pars: `${SAND_GLSL}
      uniform sampler2D uShade; uniform vec4 uPlain; uniform vec4 uLine; uniform sampler2D uWay; uniform float uPulse;
      vec2 shade; float crust; vec3 wayGlow;
      vec2 cell2(vec2 i){ return vec2(airHash(i + 2.3), airHash(i + 8.9)); }
      // Baked mud: how near a crack is, and a number for the plate you stand on.
      vec2 cracks(vec2 p){
        vec2 n = floor(p); vec2 f = fract(p); vec2 mg; vec2 mr; float md = 8.0; float id = 0.0;
        for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
          vec2 g = vec2(float(i), float(j)); vec2 r = g + cell2(n + g) - f; float d = dot(r, r);
          if (d < md) { md = d; mr = r; mg = g; id = airHash(n + g + 5.5); } }
        md = 8.0;
        for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
          vec2 g = mg + vec2(float(i), float(j)); vec2 r = g + cell2(n + g) - f;
          if (dot(mr - r, mr - r) > 0.00001) md = min(md, dot(0.5 * (mr + r), normalize(r - mr))); }
        return vec2(md, id);
      }`,
    colour: `
      vec2 gp = vAirP.xz;
      float far = length(vAirP - cameraPosition);
      shade = texture2D(uShade, (gp - uPlain.xy) / uPlain.zw).rg;
      float big = airNoise(gp * 0.0031) * 0.6 + airNoise(gp * 0.011 + 9.0) * 0.4;
      vec3 red = vec3(0.47, 0.195, 0.085);
      vec3 gold = vec3(0.66, 0.35, 0.17);
      vec3 ground = mix(red, gold, smoothstep(0.28, 0.72, big));
      // Baked crust in plates, half buried by blown sand.
      vec2 bent = gp + 5.0 * vec2(airNoise(gp * 0.06), airNoise(gp * 0.06 + 40.0));
      float bare = smoothstep(0.62, 0.36, airNoise(gp * 0.0085 + 17.0)) * (1.0 - shade.g);
      crust = 0.0;
      if (far < 900.0) {
        vec2 c1 = cracks(bent * 0.052);
        float w1 = 0.016 + far * 0.00012;
        float show = smoothstep(900.0, 260.0, far) * (0.35 + 0.65 * bare);
        ground *= mix(1.0, 0.92 + 0.17 * c1.y, show);
        crust = smoothstep(w1, 0.0, c1.x) * show;
        // The lit lip of each plate, on the side toward the sun.
        ground += vec3(0.10, 0.055, 0.03) * smoothstep(w1 * 3.4, w1, c1.x) * (1.0 - crust) * show;
        if (far < 170.0) {
          vec2 c2 = cracks(bent * 0.23 + 3.0);
          crust = max(crust, 0.55 * smoothstep(0.05, 0.0, c2.x) * smoothstep(170.0, 50.0, far) * bare);
        }
      }
      ground *= 1.0 - 0.55 * crust;
      // The way: sand packed pale by those who raced before, darker where wheels ran.
      vec4 way = texture2D(uWay, (gp - uPlain.xy) / uPlain.zw);
      float rag = (airNoise(gp * 0.045) - 0.5) * 9.0 + (airNoise(gp * 0.2) - 0.5) * 3.0;
      float off = abs(way.x) + rag * 0.5;
      float on = smoothstep(${WAY_HALF.toFixed(1)} + 1.0, ${WAY_HALF.toFixed(1)} - 5.0, off);
      vec3 packed = vec3(0.70, 0.42, 0.225) * (0.93 + 0.14 * airNoise(vec2(way.x * 0.35, 3.0)) + 0.08 * airNoise(gp * 0.05));
      packed *= 1.0 - 0.2 * smoothstep(9.0, 3.0, abs(abs(way.x + rag * 0.3) - 15.0));
      ground = mix(ground, packed, on * 0.72);
      crust *= 1.0 - 0.8 * on;
      // Its edges are cracked, and what runs under Mars shows through: a wave of light goes ahead
      // of you, round and round, on the one beat.
      float beat = fract(uPulse * 0.16 - atan(way.z, way.y) / 6.2832);
      beat = pow(beat, 7.0) + 0.35 * smoothstep(0.18, 0.0, beat);
      float seam = abs(off - ${WAY_HALF.toFixed(1)});
      float vein = 0.0;
      // A rim of burnt rock, broken into plates, so the way stands out from the sand.
      float rim = smoothstep(9.5, 5.5, seam + rag * 0.4);
      float sandy = 1.0 - 0.85 * rim;
      ground = mix(ground, vec3(0.13, 0.058, 0.034) * (0.65 + 0.7 * airNoise(gp * 0.35)), rim * 0.88);
      if (far < 420.0 && seam < 16.0) {
        vec2 c3 = cracks(bent * 0.15 + 7.0);
        vein = smoothstep(0.075, 0.0, c3.x + 0.03 * airNoise(gp * 0.12)) * smoothstep(12.0, 4.0, seam) * smoothstep(420.0, 220.0, far);
        ground *= 1.0 - 0.5 * smoothstep(0.16, 0.06, c3.x) * smoothstep(14.0, 5.0, seam);
      }
      // From far off the cracks run together into one line.
      vein = max(vein, smoothstep(1.4 + far * 0.004, 0.0, seam) * smoothstep(120.0, 420.0, far) * 0.75);
      wayGlow = mix(vec3(0.42, 0.04, 0.002), vec3(1.0, 0.27, 0.03), min(1.0, beat) * vein) * vein * (0.9 + 2.0 * beat);
      wayGlow += vec3(0.34, 0.06, 0.008) * rim * beat;
      // Magma lying beside it, crust drifting on it and torn open.
      float lava = way.w + rag * 0.35;
      if (lava < 26.0) {
        float molten = smoothstep(0.7, -0.7, lava);
        float burnt = smoothstep(24.0, 3.0, lava + rag);
        ground = mix(ground, vec3(0.105, 0.048, 0.03) * (0.6 + 0.8 * airNoise(gp * 0.4)), burnt);
        vec2 run = gp + vec2(sin(gp.y * 0.05), cos(gp.x * 0.05)) * 5.0 + uPulse * vec2(1.6, 1.1);
        vec2 plate = cracks(run * 0.085);
        float shut = smoothstep(0.74, 0.54, airNoise(run * 0.035 + 40.0) + 0.012 * lava + 0.18 * (1.0 - plate.y));
        float skin = shut * smoothstep(0.02, 0.10, plate.x) * molten;
        float silk = airNoise(run * vec2(0.07, 0.31));
        float heat = 0.5 + 0.7 * silk + 0.4 * beat + 0.02 * min(-lava, 12.0);
        vec3 fire = mix(vec3(0.34, 0.016, 0.001), vec3(0.85, 0.11, 0.006), smoothstep(0.55, 1.05, heat));
        fire = mix(fire, vec3(1.5, 0.55, 0.08), smoothstep(1.05, 1.6, heat));
        ground = mix(ground, vec3(0.05, 0.026, 0.018), molten);
        sandy *= 1.0 - max(molten, 0.7 * burnt);
        wayGlow *= 1.0 - molten;
        wayGlow += fire * molten * (1.0 - skin) + skin * vec3(0.10, 0.012, 0.001);
        wayGlow += (1.0 - molten) * vec3(0.40, 0.065, 0.007) * exp(-max(lava, 0.0) / 6.0) * (0.5 + 0.4 * beat);
        crust *= 1.0 - molten;
      }
      // Ripples and streaks combed out by the wind, and grit under you.
      float warp = airNoise(gp * 0.03) * 7.0;
      float ripple = sin(gp.x * 0.62 + gp.y * 0.21 + warp);
      ground *= 1.0 + 0.10 * ripple * smoothstep(420.0, 50.0, far) * (1.0 - bare) * (1.0 - 0.8 * on);
      float streak = airNoise(vec2(gp.x * 0.008, gp.y * 0.07 + big * 5.0));
      ground = mix(ground, gold * 1.12, 0.38 * sandy * smoothstep(0.55, 0.85, streak));
      if (far < 60.0) {
        // Grit and small pebbles right under you.
        float peb = airNoise(gp * 5.0);
        ground *= 1.0 + (0.34 * (airNoise(gp * 11.0) - 0.5) - 0.3 * (1.0 - on) * smoothstep(0.74, 0.86, peb)) * smoothstep(60.0, 12.0, far);
      }
      if (far < 120.0) ground *= 0.88 + 0.24 * mix(0.5, airNoise(gp * 1.7), smoothstep(120.0, 15.0, far));
      // Soft pale sand banked on the rock's feet, dark close in.
      ground = mix(ground, gold * 0.95, 0.6 * smoothstep(0.1, 0.6, shade.g));
      ground *= 1.0 - 0.45 * smoothstep(0.75, 1.0, shade.g);
      // The lake's shore pales toward the water in three soft steps, as the green lakes' do.
      float wetD = length((gp - vec2(${LAKE.x.toFixed(1)}, ${LAKE.z.toFixed(1)})) / vec2(${LAKE.rx.toFixed(1)}, ${LAKE.rz.toFixed(1)}));
      float d = (wetD - 1.0) * ${((LAKE.rx + LAKE.rz) / 2).toFixed(1)} * 2.6 + rag * 1.6;
      ${shoreGlsl()}
      ground *= 0.93 + 0.14 * airNoise(gp * 0.9) * smoothstep(300.0, 60.0, far);
      // Where it sinks into the desert it is the desert's own sand.
      float low = smoothstep(15.0, 1.0, vAirP.y - (${MARS_GROUND.toFixed(1)})) * smoothstep(1.3, 1.6, wetD);
      ground = mix(ground, marsSand(gp, far), low);
      // The start line, chalked in squares across the sand and scuffed by tyres.
      vec2 st = gp - uLine.xy; vec2 at = vec2(dot(st, vec2(cos(uLine.z), -sin(uLine.z))), dot(st, vec2(sin(uLine.z), cos(uLine.z))));
      if (abs(at.x) < uLine.w && abs(at.y) < 5.0) {
        vec2 sq = floor(at / 2.5);
        float white = mod(sq.x + sq.y, 2.0);
        ground = mix(ground, mix(vec3(0.20, 0.10, 0.06), vec3(0.92, 0.78, 0.60), white), 0.62 * smoothstep(0.3, 0.62, airNoise(gp * 0.7) * 0.7 + airNoise(gp * 3.0) * 0.3));
      }
      float run = airNoise(vec2(gp.x * 0.009 + uAirT * 0.6, gp.y * 0.05 + big * 6.0));
      ground = mix(ground, gold * 1.2, sandy * smoothstep(0.66, 0.92, run) * (0.2 + 0.5 * stormHere()));
      diffuseColor.rgb = ground;`,
    emissive: 'totalEmissiveRadiance += wayGlow;',
    light: `
      reflectedLight.directDiffuse *= 1.08 * (1.0 - 0.94 * shade.r);
      reflectedLight.indirectDiffuse *= 1.0 - 0.3 * shade.r;`,
  });
  const m = new THREE.Mesh(geo, mat);
  m.position.y = MARS_GROUND;
  m.userData.plain = true;
  m.renderOrder = 2;
  return m;
}

/* ── The buttes ────────────────────────────────────────────── */

const hash = (a: number, b: number, c: number) => {
  const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return v - Math.floor(v);
};

/** How finely a butte is cut around: enough for its blocks to read, coarser on a phone. */
export const AROUND = { desk: 52, phone: 38 };

/**
 * One butte cut to a shape: beds of rock one over another, each split into blocks that stand in or
 * out, with deep cracks between them and a ledge at every bed. Radius 1 and height 1; its crack
 * and ledge shade is baked into its colours.
 */
export function butteShape(seed: number, around = AROUND.desk): THREE.BufferGeometry {
  // The beds, from the foot up: thick ones make cliffs, thin ones make ledges.
  const beds: { y0: number; y1: number; out: number; blocks: number }[] = [];
  let y = 0;
  for (let k = 0; y < 1; k++) {
    const thick = k % 3 === 2 ? 0.05 + 0.03 * hash(seed, k, 1) : 0.13 + 0.13 * hash(seed, k, 2);
    const y1 = y + thick > 0.95 ? 1 : y + thick;
    const lean = 1.1 - 0.34 * ((y + y1) / 2) ** 1.4;
    beds.push({
      y0: y,
      y1,
      out: lean * (k % 3 === 2 ? 1.05 : 0.93 + 0.12 * hash(seed, k, 3)),
      blocks: 5 + Math.floor(5 * hash(seed, k, 4)),
    });
    y = y1;
  }
  const TAU = Math.PI * 2;
  // Tall splits run through every bed and break the skyline.
  const towers = 6 + Math.floor(4 * hash(seed, 9, 9));
  const at = (a: number, bed: (typeof beds)[number], k: number) => {
    const u = a / TAU;
    const plan = 1 + 0.17 * Math.sin(a * 2 + seed) + 0.1 * Math.sin(a * 3 + seed * 2.7);
    const cut = (n: number, salt: number) => {
      const v = (u + 0.045 * Math.sin(a * 3 + salt) + hash(seed, salt, 5)) * n;
      const i = ((Math.floor(v) % n) + n) % n;
      const f = v - Math.floor(v);
      return { i, edge: Math.min(f, 1 - f) * (TAU / n) };
    };
    const t = cut(towers, 50);
    const b = cut(bed.blocks, k);
    const deep = Math.max(0, 1 - t.edge / 0.075);
    const thin = Math.max(0, 1 - b.edge / 0.045);
    const stand = 0.13 * (hash(t.i, seed, 6) - 0.5) + 0.09 * (hash(b.i, k, seed) - 0.5);
    return {
      r: bed.out * plan * (1 + stand - 0.17 * deep - 0.07 * thin),
      dark: Math.min(1, 0.85 * deep + 0.6 * thin),
      // Each tower stands to its own height; the lowest have lost their top beds.
      cap: 0.7 + 0.3 * hash(t.i, seed, 7) ** 0.6 - 0.1 * deep,
    };
  };
  const pos: number[] = [];
  const col: number[] = [];
  const rows: { bed: number; y: number; k: number; dark: number }[] = [
    { bed: 0, y: -0.15, k: 1.04, dark: 0.1 },
  ];
  beds.forEach((b, i) => {
    const d = b.y1 - b.y0;
    rows.push({ bed: i, y: b.y0 + d * 0.04, k: 0.965, dark: 0.55 });
    rows.push({ bed: i, y: b.y0 + d * 0.2, k: 1, dark: 0.12 });
    if (d > 0.17) rows.push({ bed: i, y: b.y0 + d * 0.6, k: 0.99, dark: 0 });
    rows.push({ bed: i, y: b.y0 + d * 0.92, k: 0.985, dark: 0 });
  });
  const n = around;
  for (const row of rows) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      const p = at(a, beds[row.bed], row.bed);
      const top = Math.min(row.y, p.cap);
      // Rounded in at a tower's own top.
      const over = Math.max(0, row.y - p.cap);
      const r =
        p.r *
        row.k *
        Math.max(0.25, 1 - over * 1.6) *
        (1 + 0.03 * (hash(i, row.y * 91, seed) - 0.5));
      pos.push(Math.cos(a) * r, top + 0.012 * (hash(i, seed, row.y * 37) - 0.5), Math.sin(a) * r);
      const shade =
        (1 - 0.72 * p.dark) * (1 - row.dark) * (0.72 + 0.28 * Math.min(1, row.y * 5 + 0.2));
      // Every block its own red.
      const tone = 0.86 + 0.28 * hash(Math.floor((i / n) * 9), row.bed, seed + 3);
      col.push(shade * tone, shade * tone * (0.94 + 0.1 * hash(row.bed, seed, 8)), shade * tone);
    }
  }
  const idx: number[] = [];
  for (let k = 0; k < rows.length - 1; k++)
    for (let i = 0; i < n; i++) {
      const [a, b] = [k * n + i, k * n + ((i + 1) % n)];
      idx.push(a, a + n, b, b, a + n, b + n);
    }
  // The top: slabs drawn in ring by ring toward the middle, where the splits close up.
  const rim = (rows.length - 1) * n;
  let ring = rim;
  for (const inn of [0.84, 0.5]) {
    // The towers' own heights level off quickly, so from the air it is a table, not a cut cake.
    const own = inn ** 4;
    for (let i = 0; i < n; i++) {
      const k = (rim + i) * 3;
      const a = (i / n) * TAU;
      const r = Math.hypot(pos[k], pos[k + 2]);
      const even = 0.66 + 0.1 * Math.sin(a * 2 + seed) + 0.05 * Math.sin(a * 5 + seed);
      const out = inn * (r * own + even * (1 - own));
      const lump = 0.012 * Math.sin(a * 3 + seed * 5 + inn * 9);
      pos.push(Math.cos(a) * out, pos[k + 1] * own + 0.93 * (1 - own) + lump, Math.sin(a) * out);
      const pale = 0.95 - 0.12 * hash(Math.floor((i / n) * 13), seed, inn * 10) * inn;
      col.push(pale, pale, pale);
    }
    const next = pos.length / 3 - n;
    for (let i = 0; i < n; i++) {
      const b = (i + 1) % n;
      idx.push(ring + i, next + i, ring + b, ring + b, next + i, next + b);
    }
    ring = next;
  }
  pos.push(0, 0.95, 0);
  col.push(0.95, 0.95, 0.95);
  for (let i = 0; i < n; i++) idx.push(ring + i, pos.length / 3 - 1, ring + ((i + 1) % n));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Red rock: beds of colour, varnish running down the faces, sand on every ledge. */
export function redRock(key = 'red-rock', vertexColors = true): THREE.MeshLambertMaterial {
  return inAir(
    new THREE.MeshLambertMaterial({ color: 0xb8623a, vertexColors, flatShading: true }),
    {
      key,
      ownSand: true,
      colour: `
      vec3 rn = normalize(cross(dFdx(vAirP), dFdy(vAirP)));
      float rfar = length(vAirP - cameraPosition);
      float up = vAirP.y + airNoise(vAirP.xz * 0.02) * 9.0;
      float bed = airNoise(vec2(up * 0.11, 3.0)) * 0.6 + airNoise(vec2(up * 0.42, 9.0)) * 0.4;
      diffuseColor.rgb *= 0.72 + 0.56 * bed;
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.60, 0.31, 0.17), 0.5 * smoothstep(0.62, 0.8, bed));
      float side = 1.0 - smoothstep(0.45, 0.8, abs(rn.y));
      vec2 face = vec2(abs(rn.x) > abs(rn.z) ? vAirP.z : vAirP.x, vAirP.y);
      // Dark varnish run down from the ledges.
      float runs = airNoise(vec2(face.x * 0.22, face.y * 0.018 + 5.0)) * 0.6 + airNoise(vec2(face.x * 0.7, face.y * 0.04)) * 0.4;
      diffuseColor.rgb *= 1.0 - 0.42 * smoothstep(0.52, 0.8, runs) * side;
      // Hairline breaks and grain, only where you can see them.
      float line = min(abs(airNoise(face * vec2(0.13, 0.05)) - 0.5), abs(airNoise(face * vec2(0.05, 0.21) + 7.0) - 0.5));
      diffuseColor.rgb *= 1.0 - 0.5 * smoothstep(0.022, 0.0, line) * smoothstep(900.0, 200.0, rfar) * side;
      diffuseColor.rgb *= mix(1.0, 0.8 + 0.4 * airNoise(face * 0.55), smoothstep(520.0, 90.0, rfar));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.50, 0.25, 0.12), 0.88 * smoothstep(0.6, 0.92, rn.y));`,
      light: 'reflectedLight.directDiffuse *= 1.35;',
    },
  );
}

/** The buttes, one drawing for each shape in each quarter of the plain, so the quarters behind you
 * cost nothing. */
export function buttes(around = AROUND.desk): THREE.Group {
  const group = new THREE.Group();
  const mat = redRock();
  const o = new THREE.Object3D();
  const midX = (PLAIN.x0 + PLAIN.x1) / 2;
  const midZ = (PLAIN.z0 + PLAIN.z1) / 2;
  for (let s = 0; s < BUTTE_SHAPES; s++) {
    const shape = butteShape(s * 3.7 + 1.9, around);
    for (let quarter = 0; quarter < 4; quarter++) {
      const mine = BUTTES.filter(
        (b) => b.shape === s && (b.x > midX ? 1 : 0) + (b.z > midZ ? 2 : 0) === quarter,
      );
      if (mine.length === 0) continue;
      const mesh = new THREE.InstancedMesh(shape, mat, mine.length);
      mine.forEach((b, i) => {
        o.position.set(b.x, MARS_GROUND + butteFoot(b), b.z);
        o.scale.set(b.r, b.h, b.r);
        o.rotation.y = b.turn;
        o.updateMatrix();
        mesh.setMatrixAt(i, o.matrix);
      });
      mesh.computeBoundingSphere();
      mesh.userData.buttes = mine.length;
      mesh.renderOrder = 1;
      group.add(mesh);
    }
  }
  return group;
}

/** Fallen blocks round the rocks' feet and stones over the open sand, none big on the way. */
export function stones(n = 620): THREE.InstancedMesh {
  const geo = mergeVertices(
    new THREE.IcosahedronGeometry(1, 1).deleteAttribute('uv').deleteAttribute('normal'),
  );
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const k = 0.72 + 0.5 * hash(i, 3, 1);
    p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k);
  }
  geo.computeVertexNormals();
  const mesh = new THREE.InstancedMesh(geo, redRock('red-stone', false), n);
  const r = chance(59);
  const o = new THREE.Object3D();
  let made = 0;
  while (made < n) {
    let x: number;
    let z: number;
    let s: number;
    if (r() < 0.55) {
      const b = BUTTES[Math.floor(r() * BUTTES.length)];
      const a = r() * 6.28;
      const d = b.r * 1.02 + 34 * r() ** 2;
      [x, z, s] = [b.x + Math.cos(a) * d, b.z + Math.sin(a) * d, 1.2 + 6.5 * r() ** 3];
    } else {
      const c = courseAt(r() * COURSE_LENGTH);
      const side = (r() - 0.5) * 420;
      [x, z, s] = [
        c.x + Math.cos(c.yaw) * side,
        c.z - Math.sin(c.yaw) * side,
        0.3 + 3.4 * r() ** 5,
      ];
    }
    if (s > 0.9 && nearCourse(x, z).off < 88) continue;
    if (lakeAt(x, z) > 0.2) continue;
    o.position.set(x, MARS_GROUND + rallyFloor(x, z) + s * 0.25, z);
    o.rotation.set(r() * 6, r() * 6, r() * 6);
    o.scale.set(s, s * (0.55 + 0.4 * r()), s * (0.8 + 0.4 * r()));
    o.updateMatrix();
    mesh.setMatrixAt(made++, o.matrix);
  }
  mesh.computeBoundingSphere();
  mesh.userData.stones = n;
  mesh.renderOrder = 1;
  return mesh;
}

/* ── The lake ──────────────────────────────────────────────── */

const MIRRORED = 10;

/** Shallow brown water that mirrors the sky and the nearest buttes, worked out in the water's own
 * drawing: each butte is a plain drum to the ray that bounces off the surface. */
export function lake(): THREE.Mesh {
  const near = [...BUTTES]
    .sort((a, b) => Math.hypot(a.x - LAKE.x, a.z - LAKE.z) - Math.hypot(b.x - LAKE.x, b.z - LAKE.z))
    .slice(0, MIRRORED);
  const mat = inAir(
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, toneMapped: false }),
    {
      key: 'rally-lake',
      uniforms: {
        uRock: {
          value: near.map(
            (b) => new THREE.Vector4(b.x, b.z, b.r * 0.94, MARS_GROUND + butteFoot(b) + b.h * 0.93),
          ),
        },
      },
      pars: `uniform vec4 uRock[${MIRRORED}];`,
      colour: `
        vec2 wp = vAirP.xz;
        vec3 eye = vAirP - cameraPosition; float away = length(eye); vec3 look = eye / away;
        float calm = smoothstep(700.0, 60.0, away);
        vec2 w1 = vec2(airNoise(wp * 0.16 + uAirT * 0.5), airNoise(wp * 0.16 + 31.0 - uAirT * 0.45)) - 0.5;
        vec2 w2 = vec2(airNoise(wp * 0.6 - uAirT * 0.9), airNoise(wp * 0.6 + 13.0 + uAirT * 0.8)) - 0.5;
        vec3 wn = normalize(vec3(w1.x * 0.07 + w2.x * 0.06 * calm, 1.0, w1.y * 0.07 + w2.y * 0.06 * calm));
        vec3 rd = reflect(look, wn); rd.y = max(rd.y, 0.02);
        vec3 seen = marsSky(normalize(rd)) * vec3(1.18, 0.98, 0.8);
        float first = 1e9;
        for (int i = 0; i < ${MIRRORED}; i++) {
          vec2 o = wp - uRock[i].xy; float a = dot(rd.xz, rd.xz); float b = dot(o, rd.xz);
          float q = b * b - a * (dot(o, o) - uRock[i].z * uRock[i].z);
          if (q <= 0.0) continue;
          // A drum's edge is a ruled line; rock's is not.
          float soft = smoothstep(0.0, 0.32, q / (a * uRock[i].z * uRock[i].z) + 0.5 * (airNoise(vec2(wp.x + wp.y, wp.x - wp.y) * 0.03) - 0.5));
          float t = (-b - sqrt(q)) / a;
          float y = vAirP.y + rd.y * t;
          if (t <= 0.0 || t >= first || y > uRock[i].w) continue;
          first = t;
          vec2 rn = normalize(o + rd.xz * t);
          float lit = 0.32 + 0.8 * max(dot(rn, normalize(uSun.xz)), 0.0);
          vec3 rock = vec3(0.56, 0.25, 0.13) * lit * (0.75 + 0.5 * airNoise(vec2(y * 0.12, 3.0)));
          rock = mix(rock, marsSky(normalize(rd)), 1.0 - exp(-t * 0.0009));
          soft *= smoothstep(uRock[i].w, uRock[i].w - 14.0, y);
          seen = mix(marsSky(normalize(rd)) * vec3(1.18, 0.98, 0.8), rock, soft);
        }
        float glance = 0.2 + 0.8 * pow(1.0 - max(dot(-look, wn), 0.0), 2.6);
        vec2 mid = (wp - vec2(${LAKE.x.toFixed(1)}, ${LAKE.z.toFixed(1)})) / vec2(${LAKE.rx.toFixed(1)}, ${LAKE.rz.toFixed(1)});
        float deep = clamp(1.0 - length(mid), 0.0, 1.0);
        // Pale over the shallows, a light touch of blue where it is deep.
        vec3 bed = mix(vec3(0.74, 0.52, 0.29), vec3(0.27, 0.245, 0.20), smoothstep(0.0, 0.38, deep));
        // Light nets on the bottom, near you.
        float net = 1.0 - abs(airNoise(wp * 0.5 + w1 * 3.0 + uAirT * 0.3) - 0.5) * 2.0;
        bed += vec3(0.07, 0.05, 0.025) * pow(net, 12.0) * smoothstep(130.0, 20.0, away);
        float glint = pow(max(dot(normalize(rd), uSun), 0.0), 260.0);
        diffuseColor.rgb = mix(bed, seen, glance) + vec3(1.0, 0.85, 0.6) * glint * 1.4;
        // Pale salt in rings along the shore.
        float edge = deep + (airNoise(wp * 0.05) - 0.5) * 0.05 + (airNoise(wp * 0.21) - 0.5) * 0.02;
        float ring = 0.6 + 0.4 * smoothstep(0.25, 0.5, abs(fract(edge * 46.0) - 0.5));
        float salt = smoothstep(0.075, 0.03, edge) * ring;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.80, 0.55), salt * 0.7);
        diffuseColor.a = max(mix(0.55, 0.97, max(glance, smoothstep(0.0, 0.25, deep))), salt) * smoothstep(0.0, 0.02, deep);`,
    },
  );
  const geo = new THREE.CircleGeometry(1, 64);
  geo.rotateX(-Math.PI / 2);
  geo.scale(LAKE.rx, 1, LAKE.rz);
  const m = new THREE.Mesh(geo, mat);
  m.position.set(LAKE.x, MARS_GROUND + LAKE.level, LAKE.z);
  m.userData.lake = true;
  m.renderOrder = 4;
  return m;
}

/* ── The camps ─────────────────────────────────────────────── */

/** Where the start's crescent springs from its towers, and how high each of its ribs bows (m). */
const START_ARCH = { from: 40, top: 44, under: 29 };

/** The crescent over the start: two ribs under a third, thin at the towers and deep in the middle,
 * every brace leaning up to the crown, a line of light along its underside. */
function startArch(f: Forge, half: number, foot: number) {
  const n = 18;
  const rib = (rise: number, z: number) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const u = (i / n) * 2 - 1;
      return V(u * half, foot + START_ARCH.from + rise * (1 - Math.abs(u) ** 2.1), z);
    });
  const run = (line: THREE.Vector3[], r: number, paint: 'copper' | 'burnt' | 'neon') =>
    f.pipe(
      line.map((p): [number, number, number] => [p.x, p.y, p.z]),
      r,
      paint,
      8,
    );
  const top = rib(START_ARCH.top, 0);
  const low = [-4, 4].map((z) => rib(START_ARCH.under, z));
  run(top, 1.5, 'copper');
  for (const line of low) {
    run(line, 1.1, 'burnt');
    for (let i = 1; i < n; i++) {
      f.bar(line[i], top[i], 0.55, 'burnt');
      // The next one in, towards the crown.
      const next = i < n / 2 ? i + 1 : i - 1;
      if (i !== n / 2) f.bar(line[i], top[next], 0.5, 'iron');
    }
  }
  for (let i = 1; i < n; i++) f.bar(low[0][i], low[1][i], 0.5, i % 2 ? 'burnt' : 'sand');
  run(rib(START_ARCH.under - 1.6, 0), 0.4, 'neon');
  for (let i = 2; i < n; i += 2) f.lamp(low[0][i].x, low[0][i].y - 2, 0, 24, 0.8, 7);
}

/** Copper dome camps by the way, and the start. Each is its own few drawings, lit by its own lamps
 * only: quick to work out, and those behind you cost nothing. */
export function camps(time: { value: number }): THREE.Group {
  const group = new THREE.Group();
  const sun = new THREE.Vector3(...MARS_LIGHT);
  const metal = copperSkin();
  const dark = copperSkin('umber');
  const spills: Forge['spills'] = [];
  const settle = (f: Forge, skin = metal) => {
    group.add(f.finish(sun, [], f.spills, skin));
    spills.push(...f.spills);
  };
  CAMPS.forEach((c, i) => {
    // Dark as the mines they belong to.
    const f = new Forge(false, UMBER);
    f.at(c.x, rallyFloor(c.x, c.z) - 1.5, c.z, c.turn, () => {
      if (i % 3 === 0) domeCluster(f, c.size);
      // One golden dome by the way, the rest dark.
      else if (i === 1) f.gilded(() => eyeDome(f, c.size));
      else if (i % 3 === 1) eyeDome(f, c.size);
      else bandDome(f, c.size);
      f.at(c.size * 1.7, 0, -c.size * 0.7, 0.6, () => bandDome(f, c.size * 0.45));
      f.at(-c.size * 1.6, 0, -c.size * 0.4, 0.9, () => antennaMast(f, c.size * 1.5, c.size * 0.4));
      f.at(-c.size * 0.4, 0, -c.size * 1.7, 0, () => whips(f, c.size * 1.1));
    });
    settle(f, dark);
  });
  // The start: two dome towers and a crescent of copper lattice between them, high over the line.
  const g = GATES[0];
  const f = new Forge();
  f.at(g.x, 0, g.z, g.yaw, () => {
    const foot = [-1, 1].map((side) => {
      const x = side * (START_HALF + 14);
      return rallyFloor(g.x + Math.cos(g.yaw) * x, g.z - Math.sin(g.yaw) * x) - 1;
    });
    [-1, 1].forEach((side, i) => {
      f.at(side * (START_HALF + 14), foot[i], 0, side * 0.4, () =>
        f.gilded(() => domeTower(f, 19, 62)),
      );
    });
    startArch(f, START_HALF + 14, (foot[0] + foot[1]) / 2);
  });
  settle(f);
  group.add(halos(spills, time));
  group.position.y = MARS_GROUND;
  group.userData.camps = CAMPS.length;
  return group;
}
