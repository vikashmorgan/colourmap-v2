/**
 * The aliens' compound, to think in (docs/specs/drive-sky-compound.md): the scene of
 * components/SkyCompound.tsx. Walking and the camera at your shoulder are components/jazz/bar-scene.ts;
 * the plan is lib/art/sky-compound.ts, what the rooms work on lib/art/sky-company.ts and sky-models.ts.
 */

import * as THREE from 'three';
import { type BarPlace, BarScene, type BarSceneOpts } from '@/components/jazz/bar-scene';
import { labLight } from '@/components/sky-lab/colour';
import type { Floating } from '@/components/sky-lab/floating';
import { Heat } from '@/components/sky-lab/heat';
import { type Dress, Worker } from '@/components/sky-lab/people';
import { later } from '@/components/space/slices';
import type { Shot } from '@/lib/art/bar-shots';
import { type Card, ROOMS, STARTERS, ZONES } from '@/lib/art/sky-company';
import {
  atFamily,
  atTable,
  atWall,
  BIG,
  backFrom,
  besideFamily,
  CARD,
  COMES_IN,
  closedAt,
  DOMES,
  deepest,
  FLAT,
  facing,
  familyAt,
  fromAbove,
  type Hung,
  hungIn,
  MUSIC,
  placeOf,
  REACH,
  roomAt,
  SIZE,
  STEP,
  seed,
  solids,
  TABLE,
  tableAt,
  underRoof,
  type View,
  viewFrom,
  workAt,
} from '@/lib/art/sky-compound';
import type { V3 } from '@/lib/art/sky-lab-shapes';
import { FAMILIES } from '@/lib/art/sky-language';
import { lookOfPick, type Model, modelOf } from '@/lib/art/sky-models';
import { apart, Garden, ROOF, roofLights } from './garden';
import { type Shine, Shining } from './look';
import { type Outside, outside, SUN } from './outside';
import { Plates, type Shown } from './plates';
import { shell } from './shell';

/** Two in every room, no two alike. */
export const STAFF: readonly Dress[] = [
  { who: 'quiff', shirt: '#d9a13c', legs: '#4a3a6e' },
  { who: 'smoke', shirt: '#7a5cc8', legs: '#5a4a2c' },
  { who: 'roots', shirt: '#2f9c9a', legs: '#38407a' },
  { who: 'twin', shirt: '#d9707a', legs: '#6b3a2a' },
  { who: 'brine', shirt: '#cf5f45', legs: '#2f5d66' },
  { who: 'goblin', shirt: '#c98a2c', legs: '#4a3a6e' },
  { who: 'whisk', shirt: '#d9707a', legs: '#4a3a6e' },
  { who: 'trio', shirt: '#e0a23c', legs: '#2f5d66' },
  { who: 'pine', shirt: '#2f9c9a', legs: '#6a2f52' },
  { who: 'ladle', shirt: '#cf5f45', legs: '#38407a' },
  { who: 'finring', shirt: '#7a5cc8', legs: '#5a4a2c' },
  { who: 'veil', shirt: '#3f6fb0', legs: '#6b3a2a' },
];

export type Where = 'above' | number | null;
export interface CompoundStatus {
  /** Over the plan, in a room with your eyes on its work, or on foot. */
  at: Where;
  /** The room you walk in. */
  near: number | null;
  view: View;
  zone: number;
  way: number;
  /** The card you hold, or what you touched on the table. */
  picked: string | null;
}
export interface CompoundOpts extends BarSceneOpts {
  at?: Where;
}

const COME = 1.5;
/** Where the light comes from in the rooms: before you, from above. */
const INDOORS = new THREE.Vector3(0.35, 0.78, 0.52);
const MOST_DOTS = 4;
const partOf = (zone: number) => Math.max(0, Math.min(ZONES.length - 1, zone));

const place = (shotAt: BarPlace['shotAt']): BarPlace => ({
  size: SIZE,
  reach: REACH,
  closedAt,
  solids,
  comesIn: COMES_IN,
  opening: { at: [0, 2.6, 4.6], look: [0, 1.7, -2] },
  keep: { half: REACH, from: -REACH, to: REACH },
  backFrom,
  underRoof,
  shotAt,
  eye: [0, 2, 2],
  far: 420,
  exposure: 1.1,
  dark: '#0f0b09',
});

