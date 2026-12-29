/**
 * The light blade fight, drawn (docs/specs/drive-blade.md). The rules are lib/art/blade-duel.ts, the
 * moves blade-moves.ts; the bodies, the light and the cutting in two are beside this file. The fight
 * always stands at 0,0,0; the place is put round it.
 */

import * as THREE from 'three';
import { DuelBody, type Edge, type Skin } from '@/components/blade/body';
import { hask, neonPirate, regent, yourFencer } from '@/components/blade/fencers';
import type { Shard } from '@/components/blade/lance';
import { LIGHT, Rings, Sparks, Streaks, Sweep, Trail } from '@/components/blade/light';
import { type BeastView, ballPlace, type Hit, type Place } from '@/components/blade/place';
import { Halves } from '@/components/blade/slice';
import { glowSprite, groundBlob } from '@/components/drive/vehicles';
import { buildSpaceCrab } from '@/components/mothership/space-crab';
import { dropPictures, letGo } from '@/components/space/let-go';
import { spaceEnv } from '@/components/space/props';
import { isRed } from '@/lib/art/blade-craft';
import {
  BODIES,
  type Command,
  type Duel,
  type DuelEvent,
  type Fighter,
  type FoeKind,
  foeOf,
  gapOf,
  isBoss,
  isLancer,
  lands,
  newDuel,
  type Pad,
  type Prompt,
  press,
  promptOf,
  REST,
  retry,
  STAGES,
  STYLES,
  stagesOf,
  stepDuel,
  type Vec2,
  wrap,
} from '@/lib/art/blade-duel';
import { DRIVE, isFinish, isKick, MOVES, type MoveId, TILT } from '@/lib/art/blade-moves';
import type { RobotBuild } from '@/lib/art/robot-build';
import type { Crab, CrabKind } from '@/lib/art/space-crabs';
import { standing } from '@/lib/art/stand-still';
import type { Ball } from './clear';
import { Marks } from './marks';
import { Sand } from './sand';
import { Cuts, RedFloor } from './signs';

export interface DuelStatus {
  /** 0..1. */
  life: number;
  charge: number;
  /** The place's power, by name. */
  power: string;
  stage: number;
  /** The boss's life, 0..1, or null while there is none; and which one. */
  rival: number | null;
  boss: FoeKind | null;
  /** Balance, 0..1: yours, and of whoever you face (null: it has none, or nobody is there). */
  balance: number;
  theirs: number | null;
  /** Handfuls of sand; null where there is none. */
  sand: number | null;
  prompt: Prompt;
  /** The special button is up. */
  special: boolean;
  /** How a lock is going, -1..1. */
  lock: number;
  hung: number;
  over: Duel['over'];
}

const vec = (p: Vec2, y = 0) => new THREE.Vector3(p[0], y, p[1]);
const ahead = (yaw: number) => new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
const isBeast = (k: Fighter['kind']) => !BODIES[k].armed;
/** How high the middle of each beast is, where blows land and the blade cuts through (m). */
const MIDDLE: Partial<Record<Fighter['kind'], number>> = {
  scuttler: 0.8,
  brute: 1.7,
  mason: 0.75,
  warden: 1.15,
  queen: 1.9,
  lookout: 1.45,
  climber: 1.1,
  furnace: 1.9,
  operator: 2,
};
/** The great moves of the combos, as they end. */
const GREAT = new Set<MoveId>(['moonfall', 'cyclone', 'quiet']);
const near = (a: number, k: number, dt: number) => a * Math.exp(-k * dt);

/** How far round the camera stands while you face a lance (radians). */
const ASLANT = 0.42;

/** Three blades can throw light on the room at once. */
const LAMPS = 3;
const CRAB_SIZE = 0.74;
/**
 * Locked blades, seen from low behind you: how far round to the side (radians), how far back and how
 * high (m), and a longer lens, so the land behind stands large over the two of them.
 */
export const LOCK_VIEW = {
  side: 0.58,
  drift: 0.1,
  back: 6.7,
  in: 0.9,
  eye: 1.3,
  look: 2.05,
  fov: 46,
};
/** Then from beside them, lower and wider: two figures in profile under a big sky. */
export const FLANK_VIEW = { side: Math.PI / 2, back: 8.6, in: 1.1, eye: 1.05, look: 2.75, fov: 50 };
/** A space crab, as the blade fight has it. */
function crabView(
  kind: Exclude<CrabKind, 'golden'>,
  env: THREE.Texture | null,
  look = 0,
): BeastView {
  const v = buildSpaceCrab(kind, env, look);
  return {
    group: v.group,
    kind,
    update(t, f) {
      const state =
        f.act === 'drop' ? 'drop' : f.act === 'snap' ? 'snap' : f.act === 'back' ? 'back' : 'run';
      const like: Crab = {
        id: f.id,
        kind,
        pos: f.pos,
        y: f.y,
        hp: f.life,
        yaw: f.yaw,
        state,
        since: f.t,
        side: f.side,
        turnAt: 0,
        push: f.shove,
        hurt: f.hurt ** 3,
      };
      v.update(t, like);
      v.group.scale.multiplyScalar(CRAB_SIZE);
      v.group.position.set(f.pos[0], f.y, f.pos[1]);
      v.group.rotation.set(0, f.yaw, f.act === 'reel' ? Math.sin(f.t * 22) * 0.1 : 0);
    },
    dispose: v.dispose,
  };
}

interface Fist {
  body: DuelBody;
  colour: THREE.Color;
  trails: Trail[];
  sweep: Sweep;
}

interface HeldLight {
  mesh: THREE.Mesh;
  from: THREE.Vector3;
  yaw: number;
  t: number;
  fade: number;
}

/** Where two blades come nearest: the spot on each, a little clear of the hilts. */
export function touching(a: Edge, b: Edge): [THREE.Vector3, THREE.Vector3] {
  const u = a.tip.clone().sub(a.base);
  const w = b.tip.clone().sub(b.base);
  const r = a.base.clone().sub(b.base);
  const [uu, ww, uw, ur, wr] = [u.dot(u), w.dot(w), u.dot(w), u.dot(r), w.dot(r)];
  const den = uu * ww - uw * uw;
  const along = (k: number) => Math.max(0.1, Math.min(1, k));
  const first = den > 1e-5 ? along((uw * wr - ww * ur) / den) : 0.6;
  const t = ww > 1e-5 ? along((uw * first + wr) / ww) : 0.6;
  // Held to the end of one blade, the nearest spot on the other moves with it.
  const s = uu > 1e-5 ? along((uw * t - ur) / uu) : first;
  return [a.base.clone().addScaledVector(u, s), b.base.clone().addScaledVector(w, t)];
}

/** Where two blades cross, or half way between where they come nearest. */
export function crossing(a: Edge, b: Edge): THREE.Vector3 {
  const [p, q] = touching(a, b);
  return p.add(q).multiplyScalar(0.5);
}

/** The plane a blow cuts by: through the way it was struck, tipped as the blade was. */
export function cutNormal(yaw: number, tilt: number): THREE.Vector3 {
  const f = ahead(yaw);
  const right = new THREE.Vector3(-f.z, 0, f.x);
  const line = right.multiplyScalar(Math.cos(tilt)).add(new THREE.Vector3(0, Math.sin(tilt), 0));
  return new THREE.Vector3().crossVectors(line, f).normalize();
}

