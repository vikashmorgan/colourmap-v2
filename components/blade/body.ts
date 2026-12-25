/**
 * The fighters' bodies (docs/specs/drive-blade.md): you, the pirate guards and the rival, Eclipse.
 *
 * You are the main robot he already knows: the neon rim helmet, the two chrome oxygen bottles and
 * the dark suit stay (2026-12-24: from behind they "looked super cool … so simple"). New here are
 * the joints: elbows, knees, hands that hold a hilt and feet that step, so a cut comes up from the
 * floor instead of swinging a stiff arm.
 *
 * Built around the floor between the feet, a body 1.8 m tall, scaled up to stand like the main
 * robot does in the hangar. +z is the way it faces.
 */

import * as THREE from 'three';
import { glowSprite } from '@/components/drive/vehicles';
import { rimHelmet } from '@/components/mothership/rim-helmet';
import { type Fighter, wrap } from '@/lib/art/blade-duel';
import {
  BACKWARD,
  EASY,
  type Foot,
  GUARD,
  LOCKED,
  MOVES,
  mix,
  movePose,
  OPEN,
  type Pose,
  pushPose,
  READY,
  REEL,
  RISE,
  TUCKED,
} from '@/lib/art/blade-moves';

export type Skin = 'you' | 'guard' | 'rival';

/** How big each stands, and how long its blade is before scaling. */
export const SIZE: Record<Skin, number> = { you: 1.25, guard: 1.22, rival: 1.4 };
export const BLADE: Record<Skin, number> = { you: 1.12, guard: 0.95, rival: 1.16 };

const HIP = 0.95;
const ARM = [0.31, 0.31];
const LEG = [0.46, 0.46];
const SOLE = 0.07;
const PIVOT = 1.02;
/** The left hand sits this far down the hilt from the right. */
const GRIP = 0.12;
const WARM = '#ff8a3a';
const RED = '#ff2a1a';

const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = v(0, 1, 0);

/**
 * Where a joint bends: from `a` to `b` with bones `l0` and `l1`, bowed toward `pole`. When `b` is out
 * of reach it is pulled in to where the limb ends.
 */
export function bend(
  a: THREE.Vector3,
  b: THREE.Vector3,
  l0: number,
  l1: number,
  pole: THREE.Vector3,
): THREE.Vector3 {
  const d = b.clone().sub(a);
  const far = d.length() || 1e-4;
  const len = Math.min(far, (l0 + l1) * 0.999);
  d.divideScalar(far);
  if (far > len) b.copy(a).addScaledVector(d, len);
  const along = (l0 * l0 - l1 * l1 + len * len) / (2 * len);
  const out = Math.sqrt(Math.max(0, l0 * l0 - along * along));
  const side = pole.clone().addScaledVector(d, -pole.dot(d));
  if (side.lengthSq() < 1e-6) side.set(0, 0, 1);
  side.normalize();
  return a.clone().addScaledVector(d, along).addScaledVector(side, out);
}

/** Lays a part built along +y from its middle between two points. */
function lay(part: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3) {
  part.position.copy(a).add(b).multiplyScalar(0.5);
  part.quaternion.setFromUnitVectors(UP, b.clone().sub(a).normalize());
}

function skinMats(skin: Skin, env: THREE.Texture | null) {
  const metal = (color: number, metalness: number, roughness: number) =>
    new THREE.MeshStandardMaterial({ color, metalness, roughness, envMap: env });
  const glow = (c: string, k: number) =>
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(c).multiplyScalar(k),
      toneMapped: false,
    });
  if (skin === 'you')
    return {
      suit: metal(0x34302c, 0.2, 0.72),
      plate: metal(0xa39d96, 0.95, 0.22),
      dark: metal(0x24211f, 0.6, 0.5),
      glass: metal(0x0e0d0d, 0.3, 0.12),
      glow: glow(WARM, 1.8),
    };
  if (skin === 'guard')
    return {
      suit: metal(0x2b2522, 0.5, 0.55),
      plate: metal(0x7a4a30, 0.85, 0.38),
      dark: metal(0x191614, 0.6, 0.5),
      glass: metal(0x0e0d0d, 0.3, 0.12),
      glow: glow('#ff5a24', 1.7),
    };
  return {
    suit: metal(0x181517, 0.55, 0.42),
    plate: metal(0x2c272a, 0.9, 0.26),
    dark: metal(0x0e0c0d, 0.6, 0.4),
    glass: metal(0x060506, 0.4, 0.08),
    glow: glow(RED, 2),
  };
}

