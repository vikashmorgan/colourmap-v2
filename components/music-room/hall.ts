/**
 * The hall round the music (docs/specs/drive-music-room.md): a dark vault that looks grown, with ribs
 * that have run down like wax and windows like petals between them, and round the pool a polished floor
 * in which the liquid of every alien has its own channel.
 */

import * as THREE from 'three';
import { NOISE } from '@/components/space/hull-skin';
import { DOOR, HALL, POOL, STANDS } from '@/lib/art/music-room';
import { LIGHT, MERCURY, OUT, RIBS, type Shine } from './light';
import { tube } from './liquid';

const TAU = Math.PI * 2;
const f = (n: number) => n.toFixed(4);

/** The vault: how far out it is at each height, drawn in where a rib runs down. */
function vault(fine: number): THREE.BufferGeometry {
  const [nu, nv] = [Math.round(RIBS * 14 * fine), Math.round(70 * fine)];
  const at: number[] = [];
  const index: number[] = [];
  for (let j = 0; j <= nv; j++) {
    const e = (j / nv) * (Math.PI / 2);
    for (let i = 0; i <= nu; i++) {
      const u = i / nu;
      const rib = Math.abs(Math.cos(u * RIBS * Math.PI)) ** 7;
      // It thickens at its foot, as wax does where it has run down.
      const foot = Math.max(0, 1 - e / 0.28) ** 2;
      const r = HALL.r * Math.cos(e) ** 0.86 * (1 - rib * (0.045 + 0.05 * foot)) + 0.001;
      const y = HALL.high * Math.sin(e) * (1 - 0.015 * rib);
      at.push(Math.sin(u * TAU) * r, y, -Math.cos(u * TAU) * r);
      if (i < nu && j < nv) {
        const o = j * (nu + 1) + i;
        index.push(o, o + 1, o + nu + 1, o + 1, o + nu + 2, o + nu + 1);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

export function hall(shine: Shine, phone: boolean): THREE.Group {
  const group = new THREE.Group();
  const walls = new THREE.Mesh(
    vault(phone ? 0.5 : 1),
    new THREE.ShaderMaterial({
      uniforms: shine.all,
      side: THREE.DoubleSide,
      vertexShader:
        'varying vec3 vP; varying vec3 vN; varying vec3 vW; void main(){ vP = position; vN = normal; vec4 q = modelMatrix * vec4(position, 1.0); vW = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }',
      fragmentShader:
        `varying vec3 vP; varying vec3 vN; varying vec3 vW; ${NOISE} ${LIGHT} ${MERCURY}
        void main(){ vec2 door = vec2(vP.x / ${f(DOOR.half)}, max(vP.y, 0.0) / ${f(DOOR.high)}); if (vP.z > 0.0 && length(door) < 1.0) discard;
          vec3 d = normalize(vP - vec3(0.0, 1.5, 0.0)); vec3 v = normalize(cameraPosition - vW); vec3 n = normalize(vN); if (dot(n, v) < 0.0) n = -n;
          float u = roundOf(vP.xz); float rib = pow(abs(cos(u * ${RIBS}.0 * 3.14159)), 5.0); float a = cFbm(vP * 1.1 + vec3(0.0, uT * 0.05, 0.0));
          n = bumped(n, -vViewPositionOf(vW), (cFbm(vP * vec3(2.2, 0.6, 2.2)) - 0.5) * 0.045);
          // Behind the windows runs liquid: slow folds of light that never stand still.
          vec2 q = vec2(u * 40.0, vP.y * 0.55 - uT * 0.05); q += 0.7 * vec2(sin(q.y * 1.7 + uT * 0.13), cos(q.x * 1.3 - uT * 0.11)); q += 0.45 * vec2(sin(q.y * 3.1 - uT * 0.17), cos(q.x * 2.7 + uT * 0.12));
          float fold = pow(1.0 - abs(sin(q.x + q.y * 1.4)), 3.0); vec3 c = hall(d) * (0.42 + 0.35 * a + 0.95 * fold); vec3 wax = mercury(vW, n, v, ringAt(u), 0.05); float near = exp(-vP.y * 0.28);
          c += wax * (0.08 + 0.34 * rib) * (0.35 + 0.65 * smoothstep(0.0, 3.5, vP.y)); c += ringAt(u) * near * (0.035 + 0.10 * a) * (1.0 - 0.6 * rib);
          gl_FragColor = vec4(c, 1.0); ${OUT} }`.replace(
          '-vViewPositionOf(vW)',
          'vW - cameraPosition',
        ),
    }),
  );
  group.add(walls);

  const floor = new THREE.Mesh(
    new THREE.RingGeometry(POOL - 0.02, HALL.r + 0.2, phone ? 96 : 192, 6).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      uniforms: shine.all,
      vertexShader:
        'varying vec3 vP; varying vec3 vW; void main(){ vP = position; vec4 q = modelMatrix * vec4(position, 1.0); vW = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }',
      fragmentShader: `varying vec3 vP; varying vec3 vW; ${NOISE} ${LIGHT}
        void main(){ float r = length(vP.xz); float u = roundOf(vP.xz); vec3 v = normalize(cameraPosition - vW); float a = cFbm(vec3(vP.xz * 0.7, 0.0)); float b = cFbm(vec3(vP.xz * 3.1, 2.0));
          vec3 n = normalize(vec3((a - 0.5) * 0.10, 1.0, (b - 0.5) * 0.10)); float fr = 0.05 + 0.95 * pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 4.0); vec3 R = reflect(-v, n);
          vec3 c = vec3(0.016, 0.010, 0.016) * (0.6 + 0.8 * a) + hall(R) * (0.10 + 0.8 * fr) * (0.7 + 0.5 * b); c += ringAt(u) * 0.05 * exp(-(r - ${f(POOL)}) * 0.5);
          // Everybody's own channel, from where they stand to the pool.
          ${STANDS.map(({ deg }, i) => {
            const a = (deg * Math.PI) / 180;
            return `{ vec2 w = vec2(${f(Math.sin(a))}, ${f(-Math.cos(a))}); float along = dot(vP.xz, w); float off = dot(vP.xz, vec2(-w.y, w.x)) + 0.16 * sin(along * 1.3 + 1.0) * ${Math.sign(deg) || 0}.0; float k = (${f(Math.hypot(...STANDS[i].at) + 0.3)} - along); if (along > 0.0 && k > 0.0) { vec3 p = past(${i + 1}.0, k * 0.16); float d = abs(off); vec3 own = wheelAt(${f(deg / 360)}); c += own * smoothstep(0.10, 0.03, d) * (0.16 + 0.9 * p.x + 0.9 * p.y); c += own * exp(-d * d * 5.0) * (0.03 + 0.22 * p.x); } }`;
          }).join('\n          ')}
          gl_FragColor = vec4(c, 1.0); ${OUT} }`,
    }),
  );
  group.add(floor);

  // The lip of the pool: the liquid itself, held by its own skin.
  const ring = new THREE.CatmullRomCurve3(
    Array.from({ length: 48 }, (_, i) => {
      const a = (i / 48) * TAU;
      return new THREE.Vector3(Math.sin(a) * POOL, 0.02, -Math.cos(a) * POOL);
    }),
    true,
  );
  const lip = tube(ring, (s) => 0.11 + 0.02 * Math.cos(s * TAU * 24), {
    long: phone ? 120 : 288,
    round: phone ? 8 : 14,
    row: 0,
    swell: 0,
  });
  group.add(
    new THREE.Mesh(
      lip,
      new THREE.ShaderMaterial({
        uniforms: shine.all,
        side: THREE.DoubleSide,
        vertexShader:
          'varying vec3 vN; varying vec3 vW; void main(){ vec4 q = modelMatrix * vec4(position, 1.0); vW = q.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * q; }',
        fragmentShader: `varying vec3 vN; varying vec3 vW; ${LIGHT} ${MERCURY} void main(){ vec3 v = normalize(cameraPosition - vW); vec3 n = normalize(vN); if (dot(n, v) < 0.0) n = -n; gl_FragColor = vec4(mercury(vW, n, v, ringAt(roundOf(vW.xz)), 0.6), 1.0); ${OUT} }`,
      }),
    ),
  );
  return group;
}
