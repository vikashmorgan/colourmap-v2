/**
 * The miners drawn (docs/specs/drive-canyon-race.md, "What you feel in the mine"): stout old work
 * robots with a lamp on the helmet, one drawing for all their bodies, one for the picks and one for
 * the lanterns, and the sparks where a pick strikes. What they do is lib/art/space-canyon-miners.ts.
 */

import * as THREE from 'three';
import { MARS_GROUND } from '@/lib/art/space';
import { canyonAt } from '@/lib/art/space-canyon-land';
import {
  atWork,
  MINERS,
  type Miner,
  type MinerJob,
  type MinerNow,
  minerAt,
  pickAt,
  stepMiner,
} from '@/lib/art/space-canyon-miners';
import { TALL } from './canyon-crowd';
import { V } from './canyon-mine';
import { Forge, type Tone } from './copper';
import { inAir } from './mars-air';
import { chance } from './mars-land';

/** Old yellow and rust over dark iron: seen against brown rock. */
const WORN: Record<Tone, string> = {
  sand: '#b98530',
  copper: '#a8602f',
  burnt: '#6b4630',
  iron: '#2f2723',
};
/** Built two metres high; as tall as everybody else in the canyon. */
const BIG = TALL / 2;
const SHOULDER = V(0, 1.42, 0.05);
/** How far off they are still moved (m). */
export const MOVED = 260;
const SPARKS = 16;

function body(f: Forge) {
  for (const k of [-1, 1]) {
    f.box([0.24, 0.16, 0.42], [k * 0.2, 0.08, 0.05], 'iron');
    f.bar(V(k * 0.2, 0.12, 0), V(k * 0.17, 0.78, 0), 0.19, 'burnt');
    f.box([0.24, 0.16, 0.24], [k * 0.19, 0.46, 0.04], 'copper');
    f.box([0.26, 0.2, 0.3], [k * 0.42, 1.42, 0], 'sand');
  }
  f.shaft([0.3, 0.44, 0.72], [0, 1.14, 0], 'sand', { seg: 10 });
  f.shaft([0.46, 0.46, 0.12], [0, 0.86, 0], 'iron', { seg: 10 });
  f.box([0.34, 0.34, 0.1], [0, 1.18, 0.38], 'copper');
  f.box([0.42, 0.5, 0.24], [0, 1.2, -0.42], 'burnt');
  f.shaft([0.2, 0.22, 0.3], [0, 1.68, 0.02], 'iron', { seg: 9 });
  f.box([0.28, 0.07, 0.06], [0, 1.7, 0.21], 'amber');
  // The helmet, its brim, and the lamp on it.
  f.shaft([0.17, 0.29, 0.2], [0, 1.89, 0], 'sand', { seg: 10 });
  f.shaft([0.36, 0.36, 0.05], [0, 1.8, 0.03], 'sand', { seg: 10 });
  f.shaft([0.1, 0.1, 0.12], [0, 1.95, 0.26], 'neon', { seg: 8 });
}
/** What his arms hold, round his shoulders: at rest straight before him. */
function arms(f: Forge, job: MinerJob) {
  if (job === 'pick') {
    const grip = V(0, -0.12, 0.72);
    for (const k of [-1, 1]) f.bar(V(k * 0.42, 0, 0), grip, 0.15, 'burnt');
    f.bar(V(0, -0.2, 0.45), V(0, 0.12, 1.55), 0.08, 'copper');
    f.bar(V(0, 0.52, 1.36), V(0, 0.16, 1.62), 0.12, 'iron');
    f.bar(V(0, 0.16, 1.62), V(0, -0.36, 1.6), 0.12, 'iron');
    return;
  }
  f.bar(V(0.42, 0, 0), V(0.5, 0.62, 0.4), 0.15, 'burnt');
  f.bar(V(-0.42, 0, 0), V(-0.46, -0.55, 0.12), 0.15, 'burnt');
  f.bar(V(0.5, 0.62, 0.4), V(0.5, 0.36, 0.44), 0.05, 'iron');
  f.shaft([0.17, 0.17, 0.06], [0.5, 0.36, 0.44], 'iron', { seg: 8 });
  f.shaft([0.12, 0.14, 0.26], [0.5, 0.2, 0.44], 'neon', { seg: 8 });
  f.shaft([0.17, 0.17, 0.05], [0.5, 0.05, 0.44], 'iron', { seg: 8 });
}

let skin: THREE.MeshLambertMaterial | null = null;
/** Everything of one piece, as instances for `n` of them. */
export function many(build: (f: Forge) => void, n: number, tones = WORN): THREE.InstancedMesh[] {
  const f = new Forge(false, tones);
  build(f);
  skin ??= new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const g = f.finish(V(0, 1, 0), [], [], skin);
  const out: THREE.InstancedMesh[] = [];
  g.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const mat = o.material as THREE.Material;
    if (!mat.userData.air) inAir(mat, { key: `miners-${mat.type}`, ownSand: true });
    const m = new THREE.InstancedMesh(o.geometry, mat, n);
    m.frustumCulled = false;
    out.push(m);
  });
  return out;
}

export interface MinersView {
  group: THREE.Group;
  now: MinerNow[];
  /** `you` is how far along the loop you race, or null; `at` is where the camera is. */
  update(t: number, dt: number, you: number | null, at: number): void;
}

