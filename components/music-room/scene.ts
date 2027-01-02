/**
 * The aliens' music room, to sit in, walk in and play (docs/specs/drive-music-room.md): the scene of
 * components/MusicRoom.tsx. Walking and the camera at your shoulder are components/jazz/bar-scene.ts; who
 * plays what is lib/art/alien-jam.ts, where everything stands lib/art/music-room.ts.
 */

import * as THREE from 'three';
import { type BarPlace, BarScene, type BarSceneOpts } from '@/components/jazz/bar-scene';
import { later } from '@/components/space/slices';
import { type Happening, Jam, LOOP } from '@/lib/art/alien-jam';
import type { Shot } from '@/lib/art/bar-shots';
import {
  backFrom,
  COMES_IN,
  chordAt,
  closedAt,
  filmAt,
  GETS_UP,
  HALL,
  heightOf,
  POOL,
  REACH,
  SAND,
  SHELL,
  SIZE,
  seat,
  solids,
  TOUCH,
  underRoof,
  type Where,
  whereIs,
} from '@/lib/art/music-room';
import { hall } from './hall';
import { Shine } from './light';
import { type Instruments, instruments } from './liquid';
import { Outside } from './outside';
import { Player } from './players';
import { Pool, PULLS } from './pool';

/** In your seat, where you can play; watching the film; or on your feet. */
export type Mode = 'seat' | 'film' | 'walk';
export interface RoomStatus {
  mode: Mode;
  /** You have played one of them, or moved the colours. */
  played: boolean;
  /** How far you have walked. */
  where: Where;
}
/** What the mirror does not show. */
const APART = 1;
/** As fast as you run (m/s). */
const RUNS = 9;
type Point = { x: number; y: number };
interface Finger {
  /** Whom it plays, or null on the floor. */
  who: number | null;
  from: Point;
  at: Point;
  /** Where in the range it began. */
  base: number;
  chord: number | null;
  since: number;
}

const place = (shotAt: BarPlace['shotAt']): BarPlace => ({
  size: SIZE,
  reach: REACH,
  closedAt,
  solids,
  comesIn: COMES_IN,
  opening: { at: [13, 11, 41], look: [0, 5, 0] },
  keep: { half: HALL.r - 1.8, from: -HALL.r + 1.8, to: SAND.to + 6 },
  backFrom,
  underRoof,
  above: (x, z) => 3.1 * Math.min(1, Math.max(0, (POOL + 1 - Math.hypot(x, z) / SIZE) / 4)),
  shotAt,
  eye: [0, 3, 4],
  far: 220,
  exposure: 1.15,
  dark: '#050306',
});

export class MusicScene extends BarScene<RoomStatus> {
  readonly jam: Jam;
  readonly shine = new Shine();
  /** What has just been played. */
  onPlay: (news: readonly Happening[]) => void = () => {};
  private pool: Pool | null = null;
  private things: Instruments | null = null;
  private chamber: THREE.Group | null = null;
  private players: Player[] = [];
  private fingers = new Map<number, Finger>();
  private mode: Mode = 'walk';
  private played = false;
  private outside: Outside | null = null;
  private tile: { nr: number | null; since: number } = { nr: null, since: 0 };
  private before = 0;

  constructor(canvas: HTMLCanvasElement, opts: BarSceneOpts & { seed?: number } = {}) {
    const shot = { of: (_t: number): { shot: Shot; k: number } => ({ shot: seat(0), k: 0 }) };
    super(
      canvas,
      place((t) => shot.of(t)),
      opts,
    );
    this.jam = new Jam(opts.seed ?? 1 + Math.floor(Math.random() * 1e6));
    shot.of = (t) => (this.mode === 'film' ? filmAt(t) : { shot: this.seatNow(t), k: 0 });
  }

  /** Held upright, a phone sees less to the sides: you sit higher, and look more down on the wheel. */
  private seatNow(t: number): Shot {
    const s = seat(t);
    if (this.camera.aspect >= 1) return s;
    return { ...s, at: [s.at[0], s.at[1] + 1.4, s.at[2]], look: [0, 2.1, -3], fov: 54 };
  }

