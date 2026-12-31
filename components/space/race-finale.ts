/**
 * The end of a race drawn (docs/specs/drive-race-finale.md): the podium with its three steps, the cup,
 * everybody who runs, hugs, dances and applauds, and gold in the air. Who does what when is
 * lib/art/race-finale.ts.
 */

import * as THREE from 'three';
import { MARS_WIND } from '@/lib/art/mars-light';
import {
  castFor,
  cupAt,
  GROWN,
  goldAt,
  nowOf,
  onStage,
  onWay,
  PODIUM,
  type Role,
  STEPS,
} from '@/lib/art/race-finale';
import { LONG_COATS } from '@/lib/art/race-finale-cast';
import type { RaceTrack } from '@/lib/art/race-track';
import { MARS_GROUND } from '@/lib/art/space';
import { CampForge, settleCamp } from './canyon-camp';
import { RUST, V } from './canyon-mine';
import { halos, type Tone } from './copper';
import { AIR, AIR_GLSL, inAir } from './mars-air';
import { hold, stand } from './party-body';
import { type PartyFigure, partyFigure } from './party-figure';
import type { PartyShape } from './party-shape';

const TONES: Record<Tone, string> = { ...RUST, sand: '#a5794f', copper: '#8f4a2a' };
/** Warm as the word over the start. */
const WARM = '#ff5d12';

type Bar = [number, number, number, number];
/** The numbers on the steps, one wide and one and a half high: bars from corner to corner. */
const NUMBERS: Record<1 | 2 | 3, [number, number][][]> = (() => {
  const box = ([x0, y0, x1, y1]: Bar): [number, number][] => [
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [x0, y1],
  ];
  return {
    1: [
      box([0.4, 0, 0.7, 1.5]),
      [
        [0.4, 1.5],
        [0.4, 1.12],
        [0.12, 0.98],
        [0.12, 1.22],
      ],
    ],
    2: [
      box([0.05, 1.26, 0.95, 1.5]),
      box([0.67, 0.82, 0.95, 1.26]),
      [
        [0.05, 0.24],
        [0.41, 0.24],
        [0.95, 0.82],
        [0.67, 0.92],
      ],
      box([0.05, 0, 0.95, 0.24]),
      box([0.05, 1.02, 0.33, 1.26]),
    ],
    3: [
      box([0.05, 1.26, 0.95, 1.5]),
      box([0.67, 0.24, 0.95, 1.26]),
      box([0.3, 0.64, 0.67, 0.87]),
      box([0.05, 0, 0.95, 0.24]),
    ],
  };
})();

/** Three steps of old plate, each with its number in light, between two bowls of fire. */
function podium(f: CampForge) {
  const { deep } = PODIUM;
  // One low plinth for all of it, sunk into the sand.
  f.box([17.4, 1.5, deep + 2.6], [0, -1.05, 0.3], 'burnt', { plate: 3 });
  f.box([17.8, 0.16, deep + 3], [0, 0.42, 0.3], 'iron', { plate: 3 });
  for (const { place, left, wide, high } of STEPS) {
    const [x, front] = [left, deep / 2];
    f.box([wide - 0.1, high - 0.5, deep], [x, 0.3, 0], place === 1 ? 'copper' : 'burnt', {
      plate: 2.4,
    });
    f.box([wide + 0.25, 0.22, deep + 0.3], [x, high - 0.22, 0], 'burnt', { plate: 2.4 });
    // A line of light under its edge, posts at its corners, and rivets.
    f.glowing(WARM, () => f.box([wide - 0.5, 0.07, 0.07], [x, high - 0.36, front + 0.08], 'neon'));
    for (const s of [1, -1]) {
      f.shaft([0.16, 0.16, high - 0.3], [x + s * (wide / 2 - 0.12), 0.25, front], 'iron', {
        seg: 10,
      });
      for (let i = 0; i < 5; i++)
        f.shaft(
          [0.05, 0.05, 0.06],
          [x + s * (wide / 2 - 0.12), 0.5 + (i * (high - 0.9)) / 4, front + 0.15],
          'sand',
          { seg: 6 },
        );
    }
    const size = place === 1 ? 1.25 : place === 2 ? 0.86 : 0.5;
    // The wall it hangs on faces +x where it is cut: turned, it looks at the crowd.
    f.at(x, 0.62, front + 0.02, -Math.PI / 2, () => {
      const wall = (grow: number) =>
        NUMBERS[place].map((p) =>
          p.map(([u, v]): [number, number] => {
            const [a, b] = [(0.5 - u) * size, v * size];
            const mid = p.reduce(
              (m, q) => [m[0] + q[0] / p.length, m[1] + q[1] / p.length],
              [0, 0],
            );
            return [a - Math.sign(u - mid[0]) * grow, b + Math.sign(v - mid[1]) * grow];
          }),
        );
      for (const p of wall(0.06)) f.cut(p, 0.08, 0, 'iron');
      f.glowing(WARM, () => {
        for (const p of wall(0)) f.cut(p, 0.06, 0.08, 'neon');
      });
    });
    f.lamp(x, 1.2, front + 1, 9, 0.9, 3.5);
  }
  // Fire on both sides, in bowls on three legs.
  for (const s of [1, -1]) {
    const x = s * 10.6;
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.4;
      f.bar(
        V(x + Math.cos(a) * 0.95, -0.5, Math.sin(a) * 0.95),
        V(x + Math.cos(a) * 0.5, 2.6, Math.sin(a) * 0.5),
        0.13,
        'iron',
        6,
      );
    }
    f.turned(
      [
        [0.2, 2.2],
        [0.75, 2.45],
        [1.2, 3],
        [1.32, 3.35],
        [1.2, 3.35],
        [0.8, 2.9],
        [0.05, 2.75],
      ],
      [x, 0, 0],
      'burnt',
      { seg: 26 },
    );
    f.burn(x, 3, 0, 0.95, 5.2, s * 1.7, 0.8);
  }
}

