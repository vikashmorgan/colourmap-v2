/**
 * The aliens' Sky Maps lab, to walk in (docs/specs/drive-sky-lab.md): the scene of components/SkyLab.tsx.
 * How you walk and look is components/jazz/bar-scene.ts; where you can go is lib/art/sky-lab.ts.
 */

import * as THREE from 'three';
import { type BarPlace, BarScene, type BarSceneOpts } from '@/components/jazz/bar-scene';
import { later } from '@/components/space/slices';
import type { Shot } from '@/lib/art/bar-shots';
import {
  BENCHES,
  type BenchId,
  backFrom,
  COMES_IN,
  closedAt,
  FIRST_THEME,
  FLOATS,
  inRoom,
  NOTES,
  nearest,
  REACH,
  ROOM,
  SIZE,
  STANDS,
  type Stop,
  shotOf,
  solids,
  TABLE,
  underRoof,
  VISITOR,
  WORKER,
} from '@/lib/art/sky-lab';
import { sweep, type V3 } from '@/lib/art/sky-lab-shapes';
import { labLight, towardTheme } from './colour';
import type { Floating } from './floating';
import { Heat } from './heat';
import { notes } from './notes';
import { Worker } from './people';
import { type Room, room } from './room';
import { Cloud, Stars } from './stars';
import { Tiles } from './tiles';

export interface LabStatus {
  /** What you have stopped at. */
  at: Stop | null;
  /** What you could stop at from here. */
  near: Stop | null;
  theme: number;
  /** Which idea every bench shows. */
  ways: number[];
}
export interface LabOpts extends BarSceneOpts {
  theme?: number;
  /** Opens with you already at a bench. */
  at?: Stop | null;
}

/** How long the camera takes to come to what you stopped at (s). */
const COME = 1.5;
/** How far you drag for one step (px). */
const STEP = 90;

const place = (shotAt: BarPlace['shotAt']): BarPlace => ({
  size: SIZE,
  reach: REACH,
  closedAt,
  solids,
  comesIn: COMES_IN,
  // All six benches under the open eye.
  opening: { at: [0, 4.6, 10.2], look: [0, 2.1, -2] },
  keep: { half: ROOM.r - 0.6, from: -ROOM.r + 0.6, to: ROOM.r - 0.6 },
  backFrom,
  underRoof,
  shotAt,
  eye: [0, 2.2, 2.6],
  far: 140,
  exposure: 1.15,
  dark: '#150b14',
});

export class LabScene extends BarScene<LabStatus> {
  private readonly light = labLight();
  private inside: Room | null = null;
  readonly benches: Floating[] = [];
  private workers: Worker[] = [];
  private cloud: Cloud | null = null;
  private tableTop: Tiles | null = null;
  private glowLamp = new THREE.PointLight('#ffffff', 26, 22, 1.6);
  private theme: number;
  private first: Stop | null;
  private at: Stop | null = null;
  private from = { at: new THREE.Vector3(), look: new THREE.Vector3(), fov: 50 };
  private hand: V3 | null = null;
  private before = 0;
  private pushed: number[];

  constructor(canvas: HTMLCanvasElement, opts: LabOpts = {}) {
    // The camera glides to what you stopped at; `shot` is read only once there is a scene.
    const shot = { of: (_t: number): Shot => shotOf('table') };
    super(
      canvas,
      place((t) => ({ shot: shot.of(t), k: 0 })),
      opts,
    );
    shot.of = (t) => this.shotNow(t);
    this.theme = opts.theme ?? FIRST_THEME;
    this.first = opts.at ?? null;
    this.pushed = BENCHES.map(() => 0);
    towardTheme(this.light, this.theme, 1);
  }