export function minersView(): MinersView {
  const group = new THREE.Group();
  group.position.y = MARS_GROUND;
  const jobs = (['pick', 'lamp'] as const).map((job) => {
    const who = MINERS.filter((m) => m.job === job);
    return { job, who, held: many((f) => arms(f, job), who.length) };
  });
  const order: Miner[] = jobs.flatMap((j) => j.who);
  const bodies = many(body, order.length);
  const now = order.map(atWork);
  group.add(...bodies, ...jobs.flatMap((j) => j.held));

  // Sparks, helmet lamps and lanterns are points of light.
  const picks = jobs[0].who.length;
  const n = picks * SPARKS + order.length * 2;
  const pos = new Float32Array(n * 3);
  const hue = new Float32Array(n * 4);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aHue', new THREE.BufferAttribute(hue, 4));
  const tall = { value: 800 };
  const lights = new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      uniforms: { uTall: tall },
      vertexShader: `attribute vec4 aHue; uniform float uTall; varying vec3 vC;
        void main(){ vC = aHue.rgb; vec4 v = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * v;
          gl_PointSize = aHue.a <= 0.0 ? 0.0 : clamp(uTall * aHue.a / max(1.0, -v.z), 1.5, uTall * 0.25); }`,
      fragmentShader:
        'varying vec3 vC; void main(){ float r = min(1.0, length(gl_PointCoord - 0.5) * 2.0); gl_FragColor = vec4(vC * (pow(1.0 - r, 3.0) * 0.6 + smoothstep(0.3, 0.0, r)), 1.0); }',
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    }),
  );
  lights.frustumCulled = false;
  lights.renderOrder = 7;
  lights.userData.sparks = picks * SPARKS;
  lights.onBeforeRender = (r) => {
    tall.value = r.domElement.height;
  };
  group.add(lights);
  const r = chance(4141);
  const fly = Array.from({ length: picks * SPARKS }, () =>
    V((r() - 0.5) * 7, 1.5 + 5.5 * r(), -1 - 6 * r()),
  );

  const [m, held, p, q] = [new THREE.Matrix4(), new THREE.Matrix4(), V(0, 0, 0), V(0, 0, 0)];
  const turn = new THREE.Quaternion();
  const size = V(BIG, BIG, BIG);
  const up = V(0, 1, 0);
  const light = (i: number, at: THREE.Vector3, c: [number, number, number], big: number) => {
    at.toArray(pos, i * 3);
    hue.set([...c, big], i * 4);
  };
  const place = (i: number, one: Miner, t: number) => {
    const state = now[i];
    const c = canyonAt(one.s);
    const at = minerAt(one, state);
    // A pick is swung at the wall; a lamp is held out to the way. Jumping, both look at you.
    const wall = c.yaw + (one.side * Math.PI) / 2;
    const seen = one.job === 'pick' && state.aside < 0.05 ? wall : wall + Math.PI - one.side * 0.7;
    m.compose(p.set(...at), turn.setFromAxisAngle(up, seen), size);
    for (const b of bodies) b.setMatrixAt(i, m);
    const j = one.job === 'pick' ? 0 : 1;
    const k = i - (j ? picks : 0);
    const { swing, since } = pickAt(t, one.beat);
    // Aside, both arms go up; a lamp waves fast then, and hardly at all before.
    const scared = state.aside;
    const lift = j ? 0 : THREE.MathUtils.lerp(swing, 1.5, scared);
    const wave = j ? (0.12 + 0.55 * scared) * Math.sin(t * (2 + 7 * scared) + one.beat * 9) : 0;
    held
      .makeRotationFromEuler(new THREE.Euler(-lift, 0, wave))
      .setPosition(SHOULDER)
      .premultiply(m);
    for (const h of jobs[j].held) h.setMatrixAt(k, held);
    const own = picks * SPARKS + i * 2;
    light(own, q.set(0, 1.95, 0.4).applyMatrix4(m), [0.9, 0.62, 0.3], 1.6);
    if (j) light(own + 1, q.set(0.5, 0.2, 0.44).applyMatrix4(held), [1, 0.58, 0.2], 4.2);
    if (j) return;
    // The rock he strikes is before him, a little over his knees.
    const hit = p.set(0, 1.0, 1.75).applyMatrix4(m);
    for (let e = 0; e < SPARKS; e++) {
      const f = fly[k * SPARKS + e];
      const life = 0.35 + 0.35 * ((e * 0.618) % 1);
      const on = scared < 0.05 && since < life ? 1 - since / life : 0;
      q.copy(f).applyAxisAngle(up, seen).multiplyScalar(since).add(hit);
      q.y -= 7 * since * since;
      light(k * SPARKS + e, q, [1.2 * on, 0.75 * on, 0.3 * on], on > 0 ? 0.45 : 0);
    }
  };
  const view: MinersView = {
    group,
    now,
    update(t, dt, you, at) {
      group.visible = at > MINERS[0].s - MOVED && at < MINERS[MINERS.length - 1].s + MOVED;
      if (!group.visible) return;
      order.forEach((one, i) => {
        if (Math.abs(one.s - at) > MOVED && dt > 0) return;
        stepMiner(now[i], you === null ? null : one.s - you, dt);
        place(i, one, t);
      });
      for (const b of [...bodies, ...jobs.flatMap((j) => j.held)])
        b.instanceMatrix.needsUpdate = true;
      g.attributes.position.needsUpdate = true;
      g.attributes.aHue.needsUpdate = true;
    },
  };
  view.update(0, 0, null, MINERS[0].s);
  return view;
}