type Mats = ReturnType<typeof skinMats>;

/** A torso turned on a lathe: hips in, chest out, flattened front to back. */
function torso(m: Mats, waist: number, chest: number): THREE.Mesh {
  const at = [
    [0.02, -0.1],
    [waist * 1.05, -0.08],
    [waist * 1.08, 0.02],
    [waist, 0.12],
    [waist * 1.12, 0.24],
    [chest, 0.38],
    [chest * 1.02, 0.46],
    [chest * 0.8, 0.54],
    [0.09, 0.59],
    [0.07, 0.62],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const mesh = new THREE.Mesh(
    new THREE.LatheGeometry(new THREE.SplineCurve(at).getPoints(36), 32),
    m.suit,
  );
  mesh.scale.z = 0.74;
  return mesh;
}

interface Dress {
  head: THREE.Group;
  /** Limb thickness. */
  k: number;
  sides: number;
}

function dressYou(m: Mats, chest: THREE.Group): Dress {
  chest.add(torso(m, 0.17, 0.25));
  for (const s of [-1, 1]) {
    const tank = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.32, 8, 24), m.plate);
    tank.position.set(s * 0.12, 0.34, -0.25);
    tank.userData.tank = true;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.05, 16), m.dark);
    cap.position.set(s * 0.12, 0.62, -0.25);
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.108, 0.012, 8, 28), m.dark);
    strap.rotation.x = Math.PI / 2;
    strap.position.set(s * 0.12, 0.4, -0.25);
    chest.add(tank, cap, strap);
  }
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.105, 0.05, 32), m.plate);
  plate.rotation.x = Math.PI / 2;
  plate.position.set(0, 0.38, 0.18);
  const lamp = new THREE.Mesh(new THREE.CircleGeometry(0.04, 24), m.glow);
  lamp.position.set(0, 0.38, 0.208);
  const waist = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.045, 10, 36), m.plate);
  waist.rotation.x = Math.PI / 2;
  waist.scale.y = 0.78;
  waist.position.y = 0.03;
  chest.add(plate, lamp, waist);
  const head = new THREE.Group();
  const helmet = rimHelmet({ chrome: m.plate, dark: m.dark, glass: m.glass, glow: m.glow });
  helmet.scale.setScalar(0.94);
  helmet.position.y = 0.24;
  head.add(helmet);
  const light = new THREE.PointLight(WARM, 3.2, 6, 2);
  light.position.set(0, 0.3, -0.1);
  head.add(light);
  return { head, k: 1, sides: 20 };
}

function dressGuard(m: Mats, chest: THREE.Group): Dress {
  chest.add(torso(m, 0.12, 0.24));
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.03, 8, 32), m.plate);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.55;
  const breast = new THREE.Mesh(
    new THREE.SphereGeometry(0.25, 28, 14, 0, Math.PI, Math.PI * 0.28, Math.PI * 0.34),
    m.plate,
  );
  breast.position.set(0, 0.38, -0.03);
  breast.scale.set(1, 1, 0.92);
  chest.add(collar, breast);
  const head = new THREE.Group();
  const shell = new THREE.Mesh(new THREE.SphereGeometry(0.17, 32, 24), m.dark);
  shell.scale.set(0.95, 1.2, 1.05);
  shell.position.y = 0.2;
  const slit = new THREE.Mesh(new THREE.TorusGeometry(0.172, 0.012, 8, 40, Math.PI * 0.62), m.glow);
  slit.rotation.set(Math.PI / 2, 0, Math.PI * 0.19);
  slit.position.y = 0.23;
  const crest = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.014, 8, 32, Math.PI * 0.8), m.plate);
  crest.rotation.set(0, Math.PI / 2, Math.PI * 0.3);
  crest.position.y = 0.2;
  head.add(shell, slit, crest);
  return { head, k: 0.82, sides: 16 };
}

