/**
 * The land over Mars's fight (docs/specs/drive-space.md, "Mars: the air, the land and the lights"):
 * dunes with wind ripples and craters, levelled where the city stands and wearing its shadows and
 * its spilled light; layered mesas and one great volcano on the horizon; rocks;
 * and the orange moon behind the dust.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { HARVEST, MINE } from '@/lib/art/deep-mine';
import { inTown, REBEL_TOWN } from '@/lib/art/faction-towns';
import { mossAt } from '@/lib/art/mars-formations';
import { cityFeet, levelAt, MARS_LIGHT, MARS_MAP, marsGroundMap } from '@/lib/art/mars-light';
import { OASIS } from '@/lib/art/mars-oasis';
import { FALLEN_RING, MARS_MOON } from '@/lib/art/mars-ring';
import { floorDip } from '@/lib/art/mars-sand';
import { SHORE_REACH, SHORE_STEPS, SULFUR } from '@/lib/art/mars-sulfur';
import { MOUND_FIELD } from '@/lib/art/mound-hunt';
import { MARS_GROUND, marsDishSpots } from '@/lib/art/space';
import { CANYON_LAND } from '@/lib/art/space-canyon-land';
import { bakeLight, type Cut, type RockLook, rockShape } from './copper';
import { AIR, AIR_GLSL, inAir } from './mars-air';
import { SAND, SAND_GLSL } from './mars-dunes';
import { MOSS_GLSL, marsRock, noMoss } from './mars-rock';
import { later } from './slices';

/** Repeatable chance, so the land is the same every time. */
export function chance(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

/** The ground round the sulfur lakes: `ground` pales in three soft steps, `d` metres from the water. */
export function shoreGlsl(): string {
  const n = (v: number) => v.toFixed(3);
  // Colour and cover in one, so each step melts into the next, and the last into bare sand.
  const step = (i: number) => {
    const { colour, cover } = SHORE_STEPS[Math.min(i, SHORE_STEPS.length - 1)];
    return `vec4(${colour.map(n).join(', ')}, ${n(i < SHORE_STEPS.length ? cover : 0)})`;
  };
  return `vec4 shore = ${step(0)};
      ${SHORE_STEPS.map(({ to }, i) => `shore = mix(shore, ${step(i + 1)}, smoothstep(${n(to - 17)}, ${n(to + 17)}, d));`).join('\n      ')}
      ground = mix(ground, shore.rgb, shore.a);`;
}

/** The sand itself. Its mesh says in `color` how richly moss grows and how level the sand lies. */
export function desertSkin(): THREE.MeshLambertMaterial {
  const map = new THREE.DataTexture(marsGroundMap(), MARS_MAP.w, MARS_MAP.h, THREE.RGBAFormat);
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  const m = MARS_MAP;
  return inAir(new THREE.MeshLambertMaterial({ vertexColors: true }), {
    key: 'desert',
    uniforms: {
      uDunes: SAND.uDunes,
      uMap: { value: map },
      uBox: { value: new THREE.Vector4(m.x0, m.z0, m.x1 - m.x0, m.z1 - m.z0) },
    },
    ownSand: true,
    flat: true,
    pars: `uniform sampler2D uMap; uniform vec4 uBox; vec2 sand;
      ${SAND_GLSL}${MOSS_GLSL}
      // A field of old craters, one to a square, worn soft: the light on each rim and bowl.
      float crater(vec2 p, float size){
        vec2 g = p / size; vec2 i = floor(g); vec2 f = fract(g) - 0.5;
        float r = airHash(i + 7.7);
        if (r < 0.72) return 0.0;
        f += (vec2(airHash(i + 1.3), airHash(i + 4.1)) - 0.5) * 0.4;
        float R = 0.1 + 0.3 * (r - 0.72);
        float d = length(f) / R;
        float side = dot(f / max(length(f), 1e-4), normalize(uSun.xz));
        return side * (smoothstep(0.2, 0.85, d) * smoothstep(1.05, 0.85, d) - 0.6 * smoothstep(0.9, 1.1, d) * smoothstep(1.8, 1.1, d));
      }`,
    colour: `
      vec2 gp = vAirP.xz;
      // The mine is a hole in the desert, with ground of its own.
      if (distance(gp, vec2(${MINE.x.toFixed(1)}, ${MINE.z.toFixed(1)})) < ${(MINE.out - 14).toFixed(1)}) discard;
      float far = length(vAirP - cameraPosition);
      vec2 inMap = (gp - uBox.xy) / uBox.zw;
      float on = step(0.0, inMap.x) * step(inMap.x, 1.0) * step(0.0, inMap.y) * step(inMap.y, 1.0);
      vec3 here = texture2D(uMap, clamp(inMap, 0.0, 1.0)).rgb * on;
      sand = here.rg;
      // The city's shadow thins out before it, so none is cut off at its edge.
      sand.r *= smoothstep(0.0, 300.0, distance(gp, vec2(${MINE.x.toFixed(1)}, ${MINE.z.toFixed(1)})) - ${MINE.out.toFixed(1)});
      vec3 ground = marsSand(gp, far);
      // Quiet where things stand: the great dunes belong to the open desert.
      ground *= 1.0 + 0.5 * crater(gp, 760.0) * (1.0 - sand.g);
      if (here.b > 0.0) {
        float d = (1.0 - here.b) * ${SHORE_REACH.toFixed(1)};
        d += ((airNoise(gp * 0.018 + 3.0) - 0.5) * 34.0 + (airNoise(gp * 0.07) - 0.5) * 9.0) * smoothstep(0.0, 30.0, d);
        ${shoreGlsl()}
      }
      diffuseColor.rgb = ground * mix(vec3(1.0), vec3(0.42, 0.32, 0.29), uGloom);
      // Moss on the sand, thick round the rocks; the low sun picks out one side of every fold.
      float lift; float rim;
      vec4 grow = moss(vec3(gp.x, 0.0, gp.y), smoothstep(0.0, 0.45, vColor.r), far, 1.0, lift, rim);
      vec2 gx = dFdx(gp); vec2 gy = dFdy(gp);
      vec2 slope = (dFdx(lift) * vec2(gy.y, -gy.x) + dFdy(lift) * vec2(-gx.y, gx.x)) / (gx.x * gy.y - gx.y * gy.x + 1e-6);
      float lean = clamp(-dot(slope, normalize(uSun.xz)) * 1.2, -0.3, 0.4) * smoothstep(500.0, 100.0, far);
      diffuseColor.rgb = mix(diffuseColor.rgb, grow.rgb * (0.72 + 0.5 * lift + lean), grow.a * 0.94);`,
    emissive: `
      // The dunes' own slopes catch the low sun: long lit backs, steep dark lees.
      normal = normalize((viewMatrix * vec4(marsDunes(vAirP.xz, vColor.g), 0.0)).xyz);`,
    light: `
      reflectedLight.directDiffuse *= 1.0 - 0.94 * sand.r;
      reflectedLight.indirectDiffuse *= 1.0 - 0.2 * sand.r;
      reflectedLight.indirectDiffuse += vec3(1.0, 0.46, 0.13) * sand.g * sand.g * (0.34 + 0.5 * uNight) * cityBreath(vAirP.xz);`,
  });
}

/** The desert floor: it only dips (nothing pokes above the flying floor), fine near the middle. */
export function desert(): THREE.Mesh {
  const seg = 190;
  const half = 9000;
  const geo = new THREE.PlaneGeometry(2, 2, seg, seg);
  geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  const feet = cityFeet();
  for (const s of marsDishSpots()) feet.push([s[0], s[2], 10]);
  // The sulfur fields lie level, so their edges meet the sand.
  for (const f of SULFUR) feet.push([f.x, f.z, f.r]);
  // Flat out to where the mine's own ground and the terraces' take over.
  feet.push([MINE.x, MINE.z, MINE.out], [HARVEST.x, HARVEST.z, HARVEST.out - 60]);
  feet.push([MOUND_FIELD.x, MOUND_FIELD.z, MOUND_FIELD.r]);
  const grown = new Float32Array(p.count * 3);
  const wide = (u: number) => Math.sign(u) * Math.abs(u) ** 1.7 * half;
  const lay = (i: number) => {
    // The middle of the grid sits between the dish fields and the city.
    const x = wide(p.getX(i)) + 700;
    const z = wide(p.getZ(i)) + 300;
    const level = levelAt(x, z, feet);
    const h = floorDip(x, z) * (1 - level);
    // Under the oasis's own ground it drops away, so the two never fight.
    const under = Math.hypot(x - OASIS.x, z - OASIS.z) < OASIS.r - 170 ? -16 : 0;
    p.setXYZ(i, x, Math.min(0, h) + under, z);
    grown[i * 3] = mossAt(x, z);
    grown[i * 3 + 1] = level;
  };
  // A band of the sand at a time.
  const band = Math.ceil(p.count / 6);
  for (let from = 0; from < p.count; from += band)
    later(() => {
      for (let i = from; i < Math.min(p.count, from + band); i++) lay(i);
    });
  // Not a colour: how richly moss grows here, and how level the sand lies (the dunes lie down where
  // things stand), for the sand's own shader.
  geo.setAttribute('color', new THREE.BufferAttribute(grown, 3));
  later(() => geo.computeVertexNormals());
  const ground = new THREE.Mesh(geo, desertSkin());
  ground.position.y = MARS_GROUND;
  ground.userData.desert = true;
  // After the buildings, so the sand behind them costs nothing.
  ground.renderOrder = 2;
  return ground;
}

/** Bare rock in layers: bands of dark and pale, streaked by falls of dust. */
export function strata(): THREE.MeshLambertMaterial {
  return inAir(new THREE.MeshLambertMaterial({ color: 0x7d4a2f, flatShading: true }), {
    key: 'strata',
    ownSand: true,
    colour: `
      float up = vAirP.y + airNoise(vAirP.xz * 0.006) * 46.0;
      float bed = airNoise(vec2(up * 0.045, 3.0)) * 0.6 + airNoise(vec2(up * 0.16, 9.0)) * 0.4;
      diffuseColor.rgb *= 0.62 + 0.85 * bed;
      // Dust lies wherever the rock is not steep.
      float lie = smoothstep(0.55, 0.9, abs(normalize(cross(dFdx(vAirP), dFdy(vAirP))).y));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.19, 0.10), 0.9 * lie);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.50, 0.25, 0.13), 0.55 * (1.0 - lie) * smoothstep(0.55, 0.85, airNoise(vAirP.xz * 0.02)));`,
  });
}

/**
 * A butte: a flat top, a cliff of hard and soft beds split into buttresses, and a wide skirt of
 * fallen rock that runs out into the sand.
 */
function butte(r: number, h: number, seed: number): THREE.BufferGeometry {
  const n = 60;
  // Out from the middle, and how high: a skirt, then three beds with a ledge over each.
  const pts: [number, number][] = [
    [2.1, 0],
    [1.55, 0.1],
    [1.24, 0.27],
    [1.08, 0.42],
    [1.06, 0.58],
    [1.0, 0.6],
    [1.02, 0.63],
    [1.0, 0.8],
    [0.94, 0.82],
    [0.96, 0.85],
    [0.92, 0.985],
    [0.84, 1],
  ];
  const v: number[] = [];
  const at = (i: number, k: number) => {
    const t = (i % n) / n;
    const a = t * Math.PI * 2;
    const wave = (m: number, q: number) => Math.sin(a * m + seed * q);
    const plan = 1 + 0.2 * wave(2, 1) + 0.12 * wave(5, 2.3) + 0.06 * wave(11, 5.1);
    // Gullies cut the cliff, and fade into the skirt.
    const steep = k > 1 && k < pts.length - 1 ? 1 : 0.25;
    const gully = 0.09 * Math.abs(wave(9, 3.7)) ** 0.5 + 0.05 * Math.abs(wave(15, 1.9)) ** 0.5;
    const q = r * pts[k][0] * plan * (1 - steep * (0.12 - gully));
    const y = pts[k][1] * h * (k > 4 ? 1 - 0.05 * Math.abs(wave(4, 2.9)) : 1);
    return [Math.cos(a) * q, y, Math.sin(a) * q];
  };
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < pts.length - 1; k++) {
      const [a, b, c, d] = [at(i, k), at(i, k + 1), at(i + 1, k + 1), at(i + 1, k)];
      v.push(...a, ...b, ...c, ...a, ...c, ...d);
    }
    v.push(...at(i, pts.length - 1), 0, h, 0, ...at(i + 1, pts.length - 1));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.computeVertexNormals();
  return g;
}

