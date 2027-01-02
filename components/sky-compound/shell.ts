/**
 * The domes from inside (docs/specs/drive-sky-compound.md): a warm dark, so that only the work shines. Its
 * colours wash softly over the wall and lie in the polished floor, copper ribs catch a little of them, and
 * overhead is the round window to the sky.
 */

import * as THREE from 'three';
import { NOISE } from '@/components/space/hull-skin';
import { BIG, DOMES, FLAT, WAY, WAYS } from '@/lib/art/sky-compound';
import { NIGHT } from '@/lib/art/sky-language';
import { LOOK } from './look';

const f = (n: number) => n.toFixed(3);
const night = [1, 3, 5].map((i) => f(Number.parseInt(NIGHT.slice(i, i + 2), 16) / 255)).join(', ');
const INSIDE = `
  const vec2 WAY = vec2(${f(WAY.half)}, ${f(WAY.high)});
  bool inDome(vec3 p, vec3 d, float less){ vec2 q = p.xz - d.xy; return dot(q, q) + p.y * p.y / ${f(FLAT * FLAT)} < (d.z - less) * (d.z - less); }
  bool inWay(vec3 p, vec4 w){ vec2 u = w.zw - w.xy; float l = length(u); u /= l; vec2 q = p.xz - w.xy; float along = dot(q, u); vec2 s = vec2(dot(q, vec2(-u.y, u.x)), p.y) / WAY; return along > 0.0 && along < l && dot(s, s) < 0.995; }
  bool anyDome(vec3 p){ return ${DOMES.map((d) => `inDome(p, vec3(${f(d.x)}, ${f(d.z)}, ${f(d.r)}), 0.02)`).join(' || ')}; }
  bool anyWay(vec3 p){ return ${WAYS.map(([a, b]) => `inWay(p, vec4(${[DOMES[a].x, DOMES[a].z, DOMES[b].x, DOMES[b].z].map(f).join(', ')}))`).join(' || ')}; }
  // The colour of the air where you are: each room has its own, and the big one has them all, all round.
  vec3 wash(vec3 p){ vec3 c = vec3(0.0); ${DOMES.map(
    (d, i) =>
      `{ vec2 q = p.xz - vec2(${f(d.x)}, ${f(d.z)}); float r = length(q) / ${f(d.r)}; float a = atan(q.x, q.y) / 6.2832 - ${f(d.out / (Math.PI * 2))}; c += hueAt(${i === BIG ? '-a + 0.03' : `${f(i / 6)} + 0.11 * sin(a * 6.2832 + 0.6)`}) * smoothstep(1.35, 0.7, r) * smoothstep(0.15, ${i === BIG ? '0.75' : '0.5'}, r); }`,
  ).join(' ')} return c; }`;

const skin = (cut: 'anyDome' | 'anyWay', uT: THREE.IUniform<number>) =>
  new THREE.ShaderMaterial({
    uniforms: { uT },
    vertexShader:
      'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uT; varying vec3 vP; ${NOISE} ${LOOK} ${INSIDE}
      void main(){ if (${cut}(vP)) discard; vec3 w = wash(vP); float low = exp(-pow((vP.y - 1.6) / 2.1, 2.0));
        float cloud = cFbm(vP * 0.35 + vec3(0.0, uT * 0.02, 0.0)); vec3 c = vec3(${night}) + w * low * (0.035 + 0.16 * smoothstep(0.25, 0.75, cloud));
        ${
          cut === 'anyWay'
            ? `float near = 99.0; vec2 q = vec2(0.0); float R = 1.0; ${DOMES.map((d) => `{ vec2 o = vP.xz - vec2(${f(d.x)}, ${f(d.z)}); if (length(o) - ${f(d.r)} < near) { near = length(o) - ${f(d.r)}; q = o; R = ${f(d.r)}; } }`).join(' ')}
        float r = length(q) / R; float a = atan(q.x, q.y); float ribs = abs(fract(a * 14.0 / 6.2832) - 0.5) / 14.0 * 6.2832 * r * R;
        c += vec3(0.36, 0.2, 0.11) * smoothstep(0.1, 0.05, ribs) * (0.14 + 0.3 * low) * smoothstep(0.3, 0.36, r);
        float eye = smoothstep(0.34, 0.335, r); vec3 sky = mix(vec3(0.34, 0.15, 0.11), vec3(0.11, 0.05, 0.07), r * 2.6) ; vec2 sp = floor(q * 9.0); sky += vec3(1.0, 0.9, 0.7) * step(0.985, speck(sp + 3.0)) * smoothstep(0.5, 0.1, length(fract(q * 9.0) - 0.5));
        c = mix(c, sky, eye); c += vec3(0.75, 0.42, 0.2) * smoothstep(0.022, 0.0, abs(r - 0.34)) * 0.5;`
            : 'c += vec3(0.36, 0.2, 0.11) * smoothstep(0.1, 0.04, abs(fract(length(vP.xz) * 0.55) - 0.5) / 0.55) * 0.16;'
        }
        gl_FragColor = vec4(grained(c, 0.07), 1.0);
      }`,
    side: THREE.BackSide,
  });

/** A way: half a pipe along x, turned to where it goes. */
function pipe([a, b]: readonly [number, number]): THREE.BufferGeometry {
  const [p, q] = [DOMES[a], DOMES[b]];
  const long = Math.hypot(q.x - p.x, q.z - p.z);
  const [n, m] = [20, 14];
  const pos: number[] = [];
  const index: number[] = [];
  const u = [(q.x - p.x) / long, (q.z - p.z) / long];
  for (let i = 0; i <= n; i++)
    for (let j = 0; j <= m; j++) {
      const s = Math.cos((j / m) * Math.PI) * WAY.half;
      const along = (i / n) * long;
      pos.push(
        p.x + u[0] * along - u[1] * s,
        Math.sin((j / m) * Math.PI) * WAY.high,
        p.z + u[1] * along + u[0] * s,
      );
      if (i < n && j < m) {
        const k = i * (m + 1) + j;
        index.push(k, k + m + 1, k + 1, k + 1, k + m + 1, k + m + 2);
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  return g;
}

/** Polished dark stone. It is drawn first and hides nothing, so that what shines can lie in it mirrored. */
function floor(): THREE.Mesh {
  const mat = new THREE.ShaderMaterial({
    vertexShader:
      'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vP; ${NOISE} ${LOOK} ${INSIDE}
      void main(){ float n = cFbm(vP * 0.8); vec3 c = vec3(${night}) * (0.55 + 0.5 * n) + wash(vP) * (0.03 + 0.06 * n);
        gl_FragColor = vec4(grained(c, 0.06), 1.0); }`,
    depthWrite: false,
  });
  const m = new THREE.Mesh(new THREE.CircleGeometry(48, 48).rotateX(-Math.PI / 2), mat);
  m.renderOrder = -10;
  return m;
}

export function shell(uT: THREE.IUniform<number>): THREE.Group {
  const group = new THREE.Group();
  group.add(floor());
  const [round, long] = [skin('anyWay', uT), skin('anyDome', uT)];
  for (const d of DOMES)
    group.add(
      new THREE.Mesh(
        new THREE.SphereGeometry(d.r, 56, 24, 0, Math.PI * 2, 0, Math.PI / 2)
          .scale(1, FLAT, 1)
          .translate(d.x, 0, d.z),
        round,
      ),
    );
  for (const w of WAYS) group.add(new THREE.Mesh(pipe(w), long));
  return group;
}