/** Eclipse: black on black, thin and tall, a dark disc for a head with a ring of red light round it. */
function dressRival(m: Mats, chest: THREE.Group): Dress {
  chest.add(torso(m, 0.115, 0.225));
  for (const s of [-1, 1]) {
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.34, 4), m.plate);
    blade.position.set(s * 0.29, 0.54, -0.02);
    blade.rotation.z = -s * 1.05;
    blade.scale.z = 0.7;
    chest.add(blade);
  }
  const heart = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.008, 8, 32), m.glow);
  heart.position.set(0, 0.36, 0.17);
  chest.add(heart);
  const head = new THREE.Group();
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.12, 16), m.dark);
  neck.position.y = 0.02;
  const disc = new THREE.Mesh(new THREE.SphereGeometry(0.2, 40, 28), m.glass);
  disc.scale.z = 0.55;
  disc.position.y = 0.24;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.212, 0.012, 10, 72), m.glow);
  ring.position.y = 0.24;
  ring.userData.corona = true;
  const halo = glowSprite(RED, 0.95, 0.5);
  halo.position.set(0, 0.24, 0);
  head.add(neck, disc, ring, halo);
  return { head, k: 0.78, sides: 8 };
}

/** One arm or leg: two bones, a joint, and what is on the end of it. */
function limb(m: Mats, leg: boolean, k: number, sides: number) {
  const [l0, l1] = leg ? LEG : ARM;
  const r = (leg ? 0.092 : 0.066) * k;
  const tube = (r0: number, r1: number, len: number, mat: THREE.Material) => {
    const g = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, len, sides, 1), mat);
    g.castShadow = true;
    return g;
  };
  const upper = new THREE.Group();
  upper.add(tube(r * 1.12, r * 0.86, l0, m.suit));
  const joint = new THREE.Mesh(new THREE.SphereGeometry(r * 1.06, sides, 12), m.plate);
  const lower = new THREE.Group();
  const shin = tube(r * 0.84, r * 0.66, l1, m.suit);
  const guard = tube(r * 1.06, r * 0.84, l1 * 0.62, m.plate);
  guard.position.y = -l1 * 0.02;
  lower.add(shin, guard);
  const end = new THREE.Group();
  if (leg) {
    const boot = new THREE.Mesh(new THREE.CapsuleGeometry(0.066 * k ** 0.5, 0.14, 6, 16), m.dark);
    boot.rotation.x = Math.PI / 2;
    boot.scale.set(1.1, 1, 0.85);
    boot.position.set(0, -0.012, 0.055);
    const ankle = new THREE.Mesh(new THREE.SphereGeometry(r * 0.86, 16, 12), m.plate);
    end.add(boot, ankle);
  } else {
    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.062, 16, 12), m.dark);
    palm.scale.set(0.9, 1.1, 1);
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.05 * k ** 0.5, 0.012, 8, 20), m.plate);
    cuff.rotation.x = Math.PI / 2;
    end.add(palm, cuff);
  }
  return { parts: [upper, joint, lower, end] as const };
}

/** The hilt: chrome and dark rings, a lit button, a crown where the light comes out. */
function buildHilt(m: Mats, double: boolean): THREE.Group {
  const g = new THREE.Group();
  const ring = (r: number, h: number, y: number, mat: THREE.Material) => {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 20), mat);
    c.position.y = y;
    g.add(c);
  };
  ring(0.022, 0.3, 0, m.dark);
  for (let i = 0; i < 5; i++) ring(0.026, 0.012, -0.12 + i * 0.03, m.plate);
  ring(0.029, 0.05, 0.1, m.plate);
  ring(0.034, 0.018, 0.145, m.plate);
  ring(double ? 0.034 : 0.028, 0.02, -0.15, m.plate);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.009, 10, 8), m.glow);
  lamp.position.set(0, 0.06, 0.026);
  g.add(lamp);
  return g;
}

/* ── The cape ──────────────────────────────────────────────── */

const COLS = 7;
const ROWS = 9;