/** Mesas in ranks round the horizon and a shield volcano far beyond them, all one piece. */
export function mesas(): THREE.Mesh {
  const parts: THREE.BufferGeometry[] = [];
  const r = chance(41);
  const ring = Math.atan2(FALLEN_RING.z, FALLEN_RING.x);
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI * 2 + (r() - 0.5) * 0.16;
    // The far city stands in the gap the sun shines through.
    if (Math.cos(a) > 0.86) continue;
    const d = 3900 + r() * 2300;
    const w = 170 + r() * 330;
    const high = 170 + r() * 420;
    // None stands in the oasis.
    const gap = Math.hypot(Math.cos(a) * d - OASIS.x, Math.sin(a) * d - OASIS.z);
    if (gap < OASIS.r + w * 2) continue;
    // Nor on the mine.
    if (Math.hypot(Math.cos(a) * d - MINE.x, Math.sin(a) * d - MINE.z) < MINE.out + w * 2.2)
      continue;
    // Nor on the road to the Rebel town.
    const [rx, rz] = inTown(REBEL_TOWN, -560, 60);
    if (Math.hypot(Math.cos(a) * d - rx, Math.sin(a) * d - rz) < w * 2 + 160) continue;
    // Nor in the canyon of the race.
    const { x0, x1, z0, z1 } = CANYON_LAND;
    const off = (v: number, from: number, to: number) => Math.max(from - v, 0, v - to);
    if (Math.hypot(off(Math.cos(a) * d, x0, x1), off(Math.sin(a) * d, z0, z1)) < w * 2.5) continue;
    // Nothing but the moon stands behind the fallen ring.
    if (Math.abs(a - ring) < 0.24) continue;
    const g = butte(w, high, i * 1.7);
    g.translate(Math.cos(a) * d, -30, Math.sin(a) * d);
    parts.push(g);
  }
  const volcano = new THREE.LatheGeometry(
    [
      [3300, 0],
      [2300, 330],
      [1400, 800],
      [760, 1240],
      [520, 1330],
      [440, 1240],
      [0, 1180],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
    60,
  );
  const flat = volcano.toNonIndexed();
  flat.deleteAttribute('uv');
  // Far enough south that its foot does not come up through the floor of the canyon's old mine.
  flat.translate(-4600, -40, -6650);
  parts.push(flat);
  const m = new THREE.Mesh(mergeGeometries(parts) as THREE.BufferGeometry, strata());
  for (const g of parts) g.dispose();
  m.position.y = MARS_GROUND;
  m.userData.mesas = true;
  m.renderOrder = 1;
  return m;
}

