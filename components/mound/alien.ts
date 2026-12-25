/**
 * The aliens of the mounds (docs/specs/drive-mounds.md). Asked 2026-12-25: "Like alien spiders or
 * somth like agile alien creatures many legs and glowing eyes."
 *
 * Eight long legs, a dark copper shell, a cluster of glowing eyes, and a belly like a lamp. Their
 * feet are really planted: each stays where it stands until the body has gone too far from it, then
 * it is thrown quickly to where the body will be, never two neighbours at once. So they scuttle,
 * lean and turn by themselves however they move, over a floor or over a ship's hull.
 *
 * - The mason: small and quick; it builds.
 * - The warden: half as big again, its forelegs plated like shields.
 * - The queen: a crown of eyes and an enormous lit belly.
 *
 * +z is the way they face.
 */

import * as THREE from 'three';
import { disposeAll, noise, paint } from '@/components/drive/delta-rig';
import { glowSprite } from '@/components/drive/vehicles';
import { snapPose } from '@/components/mothership/space-crab';
import type { Act, Fighter } from '@/lib/art/blade-duel';
import { LEAP } from '@/lib/art/mound-hunt';

export type AlienKind = 'mason' | 'warden' | 'queen';

interface Build {
  size: number;
  /** How far out its feet stand, and how high its body rides (both before `size`). */
  span: number;
  ride: number;
  belly: number;
  eye: string;
  shell: string;
}
export const BUILDS: Record<AlienKind, Build> = {
  mason: { size: 0.78, span: 1.62, ride: 0.86, belly: 1, eye: '#ffb14a', shell: '#5a2f1d' },
  warden: { size: 1.2, span: 1.72, ride: 0.92, belly: 0.86, eye: '#ff7a2c', shell: '#3f2219' },
  queen: { size: 1.75, span: 1.95, ride: 1.05, belly: 2.05, eye: '#ffd07a', shell: '#4a261a' },
};
const LEGS = 8;
/** Upper and lower leg (before `size`). */
const THIGH = 1.05;
const SHIN = 1.5;

export interface AlienView {
  group: THREE.Group;
  kind: AlienKind;
  /** Poses it as the fight has it. */
  update(t: number, f: Fighter, dt: number): void;
  /**
   * Poses it where it is, for one that clings to something: `rear` lifts its front, `bite` works its
   * jaws, `tucked` folds its legs in, each 0..1.
   */
  cling(t: number, rear: number, bite: number, tucked: number): void;
  dispose(): void;
}

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const HOT = (c: string, k: number) => new THREE.Color(c).multiplyScalar(k);

