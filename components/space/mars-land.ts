/**
 * The land over Mars's fight (docs/specs/drive-space.md, "Mars: the air, the land and the lights"):
 * dunes with wind ripples and craters, levelled where the city stands and wearing its shadows and
 * its spilled light; layered mesas and one great volcano on the horizon; rocks; the far megacity;
 * and the orange moon behind the dust.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { cityFeet, leveller, MARS_MAP, marsGroundMap } from '@/lib/art/mars-light';
import { OASIS } from '@/lib/art/mars-oasis';
import { SULFUR } from '@/lib/art/mars-sulfur';
import { REBEL_MOON } from '@/lib/art/rebel-world';
import { MARS_GROUND, marsDishSpots } from '@/lib/art/space';
import { AIR, AIR_GLSL, inAir } from './mars-air';
import { skin } from './mars-skin';

/** Repeatable chance, so the land is the same every time. */
export function chance(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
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
  const level = leveller(feet);
  const wide = (u: number) => Math.sign(u) * Math.abs(u) ** 1.7 * half;
  for (let i = 0; i < p.count; i++) {
    // The middle of the grid sits between the dish fields and the city.
    const x = wide(p.getX(i)) + 700;
    const z = wide(p.getZ(i)) + 300;
    const dune = Math.abs(Math.sin(x * 0.004 + Math.sin(z * 0.002) * 1.5));
    const swell = 0.5 + 0.5 * Math.sin(x * 0.0011 - z * 0.0017);
    const h = -(dune * 22 + swell * 34) * (1 - level(x, z));
    // Under the oasis's own ground it drops away, so the two never fight.
    const under = Math.hypot(x - OASIS.x, z - OASIS.z) < OASIS.r - 170 ? -16 : 0;
    p.setXYZ(i, x, Math.min(0, h) + under, z);
  }
  geo.computeVertexNormals();
  const map = new THREE.DataTexture(marsGroundMap(), MARS_MAP.w, MARS_MAP.h, THREE.RGBAFormat);
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  const m = MARS_MAP;
  const mat = inAir(new THREE.MeshLambertMaterial({ color: 0xffffff }), {
    key: 'desert',
    uniforms: {
      uMap: { value: map },
      uBox: { value: new THREE.Vector4(m.x0, m.z0, m.x1 - m.x0, m.z1 - m.z0) },
    },
    pars: `uniform sampler2D uMap; uniform vec4 uBox; vec2 sand;
      // A field of craters, one to a square: x is the light on its rim and bowl.
      float crater(vec2 p, float size){
        vec2 g = p / size; vec2 i = floor(g); vec2 f = fract(g) - 0.5;
        float r = airHash(i + 7.7);
        if (r < 0.55) return 0.0;
        f += (vec2(airHash(i + 1.3), airHash(i + 4.1)) - 0.5) * 0.4;
        float R = 0.08 + 0.2 * (r - 0.55);
        float d = length(f) / R;
        float side = dot(f / max(length(f), 1e-4), normalize(uSun.xz));
        return (side * smoothstep(0.35, 0.9, d) * smoothstep(1.0, 0.92, d) - side * 0.6 * smoothstep(0.95, 1.05, d) * smoothstep(1.7, 1.0, d)) ;
      }`,
    colour: `
      vec2 gp = vAirP.xz;
      float far = length(vAirP - cameraPosition);
      vec2 inMap = (gp - uBox.xy) / uBox.zw;
      float on = step(0.0, inMap.x) * step(inMap.x, 1.0) * step(0.0, inMap.y) * step(inMap.y, 1.0);
      sand = texture2D(uMap, clamp(inMap, 0.0, 1.0)).rg * on;
      float big = airNoise(gp * 0.0016) * 0.6 + airNoise(gp * 0.006 + 9.0) * 0.4;
      vec3 rust = vec3(0.40, 0.155, 0.07);
      vec3 pale = vec3(0.64, 0.34, 0.18);
      vec3 dark = vec3(0.17, 0.075, 0.05);
      vec3 ground = mix(rust, pale, smoothstep(0.35, 0.7, big));
      ground = mix(ground, dark, 0.65 * smoothstep(0.58, 0.8, airNoise(gp * 0.0011 + 31.0)));
      // Wind ripples, only where they can be seen; grit close up.
      float warp = airNoise(gp * 0.02) * 9.0;
      float ripple = sin(gp.x * 0.34 + gp.y * 0.09 + warp);
      ground *= 1.0 + 0.13 * ripple * smoothstep(900.0, 120.0, far);
      float ridge = sin(gp.x * 0.045 + gp.y * 0.014 + big * 14.0);
      ground *= 1.0 + 0.10 * ridge * smoothstep(3200.0, 500.0, far);
      if (far < 260.0) ground *= 0.9 + 0.2 * mix(0.5, airNoise(gp * 0.9), smoothstep(260.0, 40.0, far));
      ground *= 1.0 + 0.8 * (crater(gp, 620.0) + 0.7 * crater(gp + 311.0, 240.0)) * (1.0 - 0.9 * sand.g);
      // Sand streaming over the floor on the wind, in long low snakes.
      float run = airNoise(vec2(gp.x * 0.006 + uAirT * 0.55, gp.y * 0.035 + big * 6.0));
      ground = mix(ground, pale * 1.25, smoothstep(0.62, 0.9, run) * (0.22 + 0.5 * uStorm));
      diffuseColor.rgb = ground;`,
    light: `
      reflectedLight.directDiffuse *= 1.0 - 0.9 * sand.r;
      reflectedLight.indirectDiffuse *= 1.0 - 0.28 * sand.r;
      reflectedLight.indirectDiffuse += vec3(1.0, 0.46, 0.13) * sand.g * sand.g * 0.42;`,
  });
  const ground = new THREE.Mesh(geo, mat);
  ground.position.y = MARS_GROUND;
  ground.userData.desert = true;
  // After the buildings, so the sand behind them costs nothing.
  ground.renderOrder = 2;
  return ground;
}