/** A boulder's own size as drawn (m), so its stone has a grain that suits it. */
const BOULDER = 12;

/** Reads the desert's own mesh: its height and how level it lies, at any place. */
export function readDesert(mesh: THREE.Mesh) {
  const p = mesh.geometry.attributes.position;
  const c = mesh.geometry.attributes.color;
  const n = Math.round(Math.sqrt(p.count));
  // The grid's lines: every row shares its z, every column its x.
  const xs = Array.from({ length: n }, (_, i) => p.getX(i));
  const zs = Array.from({ length: n }, (_, i) => p.getZ(i * n));
  const cell = (line: number[], v: number) => {
    let lo = 0;
    let hi = n - 2;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (line[mid] <= v) lo = mid;
      else hi = mid - 1;
    }
    return lo;
  };
  return (x: number, z: number): { y: number; moss: number; level: number } => {
    const i = cell(xs, x);
    const j = cell(zs, z);
    const u = (x - xs[i]) / (xs[i + 1] - xs[i]);
    const v = (z - zs[j]) / (zs[j + 1] - zs[j]);
    const [a, b] = [j * n + i, (j + 1) * n + i];
    // The same two triangles the mesh draws.
    const at = (get: (k: number) => number) =>
      u + v < 1
        ? get(a) + u * (get(a + 1) - get(a)) + v * (get(b) - get(a))
        : get(b + 1) + (1 - u) * (get(b) - get(b + 1)) + (1 - v) * (get(a + 1) - get(b + 1));
    return {
      y: at((k) => p.getY(k)),
      moss: at((k) => c.getX(k)),
      level: at((k) => c.getY(k)),
    };
  };
}