/** A leg's piece, one long from its joint along +y, `r` thick, swelling early and ending in a point. */
function limb(r: number, tip: number, spines: number): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 14; i++) {
    const u = i / 14;
    const body = Math.sin(Math.min(1, u * 5 + 0.15) * (Math.PI / 2));
    pts.push(
      V2(r * body * (1 - u) ** 0.8 * (1 + 0.5 * Math.exp(-(((u - 0.2) / 0.13) ** 2))) + tip * u, u),
    );
  }
  pts.push(V2(0, 1.0));
  const g = new THREE.LatheGeometry(pts, 9);
  const c = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < g.attributes.position.count; i++) {
    const y = g.attributes.position.getY(i);
    // Paler at the joint, near black at the point, with bands between.
    const band = 0.75 + 0.25 * Math.sin(y * 34);
    const k = (1.5 - 1.25 * y) * band * (spines ? 1 : 0.9);
    c.set([k, k * 0.86, k * 0.74], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}
const V2 = (x: number, y: number) => new THREE.Vector2(x, y);

/** The belly's skin: amber light behind dark plates, brighter in the seams. */
function lampSkin(): THREE.Texture | null {
  return paint(256, (u, v) => {
    // v runs from the back end (0) to the waist (1).
    const plate = Math.abs(((v * 6.2 + 0.12 * Math.sin(u * Math.PI * 4)) % 1) - 0.5) * 2;
    const seam = Math.max(0, (plate - 0.5) / 0.5) ** 1.5;
    const spot = Math.max(
      0,
      1 - Math.hypot((((u * 8) % 1) - 0.5) * 1.6, ((v * 6.2 + 0.5) % 1) - 0.5) * 3.4,
    );
    const grain = 0.85 + 0.3 * noise(Math.floor(u * 90), Math.floor(v * 90));
    const k = Math.min(1, 0.17 + seam * 0.95 + spot * 0.85) * grain;
    return [Math.min(255, 255 * k), Math.min(255, 138 * k ** 1.25), Math.min(255, 44 * k ** 1.7)];
  });
}

function mats(b: Build, env: THREE.Texture | null) {
  const lamp = lampSkin();
  return {
    shell: new THREE.MeshStandardMaterial({
      color: b.shell,
      metalness: 0.62,
      roughness: 0.3,
      envMap: env,
      envMapIntensity: 1.5,
      emissive: '#ff7a24',
      emissiveIntensity: 0,
    }),
    leg: new THREE.MeshStandardMaterial({
      color: new THREE.Color(b.shell).multiplyScalar(1.5),
      vertexColors: true,
      metalness: 0.5,
      roughness: 0.34,
      envMap: env,
      envMapIntensity: 1.3,
      emissive: '#ff7a24',
      emissiveIntensity: 0,
    }),
    belly: new THREE.MeshStandardMaterial({
      color: '#5c2c15',
      metalness: 0.1,
      roughness: 0.5,
      envMap: env,
      emissive: lamp ? '#ffffff' : '#7a3a10',
      emissiveMap: lamp,
      emissiveIntensity: 0.9,
    }),
    eye: new THREE.MeshBasicMaterial({ color: HOT(b.eye, 1.35), toneMapped: false }),
    fang: new THREE.MeshStandardMaterial({
      color: '#c98a4e',
      metalness: 0.75,
      roughness: 0.24,
      envMap: env,
      envMapIntensity: 1.6,
    }),
  };
}

const smooth = (u: number) => u * u * (3 - 2 * u);
const clamp01 = (u: number) => Math.max(0, Math.min(1, u));

interface Foot {
  /** Where it stands in the arena, where it steps from and to, and how far through the step. */
  at: THREE.Vector3;
  from: THREE.Vector3;
  to: THREE.Vector3;
  u: number;
}

export function buildAlien(kind: AlienKind, env: THREE.Texture | null = null, look = 0): AlienView {
  const b = BUILDS[kind];
  const m = mats(b, env);
  const group = new THREE.Group();
  // Everything rides on `body`; the legs hang from `group` so that the feet can stay put.
  const body = new THREE.Group();
  group.add(body);
  const lathe = (pts: [number, number][], mat: THREE.Material, seg = 24) =>
    new THREE.Mesh(
      new THREE.LatheGeometry(
        pts.map(([x, y]) => V2(x, y)),
        seg,
      ),
      mat,
    );

  // The chest: a low keeled shield, a ridge down the middle.
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.44, 28, 18), m.shell);
  const cp = chest.geometry.attributes.position;
  for (let i = 0; i < cp.count; i++) {
    const [x, y, z] = [cp.getX(i), cp.getY(i), cp.getZ(i)];
    const keel = y > 0 ? 0.1 * Math.exp(-((x / 0.09) ** 2)) * (1 - Math.abs(z) * 1.4) : 0;
    const scoop = 0.05 * Math.sin(Math.abs(x) * 22);
    cp.setXYZ(i, x * 0.95, y * (y > 0 ? 0.62 : 0.5) + keel - scoop * Math.max(0, y), z * 1.28);
  }
  chest.geometry.computeVertexNormals();
  body.add(chest);

  // The head: a wedge, its eyes in a cluster, two jaws that swing.
  const head = new THREE.Group();
  head.position.set(0, 0.02, 0.5);
  body.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 16), m.shell);
  skull.scale.set(kind === 'warden' ? 1.25 : 1, 0.74, 1.15);
  skull.position.z = 0.1;
  head.add(skull);
  const eyes: [number, number, number, number][] = [
    [0.1, 0.09, 0.385, 0.075],
    [0.2, 0.12, 0.29, 0.052],
    [0.16, -0.02, 0.385, 0.036],
    [0.25, 0.03, 0.245, 0.034],
  ];
  if (kind === 'queen')
    eyes.push([0.08, 0.2, 0.28, 0.05], [0.2, 0.21, 0.15, 0.042], [0.09, 0.245, 0.12, 0.034]);
  for (const side of [1, -1])
    for (const [x, y, z, r] of eyes) {
      const e = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), m.eye);
      e.position.set(side * x * (kind === 'warden' ? 1.15 : 1), y, z);
      head.add(e);
    }
  const shine = glowSprite(b.eye, 1.3, 0.6);
  shine.position.set(0, 0.08, 0.46);
  head.add(shine);
  const jaws: THREE.Group[] = [];
  for (const side of [1, -1]) {
    const jaw = new THREE.Group();
    jaw.position.set(side * 0.15, -0.1, 0.32);
    const curve = new THREE.CatmullRomCurve3([
      V(0, 0, 0),
      V(side * 0.13, -0.05, 0.13),
      V(side * 0.09, -0.12, 0.3),
      V(-side * 0.05, -0.17, 0.4),
    ]);
    const g = new THREE.TubeGeometry(curve, 14, 1, 8);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = Math.floor(i / 9) / 14;
      const c = curve.getPointAt(u);
      const r = 0.06 * (1 - u) ** 0.7 + 0.004;
      p.setXYZ(
        i,
        c.x + (p.getX(i) - c.x) * r,
        c.y + (p.getY(i) - c.y) * r,
        c.z + (p.getZ(i) - c.z) * r,
      );
    }
    g.computeVertexNormals();
    jaw.add(new THREE.Mesh(g, m.fang));
    head.add(jaw);
    jaws.push(jaw);
  }
  if (kind === 'warden') {
    // A shield grown over its brow, lit along the edge: it lowers its head behind that.
    const shield = new THREE.Group();
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.66, 32, 14, 0, Math.PI * 2, 0, 1.12),
      m.shell,
    );
    m.shell.side = THREE.DoubleSide;
    const edge = new THREE.Mesh(
      new THREE.TorusGeometry(0.66 * Math.sin(1.12), 0.028, 8, 48),
      m.eye,
    );
    edge.rotation.x = Math.PI / 2;
    edge.position.y = 0.66 * Math.cos(1.12);
    shield.add(dome, edge);
    for (const side of [1, -1]) {
      const horn = lathe(
        [
          [0.075, 0],
          [0.06, 0.25],
          [0.026, 0.52],
          [0, 0.7],
        ],
        m.fang,
        10,
      );
      horn.position.set(side * 0.42, 0.42, 0.1);
      horn.rotation.set(0.5, 0, -side * 0.7);
      shield.add(horn);
    }
    shield.scale.set(1.08, 0.8, 0.86);
    shield.position.set(0, 0.05, -0.02);
    shield.rotation.x = -0.02;
    head.add(shield);
  }
  if (kind === 'queen') {
    // Her crown: a fan of long thin horns.
    for (let i = 0; i < 7; i++) {
      const a = (i - 3) * 0.32;
      const horn = lathe(
        [
          [0.045, 0],
          [0.036, 0.3],
          [0.016, 0.62],
          [0, 0.82 - Math.abs(i - 3) * 0.09],
        ],
        m.fang,
        8,
      );
      horn.position.set(Math.sin(a) * 0.24, 0.13, 0.02);
      horn.rotation.set(-0.75, 0, -a * 1.25);
      head.add(horn);
    }
  }

  // The belly: a lamp on a thin waist.
  const waist = new THREE.Group();
  waist.position.set(0, 0.06, -0.48);
  body.add(waist);
  const long = 1.15 * b.belly;
  const round = 0.44 * b.belly;
  const profile: [number, number][] = [];
  for (let i = 0; i <= 26; i++) {
    const u = i / 26;
    const swell = Math.sin(Math.PI * u ** 0.78) ** 0.72;
    const plate = 1 + 0.035 * Math.abs(Math.sin(u * 6.2 * Math.PI));
    profile.push([Math.max(0.001, round * swell * plate + (u > 0.94 ? 0.04 : 0)), long * u]);
  }
  const belly = lathe(profile, m.belly, 32);
  // Its end points back and a little up.
  belly.rotation.x = Math.PI / 2;
  belly.position.z = -long;
  waist.add(belly);
  const lamp = glowSprite('#ff9a3c', 2.3 * b.belly, 0.26);
  lamp.position.z = -long * 0.55;
  waist.add(lamp);

  // Legs.
  const thighG = limb(0.085, 0.045, 0);
  const shinG = limb(0.075, 0.006, 1);
  const legs = Array.from({ length: LEGS }, (_, i) => {
    const side = i % 2 ? -1 : 1;
    const row = i >> 1;
    const a = [0.42, 1.12, 1.82, 2.58][row];
    const thigh = new THREE.Mesh(thighG, m.leg);
    const shin = new THREE.Mesh(shinG, m.leg);
    shin.name = 'shin';
    group.add(thigh, shin);
    return {
      side,
      row,
      thigh,
      shin,
      hip: V(side * 0.3 * Math.sin(a) ** 0.6, -0.02, 0.36 * Math.cos(a)),
      way: V(side * Math.sin(a), 0, Math.cos(a) * 1.05),
      foot: { at: V(0, 0, 0), from: V(0, 0, 0), to: V(0, 0, 0), u: 1 } as Foot,
      reach: [1.12, 0.95, 0.96, 1.16][row],
    };
  });

  const up = V(0, 1, 0);
  const [hip, knee, ankle, dir, pole, tmp] = Array.from({ length: 6 }, () => V(0, 0, 0));
  /** Bends a leg from its hip to a foot, both in the group's own space (before `size`). */
  const bend = (l: (typeof legs)[number], foot: THREE.Vector3) => {
    hip.copy(l.hip).applyQuaternion(body.quaternion).add(body.position);
    dir.copy(foot).sub(hip);
    const d = Math.min(THIGH + SHIN - 0.02, Math.max(0.5, dir.length()));
    dir.normalize();
    ankle.copy(hip).addScaledVector(dir, d);
    const along = (THIGH * THIGH - SHIN * SHIN + d * d) / (2 * d);
    const high = Math.sqrt(Math.max(0.02, THIGH * THIGH - along * along));
    // The knee goes up, and a little out.
    pole.copy(up).multiplyScalar(1.5).addScaledVector(l.way, 0.35).applyQuaternion(body.quaternion);
    pole.addScaledVector(dir, -pole.dot(dir)).normalize();
    knee.copy(hip).addScaledVector(dir, along).addScaledVector(pole, high);
    for (const [mesh, a, z] of [
      [l.thigh, hip, knee],
      [l.shin, knee, ankle],
    ] as const) {
      tmp.copy(z).sub(a);
      const len = tmp.length();
      mesh.position.copy(a);
      mesh.scale.set(1, len, 1);
      mesh.quaternion.setFromUnitVectors(up, tmp.divideScalar(len || 1));
    }
  };

  const jawsAt = (open: number, t: number) => {
    jaws.forEach((j, i) => {
      j.rotation.y = (i ? -1 : 1) * (0.08 + 0.05 * Math.sin(t * 7 + look + i) + open * 0.75);
    });
  };
  const flare = (k: number) => {
    m.shell.emissiveIntensity = k;
    m.leg.emissiveIntensity = k;
  };

  const local = V(0, 0, 0);
  const home = V(0, 0, 0);
  let settled = false;
  let lean = 0;
  let last: Act | null = null;

  group.scale.setScalar(b.size);
  return {
    group,
    kind,
    update(t, f, dt) {
      group.position.set(f.pos[0], f.y, f.pos[1]);
      group.rotation.set(0, f.yaw, 0);
      group.scale.setScalar(b.size);
      const [sin, cos] = [Math.sin(f.yaw), Math.cos(f.yaw)];
      const speed = Math.hypot(f.vel[0], f.vel[1]);
      const flying = f.act === 'drop' || (f.act === 'leap' && f.t > LEAP.wind) || f.y > 0.3;
      const gather = f.act === 'leap' && f.t < LEAP.wind ? smooth(f.t / LEAP.wind) : 0;
      const rear = snapPose({ state: f.act === 'snap' ? 'snap' : 'run', since: f.t });
      // The queen lifts her forelegs high, holds, and brings them down as the wave goes.
      const slam = f.act === 'push' ? (f.struck ? 0 : smooth(clamp01(f.t / 0.36))) : 0;
      const guard = f.act === 'guard' ? smooth(clamp01(f.t / 0.1)) : 0;
      const broken = f.act === 'open' ? 1 : 0;
      const shaken = f.act === 'reel' ? 1 : 0;
      const work = f.act === 'build' && speed < 1.5 ? 1 : 0;

      const bob =
        Math.sin(t * 2.1 + look) * 0.03 + Math.sin(t * 19 + look) * 0.02 * Math.min(1, speed / 4);
      const ride =
        b.ride + bob - gather * 0.42 - broken * 0.5 + slam * 0.3 + guard * 0.1 + (flying ? 0.1 : 0);
      body.position.set(
        0,
        body.position.y + (ride - body.position.y) * Math.min(1, dt * 22),
        -gather * 0.35,
      );
      const side = (f.vel[0] * cos - f.vel[1] * sin) / 7;
      lean += (side - lean) * Math.min(1, dt * 10);
      const pitch =
        -rear * 0.5 -
        slam * 0.62 -
        guard * 0.32 +
        gather * 0.22 +
        broken * 0.35 +
        work * 0.2 +
        (flying ? -0.35 : 0);
      body.rotation.set(
        pitch,
        Math.sin(t * 3.1 + look) * 0.05,
        -lean * 0.35 + shaken * Math.sin(f.t * 24) * 0.16,
      );
      waist.rotation.set(
        0.24 - rear * 0.3 + Math.sin(t * 1.6 + look) * 0.07 + (flying ? 0.35 : 0) - slam * 0.45,
        Math.sin(t * 2.3 + look) * 0.09,
        0,
      );
      head.rotation.set(
        guard * 1.05 - pitch * 0.6 + Math.sin(t * 4.3 + look) * 0.04,
        Math.sin(t * 1.3 + look * 2) * 0.12,
        0,
      );
      jawsAt(
        Math.max(rear, gather * 0.8, slam, flying ? 0.9 : 0, work * 0.5 * (1 + Math.sin(t * 16))),
        t,
      );
      flare(f.hurt ** 3 * 0.9);
      m.belly.emissiveIntensity =
        0.8 + 0.2 * Math.sin(t * 2.4 + look) + (gather + slam) * 0.9 + f.hurt;
      lamp.material.opacity = 0.2 + 0.05 * Math.sin(t * 2.4 + look) + (gather + slam) * 0.25;

      const stride = 0.52 * b.size;
      const fresh = !settled || (last === 'drop' && f.act !== 'drop');
      last = f.act;
      settled = true;
      legs.forEach((l, i) => {
        const { foot } = l;
        const out = b.span * l.reach * b.size;
        // Where it wants to stand: under the body, and ahead of it when it runs.
        home.set(
          f.pos[0] + (l.way.x * cos + l.way.z * sin) * out + f.vel[0] * 0.1,
          0,
          f.pos[1] + (l.way.z * cos - l.way.x * sin) * out + f.vel[1] * 0.1,
        );
        const lifted =
          flying ||
          (l.row === 0 && (rear > 0.02 || slam > 0.02 || guard > 0.02 || work > 0 || broken > 0));
        if (fresh) {
          foot.at.copy(home);
          foot.u = 1;
        }
        if (foot.u < 1) {
          foot.u = Math.min(1, foot.u + dt / (0.12 - Math.min(0.05, speed * 0.006)));
          foot.to.lerp(home, 0.4);
          foot.at.lerpVectors(foot.from, foot.to, smooth(foot.u));
          foot.at.y = Math.sin(foot.u * Math.PI) * 0.34 * b.size;
        } else if (!lifted) {
          const far = foot.at.distanceTo(home);
          const mates = [legs[(i + 2) % LEGS], legs[(i + LEGS - 2) % LEGS], legs[i ^ 1]];
          if (far > stride * 2.6 || (far > stride && mates.every((o) => o.foot.u >= 1))) {
            foot.from.copy(foot.at);
            foot.to.copy(home);
            foot.u = 0;
          }
        }
        // The same spot as the body sees it.
        const [dx, dz] = [foot.at.x - f.pos[0], foot.at.z - f.pos[1]];
        local.set(dx * cos - dz * sin, foot.at.y - f.y, dx * sin + dz * cos).divideScalar(b.size);
        if (flying) {
          // Spread wide and thrown back, tips reaching for the ground.
          const land = clamp01(1 - f.y / 2);
          local.set(l.way.x * 1.75, 0.1 - 0.5 * land, l.way.z * 1.75 + (l.row < 2 ? 0.45 : -0.35));
          foot.at.copy(home);
        } else if (lifted) {
          const s = l.side;
          const up_ = Math.max(rear, slam, guard);
          if (work)
            local.set(
              s * (0.2 + 0.1 * Math.sin(t * 13 + i * 3)),
              0.55 + 0.3 * Math.sin(t * 13 + i * 2),
              1.35,
            );
          else if (broken) local.set(s * 1.1, 0.02, 1.2);
          else if (guard > 0.02) local.lerp(tmp.set(-s * 0.18, 1.95, 1.2), up_);
          else if (slam > 0.02) local.lerp(tmp.set(s * 0.85, 2.7, 1.25), up_);
          // Up to strike, then down and through you.
          else local.lerp(tmp.set(s * 0.5, 1.75, 1.55), up_);
          foot.at.copy(home);
        }
        bend(l, local);
      });
    },
    cling(t, rear, bite, tucked) {
      group.scale.setScalar(b.size);
      body.position.set(0, b.ride * 0.62 + Math.sin(t * 9 + look) * 0.03 + tucked * 0.3, 0);
      body.rotation.set(
        -rear * 0.5 + bite * 0.35,
        Math.sin(t * 5 + look) * 0.1,
        Math.sin(t * 7 + look) * 0.05,
      );
      waist.rotation.set(0.3 + Math.sin(t * 3 + look) * 0.1, 0, 0);
      head.rotation.set(bite * 0.4, 0, 0);
      jawsAt(Math.max(rear, bite) * (0.6 + 0.4 * Math.sin(t * 21)), t);
      flare(0);
      for (const [i, l] of legs.entries()) {
        const step = Math.max(0, Math.sin(t * 11 + i * 2.4)) * 0.12;
        local.set(l.way.x * b.span * l.reach, step, l.way.z * b.span * l.reach);
        if (l.row === 0) local.y += rear * 1.4;
        local.lerp(tmp.set(l.way.x * 0.8, 0.5, l.way.z * 0.8 - 0.5), tucked);
        bend(l, local);
      }
    },
    dispose: () => {
      disposeAll(group);
      m.belly.emissiveMap?.dispose();
    },
  };
}
