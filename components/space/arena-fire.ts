/**
 * The Ring of Fire: a fight at night in a dry field that burns all round you (lib/art/duel-arenas.ts).
 * The fire is the only light, so everyone is a dark figure with a burning edge. Behind your rival an old
 * ship lies on its side and burns the highest; its smoke hangs over the field, lit from below. The
 * Force is wildfire: a flame runs over the ground from you to your rival, and then all of it stands up.
 */

import * as THREE from 'three';
import { FIRE_RING, FLOOR_R, FORCE, fireHigh, wildfire } from '@/lib/art/duel-arenas';
import {
  type ArenaView,
  atNight,
  blows,
  floorSkin,
  floorState,
  freeAll,
  NOISE_ONLY,
  specks,
  TAU,
} from './arena-kit';
import { PULSE } from './copper';
import { fireWall, ringPath } from './fire-wall';
import { NOISE } from './hull-skin';
import { fires, type MarsFire } from './mars-fire';
import { chance } from './mars-land';

const SKY = 900;
const f = (n: number) => n.toFixed(4);
/** Where the old ship lies: a little to the side, so the fight never stands before all of it. */
const SHIP = { x: 4.5, z: -26.2, long: 11, r: 2.7 };

/** Which way it lies from the middle (radians, 0 along +z). */
const SHIP_WAY = Math.atan2(SHIP.x, SHIP.z);

/** How bright the fire is seen from a spot on the ground, and how it flickers. */
const LIT_GLSL = `
  uniform float uHeat; uniform float uT;
  float flicker(float k){ return 0.90 + 0.06 * sin(uT * 7.3 + k * 3.0) + 0.04 * sin(uT * 12.7 + k * 7.0); }
  float highAt(float a){ return ${f(FIRE_RING.high)} * (0.9 + 0.25 * sin(a * 3.0 + 0.8) + 0.18 * sin(a * 7.0 + 2.1)) + ${f(FIRE_RING.peak - FIRE_RING.high)} * exp(-pow((a - 3.14159) / 0.34, 2.0)); }
  float litAt(vec2 p){
    float r = length(p); float a = mod(atan(p.x, p.y) + 6.28318, 6.28318);
    float off = (r - ${f(FIRE_RING.r)}) / 4.6;
    float near = highAt(a) / ${f(FIRE_RING.high)} / (1.0 + off * off * (r > ${f(FIRE_RING.r)} ? 0.45 : 1.0));
    vec2 s = p - vec2(${f(SHIP.x)}, ${f(SHIP.z)});
    return (near + 9.0 / (1.0 + dot(s, s) / 28.0) * 0.35) * uHeat * flicker(floor(a * 2.0));
  }`;