  protected build(inside: THREE.Group) {
    later(() => {
      this.inside = room(this.env, this.light, !this.phone);
      inside.add(this.inside.group);
      // The last of the sun, low between the ribs, and the light of what floats.
      const sun = new THREE.DirectionalLight('#ffb070', 0.9);
      sun.position.set(-9, 5, -16);
      const fill = new THREE.DirectionalLight('#c8b0ff', 0.9);
      fill.position.set(6, 9, 12);
      this.glowLamp.position.set(0, 3.6 * SIZE, 0);
      this.glowLamp.distance = 30;
      this.scene.add(
        new THREE.HemisphereLight('#8f6fae', '#5a3324', 1.3),
        sun,
        fill,
        this.glowLamp,
      );
    });
    later(() => {
      const make: Record<BenchId, () => Floating> = {
        cards: () => new Tiles('cards', this.light),
        boxes: () => new Tiles('boxes', this.light),
        building: () => new Tiles('building', this.light),
        shapes: () => new Heat('ink', this.light, !this.phone),
        light: () => new Stars(this.light),
        bodies: () => new Heat('bodies', this.light, !this.phone),
      };
      BENCHES.forEach((b, i) => {
        const s = STANDS[i];
        const f = make[b.id]();
        f.way = b.first;
        f.group.position.set(s.x, FLOATS, s.z);
        f.group.rotation.y = s.yaw;
        inside.add(f.group);
        this.benches.push(f);
        const sheet = notes(b);
        const [x, z] = inRoom(s, NOTES.x, NOTES.z);
        sheet.position.set(x, NOTES.y, z);
        sheet.rotation.y = s.yaw + 0.42;
        inside.add(sheet);
      });
      // The table: the eight cards, small, each with its sign.
      this.tableTop = new Tiles('cards', this.light);
      this.tableTop.group.position.y = TABLE.y + 0.12;
      this.tableTop.group.scale.setScalar(0.72);
      this.cloud = new Cloud(this.light, this.theme, this.phone ? 2600 : 5200);
      this.cloud.points.position.y = 3.9;
      this.cloud.points.scale.setScalar(1.3);
      inside.add(this.tableTop.group, this.cloud.points);
    });
    BENCHES.forEach((_, i) => {
      later(() => {
        const w = new Worker(i, this.env, this.phone ? 0.3 : 0.5);
        const s = STANDS[i];
        const [x, z] = inRoom(s, WORKER.x, WORKER.z);
        w.group.position.set(x, 0, z);
        // Turned to what floats, and a little to you.
        w.group.rotation.y = s.yaw + Math.atan2(-WORKER.x, -WORKER.z + 0.9);
        inside.add(w.group);
        this.workers.push(w);
      });
    });
  }

  protected people() {
    return this.workers.map((w) => w.group);
  }
  protected seats() {
    return this.people();
  }
  protected loop() {
    return Number.POSITIVE_INFINITY;
  }
  protected near() {
    return 0;
  }

  protected perform(t: number) {
    const dt = Math.min(0.1, Math.max(0, t - this.before));
    this.before = t;
    this.light.uT.value = t;
    towardTheme(this.light, this.theme, 1 - Math.exp(-dt * 2));
    this.glowLamp.color.copy(this.light.uA.value).lerp(new THREE.Color('#ffc080'), 0.35);
    this.inside?.update(dt);
    this.cloud?.update(t, dt);
    if (this.tableTop) {
      // The card of the theme comes to the side you look from.
      this.tableTop.turn = -0.35 * Math.sin(t * 0.2);
      this.tableTop.update(t, dt, this.theme, null);
    }
    const [x, z] = this.walker.pos;
    this.benches.forEach((b, i) => {
      // Until you touch it, it goes where the hand of the one who works there sends it.
      const { steps } = sweep(t + i * 1.3);
      const mine = this.at === i;
      if (!mine) b.turn += Math.max(0, steps - this.pushed[i]);
      this.pushed[i] = steps;
      b.update(t + i * 11, dt, this.theme, mine ? this.hand : null);
      const w = this.workers[i];
      if (!w) return;
      const [dx, dz] = [x / SIZE - w.group.position.x, z / SIZE - w.group.position.z];
      const to = Math.atan2(dx, dz) - w.group.rotation.y;
      const turn = Math.atan2(Math.sin(to), Math.cos(to));
      w.update(t + i * 1.3, dt, Math.hypot(dx, dz) < 3.4 ? turn : null);
    });
    if (this.drawn && this.first !== null) {
      const to = this.first;
      this.first = null;
      this.stop(to);
    }
  }