export class CompoundScene extends BarScene<CompoundStatus> {
  /** You touched the music room, which is a place of its own. */
  onMusic: () => void = () => {};
  /** Where each room is in the picture (0 to 1), and the music room as the last, while you are above. */
  onPlan: (at: [number, number][]) => void = () => {};
  /** How the music moves now (music.ts), or null while there is none. */
  moves: (dt: number) => readonly number[] | null = () => null;
  /** The sentence you try in Marketing. */
  words = '';
  private uT = { value: 0 };
  private light = labLight();
  readonly garden = new Garden();
  private out: Outside | null = null;
  private rooms: THREE.Group | null = null;
  private seeds = new Shining(400, null, false);
  private key = new THREE.DirectionalLight('#ffd9a8', 1.5);
  private ray1: THREE.Ray | null = null;
  private dragged = false;
  /** Which family of the big dome is before you, and may be between two. */
  private around = 0;
  private wall: Plates | null = null;
  private table: Plates | null = null;
  /** The small lights: under the roof, and those that carry work from one to the next. */
  private small = new Shining(ROOF + 24 * MOST_DOTS);
  private things: Partial<Record<number, Floating>> = {};
  private heat: [number, Heat][] = [];
  private workers: Worker[] = [];
  private cards: readonly Card[] = STARTERS;
  private hung: Hung[] = [];
  private model: Model | null = null;
  private inRoom = 0;
  private at: Where = null;
  private first: Where;
  private view: View = 'table';
  private zone = 0;
  private turned = 0;
  private down = ZONES.map(() => 0);
  private way = ROOMS.map(() => 0);
  private picked: string | null = null;
  private hand: V3 | null = null;
  private before = 0;
  private from = { at: new THREE.Vector3(), look: new THREE.Vector3(), fov: 50 };

  constructor(canvas: HTMLCanvasElement, opts: CompoundOpts = {}) {
    const shot = { of: (_t: number): Shot => fromAbove(1) };
    super(
      canvas,
      place((t) => ({ shot: shot.of(t), k: 0 })),
      opts,
    );
    shot.of = (t) => this.shotNow(t);
    this.first = opts.at === undefined ? 'above' : opts.at;
  }

  protected build(inside: THREE.Group) {
    later(() => {
      this.out = outside(this.uT);
      this.rooms = shell(this.uT);
      inside.add(this.out.group, this.rooms, this.seeds.group, this.garden.group);
      const rim = new THREE.DirectionalLight('#8f8cff', 1.3);
      rim.position.set(-6, 5, -7);
      this.scene.add(new THREE.HemisphereLight('#c9a6b8', '#4a2a22', 1.0), this.key, rim);
    });
    later(() => {
      this.wall = new Plates();
      this.table = new Plates();
      inside.add(this.wall.mesh, this.table.mesh, this.small.group);
      const put = (room: number, f: Floating, y: number, big: number) => {
        const [x, z] = tableAt(room);
        f.group.position.set(x, y, z);
        f.group.rotation.y = DOMES[room].out + Math.PI;
        f.group.scale.setScalar(big);
        inside.add(f.group);
        this.things[room] = f;
      };
      put(1, new Heat('bodies', this.light, !this.phone), 1.56, 0.74);
      // Two families of the big dome are heat: one only flows, the other dances.
      for (const [nr, kind] of [
        [4, 'ink'],
        [7, 'bodies'],
      ] as const) {
        const f = new Heat(kind, this.light, !this.phone);
        const { at, yaw } = familyAt(nr);
        f.group.position.set(at[0], nr === 7 ? 1.95 : 2.25, at[1]);
        f.group.rotation.y = yaw;
        f.group.scale.setScalar(nr === 7 ? 1.3 : 1.25);
        f.way = nr === 7 ? 1 : 2;
        inside.add(f.group);
        this.heat.push([nr, f]);
      }
      this.hang(this.cards);
    });
    STAFF.forEach((who, i) => {
      later(() => {
        const w = new Worker(i, this.env, this.phone ? 0.25 : 0.45, who);
        const { at, yaw } = workAt(Math.floor(i / 2), i % 2);
        w.group.position.set(at[0], 0, at[1]);
        w.group.rotation.y = yaw;
        inside.add(w.group);
        this.workers.push(w);
      });
    });
  }