/** The cup: a tall bowl of gold with two ears, on a foot of dark wood. Its ears are at 0. */
function cup(): THREE.Group {
  const g = new THREE.Group();
  const gold = inAir(
    new THREE.MeshStandardMaterial({
      color: '#e8a63a',
      metalness: 0.85,
      roughness: 0.24,
      emissive: '#7a3c08',
      emissiveIntensity: 0.32,
      side: THREE.DoubleSide,
    }),
    { ownSand: true },
  );
  gold.envMapIntensity = 1.7;
  const wood = inAir(new THREE.MeshStandardMaterial({ color: '#2f1a10', roughness: 0.6 }), {
    ownSand: true,
  });
  const line = [
    [0.075, -0.27],
    [0.07, -0.25],
    [0.028, -0.21],
    [0.024, -0.17],
    [0.042, -0.155],
    [0.024, -0.14],
    [0.03, -0.12],
    [0.085, -0.075],
    [0.118, 0],
    [0.128, 0.08],
    [0.127, 0.15],
    [0.14, 0.185],
    [0.133, 0.187],
    [0.118, 0.15],
    [0.112, 0.02],
    [0, -0.07],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  g.add(new THREE.Mesh(new THREE.LatheGeometry(line, 48), gold));
  // Flutes round its belly.
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const rib = new THREE.CatmullRomCurve3(
      [
        [0.05, -0.105],
        [0.096, -0.065],
        [0.122, 0.01],
      ].map(([r, y]) => V(Math.cos(a) * r, y, Math.sin(a) * r)),
    );
    g.add(new THREE.Mesh(new THREE.TubeGeometry(rib, 8, 0.006, 6), gold));
  }
  g.add(
    new THREE.Mesh(
      new THREE.TorusGeometry(0.128, 0.006, 8, 48).rotateX(Math.PI / 2).translate(0, 0.045, 0),
      gold,
    ),
  );
  for (const s of [1, -1]) {
    const ear = new THREE.CatmullRomCurve3(
      [
        [0.122, 0.13],
        [0.18, 0.155],
        [0.212, 0.09],
        [0.185, 0],
        [0.13, -0.045],
        [0.1, -0.055],
      ].map(([x, y]) => V(s * x, y, 0)),
    );
    g.add(new THREE.Mesh(new THREE.TubeGeometry(ear, 28, 0.013, 10), gold));
  }
  const star = new THREE.Shape(
    Array.from({ length: 10 }, (_, i) => {
      const [a, r] = [(i * Math.PI) / 5, i % 2 ? 0.018 : 0.045];
      return new THREE.Vector2(Math.sin(a) * r, Math.cos(a) * r);
    }),
  );
  const red = inAir(
    new THREE.MeshStandardMaterial({ color: '#a8230f', roughness: 0.45, metalness: 0.3 }),
    { ownSand: true },
  );
  for (const s of [0, Math.PI])
    g.add(
      new THREE.Mesh(
        new THREE.ExtrudeGeometry(star, { depth: 0.01, bevelEnabled: false })
          .translate(0, 0.1, 0.122)
          .rotateY(s),
        red,
      ),
    );
  g.add(
    new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 0.07, 32).translate(0, -0.3, 0), wood),
  );
  g.name = 'cup';
  g.scale.setScalar(GROWN * 1.12);
  return g;
}