/** Bare rock in layers: bands of dark and pale, streaked by falls of dust. */
export function strata(): THREE.MeshLambertMaterial {
  return inAir(new THREE.MeshLambertMaterial({ color: 0x7a3c22, flatShading: true }), {
    key: 'strata',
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

/** A butte: a flat top, a steep cliff and a skirt of fallen rock, its edge worn unevenly. */
function butte(r: number, h: number, seed: number): THREE.BufferGeometry {
  const n = 26;
  const pts: [number, number][] = [
    [1.75, 0],
    [1.32, 0.2],
    [1.06, 0.42],
    [1.0, 0.7],
    [0.94, 0.74],
    [0.9, 1],
  ];
  const worn = Array.from(
    { length: n },
    (_, i) =>
      1 +
      0.2 * Math.sin((i / n) * Math.PI * 4 + seed) +
      0.12 * Math.sin((i / n) * Math.PI * 10 + seed * 2.3) +
      0.06 * Math.sin((i / n) * Math.PI * 22 + seed * 5.1),
  );
  const v: number[] = [];
  const at = (i: number, k: number) => {
    const a = (i / n) * Math.PI * 2;
    const q = r * pts[k][0] * worn[i % n];
    return [Math.cos(a) * q, pts[k][1] * h, Math.sin(a) * q];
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
  flat.translate(-4600, -40, -6200);
  parts.push(flat);
  const m = new THREE.Mesh(mergeGeometries(parts) as THREE.BufferGeometry, strata());
  for (const g of parts) g.dispose();
  m.position.y = MARS_GROUND;
  m.userData.mesas = true;
  m.renderOrder = 1;
  return m;
}

/** Boulders strewn over the plain, in clumps, clear of the city. */
export function boulders(): THREE.InstancedMesh {
  const n = 520;
  const geo = new THREE.IcosahedronGeometry(1, 1);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const k =
      0.8 + 0.3 * Math.sin(p.getX(i) * 5.1 + p.getY(i) * 3.7) * Math.sin(p.getZ(i) * 4.3 + 1);
    p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k);
  }
  geo.computeVertexNormals();
  const mesh = new THREE.InstancedMesh(geo, strata(), n);
  const feet = cityFeet();
  for (const f of SULFUR) feet.push([f.x, f.z, f.r]);
  const level = leveller(feet);
  const r = chance(23);
  const o = new THREE.Object3D();
  let made = 0;
  while (made < n) {
    const cx = -2400 + r() * 5200;
    const cz = -2200 + r() * 5000;
    if (level(cx, cz) > 0.3) continue;
    for (let j = 0; j < 9 && made < n; j++) {
      const s = 1.5 + 9 * r() ** 4;
      o.position.set(cx + (r() - 0.5) * 190, -26, cz + (r() - 0.5) * 190);
      // They sit in the dips, never higher than the flying floor.
      o.position.y = Math.min(-s, -14 + 6 * r() - s * 0.3);
      o.rotation.set(r() * 6, r() * 6, r() * 6);
      o.scale.set(s, s * 0.75, s);
      o.updateMatrix();
      mesh.setMatrixAt(made++, o.matrix);
    }
  }
  mesh.position.y = MARS_GROUND;
  mesh.userData.boulders = n;
  return mesh;
}

/** The megacity on the horizon, in the sun's glow: hundreds of towers, too far to reach. */
export function farCity(): THREE.InstancedMesh {
  const n = 230;
  const mesh = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.36, 0.5, 1, 4, 1).rotateY(Math.PI / 4).toNonIndexed(),
    skin(0x33241d, { key: 'far', windows: 0.42, size: 3 }),
    n,
  );
  const r = chance(67);
  const o = new THREE.Object3D();
  for (let i = 0; i < n; i++) {
    const a = (r() + r() + r() - 1.5) * 0.62 - 0.1;
    const d = 4500 + r() * 1700;
    const mid = Math.exp(-((a + 0.1) ** 2) / 0.05);
    const h = 130 + 260 * r() + 1150 * mid * r() ** 2.6;
    const w = 60 + 120 * r() + h * 0.05;
    o.position.set(Math.cos(a) * d, h / 2 - 10, Math.sin(a) * d);
    o.scale.set(w, h, w * (0.6 + 0.6 * r()));
    o.rotation.y = r() * 1.5;
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  }
  mesh.position.y = MARS_GROUND;
  mesh.userData.farCity = n;
  return mesh;
}

/** The huge orange moon: seas, craters and a lit side, sunk to its waist in the dust. */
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
        vec3 c = mix(vec3(0.93, 0.47, 0.20), vec3(0.60, 0.24, 0.10), smoothstep(0.42, 0.66, sea));
        c *= 1.0 + 0.34 * pits(q * 2.6 + sea) + 0.2 * pits(q * 7.0 + 5.0 + sea * 2.0) + 0.12 * pits(q * 19.0);
        float lit = smoothstep(-0.35, 0.55, dot(n, normalize(vec3(0.75, 0.25, -0.62))));
        float rim = 1.0 - max(dot(n, -d), 0.0);
        c *= mix(0.22, 1.06, lit) * (1.0 - 0.28 * rim * rim);
        c = mix(c, marsSky(d), clamp(0.16 + 0.8 * exp(-max(d.y, 0.0) * 13.0) + 0.45 * uStorm, 0.0, 1.0));
        gl_FragColor = vec4(c, 1.0);
      }`,
    fog: false,
    toneMapped: false,
  });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(REBEL_MOON.r, 64, 40), mat);
  g.add(ball);
  g.userData.moon = true;
  return g;
}