function sky(uniforms: Record<string, THREE.IUniform>, light: boolean) {
  const way = new THREE.Vector3(SHIP.x, 0, SHIP.z).normalize();
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(SKY, 32, 24),
    new THREE.ShaderMaterial({
      uniforms,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader:
        'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec3 vD; ${NOISE}${LIT_GLSL}
        void main(){
          vec3 d = normalize(vD); float up = max(d.y, 0.0);
          vec3 c = mix(vec3(0.0085, 0.0085, 0.0078), vec3(0.0022, 0.0034, 0.0048), smoothstep(0.0, 0.5, up));
          float to = dot(normalize(d.xz + 1e-4), vec2(${f(way.x)}, ${f(way.z)}));
          // The smoke climbs and leans away with the wind; only its underside has the fire on it.
          vec3 q = vec3(d.x * 2.6 + up * 1.2, up * 3.2 - uT * 0.045, d.z * 2.6);
          float smoke = ${light ? 'cNoise(q * 1.6) * 0.65 + cNoise(q * 4.2 + 3.0) * 0.35' : 'cFbm(q * 1.9 + 0.25 * cNoise(q * 2.7 + uT * 0.02))'};
          float plume = exp(-(1.0 - to) * 9.0) * smoothstep(1.0, 0.1, up);
          float round = 0.16 * exp(-up * 9.0);
          float lit = (plume * exp(-up * 4.2) * 1.5 + round) * (0.10 + 1.3 * smoothstep(0.30, 0.85, smoke)) * uHeat * flicker(1.0);
          c *= 1.0 - 0.6 * smoothstep(0.4, 0.7, smoke) * (plume + round);
          c += vec3(0.235, 0.067, 0.015) * lit;
          // The land's own edge, black before the glow.
          float hill = 0.018 + 0.030 * cNoise(vec3(d.xz * 5.0, 2.0)) + 0.012 * cNoise(vec3(d.xz * 21.0, 6.0));
          c = mix(vec3(0.0035, 0.0024, 0.0020), c, smoothstep(hill - 0.002, hill + 0.002, d.y));
          c += (cHash(floor(gl_FragCoord.xyx)) - 0.5) * 0.0012;
          gl_FragColor = vec4(max(c, 0.0), 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }),
  );
  m.name = 'sky';
  m.renderOrder = -10;
  return m;
}

const EARTH_LOOK = `
  float slow = cNoise(vec3(vF * 0.22, 1.0)); float mid = cNoise(vec3(vF * 1.3, 4.0)); float fine = cNoise(vec3(vF * 7.0, 2.0)); float grain = cNoise(vec3(vF * 31.0, 7.0));
  float trod = smoothstep(${f(FLOOR_R + 1)}, ${f(FLOOR_R - 3)}, r + 1.6 * (slow - 0.5));
  // Dry earth, trodden hard inside, with straw in it, and burnt black toward the edge.
  float clod = cNoise(vec3(vF * 3.1 + mid, 9.0)); float crack = smoothstep(0.62, 0.95, clod) * trod;
  float straw = smoothstep(0.80, 0.92, cNoise(vec3(vF.x * 14.0 + 9.0 * slow, vF.y * 2.2 + 3.0 * mid, 3.0)));
  diffuseColor.rgb = mix(vec3(0.085, 0.060, 0.042), vec3(0.150, 0.108, 0.072), 0.55 * slow + 0.45 * mid) * (0.72 + 0.4 * fine + 0.2 * grain);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.24, 0.18, 0.10), straw * 0.55 * (1.0 - 0.5 * trod));
  float burnt = smoothstep(1.9, 0.0, abs(r - ${f(FIRE_RING.edge)}) + 1.4 * (mid - 0.5));
  diffuseColor.rgb *= (1.0 - 0.55 * crack) * (1.0 - 0.82 * burnt);
  fHigh = 0.030 * mid + 0.014 * fine + 0.003 * grain - 0.018 * crack; fRough = 0.95;
  float lit = min(litAt(vF), 1.7); vec3 warm = vec3(1.0, 0.42, 0.13);
  fGlow = diffuseColor.rgb * warm * lit * lit * (0.40 + 0.95 * fine) * 0.42;
  // Where the fight ends the ground itself still glows: embers in a line, fed by every blow.
  float s = struck(vF); float beat = floorBreath(0.0);
  float bed = smoothstep(0.42, 0.05, abs(r - ${f(FIRE_RING.edge)}) + 0.35 * (mid - 0.5));
  fGlow += vec3(1.0, 0.20, 0.028) * bed * smoothstep(0.42, 0.72, fine * 0.6 + grain * 0.4) * (0.75 + 0.5 * beat + 2.0 * s);
  fGlow += vec3(0.60, 0.17, 0.035) * s * (0.25 + smoothstep(0.55, 0.8, fine) + crack * 2.0);
  // The Force leaves its line burnt into the ground.
  if (uForce.z >= 0.0 && uForce.z < ${f(FORCE.fire.over)}) {
    vec2 ab = uForce.xy - uFrom; float l = max(length(ab), 0.01); vec2 w = ab / l; vec2 q = vF - uFrom;
    float along = dot(q, w); float aside = abs(dot(q, vec2(-w.y, w.x)) + 0.35 * (mid - 0.5));
    float got = l * clamp(uForce.z / ${f(FORCE.fire.wind)}, 0.0, 1.0);
    float on = smoothstep(-0.2, 0.2, along) * smoothstep(0.25, -0.1, along - got) * smoothstep(${f(FORCE.fire.over)}, ${f(FORCE.fire.land)}, uForce.z);
    diffuseColor.rgb *= 1.0 - 0.7 * on * smoothstep(0.7, 0.2, aside);
    fGlow += vec3(1.0, 0.24, 0.035) * on * (smoothstep(0.30, 0.0, aside) * (0.6 + 1.2 * fine) + 0.35 * exp(-aside * 1.4));
    // The spot it is meant for is ringed before it stands up there.
    float d = length(vF - uForce.xy); fGlow += vec3(1.0, 0.36, 0.08) * stroke(d - ${f(FORCE.fire.r)}, 0.035, px) * step(uForce.z, ${f(FORCE.fire.wind)});
  }`;

/** Dry grass: low and black between you and the fire, high and lit behind it. */
function grass(uniforms: Record<string, THREE.IUniform>, light: boolean) {
  const [inside, outside] = light ? [1500, 2600] : [3200, 6000];
  const r = chance(77);
  const at = new Float32Array((inside + outside) * 4);
  const look = new Float32Array((inside + outside) * 3);
  for (let i = 0; i < inside + outside; i++) {
    const low = i < inside;
    // It grows in tufts.
    const tuft = Math.floor(i / 7);
    const a = ((tuft * 0.618034) % 1) * TAU + (r() - 0.5) * 0.045;
    const u = ((tuft * 0.7548777) % 1) + (r() - 0.5) * 0.02;
    const d = low ? 14.6 + 8.6 * u : 25.4 + 34 * u * u;
    at.set(
      [Math.sin(a) * d, low ? 0.25 + 0.42 * r() : 0.9 + 1.7 * r() * r(), Math.cos(a) * d, r()],
      i * 4,
    );
    look.set([r() * TAU, (r() - 0.5) * 0.9, low ? 0.016 : 0.03], i * 3);
  }
  const blade = new THREE.BufferGeometry();
  // Three joints to a stalk, x across, y up.
  const p: number[] = [];
  const ix: number[] = [];
  for (let k = 0; k < 4; k++) p.push(-1 + k * 0.33, k / 3, 0, 1 - k * 0.33, k / 3, 0);
  for (let k = 0; k < 3; k++) ix.push(k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 1, k * 2 + 3, k * 2 + 2);
  const g = new THREE.InstancedBufferGeometry();
  blade.dispose();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(ix);
  g.setAttribute('aAt', new THREE.InstancedBufferAttribute(at, 4));
  g.setAttribute('aLook', new THREE.InstancedBufferAttribute(look, 3));
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms,
      side: THREE.DoubleSide,
      fog: false,
      vertexShader: `attribute vec4 aAt; attribute vec3 aLook; varying vec3 vC; ${NOISE_ONLY}${LIT_GLSL}
        void main(){
          float y = position.y; vec2 lean = vec2(sin(aLook.x), cos(aLook.x)) * aLook.y;
          // The fire draws the air in along the ground: everything bends toward it and trembles.
          float gust = cNoise(vec3(aAt.xz * 0.25, uT * 0.9)) - 0.35;
          lean += normalize(aAt.xz) * (length(aAt.xz) < ${f(FIRE_RING.r)} ? 1.0 : -1.0) * (0.25 + 0.5 * gust) + 0.06 * sin(uT * 5.0 + aAt.w * 40.0);
          vec3 w = vec3(aAt.x, aAt.y * y * (1.0 - 0.18 * dot(lean, lean)), aAt.z); w.xz += lean * aAt.y * y * y * 0.6;
          vec3 side = normalize(vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0]));
          w += side * position.x * aLook.z * (1.0 + 0.9 * step(0.8, aAt.w) * y);
          // Seen with the fire behind it a stalk is dark; seen with the fire before it, it is lit.
          vec3 eye = normalize(vec3(cameraPosition.x - w.x, 0.0, cameraPosition.z - w.z));
          vec2 fire = normalize(aAt.xz) * ${f(FIRE_RING.r)} - aAt.xz; float front = 0.5 + 0.5 * dot(normalize(fire), eye.xz);
          vC = mix(vec3(0.075, 0.052, 0.028), vec3(0.16, 0.115, 0.062), aAt.w) * vec3(1.0, 0.46, 0.17) * litAt(aAt.xz) * mix(0.10, 1.0, front) * (0.25 + 0.75 * y);
          gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(w, 1.0);
        }`,
      fragmentShader: `varying vec3 vC; void main(){ gl_FragColor = vec4(vC, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }),
  );
  m.frustumCulled = false;
  return m;
}

/** The old ship on its side: bare ribs, a few plates left on them, its keel dug in. */
function wreck() {
  const g = new THREE.Group();
  const iron = new THREE.MeshStandardMaterial({
    color: '#2a1a12',
    roughness: 0.75,
    metalness: 0.5,
    side: THREE.DoubleSide,
  });
  const r = chance(5);
  const { long, r: R } = SHIP;
  const wide = (u: number) => R * (0.45 + 0.55 * Math.sin(Math.PI * (0.18 + 0.7 * u)));
  const ribs = 9;
  for (let i = 0; i < ribs; i++) {
    const u = i / (ribs - 1);
    const torn = i === 3 || i === 6 ? 0.55 : 0.86 + 0.14 * r();
    const m = new THREE.Mesh(new THREE.TorusGeometry(wide(u), 0.13, 8, 28, Math.PI * torn), iron);
    m.position.set((u - 0.5) * long, -0.35, 0);
    m.rotation.set(0, Math.PI / 2 + (r() - 0.5) * 0.12, 0);
    g.add(m);
  }
  // Plates, each over a few ribs, the lower ones left.
  for (const [u0, u1, a0, a1] of [
    [0, 0.26, 0, 1.3],
    [0.24, 0.5, 0, 0.62],
    [0.5, 0.78, 0, 1.05],
    [0.76, 1, 0, 1.6],
    [0, 0.25, 2.2, 3.14],
    [0.62, 1, 2.35, 3.14],
  ]) {
    const p = new THREE.PlaneGeometry(1, 1, 8, 12);
    const at = p.attributes.position;
    for (let i = 0; i < at.count; i++) {
      const u = u0 + (u1 - u0) * (at.getX(i) + 0.5);
      const a = a0 + (a1 - a0) * (at.getY(i) + 0.5) * (0.9 + 0.1 * Math.sin(u * 40));
      const w = wide(u) + 0.12;
      at.setXYZ(i, (u - 0.5) * long, Math.sin(a) * w - 0.35, Math.cos(a) * w);
    }
    p.computeVertexNormals();
    g.add(new THREE.Mesh(p, iron));
  }
  const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, long * 1.15, 8), iron);
  spine.rotation.z = Math.PI / 2 - 0.05;
  spine.position.y = R * 0.86;
  const fin = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.6, 0.16), iron);
  fin.position.set(long * 0.52, 2.6, -0.2);
  fin.rotation.set(0.1, 0, -0.5);
  g.add(spine, fin);
  g.position.set(SHIP.x, 0, SHIP.z);
  g.rotation.set(0.06, 0.16, 0.05);
  return g;
}

/** Leaning poles of a line that no longer goes anywhere, their cables over the flames. */
function poles() {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: '#2c1d13', roughness: 0.95 });
  const tops: THREE.Vector3[] = [];
  for (const [x, z, h, lean] of [
    [-40, -20, 8.5, 0.07],
    [-22, -33, 8.8, -0.05],
    [-3, -45, 9, 0.04],
    [22, -48, 9.2, -0.08],
    [46, -44, 9, 0.03],
  ]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, h, 7), wood);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.13, 0.13), wood);
    p.position.set(x, h / 2 - 0.3, z);
    p.rotation.z = lean;
    arm.position.y = h * 0.42;
    p.add(arm);
    g.add(p);
    p.updateMatrix();
    tops.push(new THREE.Vector3(0, h * 0.43, 0).applyMatrix4(p.matrix));
  }
  tops.slice(1).forEach((b, i) => {
    const a = tops[i];
    for (const off of [-0.9, 0.9]) {
      const mid = a.clone().add(b).multiplyScalar(0.5);
      mid.y -= 1.9;
      const line = new THREE.QuadraticBezierCurve3(a.clone(), mid, b.clone());
      const t = new THREE.Mesh(new THREE.TubeGeometry(line, 20, 0.022, 4), wood);
      t.position.x = off;
      g.add(t);
    }
  });
  return g;
}

/** The longest a wildfire can run (m): right across the floor. */
const RUN = 2 * FLOOR_R;

export function fireArena(light = false): ArenaView {
  const group = new THREE.Group();
  const stage = new THREE.Group();
  group.add(stage);
  const uHeat = { value: 1 };
  const uT = PULSE;
  const state = { ...floorState(), uHeat, uT };

  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(70, 128).rotateX(-Math.PI / 2),
    atNight(floorSkin('fire', state, EARTH_LOOK, LIT_GLSL)),
  );
  floor.name = 'floor';

  // None before the ship: it stands dark against its own fire.
  const wall = fireWall(ringPath(FIRE_RING.r), {
    high: (u) => {
      const a = u * TAU;
      return fireHigh(a) * 1.7 * THREE.MathUtils.smoothstep(Math.abs(a - SHIP_WAY), 0.2, 0.36);
    },
    thick: 1.4,
    closed: true,
  });
  const edge = fireWall(ringPath(FIRE_RING.edge), {
    high: (u) => 0.34 + 0.3 * Math.sin(u * TAU * 5) * Math.sin(u * TAU * 3 + 1),
    thick: 0.2,
    closed: true,
  });
  // The ship burns by itself, the highest of all.
  const pyres: MarsFire[] = [
    { at: [SHIP.x - 1.2, 0.8, SHIP.z - 2], r: 4.2, high: FIRE_RING.peak * 1.9, lag: 1 },
    { at: [SHIP.x + 2.8, 0.4, SHIP.z - 1.6], r: 2.3, high: FIRE_RING.peak * 1.1, lag: 2.4 },
  ];
  // Blown away from you (m), which also gives the tallest tongues the room they lean into.
  const blown = new THREE.InstancedBufferAttribute(
    new Float32Array(pyres.flatMap(() => [-2, -4, 0, 0])),
    4,
  );
  // The Force: a line as long as the floor is wide, which burns only as far as it has to.
  const line = fireWall(
    [
      [0, 0, 0],
      [0, 0, RUN],
    ],
    // Low at your feet, so that the camera behind you never sees its end as an edge.
    { high: (u) => 0.3 + 2.3 * THREE.MathUtils.smoothstep(u, 0, 0.3), thick: 0.6 },
  );
  const stand = fires([{ at: [0, 0, 0], r: 1.05, high: 3.8 }]);
  const run = new THREE.Group();
  run.add(line.mesh, stand);
  run.visible = false;

  const lamps: [THREE.PointLight, number][] = [
    [new THREE.PointLight('#ff8a3c', 1, 70, 1.5), 1000],
    [new THREE.PointLight('#ff7a30', 1, 45, 1.6), 130],
    [new THREE.PointLight('#ff7a30', 1, 45, 1.6), 130],
    [new THREE.PointLight('#ff6a28', 1, 45, 1.6), 40],
  ];
  // Behind the ship, so it stands dark and its glow runs over the ground to you.
  lamps[0][0].position.set(SHIP.x - 1, 6.5, SHIP.z - 4);
  lamps[1][0].position.set(-20.5, 2.6, 2);
  lamps[2][0].position.set(20.5, 2.6, 2);
  lamps[3][0].position.set(0, 2.4, 21);
  const burst = new THREE.PointLight('#ff9a4a', 0, 14, 1.7);
  stage.add(
    sky({ uHeat, uT }, light),
    floor,
    grass({ uHeat, uT }, light),
    wreck(),
    poles(),
    wall.mesh,
    edge.mesh,
    fires(pyres, blown),
    run,
    burst,
    ...lamps.map(([l]) => l),
    new THREE.HemisphereLight('#1a2026', '#3a1a0a', 0.5),
    specks(light ? 220 : 420, {
      r: 24,
      high: 11,
      colour: '#ff8a3a',
      rise: 0.9,
      glow: 1.1,
      size: 0.03,
    }),
  );

  const beaten = blows(state);
  let heat = 0;
  let last: number | null = null;
  return {
    id: 'fire',
    group,
    stage,
    step(t, hits = []) {
      beaten(t, hits);
      const dt = last === null ? 0 : Math.max(0, Math.min(0.1, t - last));
      last = t;
      // Every heavy blow feeds it.
      heat = Math.max(heat * Math.exp(-dt * 1.7), ...hits.map((h) => h.power));
      uHeat.value = 1 + 0.55 * heat;
      for (let i = 2; i < blown.array.length; i += 4) blown.array[i] = heat;
      blown.needsUpdate = true;
      wall.burn(uHeat.value * 0.62);
      edge.burn(uHeat.value * 0.5);
      lamps.forEach(([l, power], i) => {
        const quick = 0.9 + 0.06 * Math.sin(t * 7.3 + i * 3) + 0.04 * Math.sin(t * 12.7 + i * 7);
        l.intensity = power * quick * uHeat.value;
      });
    },
    force(at, age, from = at) {
      state.uForce.value.set(at[0], at[1], age);
      state.uFrom.value.set(from[0], from[1]);
      const { got, up } = wildfire(age);
      const whole = Math.hypot(at[0] - from[0], at[1] - from[1]);
      // It starts a step before whoever calls it, not under their feet.
      const skip = Math.min(1.3, whole * 0.4);
      const long = whole - skip;
      run.visible = up > 0;
      burst.intensity = 60 * up * up;
      if (!run.visible) return;
      const a = Math.atan2(at[0] - from[0], at[1] - from[1]);
      run.position.set(from[0] + Math.sin(a) * skip, 0.02, from[1] + Math.cos(a) * skip);
      run.rotation.y = a;
      line.run((got * long) / RUN);
      line.up(up);
      stand.visible = got >= 1;
      stand.position.z = long;
      stand.scale.setScalar(Math.max(0.01, up));
      burst.position.set(at[0], 1.6, at[1]);
    },
    dispose() {
      freeAll(group);
    },
  };
}
