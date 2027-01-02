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
  HALL,
  heightOf,
  leanTo,
  POOL,
  REACH,
  SIZE,
  seat,
  solids,
  TOUCH,
  underRoof,
} from '@/lib/art/music-room';
import { hall } from './hall';
import { Shine } from './light';
import { type Instruments, instruments } from './liquid';
import { Player } from './players';
import { Pool, PULLS } from './pool';

/** In your seat, where you can play; watching the film; or on your feet. */
export type Mode = 'seat' | 'film' | 'walk';
export interface RoomStatus {
  mode: Mode;
  /** You have played one of them, or moved the colours. */
  played: boolean;
}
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
  opening: { at: seat(0).at, look: seat(0).look },
  keep: { half: HALL.r - 1.8, from: -HALL.r + 1.8, to: HALL.r - 1.8 },
  backFrom,
  underRoof,
  shotAt,
  eye: [0, 3, 4],
  far: 90,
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
  private mode: Mode = 'seat';
  private played = false;
  private begun = false;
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
    return 1 - 0.4 * Math.max(0, Math.min(1, (Math.hypot(x, z) / SIZE - POOL) / (HALL.r - POOL)));
  }

  protected perform(t: number) {
    const dt = Math.min(0.1, Math.max(0, t - this.before));
    this.before = t;
    if (this.drawn && !this.begun) {
      // You come in and sit down: the whole room is before you.
      this.begun = true;
      this.listen(true);
    }
    const { jam } = this;
    this.holdWheel();
    jam.step(dt);
    this.onPlay(jam.tell());
    this.shine.update(jam, dt);
    const hits = jam.playing.map((p, i) => ({ ...p, high: heightOf(i, p.midi) }));
    this.things?.update(this.shine.uT.value, hits, dt);
    for (const p of this.players) p.update(this.shine.uT.value, hits[p.nr]);
    if (this.pool) {
      this.pool.update(jam.nr, dt);
      this.pullAt(dt);
    }
  }

  /** Fingers on the floor, and you at its edge, draw the liquid up. */
  private pullAt(dt: number) {
    const pulls = this.pool?.uPull.value as THREE.Vector4[];
    const want: [number, number, number][] = [];
    if (this.mode === 'walk') {
      const { at, k } = leanTo(...this.walker.pos);
      want.push([at[0], at[1], 0.55 * k]);
    }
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
    return { mode: this.mode, played: this.played };
  }

  /** To your seat, to the film, or up on your feet. */
  go(mode: Mode) {
    if (!this.drawn || mode === this.mode) return;
    for (const id of [...this.fingers.keys()]) this.release(id);
    this.mode = mode;
    if (this.listens !== null) this.listens = 0;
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