export class DuelScene {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  /** Everything of the fight, the camera too: it stands wherever the place has its floor. */
  readonly field = new THREE.Group();
  readonly camera = new THREE.PerspectiveCamera(54, 1, 0.1, 400);
  duel: Duel;
  pad: Pad = { ...REST };
  onStatus: (s: DuelStatus) => void = () => {};
  onEvents: (e: DuelEvent[], ear: { pos: Vec2; view: number }) => void = () => {};
  /** Every frame: how fast your blade and the nearest other one run (m/s), for their hum. */
  onHum: (mine: number, theirs: number | null) => void = () => {};
  /** Where the button that comes up belongs on the screen (0..1), every frame. */
  onPrompt: (at: { x: number; y: number } | null) => void = () => {};
  /** Every frame: over the head of whoever you face, where its balance is drawn. */
  onFoe: (at: { x: number; y: number } | null) => void = () => {};
  private env: THREE.Texture | null;
  private fists = new Map<number, Fist>();
  /** Bodies made while the place loads, waiting their turn. */
  private bench: DuelBody[] = [];
  private beasts = new Map<number, BeastView>();
  private spare: BeastView[] = [];
  private bitten = new Map<BeastView, Marks>();
  private blows = 0;
  /** Each beast as it was last drawn. */
  private shells = new Map<number, Fighter>();
  private halves: Halves[] = [];
  /** Halves of lances, falling. */
  private shards: Shard[] = [];
  private held = new Map<number, HeldLight>();
  private glow = new Streaks(8, true);
  private below = new Streaks(24);
  private sparkle = new Streaks(620);
  private sparks = new Sparks(560);
  /** White gold behind your foot while a kick runs. */
  private streak = new Trail(LIGHT.mine);
  private cuts = new Cuts();
  private red = new RedFloor();
  private sand: Sand;
  /** Whose blow has already given its glint; and the show round a great move, fading. */
  private glinted = new Set<number>();
  private great = 0;
  /** Seconds the camera still stays aside for it. */
  private showing = 0;
  private dusting = 0;
  private rings = new Rings(12);
  private flash = glowSprite('#ffd9a0', 1, 0);
  private lamps: THREE.PointLight[] = [];
  private blobs: THREE.Mesh[] = [];
  private speeds = new Map<number, { tip: THREE.Vector3; v: number }>();
  private hits: Hit[] = [];
  private t = 0;
  private last = 0;
  private raf = 0;
  private told = -1;
  private view = Math.PI;
  private orbit = 0;
  private zoom = 1;
  private wide = 1;
  private shake = 0;
  private kick = 0;
  private burstAt = 0;
  /** How far the camera has gone over to the lock's own view (0..1), and the lock it last saw. */
  private grip = 0;
  /** And how far from there to the side of the two of them, and for how long. */
  private flank = 0;
  private aside = 0;
  private locked: { mid: THREE.Vector3; yaw: number; t: number } | null = null;
  private shower = 0;
  private daylight = 1;
  /** How far you have turned your head in a view the place has composed (radians: round, up). */
  gaze: Vec2 = [0, 0];
  /** You are somewhere else at once: the camera does not travel there, it is there. */
  private jumped = false;
  private camAt = new THREE.Vector3();
  private look = new THREE.Vector3();

  constructor(
    canvas: HTMLCanvasElement,
    opts: {
      stage?: number;
      autoplay?: boolean;
      place?: (r: THREE.WebGLRenderer) => Place;
      rand?: () => number;
      /** Who you are (Lantern without one), and whether there is room for fine detail. */
      you?: RobotBuild;
      fine?: boolean;
    } = {},
  ) {
    const r = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    r.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer = r;
    this.env = spaceEnv(r);
    this.scene.environment = this.env;
    this.scene.environmentIntensity = 0.55;
    this.place = opts.place?.(r) ?? ballPlace();
    // In daylight a wide sheet of light would wash the picture out: it is held down, the blades not.
    this.daylight = this.place.sunlit ? 1 : 1.2;
    r.toneMappingExposure = this.daylight;
    this.wide = this.place.sunlit ? 0.5 : 1;
    this.rings.strength = this.wide;
    this.sand = new Sand(opts.fine === false ? 900 : 1700, this.place.sunlit ? 1 : 0.62);
    this.duel = newDuel(opts.stage ?? 0, opts.rand, this.place.power, this.place.quest ?? null);
    this.duel.vistas = (this.place.vistas ?? []).map((v) => wrap(v - LOCK_VIEW.side));
    this.view = this.duel.you.yaw;
    this.scene.background = new THREE.Color(this.place.background);
    this.scene.fog = this.place.fog;
    this.scene.add(this.place.group);
    const stage = this.place.stage ?? this.scene;
    stage.add(this.field);
    this.field.add(this.camera);
    this.field.updateWorldMatrix(true, false);
    if (this.place.far) this.camera.far = this.place.far;
    this.light();
    this.floor();
    for (const s of [this.glow, this.sparkle]) {
      s.mesh.renderOrder = 6;
      this.field.add(s.mesh);
    }
    this.flash.renderOrder = 7;
    this.sand.points.renderOrder = 4;
    this.streak.mesh.renderOrder = 5;
    this.field.add(this.streak.mesh);
    this.field.add(this.rings.group, this.flash, this.red.mesh, this.sand.points);
    this.fine = opts.fine ?? true;
    const you = opts.you ? yourFencer(opts.you, this.env, this.fine) : null;
    this.enlist(this.duel.you, new DuelBody('you', this.env, you));
    // Everyone who will come is made now, so nobody's entrance stutters.
    const { beasts } = this.place;
    if (beasts) {
      for (const [kind, n] of beasts.cast)
        for (let i = 0; i < n; i++) this.shelve(beasts.build(kind, this.env, i));
    } else {
      // As many of each as one stage ever needs, from where you begin.
      const most = new Map<FoeKind, number>();
      for (const { foes } of STAGES.slice(opts.stage ?? 0))
        for (const k of foes)
          most.set(k, Math.max(most.get(k) ?? 0, foes.filter((o) => o === k).length));
      for (const [k, n] of most)
        for (let i = 0; i < n; i++)
          if (isBeast(k)) this.shelve(this.make(k, i));
          else this.seat(this.dressed(k as Skin, i));
    }
    this.snapCamera();
    this.resize(canvas.clientWidth || canvas.width, canvas.clientHeight || canvas.height);
    if (opts.autoplay !== false) this.start();
  }

  readonly place: Place;
  private fine = true;

  /** A new body for one who comes; the pirates are never two the same side by side. */
  private dressed(skin: Skin, n: number): DuelBody {
    const { env, fine } = this;
    const who =
      skin === 'guard'
        ? neonPirate(n, env, fine)
        : skin === 'hask'
          ? hask(env, fine)
          : skin === 'regent'
            ? regent(env, fine)
            : null;
    return new DuelBody(skin, env, who, fine);
  }

  /* ── Building ─────────────────────────────────────────────── */

  private light() {
    const { sunlit } = this.place;
    if (!sunlit) this.field.add(new THREE.HemisphereLight('#6a5648', '#120806', 0.75));
    // From behind and above, so a dark body always has a lit edge.
    const rim = new THREE.DirectionalLight('#ffc890', sunlit ? 0.7 : 1.5);
    rim.position.set(6, 11, -9);
    const fill = new THREE.DirectionalLight('#ff8a5a', sunlit ? 0.25 : 0.5);
    fill.position.set(-7, 6, 8);
    this.field.add(rim, rim.target, fill, fill.target);
    for (let i = 0; i < LAMPS; i++) {
      const l = new THREE.PointLight('#ffb060', 0, 11, 1.7);
      this.lamps.push(l);
      this.field.add(l);
    }
    for (let i = 0; i < 5; i++) {
      const b = groundBlob('#000000', 2, 2, false, 0.7);
      b.position.y = 0.012;
      b.renderOrder = 1;
      this.blobs.push(b);
      this.field.add(b);
    }
  }

