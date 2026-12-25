/**
 * The Lone Stone: a fight on top of one tall rock in the desert (lib/art/duel-arenas.ts). Its flat
 * top is a raked garden: rings of combed sand round a bare stone with one brush stroke cut in it. One
 * great arch of the same rock stands over the far side and frames the sun. The Force raises the
 * sand into a wall.
 */

import * as THREE from 'three';
import { ARENAS, FLOOR_R, FORCE, KERB, SAND_WALL, wallSpot, wallYaw } from '@/lib/art/duel-arenas';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import { MARS_GROUND } from '@/lib/art/space';
import {
  type ArenaView,
  bakeLight,
  blows,
  floorMesh,
  floorSkin,
  floorState,
  freeAll,
  heldFor,
  NEAR,
  NEAR_GLSL,
  specks,
  TAU,
  V,
} from './arena-kit';
import { cliffSlab } from './cliff';
import { AIR, AIR_GLSL, inAir } from './mars-air';
import { SAND, SAND_GLSL } from './mars-dunes';
import { chance } from './mars-land';
import { BEDDED, marsRock } from './mars-rock';

/** How high the stone stands over the desert (m). */
const HIGH = ARENAS.mesa.at[1] - MARS_GROUND;

/** Soft waves round the stone, for its edge: about -1 to 1. */
const wander = (a: number, k: number) =>
  Math.sin(a * 2 + k) * 0.45 + Math.sin(a * 5 + k * 2.3) * 0.3 + Math.sin(a * 11 + k * 4.1) * 0.25;
/** How far the top reaches at an angle: close by at the sides, so the drop is always in sight, and far
 * out behind the rival, where the arch stands. */
const rimAt = (a: number) => 17.6 + 2.2 * wander(a, 1.4) + 21 * Math.max(0, -Math.sin(a)) ** 1.6;