  protected people() {
    return [
      ...this.workers.map((w) => w.group),
      this.wall?.mesh,
      this.table?.mesh,
      ...Object.values(this.things).map((f) => f?.group),
    ];
  }
  protected seats() {
    return [];
  }
  protected loop() {
    return Number.POSITIVE_INFINITY;
  }
  protected near() {
    return 0;
  }

  /** Everything that hangs in the rooms. */
  hang(cards: readonly Card[]) {
    this.cards = cards;
    this.seeds.draw(
      ROOMS.flatMap((_, nr) =>
        hungIn(nr, cards).map(({ zone }, i) => ({
          at: seed(nr, i),
          yaw: 0,
          lean: Math.PI / 2 - 0.35,
          w: 0.86,
          h: 0.86,
          round: 1,
          u: ZONES[zone].u,
          lit: 1.05,
          seen: 1,
        })),
      ),
    );
    this.hung = hungIn(this.inRoom, cards);
  }

  protected perform(t: number) {
    const dt = Math.min(0.1, Math.max(0, t - this.before));
    this.before = t;
    this.uT.value = t;
    this.out?.hear(this.moves(dt), dt);
    this.light.uT.value = t;
    if (this.drawn && this.first !== null) {
      const to = this.first;
      this.first = null;
      this.go(to, true);
    }
    const walks = this.at === null ? roomAt(...this.walker.pos) : null;
    const room = typeof this.at === 'number' ? this.at : walks;
    const fresh = room !== null && room !== this.inRoom;
    if (fresh) {
      this.inRoom = room;
      this.hung = hungIn(room, this.cards);
    }
    const on = this.at !== 'above';
    if (typeof this.at === 'number') {
      // You stand where your eyes are, so that you are not in your own way.
      const [x, , z] = this.lookFrom().at;
      this.walker.pos = [x * SIZE, z * SIZE];
    }
    this.turned += (facing(this.zone, this.camera.aspect) - this.turned) * Math.min(1, dt * 6);
    this.drawWall(dt, fresh);
    this.drawTable(t, dt, fresh);
    for (const [nr, f] of Object.entries(this.things)) {
      if (!f) continue;
      const here = on && Number(nr) === this.inRoom && (this.view === 'table' || this.at === null);
      f.group.visible = here;
      if (!here) continue;
      // Each question has a move of its own.
      f.update(t, dt, [4, 7, 3][this.way[1]], this.hand);
    }
    const eye = this.camera.position;
    this.drawGarden(t, dt, on && this.inRoom === BIG);
    // Once your eyes are through the roof there is only the inside.
    const outdoors = !on || !this.rooms || eye.y / SIZE > DOMES[this.inRoom].r * FLAT;
    if (this.out) {
      this.out.group.visible = outdoors;
      this.out.step(t);
    }
    if (this.rooms) this.rooms.visible = !outdoors;
    this.seeds.group.visible = outdoors;
    this.key.position.copy(outdoors ? SUN : INDOORS).multiplyScalar(20);
    this.key.intensity = outdoors ? 4.2 : 1.9;
    this.workers.forEach((w, i) => {
      w.group.visible = on && Math.floor(i / 2) === this.inRoom;
      if (!w.group.visible) return;
      const own =
        this.inRoom === BIG && this.view === 'table'
          ? besideFamily(this.around, i % 2)
          : workAt(this.inRoom, i % 2, this.at === null ? 'table' : this.view);
      const k = fresh ? 1 : 1 - Math.exp(-dt * 4);
      const p = w.group.position;
      p.set(p.x + (own.at[0] - p.x) * k, 0, p.z + (own.at[1] - p.z) * k);
      const round = own.yaw - w.group.rotation.y;
      w.group.rotation.y += Math.atan2(Math.sin(round), Math.cos(round)) * k;
      const [dx, dz] = [eye.x / SIZE - w.group.position.x, eye.z / SIZE - w.group.position.z];
      const to = Math.atan2(dx, dz) - w.group.rotation.y;
      w.update(t + i * 1.7, dt, Math.atan2(Math.sin(to), Math.cos(to)) * 0.7);
    });
    if (this.at === 'above')
      this.onPlan(
        [...DOMES, MUSIC].map((d) => {
          const p = new THREE.Vector3(d.x, 0, d.z + d.r * 1.02)
            .multiplyScalar(SIZE)
            .project(this.camera);
          return [p.x / 2 + 0.5, 0.5 - p.y / 2];
        }),
      );
  }