/** Eclipse's cape: a sheet of points hung from the shoulders, falling and dragging behind. */
class Cape {
  readonly mesh: THREE.Mesh;
  private now: THREE.Vector3[] = [];
  private was: THREE.Vector3[] = [];
  private woke = false;
  constructor(private size: number) {
    const g = new THREE.PlaneGeometry(1, 1, COLS - 1, ROWS - 1);
    this.mesh = new THREE.Mesh(
      g,
      new THREE.MeshStandardMaterial({
        color: 0x2a0d0e,
        roughness: 0.85,
        side: THREE.DoubleSide,
        emissive: 0x1c0304,
      }),
    );
    this.mesh.frustumCulled = false;
    for (let i = 0; i < COLS * ROWS; i++) {
      this.now.push(v());
      this.was.push(v());
    }
  }

  /** `pin(u)` is the shoulder line, u from -1 to 1; `body` the middle of the back to stay out of. */
  update(dt: number, pin: (u: number) => THREE.Vector3, body: THREE.Vector3) {
    const drop = (0.92 * this.size) / (ROWS - 1);
    const at = (c: number, r: number) => r * COLS + c;
    if (!this.woke || this.now[0].distanceTo(pin(-1)) > 4) {
      for (let r = 0; r < ROWS; r++)
        for (let c = 0; c < COLS; c++) {
          const p = pin((c / (COLS - 1)) * 2 - 1);
          p.y -= r * drop;
          this.now[at(c, r)].copy(p);
          this.was[at(c, r)].copy(p);
        }
      this.woke = true;
    }
    const h = Math.min(dt, 1 / 30);
    if (h > 1e-4) {
      for (let i = COLS; i < this.now.length; i++) {
        const p = this.now[i];
        const keep = p.clone();
        const move = p.clone().sub(this.was[i]).multiplyScalar(0.965);
        p.add(move);
        p.y -= 11 * h * h;
        this.was[i].copy(keep);
      }
    }
    for (let k = 0; k < 6; k++) {
      for (let c = 0; c < COLS; c++) this.now[c].copy(pin((c / (COLS - 1)) * 2 - 1));
      for (let r = 1; r < ROWS; r++)
        for (let c = 0; c < COLS; c++) {
          const p = this.now[at(c, r)];
          const hold = (q: THREE.Vector3, len: number, share: number) => {
            const d = p.clone().sub(q);
            const l = d.length() || 1e-4;
            if (l > len) {
              p.addScaledVector(d, (-(l - len) / l) * share);
              if (share < 1) q.addScaledVector(d, ((l - len) / l) * (1 - share));
            }
          };
          hold(this.now[at(c, r - 1)], drop, r === 1 ? 1 : 0.6);
          // It flares toward the hem.
          const wide = (0.52 + 0.4 * (r / ROWS)) * this.size;
          if (c > 0) hold(this.now[at(c - 1, r)], wide / (COLS - 1), 0.5);
          const off = p.clone().sub(body);
          const flat = Math.hypot(off.x, off.z);
          const keepOut = 0.2 * this.size;
          if (flat < keepOut && Math.abs(off.y) < 0.75 * this.size && flat > 1e-4) {
            p.x += (off.x / flat) * (keepOut - flat);
            p.z += (off.z / flat) * (keepOut - flat);
          }
          if (p.y < 0.04) p.y = 0.04;
        }
    }
    const pos = this.mesh.geometry.attributes.position as THREE.BufferAttribute;
    this.now.forEach((p, i) => {
      pos.setXYZ(i, p.x, p.y, p.z);
    });
    pos.needsUpdate = true;
    this.mesh.geometry.computeVertexNormals();
  }
}

/* ── The whole body ────────────────────────────────────────── */

interface Step {
  at: THREE.Vector2;
  from: THREE.Vector2;
  u: number;
  time: number;
}

/** Where a blade is now, in the arena's metres. */
export interface Edge {
  base: THREE.Vector3;
  tip: THREE.Vector3;
}