/** The top of the stone from the floor's edge outward, then over the rim and down its first ledges. */
function crown(): THREE.BufferGeometry {
  const around = 168;
  const pos: number[] = [];
  const uv: number[] = [];
  const rows: [number, number][] = [];
  // How far from the floor to the rim (0..1), then how far down the side (m).
  for (const u of [0, 0.06, 0.13, 0.22, 0.33, 0.45, 0.57, 0.69, 0.8, 0.9, 0.97, 1])
    rows.push([u, 0]);
  for (const d of [0.5, 1.4, 1.7, 3.2, 5, 5.4, 7.4, 9.6, 10, 12.6, 15.6, 16, 19.5, 24, 30])
    rows.push([1, d]);
  const r = chance(12);
  for (const [u, d] of rows)
    for (let i = 0; i <= around; i++) {
      const a = (i / around) * TAU;
      const rim = rimAt(a);
      let out = FLOOR_R + 0.35 + (rim - FLOOR_R - 0.35) * u;
      // Low steps where the beds have split away, lying round the floor like worn shelves.
      const shelf = Math.floor(u * 4 + 0.7 * wander(a, 3.1) + 0.6);
      let y = u === 0 ? -0.05 : 0.07 * shelf + 0.1 * wander(a * 1.5, u * 9) * u;
      // The rim: a broken lip of harder rock, low enough to look over, open here and there.
      const lip =
        THREE.MathUtils.smoothstep(u, 0.8, 0.9) *
        (1 - 0.5 * THREE.MathUtils.smoothstep(u, 0.97, 1));
      y += lip * 0.5 * Math.max(0, 0.35 + wander(a * 2, 5.7) + 0.5 * wander(a * 7, 1.3));
      // Never so high that it stands in the camera's way.
      y = Math.min(y, KERB - 0.05);
      if (d > 0) {
        const bed = Math.floor(d / 5);
        // Ledges stand out and gullies cut in, more the further down.
        out +=
          0.16 * d +
          (d % 5 < 1 ? 0.9 : -0.5) +
          1.1 * wander(a * 1.5, bed * 2.1) * Math.min(1, d / 3);
        y = 0.25 - d;
      }
      out += (r() - 0.5) * 0.12;
      pos.push(Math.cos(a) * out, y, Math.sin(a) * out);
      uv.push(-(BEDDED + HIGH + y * 5), 0);
    }
  const index: number[] = [];
  const n = around + 1;
  for (let j = 0; j < rows.length - 1; j++)
    for (let i = 0; i < around; i++) {
      const [p, q] = [j * n + i, (j + 1) * n + i];
      index.push(p, p + 1, q, q, p + 1, q + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** Where the arch stands, how wide it reaches to each side, and how high its middle is. */
export const ARCH = { z: -25.5, half: 17, high: 21 };
/** One bow of rock, thick at its feet and worn thin over the middle. */
function arch(): THREE.BufferGeometry {
  const [long, round] = [110, 30];
  const pos: number[] = [];
  const uv: number[] = [];
  for (let i = 0; i <= long; i++) {
    const u = i / long;
    const a = Math.PI * u;
    // It leans a little and is higher on one side, as worn rock is.
    const mid = V(
      -Math.cos(a) * ARCH.half * (1 + 0.05 * Math.sin(a * 3)),
      -3 + (ARCH.high + 3) * Math.sin(a) ** 0.72 * (1 + 0.07 * Math.cos(a)),
      ARCH.z + 1.6 * Math.sin(a * 2),
    );
    const foot = 1 - Math.sin(a);
    const thick = 2.3 + 0.35 * Math.sin(u * 17) + 4.4 * foot ** 2.2;
    const out = V(-Math.cos(a), Math.sin(a), 0);
    for (let k = 0; k <= round; k++) {
      const b = (k / round) * TAU;
      const c = V(0, 0, 0)
        .addScaledVector(out, Math.cos(b))
        .add(V(0, 0, Math.sin(b) * 1.25));
      const y0 = mid.y + c.y * thick;
      // Its beds run straight through it from leg to leg, hard ones standing proud.
      const bed = Math.sin(y0 * 1.9) * 0.16 + Math.sin(y0 * 0.83 + 1) * 0.3;
      const rough = 0.22 * Math.sin(mid.x * 0.9 + b * 3) + 0.14 * Math.sin(y0 * 2.7 + b * 5);
      const p = mid.clone().addScaledVector(c, thick + bed + rough);
      pos.push(p.x, p.y, p.z);
      uv.push(-(BEDDED + HIGH + p.y * 5), 0);
    }
  }
  const index: number[] = [];
  const n = round + 1;
  for (let i = 0; i < long; i++)
    for (let k = 0; k < round; k++) {
      const [p, q] = [i * n + k, (i + 1) * n + k];
      index.push(p, q, p + 1, p + 1, q, q + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** Combed sand, a bare stone in it, and one stroke of a great brush cut in the stone. */
const LOOK = `
  float far = length(vAirP - cameraPosition);
  float wide = cFbm(vec3(vF * 0.16, 2.0)); float mid = cFbm(vec3(vF * 0.7, 5.0)); float fine = cFbm(vec3(vF * 3.1, 8.0));
  // The stone, its beds showing as long contours, like the grain of cut wood.
  float bed = vF.x * 0.35 + vF.y * 0.12 + 2.6 * wide; float grain = cNoise(vec3(bed * 6.0, 1.0, 3.0)) * 0.6 + cNoise(vec3(bed * 21.0, 4.0, 1.0)) * 0.4;
  vec3 stone = mix(vec3(0.21, 0.075, 0.036), vec3(0.50, 0.235, 0.115), smoothstep(0.28, 0.72, grain)) * (0.72 + 0.56 * fine);
  float stoneHigh = 0.03 * mid + 0.012 * fine + 0.01 * grain;
  // The combed rings: round the middle, and round the two stones where the fighters start.
  float d0 = r; float d1 = length(vF - vec2(0.0, 7.0)); float d2 = length(vF + vec2(0.0, 7.0));
  float near = min(d1, d2); float own = step(near, 2.9);
  float d = mix(d0, near, own); float comb = 0.5 + 0.5 * cos(d * 6.2832 / 0.34);
  float gap = abs(near - 2.9);
  float worn = smoothstep(0.35, 0.62, wide + 0.25 * (mid - 0.5));
  float bare = max(smoothstep(3.55, 3.4, r + 0.12 * (mid - 0.5)), smoothstep(0.95, 0.85, near + 0.08 * (mid - 0.5)));
  float shore = smoothstep(11.7, 12.5, r + 1.1 * (wide - 0.5) + 0.5 * (mid - 0.5));
  float sandy = (1.0 - bare) * (1.0 - shore);
  vec3 sand = marsSand(vAirP.xz, far) * (0.86 + 0.26 * fine);
  float keep = (1.0 - 0.75 * worn) * smoothstep(0.0, 0.16, gap) * smoothstep(0.06, 0.012, px);
  float ridge = comb * keep;
  sand *= mix(1.0, 0.66 + 0.5 * comb, keep);
  // A blow blows the sand up along its ring.
  float s = struck(vF); sand *= 1.0 + 0.35 * min(s, 1.5);
  diffuseColor.rgb = mix(stone, sand, sandy);
  fHigh = mix(stoneHigh, 0.045 * ridge + 0.006 * fine, sandy) + 0.05 * sandy;
  // The brush stroke: one circle, thick where it starts, broken into hairs where it ends.
  float turn = fract((a + 2.2) / 6.2832); float body = mix(0.36, 0.10, turn) + 0.05 * (cNoise(vec3(a * 3.0, 1.0, 2.0)) - 0.5);
  float hairs = cNoise(vec3((r - 2.3) * 26.0, a * 1.3, 7.0)); float dry = smoothstep(0.35, 1.0, turn);
  float brush = smoothstep(body + px, body - px, abs(r - 2.35 - 0.10 * sin(a * 2.0 + 0.6))) * smoothstep(0.0, 0.012, turn) * smoothstep(0.97, 0.93, turn);
  brush *= mix(1.0, smoothstep(0.42, 0.6, hairs), dry);
  float ember = 0.10 + 0.32 * pow(floorBreath(turn * 1.6), 1.5) + 1.8 * s;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.045, 0.018, 0.012), 0.92 * brush); fHigh -= 0.05 * brush;
  fGlow += vec3(1.0, 0.27, 0.05) * brush * ember * (0.55 + 0.7 * hairs);
  // Thin cracks in the bare stone and the shelf light only when a blow goes through them.
  float crack = smoothstep(0.018 + px * 0.5, 0.0, abs(cFbm(vec3(vF * 0.42, 9.0)) - 0.5)) * (1.0 - sandy);
  diffuseColor.rgb *= 1.0 - 0.6 * crack; fHigh -= 0.03 * crack;
  fGlow += vec3(1.0, 0.33, 0.07) * crack * (0.9 * s);
  // Where the wall is about to rise, the sand draws itself into a line.
  if (uForce.z >= 0.0 && uForce.z < ${FORCE.mesa.over.toFixed(2)}) {
    vec2 to = uFrom - uForce.xy; to = length(to) > 0.01 ? normalize(to) : vec2(0.0, 1.0);
    vec2 q = vF - uForce.xy; float z = dot(q, to); float x = dot(q, vec2(to.y, -to.x));
    float b = ${SAND_WALL.bend.toFixed(1)}; float off = b - length(vec2(x, b - z)); float along = abs(atan(x, b - z) * b);
    float line = exp(-off * off * 2.2) * smoothstep(${FORCE.mesa.r.toFixed(1)} + 0.6, ${FORCE.mesa.r.toFixed(1)} - 0.4, along) * smoothstep(${FORCE.mesa.over.toFixed(2)}, ${FORCE.mesa.land.toFixed(2)}, uForce.z);
    diffuseColor.rgb = mix(diffuseColor.rgb, sand * 1.25, line * 0.9); fHigh += 0.2 * line;
    fGlow += vec3(1.0, 0.5, 0.16) * line * 0.5 * smoothstep(${FORCE.mesa.wind.toFixed(2)}, 0.1, uForce.z);
  }`;

/** The wall of sand the Force calls up: a bent curtain that pours upward and falls back. */
function sandWall() {
  const { bend, high } = SAND_WALL;
  const r = FORCE.mesa.r;
  const g = new THREE.PlaneGeometry(1, 1, 64, 24);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = (p.getX(i) * 2 * (r + 0.7)) / bend;
    const y = p.getY(i) + 0.5;
    // Its ends come toward the one it hides; its crest leans over them a little.
    const b = bend - 0.7 * y * y;
    p.setXYZ(i, Math.sin(a) * b, y * high, bend - Math.cos(a) * b);
  }
  g.computeVertexNormals();
  const up = { value: 0 };
  // The middle sheet is thick sand that hides what stands behind it; the ones round it only drift.
  const layer = (seed: number, out: number, thick = false) => {
    const m = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        uniforms: { ...AIR, uUp: up, uNear: NEAR },
        vertexShader: `uniform float uUp; uniform float uAirT; varying vec2 vU; varying vec3 vW; varying vec3 vN;
          void main(){ vU = uv; vec3 p = position; p.y *= mix(0.05, 1.0, uUp);
            p.z += ${out.toFixed(2)} + 0.16 * sin(p.x * 2.3 + uAirT * 3.0 + p.y * 1.7) * uv.y; vN = normalize(mat3(modelMatrix) * normal);
            vec4 w = modelMatrix * vec4(p, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
        fragmentShader: `uniform float uUp; varying vec2 vU; varying vec3 vW; varying vec3 vN; ${AIR_GLSL} ${NEAR_GLSL}
          void main(){
            float x = vU.x * 11.0 + ${seed.toFixed(1)}; float t = uAirT;
            float pour = airNoise(vec2(x * 1.7, vU.y * 2.4 - t * 2.6)) * 0.55 + airNoise(vec2(x * 5.0, vU.y * 5.0 - t * 4.4)) * 0.3 + airNoise(vec2(x * 15.0, vU.y * 9.0 - t * 6.5)) * 0.15;
            float ends = smoothstep(0.0, 0.12, vU.x) * smoothstep(1.0, 0.88, vU.x);
            float crest = smoothstep(1.02, 0.55, vU.y + 0.5 * (0.6 - pour));
            float a = ends * crest * smoothstep(0.02, 0.35, uUp) * (0.62 + 0.75 * pour) * veil();
            // The sun comes through where the sand is thin.
            float sunny = 0.5 + 0.5 * abs(dot(normalize(vN), uSun)); vec3 v = normalize(vW - cameraPosition);
            float through = pow(max(dot(v, uSun), 0.0), 3.0) * (1.0 - pour);
            vec3 c = mix(vec3(0.40, 0.20, 0.105), vec3(0.93, 0.62, 0.35), pour * sunny + 0.12 * vU.y);
            c = mix(c, vec3(1.0, 0.80, 0.48), 0.65 * through);
            ${thick ? 'if (a < 0.42) discard; a = 1.0;' : ''} gl_FragColor = vec4(c, clamp(a, 0.0, 0.97)); }`,
        transparent: !thick,
        depthWrite: thick,
        side: THREE.DoubleSide,
        fog: false,
        toneMapped: false,
      }),
    );
    if (!thick) m.renderOrder = 5;
    return m;
  };
  const group = new THREE.Group();
  group.add(layer(0, -0.22), layer(31, 0, true), layer(67, 0.22));
  group.visible = false;
  return { group, up };
}

export function mesaArena(): ArenaView {
  const plan = ARENAS.mesa;
  const group = new THREE.Group();
  const stage = new THREE.Group();
  stage.position.set(...plan.at);
  stage.rotation.y = plan.yaw;
  group.add(stage);
  // The sun as the arena sees it, for the light worked out in its rock.
  const sun = V(...MARS_LIGHT).applyAxisAngle(V(0, 1, 0), -plan.yaw);

  const rock = marsRock();
  const top = crown();
  // The edge is bare, dark rock with ore in it, so the eye finds the drop at once.
  const spot = top.attributes.position;
  const atEdge = (i: number) => {
    const [x, z] = [spot.getX(i), spot.getZ(i)];
    const out = Math.hypot(x, z) - rimAt(Math.atan2(z, x));
    return THREE.MathUtils.smoothstep(out, -2.6, -0.6);
  };
  bakeLight(top, sun, [[0, ARCH.high * 0.4, ARCH.z, 3]], [], (i) => 0.3 * atEdge(i));
  const edge = top.attributes.aBake;
  for (let i = 0; i < edge.count; i++) {
    const dark = atEdge(i);
    edge.setXY(i, edge.getX(i) * (1 - 0.45 * dark), edge.getY(i) * (1 - 0.7 * dark));
  }
  const bow = arch();
  bakeLight(bow, sun, [], []);
  for (const g of [top, bow]) {
    const m = new THREE.Mesh(g, rock);
    m.userData.rock = true;
    stage.add(m);
  }
  // The stone itself, down to the sand far below.
  const under = marsRock();
  under.flatShading = true;
  const slab = cliffSlab(
    { x0: -72, x1: 72, z0: -72, z1: 72, high: HIGH - 14, seed: 17, round: 72, flare: 46, back: 12 },
    V(...MARS_LIGHT),
    [],
    [],
    16,
  );
  const body = new THREE.Mesh(slab, under);
  body.position.set(plan.at[0], plan.at[1] - HIGH, plan.at[2]);
  group.add(body);

  const state = floorState();
  const floor = floorMesh(
    inAir(floorSkin('mesa', state, LOOK, SAND_GLSL), {
      key: 'duel-mesa',
      ownSand: true,
      flat: true,
      uniforms: { uDunes: SAND.uDunes },
    }),
  );
  const wall = sandWall();
  stage.add(floor, wall.group, specks(420, { r: 30, high: 12, colour: '#ffb870', rise: 0.05 }));
  const { wind, land, over } = FORCE.mesa;
  return {
    id: 'mesa',
    group,
    stage,
    step: blows(state),
    force(at, age, from = [0, 0]) {
      const [x, z] = wallSpot(at, from);
      state.uForce.value.set(x, z, age);
      state.uFrom.value.set(...from);
      const up = heldFor(age, wind, land, over);
      wall.up.value = up;
      wall.group.visible = up > 0;
      wall.group.position.set(x, 0, z);
      wall.group.rotation.y = wallYaw(at, from);
    },
    dispose: () => freeAll(group),
  };
}