  now(): LabStatus {
    return {
      at: this.at,
      near: this.at === null ? nearest(this.walker.pos) : null,
      theme: this.theme,
      ways: this.benches.map((b) => b.way),
    };
  }

  /* ── What you do there ────────────────────────────────────── */

  /** You stop at what is near you, or at this. */
  stop(to: Stop | null = nearest(this.walker.pos)) {
    if (!this.drawn || to === null || this.at !== null) return;
    this.from.at.copy(this.camera.position).divideScalar(SIZE);
    this.camera.getWorldDirection(this.from.look).multiplyScalar(5).add(this.from.at);
    // Held upright, the picture is widened again in bar-scene.ts.
    this.from.fov = this.camera.aspect < 1 ? this.camera.fov / 1.45 : this.camera.fov;
    this.at = to;
    if (to !== 'table') {
      // You stand beside it, out of your own way.
      const s = STANDS[to];
      const [x, z] = inRoom(s, VISITOR.x, VISITOR.z);
      this.walker.pos = [x * SIZE, z * SIZE];
      this.walker.yaw = Math.atan2(s.x - x, s.z - z);
    }
    this.listen(true);
  }
  leave() {
    if (this.at === null) return;
    this.at = null;
    this.hand = null;
    this.listen(false);
  }
  choose(theme: number) {
    if (theme === this.theme) return;
    this.theme = theme;
    this.cloud?.show(theme);
    this.inside?.choose();
    this.say();
  }
  /** Another idea on the bench you are at. */
  setWay(way: number) {
    if (typeof this.at !== 'number' || !this.benches[this.at]) return;
    this.benches[this.at].way = way;
    this.say();
  }
  /** Where your finger is (-1 to 1, up is +), or null when you let go. What it touches warms up. */
  touch(at: { x: number; y: number } | null) {
    if (!at || typeof this.at !== 'number') {
      this.hand = null;
      return;
    }
    const { group } = this.benches[this.at];
    group.updateWorldMatrix(true, false);
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(at.x, at.y), this.camera);
    const back = group.matrixWorld.clone().invert();
    const o = ray.ray.origin.clone().applyMatrix4(back);
    const d = ray.ray.direction.clone().transformDirection(back);
    const k = (0.35 - o.z) / d.z;
    this.hand = [o.x + d.x * k, o.y + d.y * k, 0.35];
  }
  /** You drag it round. */
  push(px: number) {
    if (typeof this.at === 'number') this.benches[this.at].turn -= px / STEP;
  }
  /** One step by key. */
  step(by: 1 | -1) {
    if (typeof this.at === 'number') this.benches[this.at].turn += by;
  }

  private shotNow(t: number): Shot {
    const to = shotOf(this.at ?? 'table', this.camera.aspect);
    const u = Math.min(1, t / COME);
    const k = u * u * (3 - 2 * u);
    const sway = 0.06 * Math.sin(t * 0.25);
    const between = (a: THREE.Vector3, b: V3): V3 => [
      a.x + (b[0] - a.x) * k,
      a.y + (b[1] - a.y) * k,
      a.z + (b[2] - a.z) * k,
    ];
    const at = between(this.from.at, [to.at[0], to.at[1] + sway, to.at[2]]);
    return {
      at,
      to: at,
      look: between(this.from.look, to.look),
      fov: this.from.fov + (to.fov - this.from.fov) * k,
      time: 1,
    };
  }
}