/** Boulders strewn over the plain, in clumps: broken stone, sunk in the sand, clear of the city. */
export function boulders(): THREE.Group {
  const shapes: RockLook[] = [
    { r: BOULDER, seed: 12, shape: [1.3, 0.72, 1] },
    { r: BOULDER, seed: 37, shape: [0.95, 0.9, 1.15], cuts: [cut(0.5, 0.8, 0.2, 0.62)] },
    { r: BOULDER, seed: 64, shape: [1.5, 0.6, 0.9], cuts: [cut(-0.3, 0.9, 0.3, 0.45)] },
    { r: BOULDER, seed: 85, shape: [1, 1.15, 0.85], cuts: [cut(0.9, 0.2, -0.4, 0.66)] },
  ];
  const n = 520;
  const feet = cityFeet();
  for (const f of SULFUR) feet.push([f.x, f.z, f.r]);
  // Flat out to where the mine's own ground and the terraces' take over.
  feet.push([MINE.x, MINE.z, MINE.out], [HARVEST.x, HARVEST.z, HARVEST.out - 60]);
  feet.push([MOUND_FIELD.x, MOUND_FIELD.z, MOUND_FIELD.r]);
  const r = chance(23);
  const o = new THREE.Object3D();
  const spots: THREE.Matrix4[][] = shapes.map(() => []);
  let made = 0;
  while (made < n) {
    const cx = -2400 + r() * 5200;
    const cz = -2200 + r() * 5000;
    if (levelAt(cx, cz, feet) > 0.3) continue;
    for (let j = 0; j < 9 && made < n; j++) {
      const s = 1.5 + 9 * r() ** 4;
      o.position.set(cx + (r() - 0.5) * 190, -26, cz + (r() - 0.5) * 190);
      // They sit in the dips, never higher than the flying floor.
      o.position.y = Math.min(-s, -14 + 6 * r() - s * 0.3);
      o.rotation.set((r() - 0.5) * 0.7, r() * 6, (r() - 0.5) * 0.7);
      o.scale.setScalar(s / BOULDER);
      o.updateMatrix();
      spots[made++ % shapes.length].push(o.matrix.clone());
    }
  }
  const mat = marsRock();
  const group = new THREE.Group();
  shapes.forEach((look, k) => {
    const { geo } = rockShape(look, 2);
    bakeLight(geo, new THREE.Vector3(...MARS_LIGHT), [], []);
    noMoss(geo);
    const mesh = new THREE.InstancedMesh(geo, mat, spots[k].length);
    spots[k].forEach((m, i) => {
      mesh.setMatrixAt(i, m);
    });
    group.add(mesh);
  });
  group.position.y = MARS_GROUND;
  group.userData.boulders = n;
  return group;
}

