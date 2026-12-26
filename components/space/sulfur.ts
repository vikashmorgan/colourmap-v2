/**
 * The sulfur lakes (docs/specs/drive-space.md, "Round 24"; plan: lib/art/mars-sulfur.ts): jade and
 * lime pools with a touch of blue behind pale crusts, in sand that fades in three steps from near
 * white through yellow into the desert's own (mars-land.ts), with split rocks and salt mounds standing round them. One mesh of ground and one
 * of rocks for each field.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import { SHORE_STEPS, SULFUR, type SulfurField, sulfurAt, sulfurFar } from '@/lib/art/mars-sulfur';
import { bakeLight, rockShape } from './copper';
import { inAir } from './mars-air';
import { chance } from './mars-land';
import { marsRock } from './mars-rock';
import { later } from './slices';

const TAU = Math.PI * 2;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Water, crust and stained ground, from how far each point is from the shore. */
export function sulfurSkin(): THREE.MeshLambertMaterial {
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true });
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aSulfur; varying vec4 vSu;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSu = aSulfur;');
  };
  mat.customProgramCacheKey = () => 'sulfur';
  return inAir(mat, {
    key: 'sulfur',
    pars: 'varying vec4 vSu; float wet;',
    colour: `
      vec2 gp = vAirP.xz;
      float seen = smoothstep(1500.0, 150.0, length(vAirP - cameraPosition));
      float fine = airNoise(gp * 0.35) * 0.6 + airNoise(gp * 0.95 + 5.0) * 0.4;
      float broad = airNoise(gp * 0.045 + 3.0);
      float shore = vSu.x + (fine - 0.5) * 0.05 * seen + (broad - 0.5) * 0.05;
      wet = 1.0 - smoothstep(-0.012, 0.004, shore);
      // Two waters side by side, each paler where it is shallow.
      float jade = smoothstep(0.47, 0.53, vSu.y + (vSu.z - 0.5) * 0.35);
      float depth = smoothstep(0.0, 0.42, -shore);
      vec3 lime = mix(vec3(0.60, 0.56, 0.17), vec3(0.33, 0.40, 0.11), depth);
      vec3 green = mix(vec3(0.36, 0.44, 0.20), vec3(0.055, 0.15, 0.085), depth);
      vec3 water = mix(lime, green, jade);
      // A very light touch of blue, in slow drifts where it is deeper.
      float blue = smoothstep(0.35, 0.7, airNoise(gp * 0.012 + 21.0)) * depth;
      water = mix(water, vec3(0.10, 0.27, 0.34), 0.12 * depth + 0.26 * blue);
      // Thin crusts dividing the pools, and rafts of it adrift.
      float wall = smoothstep(0.034, 0.014, abs(vSu.y - 0.5) + (fine - 0.5) * 0.022 * seen);
      float raft = smoothstep(0.70, 0.78, fine * 0.55 + broad * 0.5) * smoothstep(-0.32, -0.04, shore);
      vec3 pale = mix(vec3(0.80, 0.60, 0.24), vec3(0.86, 0.75, 0.50), fine);
      // A thin pale lip of its own; behind it lies the desert's sand, paled by the lake (mars-land.ts).
      vec3 land = vec3(${SHORE_STEPS[0].colour.join(', ')}) * (0.84 + 0.24 * fine);
      float lip = 1.0 - smoothstep(0.02, 0.14, shore + (broad - 0.5) * 0.08);
      diffuseColor.a = max(wet, lip) * (1.0 - smoothstep(0.86, 0.97, vSu.w));
      vec3 crusted = pale * (0.8 + 0.35 * fine);
      float crust = max(wall, raft * 0.85) * wet;
      diffuseColor.rgb = mix(land, mix(water, crusted, crust), wet);
      // Under the Pirates' smoke the lake goes dark.
      diffuseColor.rgb *= mix(vec3(1.0), vec3(0.055, 0.075, 0.06), uGloom * wet);
      diffuseColor.rgb *= mix(1.0, 0.3, uGloom * (1.0 - wet));
      wet *= 1.0 - crust;`,
    light: `
      if (wet > 0.01) {
        // The sky lies on the water, broken by a slow ripple, and the low sun glints along it.
        vec3 look = normalize(vAirP - cameraPosition);
        vec2 wave = vec2(airNoise(vAirP.xz * 0.16 + uAirT * 0.35), airNoise(vAirP.zx * 0.16 - uAirT * 0.3)) - 0.5;
        vec3 up = normalize(vec3(wave.x * 0.09, 1.0, wave.y * 0.09));
        vec3 off = reflect(look, up);
        off.y = abs(off.y);
        float graze = pow(1.0 - max(dot(-look, up), 0.0), 3.0);
        reflectedLight.indirectDiffuse = mix(reflectedLight.indirectDiffuse, marsSky(off) * 0.62, wet * (0.05 + 0.6 * graze));
        reflectedLight.directDiffuse *= 1.0 - wet * 0.45 * graze;
        reflectedLight.indirectDiffuse += vec3(1.0, 0.72, 0.38) * wet * pow(max(dot(off, uSun), 0.0), 90.0) * 0.9;
      }`,
  });
}

