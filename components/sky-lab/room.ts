/**
 * The room of the Sky Maps lab (docs/specs/drive-sky-lab.md): a pavilion that was grown, not built. Pale
 * ribs come out of the ground and lean together round an open eye; between them you see Mars at dusk.
 * Threads of light run through the floor from the table to every bench, as mushrooms join a wood.
 */

import * as THREE from 'three';
import { worked } from '@/components/jazz/skins';
import { NOISE } from '@/components/space/hull-skin';
import { family, mushrooms } from '@/components/space/mushrooms';
import { MUSHROOMS, PLINTH, ROOM, STANDS, TABLE } from '@/lib/art/sky-lab';
import type { LabLight } from './colour';

const TAU = Math.PI * 2;
const RIBS = 14;

/** Grown stuff: pale at the edges of its fibres, violet where it is damp. */
const grown = () =>
  worked(
    'sky-lab-grown',
    `float fibre = cFbm(vec3(p.x * 9.0, p.y * 1.1, 2.0)); float broad = cFbm(w * 0.7); float fine = cFbm(w * 11.0);
     c = mix(vec3(0.16, 0.075, 0.13), vec3(0.56, 0.4, 0.33), smoothstep(0.3, 0.72, fibre)); c = mix(c, vec3(0.2, 0.09, 0.26), 0.7 * smoothstep(0.5, 0.75, broad));
     c *= 0.6 + 0.7 * fine; r = 0.5 + 0.3 * fine; h = fibre * 0.03 + fine * 0.006;`,
  );