  protected build(inside: THREE.Group) {
    later(() => {
      this.chamber = hall(this.shine, this.phone);
      this.pool = new Pool(this.shine, this.phone);
      inside.add(this.chamber, this.pool.mesh);
      // Soft light on those who play: warm from the crown, and a cool edge from behind.
      const key = new THREE.DirectionalLight('#ffd9b0', 3.4);
      key.position.set(0, 10, 7);
      const rim = new THREE.DirectionalLight('#9a8cff', 2.6);
      rim.position.set(0, 6, -10);
      const glow = new THREE.PointLight('#ffb890', 60, 0, 1.6);
      glow.position.set(0, 2.2 * SIZE, 0);
      this.scene.add(new THREE.HemisphereLight('#b79ad8', '#5a2c3c', 1.5), key, rim, glow);
    });
    later(() => {
      this.things = instruments(this.shine, this.phone);
      inside.add(this.things.group);
    });
    later(() => {
      this.outside = new Outside(this.shine, this.phone);
      inside.add(this.outside.group);
    });
    for (let i = 0; i < 7; i++)
      later(() => {
        const p = new Player(i, this.env, this.phone ? 0.25 : 0.45);
        inside.add(p.group);
        this.players.push(p);
      });
  }

  protected people() {
    return [...this.players.map((p) => p.group), this.pool?.mesh];
  }
  protected seats() {
    return [];
  }
  protected loop() {
    return Number.POSITIVE_INFINITY;
  }
  protected near() {
    const [x, z] = this.walker.pos;
    // From the sand you hear it through the dome.
    if (whereIs(x, z) === 'sand') return 0;
    return 1 - 0.4 * Math.max(0, Math.min(1, (Math.hypot(x, z) / SIZE - POOL) / (HALL.r - POOL)));
  }

  protected perform(t: number) {
    const dt = Math.min(0.1, Math.max(0, t - this.before));
    this.before = t;
    const { jam } = this;
    this.holdWheel();
    this.walkWheel();
    jam.step(dt);
    this.onPlay(jam.tell());
    this.shine.update(jam, dt);
    const hits = jam.playing.map((p, i) => ({ ...p, high: heightOf(i, p.midi) }));
    const under = this.mode === 'walk' && Math.hypot(...this.walker.pos) < POOL * SIZE;
    this.things?.update(this.shine.uT.value, hits, dt, under);
    for (const p of this.players) p.update(this.shine.uT.value, hits[p.nr]);
    if (this.pool) {
      this.pool.update(jam.nr, dt);
      this.pullAt(dt);
      this.walkOn(dt);
    }
    const { x, z } = this.camera.position;
    // In your seat you look through your own eyes, and nobody of you stands about.
    if (this.mode !== 'walk') this.you.group.visible = false;
    if (this.phone) this.spare(Math.hypot(x, z) / SIZE);
    this.outside?.update(
      jam,
      [this.walker.pos[0] / SIZE, this.walker.pos[1] / SIZE],
      Math.hypot(x, z) / SIZE,
      dt,
    );
  }

  /** A phone draws the seven only once you are near the door, and on foot not in the mirror of the pool. */
  private spare(eye: number) {
    const near = eye < SHELL.r + 5;
    const layer = this.mode === 'walk' ? APART : 0;
    this.camera.layers.enable(APART);
    for (const { group } of this.players) {
      group.visible = near;
      if (group.layers.isEnabled(layer)) continue;
      group.traverse((o) => o.layers.set(layer));
    }
  }

  /** The liquid feels your steps. */
  private walkOn(dt: number) {
    const { pos, speed, roll } = this.walker;
    const { x, z } = this.camera.position;
    const you = {
      at: [pos[0] / SIZE, pos[1] / SIZE] as [number, number],
      fast: roll ? 1 : Math.min(1, Math.abs(speed) / RUNS),
      rolls: Boolean(roll),
      eye: [x / SIZE, z / SIZE] as [number, number],
    };
    this.pool?.walked(this.mode === 'walk' ? you : null, dt);
  }
  /** The tile you stand on is the chord you hear, for as long as you stay on it. */
  private walkWheel() {
    const [x, z] = this.walker.pos;
    const nr = this.mode === 'walk' ? chordAt(x / SIZE, z / SIZE) : null;
    if (nr !== this.tile.nr) {
      if (nr === null) this.jam.press(null);
      this.tile = { nr, since: this.before };
    } else if (nr !== null && this.before - this.tile.since > 0.35) this.jam.press(nr);
  }

  /** Fingers on the floor draw the liquid up. */
  private pullAt(dt: number) {
    const pulls = this.pool?.uPull.value as THREE.Vector4[];
    const want: [number, number, number][] = [];
    for (const f of this.fingers.values()) {
      const p = f.who === null ? this.floorAt(f.at) : null;
      if (p) want.push([p.x, p.z, 0.75]);
    }
    for (let i = 0; i < PULLS; i++) {
      const [x, z, k] = want[i] ?? [pulls[i].x, pulls[i].y, 0];
      // A new one rises where it is; one that moves drags the liquid after it.
      if (pulls[i].z < 0.02) pulls[i].set(x, z, 0.021, 0);
      const go = 1 - Math.exp(-dt * 9);
      pulls[i].x += (x - pulls[i].x) * go;
      pulls[i].y += (z - pulls[i].y) * go;
      pulls[i].z += (k - pulls[i].z) * (1 - Math.exp(-dt * (k ? 6 : 2.2)));
    }
  }