  /** The big dome: the families round you, and the two that are heat where you can see them. */
  private drawGarden(t: number, dt: number, here: boolean) {
    this.garden.group.visible = here;
    if (!here) {
      for (const [, f] of this.heat) f.group.visible = false;
      return;
    }
    const to = this.way[BIG] - this.around;
    const way = to - FAMILIES.length * Math.round(to / FAMILIES.length);
    if (!this.dragged) this.around += way * (1 - Math.exp(-dt * 3.2));
    const wall = this.at !== null && this.view !== 'table';
    this.garden.group.visible = !wall;
    if (!wall) this.garden.update(t, dt, this.ray1, this.at === null ? null : this.around);
    for (const [nr, f] of this.heat) {
      f.group.visible = !wall && (this.at === null || apart(nr, this.around) < 0.85);
      if (f.group.visible) f.update(t, dt, nr === 7 ? 3 : (Math.floor(t / 14) + 1) % 8, null);
    }
  }

  private drawWall(dt: number, fresh: boolean) {
    if (!this.wall) return;
    const dim = this.at === null ? 0.5 : this.at === 'above' ? 0 : this.view !== 'wall' ? 0 : 1;
    const held = this.view === 'wall' ? this.picked : null;
    const nr = this.inRoom;
    const shown = this.hung.map(({ card, zone, row }): Shown => {
      const { at, yaw, seen } = placeOf(nr, zone, row, this.down[zone]);
      const mine = card.id === held;
      const { u } = ZONES[zone];
      const plain = {
        text: card.title,
        sub: card.own ? 'Yours' : undefined,
        // Down a part of the wall its colour runs on a little.
        u: u + 0.03 * (row % 4),
        round: 0,
        lit: mine ? 1.13 : 0.9,
        star: mine,
        ...CARD,
      };
      if (!mine) return { ...plain, at, yaw, seen: seen * dim * (held ? 0.25 : 1) };
      // It comes to you, and the others wait.
      const [x, z] = viewFrom(nr);
      const k = this.camera.aspect < 1 ? 0.66 : 0.4;
      return {
        ...plain,
        at: [x + (at[0] - x) * k, this.camera.aspect < 1 ? 2.05 : 2.0, z + (at[2] - z) * k],
        yaw,
        seen: 1,
      };
    });
    // The nearest is drawn first, so that what is behind it does not shine through.
    shown.sort((a, b) => Number(b.star) - Number(a.star));
    this.wall.set(shown, fresh);
    this.wall.update(dt);
  }

  private drawTable(t: number, dt: number, fresh: boolean) {
    if (!this.table) return;
    const nr = this.inRoom;
    const on = this.at !== 'above' && (this.view === 'table' || this.at === null);
    this.table.mesh.visible = on;
    this.small.group.visible = this.at !== 'above' && nr !== BIG;
    if (!on) {
      if (this.small.group.visible) this.small.draw(roofLights(nr, t));
      return;
    }
    const picked = this.view === 'table' ? this.picked : null;
    const m = modelOf(ROOMS[nr].id, this.way[nr], picked, t, this.words, this.cards);
    this.model = m;
    const [x, z] = tableAt(nr);
    const yaw = DOMES[nr].out + Math.PI;
    const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
    // On a phone the words are over and under the model: a post is gone before it gets there.
    const clear = (y: number, h: number) => {
      if (this.camera.aspect >= 1) return 1;
      const edge = (up: number) =>
        new THREE.Vector3(x, TABLE.y + up, z).multiplyScalar(SIZE).project(this.camera).y;
      const k = Math.min(0.66 - edge(y + h / 2), edge(y - h / 2) + 0.3) * 8 + 1;
      return Math.max(0, Math.min(1, k));
    };
    const feed = ROOMS[nr].id === 'marketing' && this.way[nr] === 0;
    const put = ([a, b, d]: V3): V3 => [x + a * c + d * s, TABLE.y + b, z - a * s + d * c];
    this.table.set(
      m.plates.map((p) => ({
        ...p,
        at: put(p.at),
        yaw,
        // A post that runs out at the top comes in again at the bottom.
        seen:
          Math.max(0, Math.min(1, (2.3 - Math.abs(p.at[1] - 0.1)) * 2)) *
          (feed ? clear(p.at[1], p.h) : 1),
      })),
      fresh || feed,
    );
    this.table.update(dt);
    // What goes from one to the next: small lights on their way, the larger the nearer they are.
    const dots = m.threads.flatMap(({ from, to, lit }, n) =>
      Array.from({ length: MOST_DOTS }, (_, i): Shine => {
        const k = (((t * 0.16 + i / MOST_DOTS + n * 0.13) % 1) + 1) % 1;
        const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
        const long = Math.hypot(dx, dy) || 1;
        // A little to one side, so that the two ways between a pair do not meet.
        const off = 0.06 + 0.05 * Math.sin(k * Math.PI);
        const size = 0.07 + 0.05 * k;
        return {
          at: put([
            from[0] + dx * k - (dy / long) * off,
            from[1] + dy * k + (dx / long) * off,
            from[2] + (to[2] - from[2]) * k - 0.04,
          ]),
          yaw,
          w: size,
          h: size,
          round: 1,
          u: 0.02 + 0.1 * k,
          lit: 1.1,
          seen: lit * Math.sin(k * Math.PI),
        };
      }),
    );
    this.small.draw([...(nr === BIG ? [] : roofLights(nr, t)), ...dots]);
  }