/** One rib from the ground to the rim of the eye: thick where it comes up, thin in the middle. */
function rib(a: number, nr: number, sides: number, rows: number): THREE.BufferGeometry {
  const lean = 0.05 * Math.sin(nr * 2.3);
  const line = (v: number) => {
    const u = (v * Math.PI) / 2;
    const r = ROOM.eye + (ROOM.r - ROOM.eye) * Math.cos(u) ** 0.8;
    const y = ROOM.high * Math.sin(u) ** 0.9;
    const way = a + lean * Math.sin(v * Math.PI) + 0.012 * Math.sin(v * 9 + nr);
    return new THREE.Vector3(Math.sin(way) * r, y - 0.25, Math.cos(way) * r);
  };
  const [pos, uv, index]: [number[], number[], number[]] = [[], [], []];
  for (let j = 0; j <= rows; j++) {
    const v = j / rows;
    const at = line(v);
    const along = line(Math.min(1, v + 0.01))
      .sub(line(Math.max(0, v - 0.01)))
      .normalize();
    const side = new THREE.Vector3(Math.cos(a), 0, -Math.sin(a));
    const out = side.clone().cross(along).normalize();
    const thick = 0.13 + 0.42 * Math.exp(-((v / 0.13) ** 2)) + 0.2 * v ** 4;
    for (let i = 0; i <= sides; i++) {
      const b = (i / sides) * TAU;
      const g = thick * (1 + 0.14 * Math.sin(b * 3 + v * 7 + nr) + 0.07 * Math.sin(b * 5 - v * 13));
      const p = at
        .clone()
        .addScaledVector(side, Math.cos(b) * g)
        .addScaledVector(out, Math.sin(b) * g * 1.3);
      pos.push(p.x, p.y, p.z);
      uv.push(b * 0.5, v * 11);
      if (i < sides && j < rows) {
        const k = j * (sides + 1) + i;
        index.push(k, k + 1, k + sides + 1, k + 1, k + sides + 2, k + sides + 1);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** A turned piece of the grown stuff. */
function swell(line: [number, number][], n: number): THREE.BufferGeometry {
  const g = new THREE.LatheGeometry(
    line.map(([x, y]) => new THREE.Vector2(x, y)),
    n,
  );
  const { position: p, uv } = g.attributes;
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getX(i), p.getZ(i));
    const k = 1 + 0.018 * Math.sin(a * 5 + p.getY(i) * 6) + 0.012 * Math.sin(a * 9);
    p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k);
    uv.setXY(i, uv.getX(i) * 7, uv.getY(i) * 1.5);
  }
  g.computeVertexNormals();
  return g;
}

/** Dark stone, rubbed smooth by feet, warm rather than black. */
const ground = () =>
  worked(
    'sky-lab-floor',
    `float broad = cFbm(vec3(p * 0.35, 1.0)); float fine = cFbm(vec3(p * 5.0, 3.0)); float vein = smoothstep(0.47, 0.5, cFbm(vec3(p * 0.9, 8.0))) * smoothstep(0.53, 0.5, cFbm(vec3(p * 0.9, 8.0)));
     c = mix(vec3(0.028, 0.016, 0.026), vec3(0.075, 0.042, 0.05), broad) * (0.75 + 0.5 * fine) + vec3(0.07, 0.035, 0.02) * vein;
     r = 0.3 + 0.2 * fine + 0.2 * smoothstep(0.5, 0.7, broad);`,
    {},
    THREE.FrontSide,
  );

/** The threads of light in the floor. `uGo` is how long ago (s) a theme was chosen. */
function threads(light: LabLight, go: THREE.IUniform<number>): THREE.Mesh {
  const spokes = STANDS.map((s) => `vec2(${s.x.toFixed(3)}, ${s.z.toFixed(3)})`);
  const m = new THREE.ShaderMaterial({
    uniforms: { ...light, uGo: go },
    vertexShader:
      'varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 uA; uniform vec3 uB; uniform float uT; uniform float uGo; varying vec2 vP; ${NOISE}
      // One thread from the middle to a bench, never straight, with finer ones beside it.
      float thread(vec2 to, float nr){ vec2 u = normalize(to); float along = dot(vP, u); float side = dot(vP, vec2(-u.y, u.x)); float k = clamp(along / length(to), 0.0, 1.0); float in1 = step(0.0, along) * smoothstep(1.0, 0.75, along / (length(to) - 1.0));
        float s = 0.0; for (int i = 0; i < 4; i++) { float f = float(i); float off = (0.26 * sin(along * (0.8 + 0.2 * f) + nr * 2.1 + f * 1.9) + 0.09 * sin(along * 2.7 + nr + f * 3.0)) * sin(k * 3.1416) * (0.5 + 0.5 * f);
          float w = (i == 0 ? 0.022 : 0.009); s += w / (abs(side - off) + w) * (i == 0 ? 0.62 : 0.3) * smoothstep(0.55, 0.0, abs(side - off)); }
        float run = fract(along * 0.16 - uT * 0.22 + nr * 0.37); float pulse = pow(run, 9.0) * smoothstep(1.0, 0.94, run); return s * in1 * (0.2 + 0.9 * pulse); }
      void main(){ float s = 0.0; ${spokes.map((p, i) => `s += thread(${p}, ${i}.0);`).join(' ')}
        float r = length(vP); float ahead = (r - uGo * 4.2) * 1.3; float wave = exp(-ahead * ahead) * smoothstep(3.2, 1.6, uGo);
        float net = smoothstep(0.055, 0.0, abs(cFbm(vec3(vP * 0.8, 4.0)) - 0.5)); s = s * (1.0 + 2.2 * wave) + wave * (0.07 + 0.5 * net);
        // What floats lights the stone under it.
        float pool = 0.0; ${spokes.map((p) => `pool += 0.16 * exp(-max(0.0, length(vP - ${p}) - 1.1) * 1.9);`).join(' ')} pool += 0.2 * exp(-max(0.0, r - 1.1) * 1.3);
        vec3 c = mix(uB, uA, 0.5 + 0.5 * sin(r * 0.7)); gl_FragColor = vec4(mix(c, vec3(1.0, 0.74, 0.42), 0.3) * s + c * pool * 0.55, 1.0);
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const mesh = new THREE.Mesh(new THREE.CircleGeometry(ROOM.r, 64).rotateX(-Math.PI / 2), m);
  mesh.position.y = 0.012;
  mesh.userData.air = true;
  return mesh;
}

/** Mars at dusk all round: a low ember of light, violet over it, and the stars of the night to come. */
export function dusk(far = 55): THREE.Mesh {
  const m = new THREE.ShaderMaterial({
    vertexShader:
      'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vP; ${NOISE}
      void main(){ vec3 d = normalize(vP); float y = d.y; float sun = max(0.0, dot(normalize(vec3(d.x, 0.0, d.z + 0.0001)), normalize(vec3(-0.5, 0.0, -1.0))));
      vec3 c = mix(vec3(0.16, 0.06, 0.12), vec3(0.018, 0.012, 0.04), smoothstep(0.02, 0.55, y));
      c += mix(vec3(0.34, 0.1, 0.06), vec3(0.95, 0.38, 0.12), sun * sun) * exp(-max(0.0, y) * mix(14.0, 7.0, sun)) * (0.35 + 0.65 * sun);
      c *= 0.92 + 0.3 * (cFbm(vec3(d.x * 3.0, y * 16.0, d.z * 3.0)) - 0.5);
      vec3 g = d * 150.0; vec3 id = floor(g); float l = cHash(id); float s = smoothstep(0.42, 0.0, length(fract(g) - 0.5)) * step(0.987, l); c += vec3(1.0, 0.88, 0.7) * s * smoothstep(0.08, 0.5, y) * (0.3 + 0.9 * cHash(id + 7.0));
      // The dunes stand against it, the far ones paler.
      float a = atan(d.x, d.z + 0.0001); c *= 0.72; for (int i = 0; i < 3; i++) { float f = float(i); vec2 q = vec2(cos(a), sin(a)) * (2.2 + f * 1.7); float top = 0.055 - f * 0.032 + 0.075 * (cFbm(vec3(q, f * 5.0)) - 0.42);
        c = mix(c, mix(vec3(0.3, 0.1, 0.075), vec3(0.075, 0.028, 0.036), f * 0.5) * (0.55 + 0.8 * sun), smoothstep(-0.0015, 0.0015, top - y)); }
      gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
    side: THREE.BackSide,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(far, 32, 20), m);
  mesh.position.y = 1.5;
  return mesh;
}

export interface Room {
  group: THREE.Group;
  /** A theme was chosen: the light runs out from the table. */
  choose(): void;
  update(dt: number): void;
}

/** All of it, in the room's own metres. */
export function room(env: THREE.Texture, light: LabLight, fine: boolean): Room {
  const group = new THREE.Group();
  const go = { value: 99 };
  const skin = grown();
  const add = (g: THREE.BufferGeometry, m: THREE.Material = skin) => {
    const mesh = new THREE.Mesh(g, m);
    group.add(mesh);
    return mesh;
  };
  const floor = new THREE.CircleGeometry(ROOM.r + 0.4, 64).rotateX(-Math.PI / 2);
  const { position: p, uv } = floor.attributes;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i), p.getZ(i));
  add(floor, ground());
  group.add(threads(light, go), dusk());

  for (let i = 0; i < RIBS; i++)
    add(rib(((i + 0.5) / RIBS) * TAU, i, fine ? 14 : 9, fine ? 46 : 26));
  const n = fine ? 72 : 40;
  // The sill you look out over, the rim of the eye, the table and the benches.
  const { r } = ROOM;
  add(
    swell(
      [
        [r - 0.75, -0.05],
        [r - 0.62, 0.34],
        [r - 0.3, 0.62],
        [r + 0.1, 0.66],
        [r + 0.5, 0.3],
        [r + 0.7, -0.4],
      ],
      n,
    ),
  );
  const ring = new THREE.TorusGeometry(ROOM.eye, 0.3, fine ? 14 : 8, n).rotateX(Math.PI / 2);
  for (let i = 0, { uv } = ring.attributes; i < uv.count; i++)
    uv.setXY(i, uv.getX(i) * 20, uv.getY(i) * 3);
  add(ring).position.y = ROOM.high - 0.25;
  add(
    swell(
      [
        [0.72, -0.02],
        [0.46, 0.14],
        [0.34, 0.4],
        [0.42, 0.62],
        [0.78, 0.76],
        [0.8, 0.82],
        [0, 0.78],
      ],
      n,
    ),
  ).position.y = 0;
  for (const s of STANDS)
    add(
      swell(
        [
          [PLINTH, -0.02],
          [PLINTH * 0.93, 0.12],
          [PLINTH * 0.8, 0.22],
          [PLINTH * 0.79, 0.27],
          [PLINTH * 0.72, 0.28],
          [PLINTH * 0.66, 0.22],
          [0, 0.2],
        ],
        n,
      ),
    ).position.set(s.x, 0, s.z);

  // What floats stands in a light of its own, out of the bowl under it.
  const rise = new THREE.MeshBasicMaterial({ vertexColors: true });
  const pool = new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2);
  // Brightest in its middle.
  const deep = Array.from({ length: pool.attributes.position.count }, (_, i) => (i ? 0.16 : 1));
  pool.setAttribute(
    'color',
    new THREE.Float32BufferAttribute(
      deep.flatMap((k) => [k, k, k]),
      3,
    ),
  );
  const bowls = new THREE.InstancedMesh(pool, rise, STANDS.length + 1);
  const at = new THREE.Matrix4();
  STANDS.forEach((s, i) => {
    bowls.setMatrixAt(i, at.makeScale(PLINTH * 0.6, 1, PLINTH * 0.6).setPosition(s.x, 0.235, s.z));
  });
  bowls.setMatrixAt(STANDS.length, at.makeScale(0.66, 1, 0.66).setPosition(0, TABLE.y - 0.5, 0));
  group.add(bowls);

  group.add(
    mushrooms(
      MUSHROOMS.flatMap((m, i) =>
        family([m.x, 0, m.z], 1.7 + 0.5 * (i % 3), 0.75 + 0.15 * (i % 2), i + 2),
      ),
      env,
      fine,
    ),
  );
  return {
    group,
    choose() {
      go.value = 0;
    },
    update(dt) {
      go.value += dt;
      rise.color.copy(light.uB.value).lerp(light.uA.value, 0.5).multiplyScalar(0.8);
    },
  };
}