function cut(x: number, y: number, z: number, h: number): Cut {
  return { n: new THREE.Vector3(x, y, z).normalize(), h: h * BOULDER };
}

/** The huge orange moon: seas, craters and a lit side, hung inside the fallen ring. */
export function marsMoon(): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...AIR },
    vertexShader: `varying vec3 vN; varying vec3 vW;
      void main(){ vN = normalize(position); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `varying vec3 vN; varying vec3 vW; ${AIR_GLSL}
      float pits(vec2 p){ vec2 i = floor(p); vec2 f = fract(p) - 0.5; float r = airHash(i);
        f += (vec2(airHash(i + 3.0), airHash(i + 8.0)) - 0.5) * 0.5;
        float d = length(f) / (0.08 + 0.22 * r);
        return smoothstep(1.15, 1.0, d) * smoothstep(0.7, 1.0, d) * 0.5 - smoothstep(0.95, 0.5, d) * 0.32; }
      void main(){
        vec3 n = normalize(vN);
        vec3 d = normalize(vW - cameraPosition);
        vec2 q = vec2(atan(n.x, -n.z), n.y * 1.6);
        float sea = airNoise(q * 2.2 + 4.0) * 0.6 + airNoise(q * 5.0) * 0.28 + airNoise(q * 13.0) * 0.12;
        vec3 c = mix(vec3(0.86, 0.55, 0.33), vec3(0.58, 0.30, 0.17), smoothstep(0.36, 0.72, sea));
        c *= 1.0 + 0.13 * pits(q * 2.6 + sea) + 0.12 * pits(q * 7.0 + 5.0 + sea * 2.0) + 0.09 * pits(q * 19.0);
        float lit = smoothstep(-0.35, 0.55, dot(n, normalize(vec3(0.75, 0.25, -0.62))));
        float rim = 1.0 - max(dot(n, -d), 0.0);
        c *= mix(0.22, 1.06, lit) * (1.0 - 0.28 * rim * rim);
        // At night it is the lamp of the desert: a little paler, and lit on its own.
        c = mix(c, c * vec3(0.92, 0.90, 0.86), uNight);
        c = mix(c, marsSky(d), clamp(0.12 + 0.85 * exp(-max(d.y, 0.0) * 9.0) + 0.5 * stormHere(), 0.0, 1.0));
        gl_FragColor = vec4(c, 1.0);
      }`,
    fog: false,
    toneMapped: false,
  });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(MARS_MOON.r, 64, 40), mat);
  g.add(ball);
  g.position.set(...MARS_MOON.at);
  g.userData.moon = true;
  return g;
}