  now(): CompoundStatus {
    return {
      at: this.at,
      near: this.at === null ? roomAt(...this.walker.pos) : null,
      view: this.view,
      zone: this.zone,
      way: this.way[this.inRoom],
      picked: this.picked,
    };
  }
  /** What the model of the room tells you, as it stands. */
  get says(): string {
    return this.model?.say ?? '';
  }

  /* ── What you do there ────────────────────────────────────── */

  /** Above, into a room, or on your feet. */
  go(to: Where, atOnce = false) {
    if (!this.drawn || to === this.at) return;
    this.leaveFromHere();
    this.at = to;
    this.picked = null;
    this.hand = null;
    this.view = 'table';
    this.zone = 0;
    this.turned = facing(0, this.camera.aspect);
    this.down = ZONES.map(() => 0);
    if (typeof to === 'number') this.walker.yaw = DOMES[to].out;
    if (this.listens !== null) this.listens = to === null ? this.listens : 0;
    if (to === null) this.listen(false);
    else if (this.listens === null) this.listen(true);
    if (atOnce && this.listens !== null) this.listens = COME;
    this.say();
  }
  /** The next glide of your eyes begins where they are now. */
  private leaveFromHere() {
    this.from.at.copy(this.camera.position).divideScalar(SIZE);
    this.camera.getWorldDirection(this.from.look).multiplyScalar(6).add(this.from.at);
    this.from.fov = this.camera.aspect < 1 ? this.camera.fov / 1.45 : this.camera.fov;
  }
  show(view: View) {
    if (typeof this.at !== 'number') return;
    if (view !== this.view && this.listens !== null) {
      this.leaveFromHere();
      this.listens = 0;
    }
    this.view = view;
    this.picked = null;
    this.hand = null;
    this.say();
  }
  /** A part of the wall. */
  face(zone: number) {
    this.show('wall');
    this.zone = zone;
    this.say();
  }
  turnTo(way: number) {
    if (typeof this.at !== 'number') return;
    this.way[this.at] = way;
    this.picked = null;
    this.say();
  }
  hold(id: string | null) {
    this.picked = id;
    this.say();
  }