/** The pose a fighter should hold now; `from` is what it held as this act began. */
export function poseFor(f: Fighter, from: Pose, near: boolean): Pose {
  switch (f.act) {
    case 'strike':
      return movePose(f.move, f.t - MOVES[f.move].hit, from);
    case 'guard':
      return GUARD;
    case 'push':
      return pushPose(f.id === 0 ? f.t : f.struck ? f.t - 0.3 : f.t / 3, from);
    case 'reel':
      return REEL;
    case 'open':
    case 'down':
      return OPEN;
    case 'lock':
      return LOCKED;
    case 'air':
      if (f.turns === 0) return RISE;
      return f.spinTo < 0 ? BACKWARD : TUCKED;
    default:
      return near ? READY : EASY;
  }
}

/** How fast the body goes to its pose: at once in a cut, softly at rest. */
function chase(f: Fighter): number {
  if (f.act === 'strike' || f.act === 'push') return 60;
  if (f.act === 'guard') return 26;
  if (f.act === 'reel' || f.act === 'air') return 18;
  return f.act === 'open' || f.act === 'down' ? 9 : 10;
}

export class DuelBody {
  readonly group = new THREE.Group();
  /** What hangs free of the body (the cape). */
  readonly loose = new THREE.Group();
  readonly size: number;
  /** The blade, and the second one Eclipse lights at the other end. */
  readonly edges: Edge[] = [
    { base: v(), tip: v() },
    { base: v(), tip: v() },
  ];
  /** How far each blade is lit, 0..1. */
  lit = [0, 0];
  want = [1, 0];
  private spinner = new THREE.Group();
  private inner = new THREE.Group();
  private chest = new THREE.Group();
  private head: THREE.Group;
  private hilt: THREE.Group;
  private arms: ReturnType<typeof limb>[];
  private legs: ReturnType<typeof limb>[];
  private cape: Cape | null = null;
  private mats: Mats;
  private pose: Pose = EASY;
  private from: Pose = EASY;
  private act = '';
  private feet: Step[];
  private aloft = 0;
  private t = 0;
  private placed = false;

  constructor(
    readonly skin: Skin,
    env: THREE.Texture | null = null,
  ) {
    const m = skinMats(skin, env);
    this.mats = m;
    this.size = SIZE[skin];
    this.group.scale.setScalar(this.size);
    this.spinner.position.y = PIVOT;
    this.inner.position.y = -PIVOT;
    this.group.add(this.spinner);
    this.spinner.add(this.inner);
    this.inner.add(this.chest);
    const dress = { you: dressYou, guard: dressGuard, rival: dressRival }[skin](m, this.chest);
    this.head = dress.head;
    this.head.position.y = 0.58;
    this.chest.add(this.head);
    this.arms = [0, 1].map(() => limb(m, false, dress.k, dress.sides));
    this.legs = [0, 1].map(() => limb(m, true, dress.k, dress.sides));
    for (const s of [-1, 1]) {
      const pad = new THREE.Mesh(
        new THREE.SphereGeometry(0.115 * dress.k, 24, 16),
        skin === 'you' ? m.plate : m.suit,
      );
      pad.scale.set(1.1, 0.95, 1.1);
      pad.position.set(s * 0.27, 0.49, 0);
      this.chest.add(pad);
    }
    for (const l of [...this.arms, ...this.legs]) this.inner.add(...l.parts);
    this.hilt = buildHilt(m, skin === 'rival');
    this.inner.add(this.hilt);
    if (skin === 'rival') {
      this.cape = new Cape(this.size);
      this.loose.add(this.cape.mesh);
    }
    this.feet = [0, 1].map(() => ({
      at: new THREE.Vector2(),
      from: new THREE.Vector2(),
      u: 1,
      time: 0.15,
    }));
  }

  /** Where a part of the body is in the arena's metres, wherever in the world the arena stands. */
  private here(o: THREE.Object3D): THREE.Vector3 {
    return o.getWorldPosition(v()).applyMatrix4(this.home());
  }

  /** From the world back to the arena's metres. */
  private home(): THREE.Matrix4 {
    const at = this.group.parent;
    return at ? this.back.copy(at.matrixWorld).invert() : this.back.identity();
  }
  private back = new THREE.Matrix4();

  /** The hand that pushes, in the arena's metres. */
  palm(): THREE.Vector3 {
    return this.here(this.arms[0].parts[3]);
  }