/** Flakes of gold, copper and red paper from both sides of the podium, falling with the wind. */
const FLAKES = { desk: 1300, phone: 420 };
function goldRain(phone: boolean) {
  const n = phone ? FLAKES.phone : FLAKES.desk;
  const quad = new THREE.PlaneGeometry(1, 1.7);
  const g = new THREE.InstancedBufferGeometry();
  g.index = quad.index;
  g.setAttribute('position', quad.attributes.position);
  const own = new Float32Array(n * 4);
  for (let i = 0; i < n * 4; i++) own[i] = (Math.sin(i * 91.7 + 3.1) * 43758.5453) % 1;
  g.setAttribute('aOwn', new THREE.InstancedBufferAttribute(own.map(Math.abs), 4));
  g.instanceCount = n;
  const uT = { value: 0 };
  const mesh = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: { ...AIR, uT },
      vertexShader: `attribute vec4 aOwn; uniform float uT; varying vec3 vP; varying vec3 vC; varying float vA; ${AIR_GLSL}
        void main(){
          float side = aOwn.x < 0.5 ? -1.0 : 1.0;
          // Thrown again and again, thinner each time.
          float life = 6.5; float late = aOwn.y * aOwn.y * 5.0;
          float t = max(uT - late, 0.0); float turn = floor(t / life); t = mod(t, life);
          float a = aOwn.z * 6.283; float r = sqrt(aOwn.w);
          vec3 v = vec3(-side * (1.0 + 15.0 * r) + cos(a) * 3.2, 9.0 + 9.0 * aOwn.y, 3.5 + sin(a) * 7.0);
          // Air stops them, then they sink, swaying.
          float drag = (1.0 - exp(-1.5 * t)) / 1.5;
          vec3 p = vec3(side * 9.4, 2.6, 0.6) + v * drag;
          p.y -= 2.1 * max(t - 0.35, 0.0);
          p.x += 0.55 * sin(t * 2.3 + aOwn.z * 40.0); p.z += 0.55 * cos(t * 1.9 + aOwn.w * 40.0);
          float spin = t * (5.0 + 7.0 * aOwn.w) + aOwn.z * 30.0;
          vec3 q = position * (0.10 + 0.07 * aOwn.w);
          float c = cos(spin), s = sin(spin);
          q = vec3(q.x, c * q.y - s * q.z, s * q.y + c * q.z);
          q = vec3(cos(a) * q.x + sin(a) * q.z, q.y, -sin(a) * q.x + cos(a) * q.z);
          vA = step(late, uT) * smoothstep(life, life - 1.0, t) * step(turn, 1.5 + aOwn.w * 2.0);
          vec4 w = modelMatrix * vec4(p, 1.0);
          w.xz += vec2(${MARS_WIND[0]}, ${MARS_WIND[1]}) * 0.12 * t * t;
          w.xyz += mat3(modelMatrix) * q * vA; vP = w.xyz;
          vec3 paint = aOwn.w < 0.62 ? vec3(1.0, 0.58, 0.14) : aOwn.w < 0.82 ? vec3(0.72, 0.09, 0.04) : vec3(0.93, 0.80, 0.58);
          // They flash as they turn over.
          vC = paint * (0.45 + 1.3 * pow(abs(c), 6.0));
          gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: `varying vec3 vP; varying vec3 vC; varying float vA; ${AIR_GLSL}
        void main(){ if (vA < 0.02) discard; gl_FragColor = vec4(marsAir(marsLit(vC), vP), 1.0); }`,
      side: THREE.DoubleSide,
      fog: false,
      toneMapped: false,
    }),
  );
  mesh.name = 'gold rain';
  mesh.frustumCulled = false;
  return { mesh, uT };
}

/** The place you came in, how many seconds in it is, and whose body plays each role. */
export interface FinaleNow {
  place: number;
  t: number;
  who: (role: Role) => string | null;
  /** The Russians have won, and dance. */
  knee?: boolean;
}

export interface FinaleView {
  group: THREE.Group;
  /** Somebody has come: from now on `who` can name them. */
  add(name: string, shape: PartyShape): void;
  has(name: string): boolean;
  /** Shows that moment; null puts all of it away. */
  update(now: FinaleNow | null): void;
  dispose(): void;
}

export function finaleView(track: RaceTrack, phone = false): FinaleView {
  const group = new THREE.Group();
  group.name = 'finale';
  const line = track.gates[0].s;
  /** A place told from the start line, over the desert floor. */
  const place = (...spot: [back: number, left: number]) => {
    const [along, left] = onWay(spot);
    const c = track.at(line + along);
    const [x, z] = [c.x + Math.cos(c.yaw) * left, c.z - Math.sin(c.yaw) * left];
    return { x, y: track.floor(x, z), z, yaw: c.yaw + Math.PI };
  };
  const foot = place(...PODIUM.at);
  // Level, on the highest sand under it.
  for (const a of [-3, 0, 3])
    for (const l of [-9, 0, 9]) foot.y = Math.max(foot.y, place(PODIUM.at[0] + a, l).y);

  const set = new THREE.Group();
  set.position.y = MARS_GROUND;
  const f = new CampForge(TONES);
  f.at(foot.x, foot.y, foot.z, foot.yaw, () => podium(f));
  set.add(halos(settleCamp(set, f, 'podium'), AIR.uAirT, WARM));
  const rain = goldRain(phone);
  rain.mesh.position.set(foot.x, foot.y, foot.z);
  rain.mesh.rotation.y = foot.yaw;
  set.add(rain.mesh);
  const prize = cup();
  set.add(prize);
  group.add(set);

  const bodies = new Map<string, PartyFigure>();
  group.visible = false;
  const [a, b] = [new THREE.Vector3(), new THREE.Vector3()];

  return {
    group,
    add(name, shape) {
      if (bodies.has(name)) return;
      const body = partyFigure(shape);
      body.root.name = name;
      body.root.scale.multiplyScalar(GROWN);
      body.root.visible = false;
      set.add(body.root);
      bodies.set(name, body);
    },
    has: (name) => bodies.has(name),
    update(now) {
      group.visible = !!now;
      if (!now) return;
      const { t } = now;
      const coated = LONG_COATS.includes(now.who('you') ?? '');
      const actors = castFor(now.place, phone, now.knee, coated).filter((x) =>
        onStage(x.role, now.place, t),
      );
      const on = new Map(
        actors.map((x) => [
          x.role,
          { now: nowOf(x, t), body: bodies.get(now.who(x.role) ?? '') ?? null },
        ]),
      );
      const here = new Set([...on.values()].map((x) => x.body));
      for (const body of bodies.values()) body.root.visible = here.has(body);
      for (const { now: n, body } of on.values()) {
        if (!body) continue;
        const spot = place(...n.at);
        body.root.position.set(spot.x, n.up > 0 ? foot.y + n.up : spot.y, spot.z);
        body.root.rotation.y = spot.yaw + n.face;
        // Long as it is, it would hang in the air beyond the edge of a step.
        body.shadow.visible = n.up === 0;
        stand(body, n.gesture.pose);
      }
      const other = (role: Role | null) => (role && on.get(role)?.body) || null;
      for (const { now: n, body } of on.values()) {
        if (!body) continue;
        if (n.was) hold(body, other(n.was.with), n.was.hands, 1 - n.k);
        hold(body, other(n.with), n.gesture.hands, n.k);
        body.sway();
      }
      const held = cupAt(now.place, t);
      prize.visible = !!held;
      if (held) {
        const from = (role: Role, out: THREE.Vector3) => {
          const who = on.get(role);
          const [l, r] = who?.now.gesture.hands ?? [];
          if (!who?.body || !l || !r) return false;
          // By its foot, or by its ears.
          const low = l.at[0] < 0.12 ? 0.16 : 0;
          who.body.chest.localToWorld(out.set(0, l.at[1] + low, (l.at[2] + r.at[2]) / 2));
          set.worldToLocal(out);
          return true;
        };
        const mine = from('winner1', b);
        const theirs = from('giver', a);
        prize.position.copy(mine && theirs ? a.lerp(b, held.given) : mine ? b : a);
        prize.rotation.y = foot.yaw;
      }
      const gold = goldAt(now.place, t);
      rain.mesh.visible = gold !== null;
      rain.uT.value = gold ?? 0;
    },
    dispose() {
      for (const body of bodies.values()) body.mesh.geometry.dispose();
      group.removeFromParent();
    },
  };
}