  private ray(at: { x: number; y: number }): THREE.Ray {
    const r = new THREE.Raycaster();
    r.setFromCamera(new THREE.Vector2(at.x, at.y), this.camera);
    r.ray.origin.divideScalar(SIZE);
    return r.ray;
  }
  /** A short touch, -1 to 1 with up as +: a room from above, a card, or a part of the model. */
  tap(at: { x: number; y: number }) {
    const ray = this.ray(at);
    if (this.at === 'above') {
      const t = -ray.origin.y / ray.direction.y;
      const p = ray.origin.clone().addScaledVector(ray.direction, t);
      if (Math.hypot(p.x - MUSIC.x, p.z - MUSIC.z) < MUSIC.r + 1) return this.onMusic();
      const i = DOMES.findIndex((d) => Math.hypot(p.x - d.x, p.z - d.z) < d.r + 1);
      if (i >= 0) this.go(i);
      return;
    }
    if (typeof this.at !== 'number') return;
    if (this.view === 'wall') {
      if (this.picked !== null) return this.hold(null);
      const i = this.wall?.hit(ray) ?? -1;
      const hit = this.wall?.now[i];
      const it = hit && this.hung.find((h) => h.card.title === hit.text);
      if (it) {
        this.zone = it.zone;
        this.hold(it.card.id);
      }
      return;
    }
    if (this.at === BIG) {
      if (this.garden.tap(ray, this.before)) this.say();
      return;
    }
    const i = this.table?.hit(ray) ?? -1;
    const id = this.model?.plates[i]?.id ?? null;
    const way = id && lookOfPick(ROOMS[this.at].id, id);
    if (typeof way === 'number') this.turnTo(way);
    else this.hold(id === this.picked ? null : id);
  }
  /** Your finger rests on what floats (-1 to 1), or lets go. */
  touch(at: { x: number; y: number } | null) {
    this.ray1 = at && this.at === BIG && this.view === 'table' ? this.ray(at) : null;
    const f = typeof this.at === 'number' && this.view === 'table' && this.things[this.at];
    if (!at || !f) {
      this.hand = null;
      return;
    }
    const ray = this.ray(at);
    const back = f.group.matrix.clone().invert();
    const o = ray.origin.applyMatrix4(back);
    const d = ray.direction.transformDirection(back);
    const k = (0.35 - o.z) / d.z;
    this.hand = [o.x + d.x * k, o.y + d.y * k, 0.35];
  }
  /** You drag (px): along the wall and up and down it, or you turn what is on the table. */
  push(dx: number, dy: number) {
    if (typeof this.at !== 'number') return;
    if (this.at === BIG && this.view === 'table') {
      // You turn round in the middle of the dome.
      this.dragged = true;
      this.around -= dx / (this.renderer.domElement.clientWidth * 0.62 || 1);
      return;
    }
    if (this.view === 'table') {
      const f = this.things[this.at];
      if (f) f.turn -= dx / 90;
      return;
    }
    if (this.picked !== null) return;
    const wide = this.camera.aspect;
    const seen = (this.camera.fov * Math.PI * wide) / 180;
    this.zone = partOf(
      this.zone - ((dx / this.renderer.domElement.clientWidth || 0) * seen) / STEP,
    );
    this.turned = facing(this.zone, wide);
    const z = Math.round(this.zone);
    const cards = this.hung.filter((h) => h.zone === z).length;
    this.down[z] = Math.max(0, Math.min(deepest(cards), this.down[z] - dy / 130));
  }
  /** You let go: the wall comes to rest with one part of it before you. */
  rest() {
    if (this.dragged) {
      this.dragged = false;
      const n = FAMILIES.length;
      this.turnTo(((Math.round(this.around) % n) + n) % n);
      return;
    }
    if (this.view !== 'wall') return;
    this.zone = Math.round(this.zone);
    this.say();
  }
  /** One step by key: the next part of the wall, or the next way to look. */
  step(by: 1 | -1, looks: number) {
    if (typeof this.at !== 'number') return;
    if (this.view === 'wall') this.zone = partOf(Math.round(this.zone) + by);
    else this.turnTo((this.way[this.at] + by + looks) % looks);
    this.say();
  }

  /** Where you look from, once you are there. */
  private lookFrom(): Shot {
    const wide = this.camera.aspect;
    if (typeof this.at !== 'number') return fromAbove(wide);
    if (this.at === BIG && this.view === 'table') return atFamily(this.around, wide);
    return this.view === 'wall' ? atWall(this.at, this.turned, wide) : atTable(this.at, wide);
  }
  private shotNow(t: number): Shot {
    const to = this.lookFrom();
    const u = Math.min(1, t / COME);
    const k = u * u * (3 - 2 * u);
    const between = (a: THREE.Vector3, b: V3): V3 => [
      a.x + (b[0] - a.x) * k,
      a.y + (b[1] - a.y) * k,
      a.z + (b[2] - a.z) * k,
    ];
    const at = between(this.from.at, to.at);
    return {
      at,
      to: at,
      look: between(this.from.look, to.look),
      fov: this.from.fov + (to.fov - this.from.fov) * k,
      time: 1,
    };
  }

  dispose() {
    this.wall?.dispose();
    this.table?.dispose();
    this.garden.dispose();
    super.dispose();
  }
}