  /** Moves the body to where the rules have it. `near`: somebody to fight is about. */
  update(f: Fighter, dt: number, near: boolean) {
    this.t += dt;
    const key = `${f.act}${f.act === 'strike' ? f.move + f.from.join() : f.turns}`;
    if (key !== this.act) {
      this.act = key;
      this.pose = { ...this.pose, turn: wrap(this.pose.turn) };
      this.from = this.pose;
    }
    const want = poseFor(f, this.from, near);
    this.pose = mix(this.pose, want, 1 - Math.exp(-chase(f) * dt));
    const p = this.pose;
    const breath = Math.sin(this.t * 2.1) * 0.008;
    this.group.position.set(f.pos[0], f.y, f.pos[1]);
    this.group.rotation.y = f.yaw;
    this.spinner.rotation.x = f.spin;
    this.inner.rotation.y = -p.turn;
    // Landing goes down into the knees and comes up again.
    const sink = 0.3 * Math.exp(-f.landed * 7) * Math.min(1, f.landed * 40);
    const up = f.y > 0.12 || f.act === 'air';
    this.aloft += ((up ? 1 : 0) - this.aloft) * (1 - Math.exp(-(up ? 22 : 40) * dt));
    const hipY = HIP - (p.drop * 0.62 + sink) * (1 - this.aloft) - 0.015 + breath;
    const hips = v(0, hipY, -0.1 * p.lean);
    this.chest.position.copy(hips);
    this.chest.rotation.set(p.lean, -p.twist, -p.side, 'YXZ');
    this.head.rotation.set(-p.lean * 0.75, p.twist * 0.85, 0);
    this.chest.updateMatrix();
    this.placeArms(p, hips, breath);
    this.placeLegs(f, p, hips, dt);
    this.group.updateMatrixWorld(true);
    this.lit = this.lit.map((l, i) => l + (this.want[i] - l) * (1 - Math.exp(-11 * dt)));
    this.placeEdges(p);
    this.drape(dt);
    this.placed = true;
  }

  private placeArms(p: Pose, hips: THREE.Vector3, breath: number) {
    const hand = v(-p.hilt[0], hips.y + p.hilt[1] + breath, hips.z + p.hilt[2]);
    const dir = v(-p.blade[0], p.blade[1], p.blade[2]).normalize();
    const palms = [
      p.palm
        ? v(-p.palm[0], hips.y + p.palm[1] + breath, hips.z + p.palm[2])
        : hand.clone().addScaledVector(dir, -GRIP),
      hand,
    ];
    this.arms.forEach(({ parts }, i) => {
      const s = i === 0 ? 1 : -1;
      const shoulder = v(s * 0.255, 0.48, 0).applyMatrix4(this.chest.matrix);
      const to = palms[i];
      // Elbows hang out and down, and lift as the hands go up.
      const high = Math.max(0, to.y - shoulder.y);
      const pole = v(s * (0.7 + high), -1 + high * 1.2, -0.35);
      const elbow = bend(shoulder, to, ARM[0], ARM[1], pole);
      lay(parts[0], shoulder, elbow);
      parts[1].position.copy(elbow);
      lay(parts[2], to, elbow);
      parts[3].position.copy(to);
      parts[3].quaternion.setFromUnitVectors(
        UP,
        i === 1 || !p.palm ? dir : v(0, 0.3, 1).normalize(),
      );
    });
    // The arm may have come up short: the hilt is where the hand is.
    this.hilt.position.copy(palms[1]).addScaledVector(dir, -0.02);
    this.hilt.quaternion.setFromUnitVectors(UP, dir);
  }