  /** A dark polished floor: the blades show in it, a little under the surface. */
  private floor() {
    if (this.place.floor) return;
    this.below.mesh.renderOrder = -2;
    this.field.add(this.below.mesh);
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(46, 96),
      new THREE.MeshStandardMaterial({
        color: 0x0d0908,
        metalness: 0.3,
        roughness: 0.4,
        transparent: true,
        opacity: 0.74,
        depthWrite: true,
      }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.renderOrder = -1;
    this.field.add(floor);
    for (const [r, k] of [
      [13.6, 0.5],
      [6.5, 0.16],
      [6.3, 0.16],
    ]) {
      const line = new THREE.Mesh(
        new THREE.RingGeometry(r - 0.025, r + 0.025, 128),
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(1, 0.3, 0.12).multiplyScalar(k),
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      line.rotation.x = -Math.PI / 2;
      line.position.y = 0.025;
      this.field.add(line);
    }
  }

  private seat(b: DuelBody) {
    b.group.visible = false;
    b.loose.visible = false;
    b.lit = [0, 0];
    b.want = [1, 0];
    b.flash(0);
    if (!b.group.parent) this.field.add(b.group, b.loose);
    this.bench.push(b);
  }

  private shelve(v: BeastView) {
    v.group.visible = false;
    if (!v.group.parent) this.field.add(v.group);
    this.spare.push(v);
  }

  private enlist(f: Fighter, body: DuelBody): Fist {
    body.fresh();
    body.group.visible = true;
    body.loose.visible = true;
    if (!body.group.parent) this.field.add(body.group, body.loose);
    const colour = f.id === 0 ? LIGHT.mine : STYLES[f.kind] ? LIGHT.theirs : LIGHT.guard;
    const trails = Array.from({ length: f.kind === 'rival' ? 2 : 1 }, () => {
      const t = new Trail(colour);
      t.mesh.renderOrder = 5;
      this.field.add(t.mesh);
      return t;
    });
    const fist = { body, colour, trails, sweep: new Sweep() };
    this.fists.set(f.id, fist);
    return fist;
  }

  private dismiss(id: number) {
    const f = this.fists.get(id);
    if (!f) return;
    this.fists.delete(id);
    this.speeds.delete(id);
    for (const t of f.trails) {
      this.field.remove(t.mesh);
      t.mesh.geometry.dispose();
      (t.mesh.material as THREE.Material).dispose();
    }
    this.seat(f.body);
  }

  /* ── Playing ──────────────────────────────────────────────── */

  press(what: Command) {
    press(this.duel, what);
  }

  /** Up again: at the stage you fell in, or from the start once you have won. */
  again() {
    retry(this.duel);
    for (const id of [...this.fists.keys()]) if (id !== 0) this.dismiss(id);
    for (const [id, v] of this.beasts) {
      this.beasts.delete(id);
      this.shelve(v);
    }
    for (const id of [...this.held.keys()]) this.drop(id);
    this.view = this.duel.you.yaw;
    this.snapCamera();
    this.tell(true);
  }

  resize(w: number, h: number) {
    this.renderer.setSize(Math.max(1, w), Math.max(1, h), false);
    this.sand.fit(Math.max(1, h) * Math.min(window.devicePixelRatio || 1, 1.75));
    this.camera.aspect = Math.max(1, w) / Math.max(1, h);
    this.camera.updateProjectionMatrix();
  }

  start() {
    const loop = (now: number) => {
      const dt = this.last ? Math.min(0.05, (now - this.last) / 1000) : 1 / 60;
      this.last = now;
      if (!standing()) this.frame(dt);
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  frame(dt: number) {
    const d = this.duel;
    const w = stepDuel(d, { ...this.pad, view: this.view }, dt);
    this.t += w;
    this.hits = [];
    this.bodies(w);
    for (const e of d.events) this.on(e);
    this.place.follow?.(d, w);
    this.lights(w, dt);
    if (d.events.length) this.onEvents(d.events, { pos: d.you.pos, view: this.view });
    this.place.force(d.called?.at ?? [0, 0], d.called?.age ?? -1, d.called?.from ?? [0, 0]);
    this.moveCamera(dt);
    const { pos, y } = d.you;
    const eye = this.camera.position;
    this.place.near?.(Math.hypot(eye.x - pos[0], eye.y - y - 1, eye.z - pos[1]));
    this.place.step(this.t, w, this.hits, this.camera);
    this.tell(d.events.length > 0);
    this.renderer.render(this.scene, this.camera);
  }

  private bodies(w: number) {
    const d = this.duel;
    let blob = 0;
    const shade = (f: Fighter, size: number) => {
      const b = this.blobs[blob++];
      if (!b) return;
      b.visible = true;
      b.position.x = f.pos[0];
      b.position.z = f.pos[1];
      const k = Math.max(0.15, 1 - f.y / 5);
      b.scale.setScalar(size * (1.25 - k * 0.25));
      (b.material as THREE.MeshBasicMaterial).opacity = 0.75 * k;
    };
    for (const b of this.blobs) b.visible = false;
    for (const f of [d.you, ...d.foes]) {
      if (isBeast(f.kind)) {
        this.beast(f, f.kind as FoeKind, w);
        shade(f, BODIES[f.kind].r * 1.8);
        continue;
      }
      let fist = this.fists.get(f.id);
      if (!fist) {
        const skin = f.kind as Skin;
        const i = this.bench.findIndex((b) => b.skin === skin);
        const body = i >= 0 ? this.bench.splice(i, 1)[0] : this.dressed(skin, f.id);
        fist = this.enlist(f, body);
      }
      const { body } = fist;
      if (f.act === 'down' || this.place.calm?.()) body.want = [0, 0];
      else body.want = [1, f.kind === 'rival' && f.phase >= 2 ? 1 : 0];
      body.update(f, w, this.gap(f), this.heads(f));
      body.flash(f.hurt ** 3);
      shade(f, 1);
      body.edges.forEach((e, i) => {
        fist.trails[i]?.push(e.base, e.tip, w, body.lit[i] > 0.5);
      });
      if (f.id === 0) {
        const leg = body.leg();
        if (leg) this.streak.push(leg.base, leg.tip, w, f.act === 'strike' && isKick(f.move));
        else this.streak.push(body.group.position, body.group.position, w, false);
      }
      if (f.act === 'strike') fist.sweep.add(body.edges[0].base, body.edges[0].tip);
      const tip = body.edges[0].tip;
      const s = this.speeds.get(f.id);
      if (!s) this.speeds.set(f.id, { tip: tip.clone(), v: 0 });
      else if (w > 1e-4) {
        s.v += (s.tip.distanceTo(tip) / w - s.v) * Math.min(1, w * 30);
        s.tip.copy(tip);
      }
    }
    this.meet();
    // Pressed together they growl, whatever their speed.
    const { lock } = this.duel;
    const other = [...this.speeds].filter(([id]) => id !== 0).map(([, s]) => s.v);
    if (lock) this.onHum(22 + 10 * lock.push, 22 - 10 * lock.push);
    else this.onHum(this.speeds.get(0)?.v ?? 0, other.length ? Math.max(...other) : null);
  }

  /** The heads within reach of a fighter's blade: those of whoever it fights. */
  private heads(f: Fighter): Ball[] {
    const { you, foes } = this.duel;
    return (f.id === 0 ? foes : [you])
      .filter((o) => gapOf(o, f) < 4.5)
      .flatMap((o) => this.fists.get(o.id)?.body.skull() ?? []);
  }

  /** How far the nearest one to fight is (m). */
  private gap(f: Fighter) {
    const { you, foes } = this.duel;
    const from = f.id === 0 ? foes : [you];
    return Math.min(99, ...from.map((o) => Math.hypot(o.pos[0] - f.pos[0], o.pos[1] - f.pos[1])));
  }

  /** Blades that stop each other are drawn touching: each hilt gives a little toward the other. */
  private meet() {
    const { you, foes } = this.duel;
    const leaning = new Set<number>();
    const pair = (a: Fighter, b: Fighter) => {
      const [p, q] = [this.fists.get(a.id), this.fists.get(b.id)];
      if (!p || !q) return;
      const late = Math.abs(a.t - MOVES[a.move].hit);
      const blow =
        a.act === 'strike' && b.act === 'guard' && late < 0.07 && (a.stopped || !a.struck);
      const aloft = a.act === 'blown' && b.act === 'blown' && a.t < 0.03;
      if (!blow && !aloft && !(a.act === 'lock' && b.act === 'lock')) return;
      const [on, to] = touching(p.body.bar(), q.body.bar());
      const apart = on.sub(to);
      p.body.lean(apart.clone().multiplyScalar(-0.35));
      q.body.lean(apart.multiplyScalar(0.65));
      leaning.add(a.id).add(b.id);
    };
    for (const f of foes) {
      pair(you, f);
      if (f.act !== 'lock' && f.act !== 'blown') pair(f, you);
    }
    for (const [id, f] of this.fists) if (!leaning.has(id)) f.body.lean(null);
  }

  private beast(f: Fighter, kind: FoeKind, w: number) {
    let v = this.beasts.get(f.id);
    if (!v) {
      const i = this.spare.findIndex((s) => s.kind === kind);
      v = i >= 0 ? this.spare.splice(i, 1)[0] : this.make(kind, f.id);
      if (!v.group.parent) this.field.add(v.group);
      v.group.visible = true;
      if (!this.bitten.has(v)) this.bitten.set(v, new Marks(v.group, [v.group]));
      this.bitten.get(v)?.clear();
      this.beasts.set(f.id, v);
    }
    this.shells.set(f.id, f);
    v.update(this.t, f, w);
    v.group.updateMatrixWorld(true);
    this.bitten.get(v)?.step(w);
  }

  private make(kind: FoeKind, n: number): BeastView {
    return (
      this.place.beasts?.build(kind, this.env, n) ??
      crabView(kind as 'scuttler' | 'brute', this.env, n)
    );
  }

  /** Where a fighter is hit. */
  private middle(f: Fighter) {
    return vec(f.pos, f.y + (MIDDLE[f.kind] ?? 1.5));
  }

  private who(id: number) {
    return id === 0 ? this.duel.you : foeOf(this.duel, id);
  }

  private pop(at: THREE.Vector3, size: number, k: number) {
    this.flash.position.copy(at);
    this.flash.scale.setScalar(size);
    this.flash.material.opacity = k;
    this.burstAt = Math.max(this.burstAt, k);
  }

  private on(e: DuelEvent) {
    const d = this.duel;
    switch (e.type) {
      case 'swing': {
        // A kick has a streak of its own, behind the foot.
        if (!isKick(e.move)) this.fists.get(e.id)?.sweep.start();
        if (
          e.id === 0 &&
          (e.move === 'dash' || e.move === 'comet' || isFinish(e.move) || isKick(e.move))
        )
          this.kick = 1;
        break;
      }
      case 'hit': {
        const f = this.who(e.id);
        const at = vec(e.pos, e.y + (f ? this.middle(f).y - f.y : 1));
        const a = this.who(e.by);
        const way = a ? vec(e.pos).sub(vec(a.pos)).normalize() : null;
        if (way) at.addScaledVector(way, -0.35);
        this.sparks.burst(at, e.heavy ? 70 : 32, e.heavy ? 13 : 9, way);
        this.pop(at, e.heavy ? 3.4 : 2, 0.9);
        this.shake = Math.max(this.shake, e.heavy ? 0.5 : e.id === 0 ? 0.4 : 0.16);
        if (e.heavy) this.hits.push({ at: e.pos, power: 0.6 });
        if (isKick(e.move)) {
          // The air goes out from under the sole, and dust off the floor.
          if (way) this.rings.open(at, LIGHT.mine, 0.2, 2.4, 0.4, way, 0.9);
          this.rings.open(vec(e.pos, 0.03), LIGHT.guard, 0.5, 3.4, 0.6, null, 0.6);
          this.shake = Math.max(this.shake, 0.6);
          break;
        }
        if (f && a && way) this.mark(f, a, e.move, way, e.heavy);
        // The last blow of a great move is the one that lets the world stand still.
        if (e.by === 0 && a?.struck && GREAT.has(e.move) && this.great > 0) {
          this.great = 0;
          this.showing = 0.9;
          this.crown(e.move, e.move === 'moonfall' || e.move === 'cyclone' ? vec(a.pos, 1.4) : at);
        }
        break;
      }
      case 'clash': {
        const a = this.fists.get(e.a);
        const b = this.fists.get(e.b);
        const at = a && b ? crossing(a.body.bar(), b.body.bar()) : vec(e.pos, e.y);
        // Never drawn off away from the two of them, however the blades lay as they met.
        const mid = vec(e.pos, e.y);
        if (at.distanceTo(mid) > 1) at.lerp(mid, 0.7);
        if (e.air) {
          // Up there the two of them are thrown apart in one great flash.
          this.sparks.burst(at, 150, 16, null, new THREE.Color(1, 0.8, 0.5));
          this.pop(at, 6, 1);
          this.rings.open(at, LIGHT.mine, 0.3, 5, 0.55, ahead(this.view).negate(), 1.1);
          this.rings.open(vec(e.pos, 0.03), LIGHT.guard, 0.6, 7, 0.8, null, 0.8, 0.05);
          this.shake = Math.max(this.shake, 0.7);
          this.kick = 1;
          this.hits.push({ at: e.pos, power: 0.8 });
          break;
        }
        this.sparks.burst(
          at,
          e.parry ? 90 : 46,
          e.parry ? 15 : 10,
          null,
          new THREE.Color(1, 0.8, 0.5),
        );
        b?.body.jolt(DRIVE[e.move], e.parry ? 0.5 : 1);
        if (e.streak) this.turnedBack(at, e.streak);
        this.pop(at, e.parry ? 5 : 3, 1);
        this.shake = Math.max(this.shake, e.parry ? 0.4 : 0.2);
        if (e.parry) this.rings.open(at, LIGHT.mine, 0.2, 2.6, 0.4, ahead(this.view).negate(), 0.8);
        break;
      }
      case 'lock': {
        const [a, b] = [this.fists.get(e.a), this.fists.get(e.b)];
        if (!a || !b) break;
        const at = crossing(a.body.bar(), b.body.bar());
        const back = ahead(this.view).negate();
        this.sparks.burst(at, 130, 14, null, new THREE.Color(1, 0.8, 0.5));
        this.pop(at, 4.6, 1);
        this.rings.open(at, LIGHT.mine, 0.2, 3.4, 0.5, back, 0.9);
        this.rings.open(vec(d.you.pos, 0.03), LIGHT.guard, 0.5, 7.5, 0.8, null, 0.9);
        this.shake = Math.max(this.shake, 0.7);
        this.hits.push({ at: d.you.pos, power: 0.8 });
        break;
      }
      case 'grind': {
        const l = this.locked;
        if (!l) break;
        const at = l.mid.clone().setY(1.75);
        this.sparks.burst(at, 150, 15, null, new THREE.Color(1, 0.8, 0.5));
        this.pop(at, 4.2, 1);
        this.rings.open(l.mid.clone().setY(0.03), LIGHT.guard, 0.5, 9, 0.9, null, 1);
        this.shake = Math.max(this.shake, 0.6);
        this.hits.push({ at: [l.mid.x, l.mid.z], power: 0.8 });
        break;
      }
      case 'unlock': {
        const l = this.locked;
        if (!l) break;
        const at = l.mid.clone().setY(1.9);
        const c = e.won ? LIGHT.mine : LIGHT.theirs;
        const way = ahead(l.yaw).multiplyScalar(e.won ? 1 : -1);
        this.sparks.burst(at, 170, 16, way);
        this.pop(at, 5.5, 1);
        for (let i = 0; i < 3; i++)
          this.rings.open(
            at,
            c,
            0.3,
            2.8 - i * 0.6,
            0.55,
            way.clone().multiplyScalar(9 - i * 2),
            0.9,
            i * 0.05,
          );
        this.rings.open(l.mid.clone().setY(0.03), c, 0.5, 9, 0.7, null, 1.2);
        this.shake = Math.max(this.shake, 0.9);
        this.kick = 1;
        this.hits.push({ at: [l.mid.x, l.mid.z], power: 1 });
        break;
      }
      case 'slice':
        this.slice(e);
        break;
      case 'hang':
        this.hang(e.hung, e.by);
        break;
      case 'spent':
        // It fades where it was; the frame loop takes it away.
        if (!d.hung.some((h) => h.id === e.hung)) {
          const h = this.held.get(e.hung);
          if (h) h.fade = Math.min(h.fade, 0.999);
        }
        break;
      case 'push': {
        const f = this.who(e.id);
        const fist = this.fists.get(e.id);
        if (f && isBeast(f.kind)) this.stamp(f);
        if (!f || !fist) break;
        const way = ahead(f.yaw);
        const at = fist.body.palm().addScaledVector(way, 0.4);
        for (let i = 0; i < 4; i++) {
          const go = way.clone().multiplyScalar(17 - i * 2.4);
          this.rings.open(
            at,
            fist.colour,
            0.25,
            2.7 - i * 0.35,
            0.5,
            go,
            0.75 - i * 0.13,
            i * 0.045,
          );
        }
        this.rings.open(vec(f.pos, 0.03), fist.colour, 0.4, 4, 0.5, null, 0.5);
        this.shake = Math.max(this.shake, 0.25);
        this.hits.push({ at: f.pos, power: 0.5 });
        break;
      }
      case 'burst': {
        const at = vec(e.pos, 0.03);
        const c = this.fists.get(e.id)?.colour ?? LIGHT.mine;
        this.rings.open(at, c, 0.3, e.r, 0.55, null, 1.3);
        if (e.r > 4) {
          this.rings.open(at, c, 0.2, e.r * 0.7, 0.75, null, 0.8, 0.07);
          this.shake = Math.max(this.shake, 0.9);
        } else this.shake = Math.max(this.shake, 0.45);
        const f = this.who(e.id);
        if (f) {
          // The blade bites the floor in front.
          const way = ahead(f.yaw);
          const bite = at.clone().addScaledVector(way, 1.5);
          this.sparks.burst(bite.clone().setY(0.1), e.r > 4 ? 110 : 60, 12, null);
          this.sparks.scar(
            at.clone().addScaledVector(way, 0.7),
            at.clone().addScaledVector(way, 2.7),
          );
        }
        this.hits.push({ at: e.pos, power: e.r > 4 ? 1 : 0.7 });
        break;
      }
      case 'jump': {
        const f = this.who(e.id);
        if (f && f.y < 0.5)
          this.rings.open(vec(f.pos, 0.03), LIGHT.guard, 0.2, 1.5, 0.35, null, 0.4);
        break;
      }
      case 'land': {
        const f = this.who(e.id);
        if (f && isBeast(f.kind)) {
          this.sparks.burst(vec(f.pos, 0.1), 30, 7, null);
          this.rings.open(vec(f.pos, 0.03), LIGHT.guard, 0.4, 3, 0.45, null, 0.7);
          this.shake = Math.max(this.shake, 0.25);
        } else if (f && (e.turns ?? 0) > 1) {
          // Down from two turns, and harder from three.
          const n = e.turns ?? 0;
          this.rings.open(vec(f.pos, 0.03), LIGHT.guard, 0.3, 1 + n, 0.45, null, 0.5);
          this.sparks.burst(vec(f.pos, 0.08), n * 14, 6, null);
          this.shake = Math.max(this.shake, n * 0.1);
        }
        break;
      }
      case 'tell': {
        const edge = e.red && this.fists.get(e.id)?.body.edges[0];
        if (!edge) break;
        const at = edge.base.clone().lerp(edge.tip, 0.6);
        this.cuts.star(at, this.camera.position, 2.1, LIGHT.theirs, 0.5);
        this.pop(at, 2.6, 0.7);
        break;
      }
      case 'dodge': {
        if (!e.red) break;
        this.rings.open(vec(d.you.pos, 0.05), LIGHT.mine, 0.4, 3.2, 0.5, null, 0.9);
        this.kick = Math.max(this.kick, 0.5);
        break;
      }
      case 'combo':
        this.great = 1;
        this.kick = Math.max(this.kick, 0.6);
        break;
      case 'early':
        this.bloom(e.move, e.n);
        break;
      case 'pulse': {
        const at = vec(e.pos, 0.05);
        this.sand.pulse(at, this.fine ? 1100 : 560);
        this.rings.open(at, LIGHT.mine, 0.4, 7, 0.6, null, 1.1);
        this.shake = Math.max(this.shake, 0.7);
        this.kick = 1;
        this.hits.push({ at: e.pos, power: 1 });
        break;
      }
      case 'sand': {
        const way = ahead(e.yaw);
        const from = this.fists.get(0)?.body.palm() ?? vec(e.pos, 1.5);
        this.sand.handful(from, way, this.fine ? 620 : 320);
        this.shake = Math.max(this.shake, 0.2);
        break;
      }
      case 'break': {
        const f = this.who(e.id);
        if (f) {
          // The one thing you work for: all of it lets go at once.
          const at = this.middle(f);
          this.sparks.burst(at, 110, 13, null, new THREE.Color(1, 0.8, 0.5));
          this.cuts.star(at, this.camera.position, 2.8, LIGHT.mine, 0.5);
          this.pop(at, 5, 1);
          this.shake = Math.max(this.shake, 0.6);
          this.kick = 1;
        }
        if (f)
          this.rings.open(this.middle(f), LIGHT.guard, 0.3, 2.4, 0.5, ahead(this.view).negate());
        break;
      }
      case 'snapped': {
        const f = this.who(e.id);
        const body = this.fists.get(e.id)?.body;
        if (!f || !body) break;
        const bar = body.bar();
        const at = bar.base.clone().lerp(bar.tip, 0.54);
        const push = ahead(f.yaw).multiplyScalar(-1.2).setY(3.4);
        const shard = body.shard(push);
        if (shard) {
          this.shards.push(shard);
          this.field.add(shard.group);
        }
        this.sparks.burst(at, 130, 14, null, new THREE.Color(1, 0.8, 0.5));
        this.pop(at, 5, 1);
        this.rings.open(at, LIGHT.mine, 0.2, 3, 0.5, ahead(this.view).negate(), 1);
        this.shake = Math.max(this.shake, 0.55);
        this.kick = 1;
        break;
      }
      case 'phase': {
        const f = d.foes.find(isBoss);
        if (f) this.rings.open(vec(f.pos, 0.03), LIGHT.theirs, 0.5, 9, 0.9, null, 1.2);
        this.shake = Math.max(this.shake, 0.6);
        break;
      }
      case 'rise':
        this.jumped = true;
        this.view = d.you.yaw;
        break;
      case 'crumble':
      case 'hatch': {
        const at = vec(e.pos, 0.7);
        this.sparks.burst(at, e.type === 'hatch' ? 60 : 36, 7, null);
        this.rings.open(vec(e.pos, 0.03), LIGHT.guard, 0.3, 2.2, 0.45, null, 0.7);
        break;
      }
      case 'power':
        this.kick = 1;
        // An arena draws its own warning on its floor.
        if (this.place.floor) break;
        this.rings.open(vec(e.at, 0.03), LIGHT.mine, 12, 0.5, d.power.wind + 0.2, null, 0.7);
        this.rings.open(vec(e.at, 0.03), LIGHT.mine, 0.5, 13, 0.9, null, 1.4, d.power.land);
        break;
    }
  }

  /** The blow stays on whoever it hit as a line of light, along the way the blade ran. */
  private mark(f: Fighter, by: Fighter, move: MoveId, way: THREE.Vector3, heavy: boolean) {
    const field = this.field.matrixWorld;
    const up = cutNormal(by.yaw, TILT[move]).transformDirection(field);
    const out = way.clone().negate().transformDirection(field);
    const colour = this.fists.get(by.id)?.colour ?? LIGHT.guard;
    // Never two in the same place, one after the other.
    this.blows++;
    const high = ((this.blows * 0.618) % 1) * 2 - 1;
    this.fists.get(f.id)?.body.mark(up, out, colour, high, heavy);
    const beast = this.beasts.get(f.id);
    if (!beast) return;
    const size = MIDDLE[f.kind] ?? 1;
    const at = new THREE.Vector3(0, size, 0).divideScalar(beast.group.scale.y);
    this.bitten.get(beast)?.add(at, up, out, (size * 1.1) / beast.group.scale.y, colour);
  }

  /** A blow turned back: a white star where the blades met, brighter for each one in a row. */
  private turnedBack(at: THREE.Vector3, streak: number) {
    const k = Math.min(1, (streak - 1) / 4);
    this.cuts.star(at, this.camera.position, 1.7 + k * 1.5, LIGHT.mine, 0.34 + k * 0.12);
    this.rings.open(vec(this.duel.you.pos, 0.04), LIGHT.mine, 0.4, 3 + k * 4, 0.5, null, 0.8);
    this.kick = Math.max(this.kick, 0.35 + k * 0.4);
  }

  /** The light of a great move, blow by blow; `n` counts them. */
  private bloom(move: MoveId, n: number) {
    const { you } = this.duel;
    if (move === 'cyclone') {
      // A ring at the height of each turn, one over the other, and wider.
      const at = vec(you.pos, 0.55 + n * 0.75);
      this.rings.open(at, LIGHT.mine, 0.8, 3.8 + n * 0.9, 0.75, null, 1.5);
      this.rings.open(vec(you.pos, 0.04), LIGHT.guard, 0.6, 4.4 + n, 0.7, null, 0.8);
      this.kick = Math.max(this.kick, 0.4);
      return;
    }
    if (move !== 'quiet') return;
    const f = this.nearest(you.pos);
    const at = f ? this.middle(f) : vec(you.pos, 1.5).addScaledVector(ahead(you.yaw), -2.3);
    this.across(at, n * 1.05 + 0.35, 2.3 + n * 0.3);
  }

  /** One long cut of light through a point, tipped by `a`, square to the eye. */
  private across(at: THREE.Vector3, a: number, half: number, delay = 0) {
    const out = this.camera.position.clone().sub(at).normalize();
    const right = new THREE.Vector3(0, 1, 0).cross(out).normalize();
    const up = out.clone().cross(right);
    const way = right.multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a));
    this.cuts.add(at, way, half, LIGHT.mine, { life: 0.95, w: 0.17, delay });
  }

  private nearest(p: Vec2): Fighter | null {
    const far = (f: Fighter) => Math.hypot(f.pos[0] - p[0], f.pos[1] - p[1]);
    return this.duel.foes.reduce<Fighter | null>((a, b) => (a && far(a) < far(b) ? a : b), null);
  }

  /** The last blow of a great move lands. */
  private crown(move: MoveId, at: THREE.Vector3) {
    if (move === 'quiet') {
      for (let i = 0; i < 6; i++) this.across(at, i * 0.524 + 0.12, 3.4, i * 0.018);
      this.sparks.burst(at, 130, 13, null, new THREE.Color(1, 0.8, 0.5));
      this.pop(at, 6, 1);
    } else if (move === 'moonfall') {
      // Down out of the sky: a pillar of light where he came down.
      const foot = at.clone().setY(0).addScaledVector(ahead(this.duel.you.yaw), 1.5);
      const up = new THREE.Vector3(0, 1, 0);
      this.cuts.add(foot, up, 11, LIGHT.mine, { life: 0.85, w: 0.7 });
      this.cuts.add(foot, up, 11, LIGHT.mine, { life: 0.5, w: 0.16 });
      for (let i = 0; i < 3; i++)
        this.rings.open(
          at.clone().setY(0.04),
          LIGHT.mine,
          0.4,
          5 + i * 2.2,
          0.9,
          null,
          1,
          i * 0.09,
        );
    } else {
      for (let i = 0; i < 4; i++)
        this.rings.open(
          at.clone().setY(0.3 + i * 0.75),
          LIGHT.mine,
          0.8,
          7 - i,
          0.9,
          null,
          1.2,
          i * 0.04,
        );
      this.sparks.burst(at, 130, 16, null, new THREE.Color(1, 0.8, 0.5));
    }
    this.shake = Math.max(this.shake, 0.8);
    this.kick = 1;
  }

  /** Something heavy brings its feet down: a wave runs out along the floor. */
  private stamp(f: Fighter) {
    const at = vec(f.pos, 0.05);
    this.rings.open(at, LIGHT.theirs, 0.6, 9.5, 0.62, null, 1.5);
    this.rings.open(at, LIGHT.guard, 0.4, 7, 0.8, null, 0.9, 0.06);
    this.sparks.burst(at.clone().addScaledVector(ahead(f.yaw), 1.8), 70, 11, null);
    this.shake = Math.max(this.shake, 0.8);
    this.hits.push({ at: f.pos, power: 1 });
  }

  private slice(e: Extract<DuelEvent, { type: 'slice' }>) {
    const beast = this.beasts.get(e.id);
    const fist = this.fists.get(e.id);
    const what = beast?.group ?? fist?.body.group;
    // The halves keep its own colours, not the flash of the blow.
    fist?.body.flash(0);
    const was = this.shells.get(e.id);
    if (beast && was) beast.update(this.t, { ...was, hurt: 0 }, 0);
    this.shells.delete(e.id);
    if (!what) return;
    const high = (MIDDLE[e.kind] ?? 1.5) + 0.05;
    const at = what.position.clone();
    at.y += high;
    const n = cutNormal(e.yaw, TILT[e.move]);
    const h = new Halves(what, at, n, ahead(e.yaw).multiplyScalar(MOVES[e.move].knock * 0.42));
    this.halves.push(h);
    this.field.add(h.group);
    // A line of light through where it was cut, and everything it had inside.
    this.sparks.burst(at, 120, 12, ahead(e.yaw).multiplyScalar(0.6));
    this.pop(at, 5, 1);
    this.shake = Math.max(this.shake, 0.4);
    if (beast) {
      this.beasts.delete(e.id);
      // The halves keep its shapes: it waits unseen until they are gone.
      beast.group.visible = false;
      this.spare.push(beast);
    }
    if (fist) this.dismiss(e.id);
  }

  private hang(id: number, by: number) {
    const h = this.duel.hung.find((o) => o.id === id);
    const fist = this.fists.get(by);
    if (!h || !fist) return;
    const from = vec(h.pos, h.y);
    const mesh = fist.sweep.sheet(from, fist.colour);
    if (!mesh) return;
    mesh.renderOrder = 4;
    this.field.add(mesh);
    this.held.set(id, { mesh, from, yaw: h.yaw, t: 0, fade: 1 });
  }

  private drop(id: number) {
    const h = this.held.get(id);
    if (!h) return;
    this.field.remove(h.mesh);
    h.mesh.geometry.dispose();
    (h.mesh.material as THREE.Material).dispose();
    this.held.delete(id);
  }

  /** Blades, their light on the room, what hangs in the air, sparks and rings. */
  private lights(w: number, dt: number) {
    const d = this.duel;
    this.glow.clear();
    this.glow.time.value = this.t;
    this.below.clear();
    this.sparkle.clear();
    const lamps: { at: THREE.Vector3; c: THREE.Color; k: number }[] = [];
    for (const f of [d.you, ...d.foes]) {
      const fist = this.fists.get(f.id);
      if (!fist) continue;
      const hot = f.act === 'strike' && !f.struck ? 1.35 : 1;
      fist.body.edges.forEach((e, i) => {
        if (fist.body.lit[i] < 0.03) return;
        // A faint restless shimmer, never a blink.
        const k = (0.94 + 0.06 * Math.sin(this.t * 47 + f.id * 3) * Math.sin(this.t * 31)) * hot;
        this.glow.add(e.base, e.tip, 0.27, fist.colour, k, 0.16);
        const down = (p: THREE.Vector3) => new THREE.Vector3(p.x, -p.y, p.z);
        const high = Math.min(e.base.y, e.tip.y);
        this.below.add(down(e.base), down(e.tip), 0.34, fist.colour, 0.8 / (1 + high * 0.35), 0.15);
        if (i === 0) {
          const at = e.base.clone().lerp(e.tip, 0.55);
          lamps.push({ at, c: fist.colour, k: 12 * this.wide * k * fist.body.lit[0] });
        }
      });
    }
    this.burstAt = near(this.burstAt, 13, dt);
    this.flash.material.opacity = near(this.flash.material.opacity, 15, dt);
    if (this.burstAt > 0.05)
      lamps.splice(1, 0, {
        at: this.flash.position,
        c: LIGHT.mine,
        k: 34 * this.wide * this.burstAt,
      });
    this.lamps.forEach((l, i) => {
      const on = lamps[i];
      l.intensity = on?.k ?? 0;
      if (!on) return;
      l.position.copy(on.at);
      l.color.copy(on.c);
    });
    for (const f of [d.you, ...d.foes])
      for (const t of this.fists.get(f.id)?.trails ?? [])
        (t.mesh.material as THREE.ShaderMaterial).uniforms.uT.value = this.t;
    if (d.lock) {
      const a = this.fists.get(0);
      const b = this.fists.get(d.lock.foe);
      if (a && b) {
        const at = crossing(a.body.bar(), b.body.bar());
        this.grind(at, d.lock.push, w);
      }
    }
    this.hung(w);
    this.signs(w);
    this.sparks.draw(w, this.sparkle);
    this.cuts.draw(w, this.sparkle);
    this.sand.update(w);
    this.rings.update(w);
    this.halves = this.halves.filter((h) => {
      if (h.update(w)) return true;
      this.field.remove(h.group);
      h.dispose();
      return false;
    });
    this.shards = this.shards.filter((s) => {
      if (s.update(w)) return true;
      this.field.remove(s.group);
      return false;
    });
    for (const s of [this.glow, this.below, this.sparkle]) s.flush();
  }

  /** What is coming: red under a blow no guard holds, a glint on the blade when it is time to block. */
  private signs(w: number) {
    const { foes } = this.duel;
    let first: Fighter | null = null;
    for (const f of foes) {
      const left = lands(f);
      if (f.act !== 'strike' || f.struck || f.blind > 0) this.glinted.delete(f.id);
      else if (isRed(f.move)) {
        if (!first || left < lands(first)) first = f;
      } else if (left < 0.24 && !this.glinted.has(f.id)) {
        this.glinted.add(f.id);
        const edge = this.fists.get(f.id)?.body.edges[0];
        if (edge && gapOf(f, this.duel.you) < 6) {
          const at = edge.base.clone().lerp(edge.tip, 0.72);
          this.cuts.star(at, this.camera.position, 0.85, LIGHT.mine, 0.26);
        }
      }
      if (f.blind <= 0) continue;
      this.dusting += w * 26;
      const head = this.fists.get(f.id)?.body.skull().at ?? this.middle(f);
      for (; this.dusting > 1; this.dusting--) this.sand.hang(head);
    }
    const m = first && MOVES[first.move];
    this.red.show(
      first &&
        m && {
          x: first.to[0],
          z: first.to[1],
          r: Math.max(m.burst, m.reach),
          u: Math.min(1, first.t / m.hit),
        },
      w,
    );
  }

  /** Two blades held against each other: a white point, and sparks thrown toward whoever gives way. */
  private grind(at: THREE.Vector3, push: number, w: number) {
    const [a, b] = [this.duel.you, this.who(this.duel.lock?.foe ?? 0) ?? this.duel.you];
    const dir = vec(b.pos).sub(vec(a.pos)).normalize();
    const side = new THREE.Vector3(-dir.z, 0, dir.x);
    this.shower += w * (150 + 190 * Math.abs(push));
    const n = Math.floor(this.shower);
    this.shower -= n;
    for (const s of [-1, 1]) {
      const way = side
        .clone()
        .multiplyScalar(s * 0.8)
        .addScaledVector(dir, push * 0.8)
        .add(new THREE.Vector3(0, 0.35, 0));
      this.sparks.burst(at, s < 0 ? n >> 1 : n - (n >> 1), 7 + 5 * Math.abs(push), way);
    }
    const beat = 0.5 + 0.5 * Math.sin(this.t * 61) * Math.sin(this.t * 23);
    this.pop(at, 0.95 + 0.4 * beat + 0.4 * Math.abs(push), 0.75);
    this.shake = Math.max(this.shake, 0.05 + 0.06 * Math.abs(push));
  }

  private hung(w: number) {
    for (const [id, l] of this.held) {
      const h = this.duel.hung.find((o) => o.id === id);
      l.t += w;
      const u = (l.mesh.material as THREE.ShaderMaterial).uniforms;
      u.uT.value = this.t;
      if (h) {
        l.mesh.position.set(h.pos[0], l.from.y, h.pos[1]);
        l.mesh.rotation.y = h.yaw - l.yaw;
        const old = h.dir ? 0 : Math.max(0, h.age - 2.4) / 0.8;
        // Hanging it breathes; thrown, it burns.
        u.uK.value = h.dir ? 1.7 : (0.72 + 0.12 * Math.sin(this.t * 5 + id)) * (1 - old);
        if (h.dir) {
          l.mesh.scale.setScalar(Math.min(1.25, l.mesh.scale.x + w * 2));
          const back = new THREE.Vector3(-h.dir[0], 0, -h.dir[1]);
          const at = l.mesh.position.clone();
          const c = h.mine ? LIGHT.mine : LIGHT.theirs;
          this.sparkle.add(at.clone().addScaledVector(back, 2.2), at, 0.5, c, 0.35);
          const floor = new THREE.Vector3(at.x, 0.04, at.z);
          this.sparkle.add(floor.clone().addScaledVector(back, 1.6), floor, 0.7, c, 0.4);
        }
      } else l.fade -= w * 5;
      // Blade on blade, what hangs steps back from the view.
      u.uK.value *= (0.4 + 0.6 * this.wide) * (1 - 0.9 * this.grip);
      if (l.fade < 1) u.uK.value *= Math.max(0, l.fade);
      if (l.fade <= 0) this.drop(id);
    }
  }

  /* ── The camera ───────────────────────────────────────────── */

  private camWant() {
    const { duel: d, view } = this;
    const tall = this.camera.aspect < 1;
    const at = foeOf(d, d.target);
    const you = vec(d.you.pos, 0);
    const to = at ? vec(at.pos, 0).sub(you) : new THREE.Vector3();
    const far = to.length();
    const share = at ? Math.min(0.46, 2.6 / Math.max(1, far)) : 0;
    const focus = you.clone().addScaledVector(to, share);
    // High up it goes along with you, and draws back so the floor stays in sight.
    focus.y = 1.4 + d.you.y * 0.74;
    const back = ((tall ? 7.6 : 5.7) + Math.min(3, far * 0.24) + d.you.y * 0.34) * this.zoom;
    const turn = view + this.orbit;
    const b = ahead(turn).negate();
    const right = new THREE.Vector3(-Math.cos(turn), 0, Math.sin(turn));
    const pos = focus
      .clone()
      .addScaledVector(b, back)
      .addScaledVector(right, tall ? 0.7 : 1.3);
    pos.y = 2.5 + d.you.y * 0.4 + (tall ? 0.6 : 0);
    this.within(pos);
    const l = this.locked;
    if (l && this.grip > 0.001) {
      const u = 1 - Math.exp(-l.t * 0.7);
      // The second part: round to their side, both in profile, and the land wide open behind.
      const f = this.flank * this.flank * (3 - 2 * this.flank);
      const go = (a: number, b: number) => a + (b - a) * f;
      const near = go(LOCK_VIEW.in * u, FLANK_VIEW.in * (1 - Math.exp(-this.aside * 0.5)));
      const side = go(LOCK_VIEW.side, FLANK_VIEW.side);
      const look = ahead(l.yaw + side + (u - 0.5) * LOCK_VIEW.drift);
      const away = (go(LOCK_VIEW.back, FLANK_VIEW.back) - near) * (tall ? 1 : 0.8);
      const eye = go(LOCK_VIEW.eye, FLANK_VIEW.eye);
      const low = l.mid.clone().addScaledVector(look, -away).setY(eye);
      this.within(low);
      const k = this.grip * this.grip * (3 - 2 * this.grip);
      pos.lerp(low, k);
      focus.lerp(l.mid.clone().setY(tall ? go(LOCK_VIEW.look, FLANK_VIEW.look) : 1.7), k);
    }
    return { pos, focus };
  }

  /** Never through the wall of the place, nor behind what stands round its floor. */
  private within(pos: THREE.Vector3) {
    const r = Math.hypot(pos.x, pos.z);
    if (this.place.eye) this.place.eye(pos);
    else if (r > 21.5) {
      pos.x *= 21.5 / r;
      pos.z *= 21.5 / r;
    }
    const { rim } = this.place;
    if (rim) {
      const over = Math.max(0, Math.min(1, (Math.hypot(pos.x, pos.z) - rim.r + 2) / 2));
      pos.y += Math.max(0, rim.top + 1.9 - pos.y) * over;
    }
  }

  /** Follows the two of them round while their blades are locked. */
  private hold(dt: number) {
    const d = this.duel;
    const foe = d.lock && foeOf(d, d.lock.foe);
    if (d.lock && foe) {
      const [a, b] = [vec(d.you.pos), vec(foe.pos)];
      const t = (this.grip < 0.02 ? 0 : (this.locked?.t ?? 0)) + dt;
      // Always from behind you, a little ahead of the turn, so the land comes into sight as they go.
      const now = Math.atan2(b.x - a.x, b.z - a.z);
      const lead = d.lock.face === null ? 0 : wrap(d.lock.face - now);
      const want = now + Math.max(-0.35, Math.min(0.35, lead));
      const was = t > dt ? (this.locked?.yaw ?? want) : now;
      const yaw = was + wrap(want - was) * (1 - Math.exp(-9 * dt));
      this.locked = { mid: a.add(b).multiplyScalar(0.5), yaw, t };
    }
    // It goes over at once, and stays a moment after to see who flew.
    this.grip += ((d.lock ? 1 : 0) - this.grip) * (1 - Math.exp(-(d.lock ? 6 : 1.9) * dt));
    const aside = d.lock ? d.lock.side : this.flank > 0.5 && this.grip > 0.05;
    this.flank += ((aside ? 1 : 0) - this.flank) * (1 - Math.exp(-(aside ? 2.6 : 9) * dt));
    this.aside = aside ? this.aside + dt : 0;
    const { grip } = this;
    this.renderer.toneMappingExposure = this.daylight * (1 - 0.2 * grip);
  }

  /** Looks at a spot in the arena's metres. */
  private aim(at: THREE.Vector3) {
    this.camera.lookAt(at.clone().applyMatrix4(this.field.matrixWorld));
    this.camera.updateMatrixWorld(true);
  }

  private snapCamera() {
    // The place stands where you are first: it may lie high up a mountain.
    this.place.follow?.(this.duel, 0);
    const { pos, focus } = this.camWant();
    this.camAt.copy(pos);
    this.look.copy(focus);
    this.camera.position.copy(pos);
    this.aim(focus);
  }

  private moveCamera(dt: number) {
    const d = this.duel;
    const at = foeOf(d, d.target);
    if (at) {
      const want = Math.atan2(at.pos[0] - d.you.pos[0], at.pos[1] - d.you.pos[1]);
      const g = Math.hypot(at.pos[0] - d.you.pos[0], at.pos[1] - d.you.pos[1]);
      // Close by, the line between you swings about: the camera follows it more calmly.
      const rate = d.lock ? 6 : d.you.act === 'air' ? 1.6 : 1.4 + Math.min(2.6, g * 0.5);
      this.view = wrap(this.view + wrap(want - this.view) * (1 - Math.exp(-rate * dt)));
    }
    // Nobody left here: it looks the way on, so walking is only pushing forward.
    else if (d.quest && d.stage + 1 < stagesOf(d).length && d.over === 'none') {
      const want = d.quest.way(d.you.pos, d.stage + 1);
      this.view = wrap(this.view + wrap(want - this.view) * (1 - Math.exp(-2.6 * dt)));
    }
    // Round to the side for the moments worth seeing whole.
    const ending = d.you.act === 'strike' && isFinish(d.you.move);
    const last = d.over === 'won' || (d.slow > 0 && d.foes.length === 0 && !d.quest);
    this.hold(dt);
    // A place with a view of its own for the end shows that instead.
    // And a combo's great move, from where it begins until its light is gone.
    const combo = d.combo !== null || this.showing > 0;
    this.showing = Math.max(0, this.showing - dt);
    const show = ending || combo || (last && !this.place.shot);
    // A lance is seen from a little aside: from right behind you, you would hide it.
    const aslant = at && isLancer(at.kind) && !d.lock ? ASLANT : 0;
    this.orbit += ((show ? 0.95 : aslant) - this.orbit) * (1 - Math.exp(-(show ? 4.2 : 2.6) * dt));
    const zoom = ending ? 0.86 : last ? 0.8 : combo ? 1.08 : 1;
    this.zoom += (zoom - this.zoom) * (1 - Math.exp(-3.5 * dt));
    const { pos, focus } = this.camWant();
    if (this.jumped) {
      this.camAt.copy(pos);
      this.look.copy(focus);
      this.jumped = false;
    }
    this.camAt.lerp(pos, 1 - Math.exp(-7 * dt));
    this.look.lerp(focus, 1 - Math.exp(-10 * dt));
    this.kick = near(this.kick, 4.5, dt);
    this.shake = near(this.shake, 8, dt);
    const base = this.camera.aspect < 1 ? 62 : 50;
    const lens = LOCK_VIEW.fov + (FLANK_VIEW.fov - LOCK_VIEW.fov) * this.flank;
    this.camera.fov = base + (lens - base) * this.grip + this.kick * 9;
    const shot = this.place.shot?.(d, dt, this.gaze, this.camera.aspect < 1);
    if (shot) this.camera.fov += (shot.fov - this.camera.fov) * shot.k;
    this.camera.updateProjectionMatrix();
    this.camera.position.copy(this.camAt);
    if (shot) this.camera.position.lerp(shot.pos, shot.k);
    const s = this.shake * 0.22;
    this.camera.position.x += Math.sin(this.last * 0.071 + this.t * 61) * s;
    this.camera.position.y += Math.sin(this.last * 0.083 + this.t * 73) * s;
    this.aim(shot ? this.look.clone().lerp(shot.look, shot.k) : this.look);
  }

  /* ── Telling the panel ────────────────────────────────────── */

  status(): DuelStatus {
    const d = this.duel;
    const rival = d.foes.find(isBoss);
    const at = foeOf(d, d.target);
    const whole = at ? BODIES[at.kind].poise : 0;
    return {
      balance: Math.max(0, d.you.poise / BODIES.you.poise),
      theirs: at && whole > 0 ? (at.act === 'open' ? 0 : Math.max(0, at.poise / whole)) : null,
      sand: d.sand,
      life: d.you.life / BODIES.you.life,
      charge: d.charge,
      power: d.power.name,
      stage: Math.max(0, Math.min(stagesOf(d).length - 1, d.stage)),
      rival: rival ? rival.life / BODIES[rival.kind].life : null,
      boss: rival ? (rival.kind as FoeKind) : null,
      prompt: promptOf(d),
      special: d.special !== null && d.you.act !== 'down',
      lock: d.lock?.push ?? 0,
      hung: d.hung.filter((h) => h.mine && !h.dir).length,
      over: d.over,
    };
  }

  private tell(now: boolean) {
    const p = promptOf(this.duel);
    const f = p && foeOf(this.duel, p.foe);
    if (f) {
      const at = this.middle(f);
      at.y += 1.3;
      at.applyMatrix4(this.field.matrixWorld).project(this.camera);
      this.onPrompt({ x: at.x * 0.5 + 0.5, y: 0.5 - at.y * 0.5 });
    } else this.onPrompt(null);
    const faced = foeOf(this.duel, this.duel.target);
    if (faced && this.duel.over === 'none') {
      const at = this.middle(faced);
      at.y += 0.95;
      at.applyMatrix4(this.field.matrixWorld).project(this.camera);
      this.onFoe(at.z < 1 ? { x: at.x * 0.5 + 0.5, y: 0.5 - at.y * 0.5 } : null);
    } else this.onFoe(null);
    this.told -= 1;
    if (!now && this.told > 0) return;
    this.told = 4;
    this.onStatus(this.status());
  }

  dispose() {
    dropPictures(this.renderer, this.scene);
    cancelAnimationFrame(this.raf);
    for (const h of this.halves) h.dispose();
    for (const f of this.fists.values()) f.body.dispose();
    for (const b of this.bench) b.dispose();
    for (const m of this.bitten.values()) m.dispose();
    for (const v of [...this.beasts.values(), ...this.spare]) v.dispose();
    this.scene.traverse((o) => {
      if (o instanceof THREE.Mesh || o instanceof THREE.Sprite || o instanceof THREE.Points) {
        o.geometry.dispose();
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of mats) m.dispose();
      }
    });
    this.place.dispose?.();
    this.env?.dispose();
    letGo(this.renderer);
  }
}