/** The ground of one field: a round sheet, its rings closer where the shores are. */
export function sulfurGround(f: SulfurField): THREE.BufferGeometry {
  const rings = Math.round(38 + f.r * 0.06);
  const round = Math.round(rings * 2.1);
  const pos = [f.x, 0, f.z];
  const mid = sulfurAt(f, 0, 0);
  pos[1] = mid.y;
  const su = [mid.shore, mid.pool, f.deep, 0];
  for (let i = 1; i <= rings; i++)
    for (let j = 0; j < round; j++) {
      const far = i / rings;
      const a = ((j + (i % 2) / 2) / round) * TAU;
      const [dx, dz] = [Math.cos(a) * far * f.r, Math.sin(a) * far * f.r];
      const p = sulfurAt(f, dx, dz);
      pos.push(f.x + dx, p.y, f.z + dz);
      su.push(p.shore, p.pool, f.deep, sulfurFar(f, dx, dz));
    }
  const index: number[] = [];
  // Where it bends round something it has thinned out to nothing: nothing to draw there.
  const add = (...t: number[]) => {
    for (let i = 0; i < t.length; i += 3)
      if (t.slice(i, i + 3).some((k) => su[k * 4 + 3] < 0.98)) index.push(...t.slice(i, i + 3));
  };
  const at = (i: number, j: number) => 1 + (i - 1) * round + (j % round);
  for (let j = 0; j < round; j++) add(0, at(1, j + 1), at(1, j));
  for (let i = 1; i < rings; i++)
    for (let j = 0; j < round; j++) {
      const [a, b, c, d] = [at(i, j), at(i, j + 1), at(i + 1, j), at(i + 1, j + 1)];
      // Every other ring is turned half a step, so the seams never line up.
      if (i % 2) add(a, b, c, b, d, c);
      else add(a, d, c, a, b, d);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aSulfur', new THREE.Float32BufferAttribute(su, 4));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** Stones round a field: beige salt mounds in the shallows, orange split rocks on the shore. */
function stones(f: SulfurField, beige: boolean): THREE.BufferGeometry {
  const r = chance(700 + f.seed * 3 + (beige ? 1 : 0));
  const sun = V(...MARS_LIGHT);
  const parts: THREE.BufferGeometry[] = [];
  // Bigger ones round a bigger lake.
  const wide = Math.min(1.8, f.r / 200);
  const want = beige ? 22 : 13;
  for (let tries = 0; parts.length < want && tries < 900; tries++) {
    const a = r() * TAU;
    const far = 0.12 + 0.76 * Math.sqrt(r());
    const [dx, dz] = [Math.cos(a) * far * f.r, Math.sin(a) * far * f.r];
    const p = sulfurAt(f, dx, dz);
    if (beige ? p.shore < -0.12 || p.shore > 0.2 : p.shore < 0.12) continue;
    const size = (beige ? 2.4 + 6 * r() ** 2 : 5 + 15 * r() ** 2.2) * wide ** 0.7;
    if (sulfurFar(f, dx, dz) > 0.9) continue;
    const { geo, ore } = rockShape(
      {
        r: size,
        seed: Math.round(r() * 900),
        shape: beige ? [1, 0.7 + r() * 0.8, 1] : [1.35, 0.75 + r() * 0.5, 1.1],
        cuts:
          beige || r() < 0.5
            ? []
            : [{ n: V(r() - 0.5, 0.5, r() - 0.5).normalize(), h: size * 0.6, ore: true }],
      },
      beige ? 3 : 6,
      V(f.x + dx, p.y + size * 0.12, f.z + dz),
    );
    bakeLight(geo, sun, [], [], (i) => ore[i]);
    parts.push(geo);
  }
  const all = mergeGeometries(parts) as THREE.BufferGeometry;
  for (const g of parts) g.dispose();
  return all;
}

/** Every sulfur field, standing on y = 0. */
export function sulfurLakes(): THREE.Group {
  const group = new THREE.Group();
  const ground = sulfurSkin();
  const [beige, orange] = [0xb08a5a, 0x96522c].map((c) => {
    return marsRock(c);
  });
  for (const f of SULFUR) {
    later(() => {
      const lake = new THREE.Mesh(sulfurGround(f), ground);
      lake.userData.sulfur = f.id;
      // Over the sand, under everything else that is see-through.
      lake.renderOrder = -1;
      group.add(lake);
    });
    later(() => group.add(new THREE.Mesh(stones(f, true), beige)));
    later(() => group.add(new THREE.Mesh(stones(f, false), orange)));
  }
  return group;
}