  private placeLegs(f: Fighter, p: Pose, hips: THREE.Vector3, dt: number) {
    const speed = Math.hypot(f.vel[0], f.vel[1]) + Math.hypot(f.shove[0], f.shove[1]);
    const face = f.yaw - p.turn;
    const sin = Math.sin(face);
    const cos = Math.cos(face);
    const k = this.size;
    const onFloor = (foot: Foot) => {
      // Ahead of the body by where it will be when the foot comes down.
      const lead = f.act === 'strike' ? 0 : 0.11;
      return new THREE.Vector2(
        f.pos[0] + (-cos * foot[0] + sin * foot[1]) * k + (f.vel[0] + f.shove[0]) * lead,
        f.pos[1] + (sin * foot[0] + cos * foot[1]) * k + (f.vel[1] + f.shove[1]) * lead,
      );
    };
    const wants = [onFloor(p.left), onFloor(p.right)];
    const off = this.feet.map((s, i) => s.at.distanceTo(wants[i]));
    this.feet.forEach((s, i) => {
      if (!this.placed || this.aloft > 0.5 || off[i] > 3.5) {
        s.at.copy(wants[i]);
        s.u = 1;
        return;
      }
      const other = this.feet[1 - i];
      const late = off[i] > 0.75;
      if (s.u >= 1 && off[i] > 0.2 && (other.u >= 0.55 || late) && (off[i] >= off[1 - i] || late)) {
        s.from.copy(s.at);
        s.u = 0;
        s.time = f.act === 'strike' ? 0.11 : Math.max(0.1, 0.21 - speed * 0.016);
      }
      if (s.u < 1) {
        s.u = Math.min(1, s.u + dt / s.time);
        const e = s.u * s.u * (3 - 2 * s.u);
        s.at.lerpVectors(s.from, wants[i], e);
      }
    });
    this.legs.forEach(({ parts }, i) => {
      const s = i === 0 ? 1 : -1;
      const hip = v(s * 0.1, hips.y - 0.04, hips.z);
      const st = this.feet[i];
      const dx = (st.at.x - f.pos[0]) / k;
      const dz = (st.at.y - f.pos[1]) / k;
      const swing = st.u < 1 ? Math.sin(st.u * Math.PI) : 0;
      const lift = swing * (0.1 + Math.min(0.12, speed * 0.018));
      const ground = v(cos * dx - sin * dz, SOLE + lift, sin * dx + cos * dz);
      // Off the floor: one knee higher than the other, folding as it turns over.
      const loose = i === 0 ? v(0.12, -0.66, 0.2) : v(-0.12, -0.8, -0.26);
      const fold = i === 0 ? v(0.12, -0.36, 0.2) : v(-0.12, -0.42, 0.12);
      const air = loose.lerp(fold, p.tuck).add(hips);
      const foot = ground.lerp(air, this.aloft);
      const knee = bend(hip, foot, LEG[0], LEG[1], v(s * 0.16, 0.12, 1));
      lay(parts[0], hip, knee);
      parts[1].position.copy(knee);
      lay(parts[2], foot, knee);
      parts[3].position.copy(foot);
      parts[3].rotation.set(swing * 0.5 + this.aloft * 0.85, s * 0.16, 0);
    });
  }

  private placeEdges(p: Pose) {
    const dir = v(-p.blade[0], p.blade[1], p.blade[2]).normalize();
    dir.transformDirection(this.inner.matrixWorld).transformDirection(this.home());
    const mid = this.here(this.hilt);
    const len = BLADE[this.skin] * this.size;
    const root = 0.16 * this.size;
    this.edges.forEach((e, i) => {
      const s = i === 0 ? 1 : -1;
      e.base.copy(mid).addScaledVector(dir, s * root);
      e.tip.copy(e.base).addScaledVector(dir, s * len * this.lit[i]);
    });
  }

  private drape(dt: number) {
    if (!this.cape) return;
    const m = this.home().clone().multiply(this.chest.matrixWorld);
    const body = v(0, 0.05, 0).applyMatrix4(m);
    this.cape.update(
      dt,
      (u) => v(u * 0.23, 0.53, -0.12 - 0.03 * (1 - u * u)).applyMatrix4(m),
      body,
    );
  }

  /** A hit makes the metal glow for a moment. */
  flash(k: number) {
    for (const m of [this.mats.suit, this.mats.plate]) {
      m.emissive.set('#ff7a30');
      m.emissiveIntensity = k * 0.55;
    }
  }

  dispose() {
    for (const g of [this.group, this.loose])
      g.traverse((o) => {
        if (o instanceof THREE.Mesh || o instanceof THREE.Sprite) {
          if (o instanceof THREE.Mesh) o.geometry.dispose();
          (o.material as THREE.Material).dispose();
        }
      });
  }
}
