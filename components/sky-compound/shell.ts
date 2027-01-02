/**
 * The domes of the compound and the ways between them (docs/specs/drive-sky-compound.md): black inside, so
 * that only the work shines; dark glass outside, so that from above you see into every room at once.
 */

import * as THREE from 'three';
import { NOISE } from '@/components/space/hull-skin';
import type { Card } from '@/lib/art/sky-company';
import { ZONES } from '@/lib/art/sky-company';
import { DOMES, FLAT, seed, WAY, WAYS } from '@/lib/art/sky-compound';

const f = (n: number) => n.toFixed(3);
const INSIDE = `
  const vec2 WAY = vec2(${f(WAY.half)}, ${f(WAY.high)});
  bool inDome(vec3 p, vec3 d, float less){ vec2 q = p.xz - d.xy; return dot(q, q) + p.y * p.y / ${f(FLAT * FLAT)} < (d.z - less) * (d.z - less); }
  bool inWay(vec3 p, vec4 w){ vec2 u = w.zw - w.xy; float l = length(u); u /= l; vec2 q = p.xz - w.xy; float along = dot(q, u); vec2 s = vec2(dot(q, vec2(-u.y, u.x)), p.y) / WAY; return along > 0.0 && along < l && dot(s, s) < 0.995; }
  bool anyDome(vec3 p){ return ${DOMES.map((d) => `inDome(p, vec3(${f(d.x)}, ${f(d.z)}, ${f(d.r)}), 0.02)`).join(' || ')}; }
  bool anyWay(vec3 p){ return ${WAYS.map(([a, b]) => `inWay(p, vec4(${[DOMES[a].x, DOMES[a].z, DOMES[b].x, DOMES[b].z].map(f).join(', ')}))`).join(' || ')}; }`;

const skin = (cut: 'anyDome' | 'anyWay', inside: boolean, uT: THREE.IUniform<number>) =>
  new THREE.ShaderMaterial({
    uniforms: { uT },
    vertexShader:
      'varying vec3 vP; varying vec3 vN; varying vec3 vE; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vP = position; vN = normalize(normalMatrix * normal); vec4 e = viewMatrix * w; vE = -e.xyz; gl_Position = projectionMatrix * e; }',
    fragmentShader: `uniform float uT; varying vec3 vP; varying vec3 vN; varying vec3 vE; ${NOISE} ${INSIDE}
      void main(){ if (${cut}(vP)) discard; float across = abs(dot(normalize(vN), normalize(vE)));
        ${
          inside
            ? // Black, a little less so near the floor, so that you feel the wall and do not see it.
              'vec3 c = vec3(0.0035, 0.002, 0.005) + vec3(0.016, 0.006, 0.014) * exp(-vP.y * 1.1); gl_FragColor = vec4(c, 1.0);'
            : 'float rim = pow(1.0 - across, 2.4); vec3 c = mix(vec3(0.05, 0.022, 0.06), vec3(0.72, 0.42, 0.5), rim); gl_FragColor = vec4(c, 0.16 + 0.7 * rim);'
        }
        #include <colorspace_fragment>
      }`,
    side: inside ? THREE.BackSide : THREE.FrontSide,
    transparent: !inside,
    depthWrite: inside,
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
  g.computeVertexNormals();
  return g;
}

/** The floor in them and the sand round them; what goes from room to room runs along the floor as light. */
function floor(uT: THREE.IUniform<number>): THREE.Mesh {
  const ways = WAYS.map(
    ([a, b], i) =>
      `s += way(vec4(${[DOMES[a].x, DOMES[a].z, DOMES[b].x, DOMES[b].z].map(f).join(', ')}), ${i < 5 ? '1.0' : '0.45'}, ${f(i * 0.37)});`,
  ).join(' ');
  const m = new THREE.ShaderMaterial({
    uniforms: { uT },
    vertexShader:
      'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uT; varying vec3 vP; ${NOISE} ${INSIDE}
      float way(vec4 w, float much, float nr){ vec2 u = w.zw - w.xy; float l = length(u); u /= l; vec2 q = vP.xz - w.xy; float along = dot(q, u); float side = dot(q, vec2(-u.y, u.x)); if (along < 0.0 || along > l) return 0.0;
        float off = side - 0.16 * sin(along * 0.9 + nr * 9.0); float run = fract(along / 9.0 - uT * 0.16 + nr); float pulse = pow(run, 7.0) * smoothstep(1.0, 0.95, run);
        return much * (0.05 / (abs(off) + 0.05) * smoothstep(1.3, 0.0, abs(off))) * (0.3 + 3.0 * pulse) * smoothstep(0.0, 4.0, along) * smoothstep(0.0, 4.0, l - along); }
      void main(){ vec3 p = vec3(vP.x, 0.0, vP.z); bool in1 = anyDome(p) || anyWay(p); float n = cFbm(vP * 0.09); float fine = cFbm(vP * 1.7); vec3 c;
        if (in1) { c = vec3(0.008, 0.005, 0.011) * (0.6 + 0.8 * fine); }
        else { float near = 99.0; ${DOMES.map((d) => `near = min(near, length(vP.xz - vec2(${f(d.x)}, ${f(d.z)})) - ${f(d.r)});`).join(' ')}
          c = mix(vec3(0.1, 0.036, 0.036), vec3(0.17, 0.062, 0.05), smoothstep(0.3, 0.72, n)) * (0.7 + 0.5 * fine); c *= 0.35 + 0.65 * smoothstep(0.0, 3.5, near); c *= exp(-max(0.0, length(vP.xz) - 34.0) * 0.02); }
        float s = 0.0; ${ways} c += vec3(1.0, 0.66, 0.26) * s * 0.55; gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  return new THREE.Mesh(new THREE.CircleGeometry(150, 64).rotateX(-Math.PI / 2), m);
}

export interface Shell {
  group: THREE.Group;
  /** The lights on the roofs, to see from above. */
  lights: THREE.Object3D;
  /** One of them for each card. */
  seeds(walls: readonly (readonly Card[])[]): void;
}

export function shell(uT: THREE.IUniform<number>): Shell {
  const group = new THREE.Group();
  group.add(floor(uT));
  const domes = DOMES.map((d) =>
    new THREE.SphereGeometry(d.r, 56, 24, 0, Math.PI * 2, 0, Math.PI / 2)
      .scale(1, FLAT, 1)
      .translate(d.x, 0, d.z),
  );
  for (const inside of [true, false]) {
    const [round, long] = [skin('anyWay', inside, uT), skin('anyDome', inside, uT)];
    for (const g of domes) group.add(new THREE.Mesh(g, round));
    for (const w of WAYS) group.add(new THREE.Mesh(pipe(w), long));
  }
  const most = 400;
  const lights = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.34, 12, 8).scale(1, 0.5, 1),
    new THREE.MeshBasicMaterial({ toneMapped: false }),
    most,
  );
  lights.count = 0;
  lights.frustumCulled = false;
  group.add(lights);
  return {
    group,
    lights,
    seeds(walls) {
      let n = 0;
      walls.forEach((cards, room) => {
        cards.forEach((card, i) => {
          if (n >= most) return;
          lights.setMatrixAt(n, new THREE.Matrix4().setPosition(...seed(room, i)));
          lights.setColorAt(
            n++,
            new THREE.Color(ZONES.find((z) => z.id === card.zone)?.colour ?? ZONES[0].colour),
          );
        });
      });
      lights.count = n;
      lights.instanceMatrix.needsUpdate = true;
      if (lights.instanceColor) lights.instanceColor.needsUpdate = true;
    },
  };
}