  now(): RoomStatus {
    return { mode: this.mode, played: this.played, where: whereIs(...this.walker.pos) };
  }

  /** To your seat, to the film, or up on your feet. */
  go(mode: Mode) {
    if (!this.drawn || mode === this.mode) return;
    for (const id of [...this.fingers.keys()]) this.release(id);
    this.mode = mode;
    if (this.listens !== null) this.listens = 0;
    // You get up where you sat.
    if (mode === 'walk')
      Object.assign(this.walker, { pos: [GETS_UP.x, GETS_UP.z], yaw: GETS_UP.yaw });
    this.listen(mode !== 'walk');
    this.say();
  }

  /* ── Playing ──────────────────────────────────────────────── */

  private ray({ x, y }: Point): THREE.Ray {
    const r = new THREE.Raycaster();
    r.setFromCamera(new THREE.Vector2(x, y), this.camera);
    r.ray.origin.divideScalar(SIZE);
    return r.ray;
  }
  private floorAt(at: Point): THREE.Vector3 | null {
    const { origin: o, direction: d } = this.ray(at);
    if (d.y >= -0.01) return null;
    const p = o.clone().addScaledVector(d, -o.y / d.y);
    return Math.hypot(p.x, p.z) < POOL ? p : null;
  }
  /** Who is under this place of the picture (-1 to 1, up is +). */
  who(at: Point): number | null {
    const ray = this.ray(at);
    let [best, near] = [null as number | null, 1];
    for (const [i, t] of TOUCH.entries()) {
      const off = Math.sqrt(ray.distanceSqToPoint(new THREE.Vector3(...t.at))) / t.r;
      if (off < near) [best, near] = [i, off];
    }
    return best;
  }

  /** A finger comes down. True when it has something to play. */
  press(id: number, at: Point): boolean {
    if (!this.drawn || this.mode === 'film') return false;
    const who = this.who(at);
    const floor = who === null ? this.floorAt(at) : null;
    if (who === null && !floor) return false;
    const base = who === null ? 0 : heightOf(who, this.jam.playing[who].midi);
    // Where you touch is where in its range it begins: higher up is higher.
    const begin = who === null ? 0 : Math.min(0.9, Math.max(0.1, 0.35 + 0.3 * base));
    this.fingers.set(id, { who, from: at, at, base: begin, chord: null, since: this.before });
    if (who !== null) this.jam.take(who, begin, 0.5);
    this.played = true;
    this.say();
    return true;
  }
  drag(id: number, at: Point) {
    const f = this.fingers.get(id);
    if (!f) return;
    f.at = at;
    if (f.who === null) return;
    // Up and to the right is higher, and the further you go the more it opens.
    const [dx, dy] = [(at.x - f.from.x) * this.camera.aspect, at.y - f.from.y];
    this.jam.slide(f.who, f.base + dx * 0.55 + dy * 0.75, Math.min(1, 0.45 + Math.hypot(dx, dy)));
  }
  release(id: number) {
    const f = this.fingers.get(id);
    if (!f) return;
    this.fingers.delete(id);
    if (f.who !== null) this.jam.leave(f.who);
    else this.jam.press(null);
  }
  /** A finger that rests on a tile of the wheel moves the loop there, and keeps it there. */
  private holdWheel() {
    for (const f of this.fingers.values()) {
      if (f.who !== null) continue;
      const p = this.floorAt(f.at);
      const nr = p && chordAt(p.x, p.z);
      if (nr !== f.chord) {
        f.chord = nr;
        f.since = this.before;
      } else if (this.before - f.since > 0.14) this.jam.press(nr);
    }
  }
  /** The next chord, by key. */
  step(by: 1 | -1) {
    this.jam.press((this.jam.nr + by + LOOP.length) % LOOP.length);
    this.jam.press(null);
    this.played = true;
    this.say();
  }
  /** One of them by key, as if a finger lay on it. */
  key(who: number, down: boolean) {
    if (!this.drawn) return;
    if (!down) return this.jam.leave(who);
    this.jam.take(who, 0.35 + 0.3 * Math.random(), 0.6);
    this.played = true;
    this.say();
  }

  dispose() {
    this.pool?.dispose();
    super.dispose();
    this.shine.dispose();
  }
}
