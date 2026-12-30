/**
 * The Red Lamp Station, drawn (docs/specs/drive-story.md): the old road, the postman on it, the
 * Scavengers who hold you, the climb, and the first motorbike. The rules are lib/art/red-lamp.ts, the
 * talk lib/art/toll-talk.ts and the camera lib/art/lamp-film.ts; under it is the ride's own desert.
 */

import * as THREE from 'three';
import { Sand } from '@/components/blade/sand';
import { rebelRobot } from '@/components/mothership/rebel-robot';
import { buildRebel, type RebelView } from '@/components/mothership/rebels';
import { yourBody } from '@/components/mothership/your-robot';
import type { BikeView } from '@/components/ride/bike-kit';
import { PARKED } from '@/components/ride/bike-kit';
import { buildHoverBike } from '@/components/ride/hover-bike';
import { buildRaiderMan, dressed, layDown, type RaiderView } from '@/components/ride/raider-men';
import { RideScene } from '@/components/ride/scene';
import type { RideWorld } from '@/components/ride/world';
import { BIKER_LOOK } from '@/components/riders/buzzard';
import type { RaiderGesture } from '@/components/scavengers/raid';
import { type LoneView, loneBuildings } from '@/components/space/lone-buildings';
import { AIR } from '@/components/space/mars-air';
import { MARS_SUNLIGHT } from '@/components/space/mars-props';
import { later } from '@/components/space/slices';
import { mouthOf } from '@/components/talk/framing';
import { type BodyPose, between, pose } from '@/lib/art/body-pose';
import { type Cast, lampShot, orbitShot, talkShot } from '@/lib/art/lamp-film';
import {
  HELD,
  HELPS,
  KICK,
  kickPose,
  LOOKS_BACK,
  lookYaw,
  PULSE,
  pulsePose,
} from '@/lib/art/lamp-poses';
import { holdIn } from '@/lib/art/lizard-land';
import { ambush, type Foe, LIFE, STILL, stepsOut, type Vec2 } from '@/lib/art/lizard-ride';
import type { MainCharacter } from '@/lib/art/main-character';
import { floor as knockDown, type RaiderKind } from '@/lib/art/raiders';
import {
  againLamp,
  BIKE_AT,
  beginLamp,
  byStation,
  CHIEF_AT,
  decide,
  endLampFilm,
  HIDES,
  holdAtStation,
  holdOnRoof,
  LAMP_DUSK,
  LAMP_FILM_LINES,
  LAMP_STEP_LINES,
  type LampEvent,
  type LampFilm,
  type LampRun,
  type LampStep,
  lampGoal,
  lampStart,
  newLamp,
  onRoad,
  POSTMAN_AT,
  type Prompt,
  press,
  promptOf,
  type Raider,
  ROAD_YAW,
  roofFloor,
  STATION,
  STATION_YAW,
  stepLamp,
  TIED_AT,
  type TollFight,
} from '@/lib/art/red-lamp';
import { dropRoll } from '@/lib/art/roll';
import { newScorpion } from '@/lib/art/scorpion';
import type { Vec3 } from '@/lib/art/space-crabs';
import { type Line, lineAt, readFor } from '@/lib/art/story';
import type { Shot } from '@/lib/art/story-film';
import type { Mouth } from '@/lib/art/talk';
import {
  answerToll,
  type Beat,
  beatOf,
  type Effect,
  FATE_ASKS,
  FATES,
  type Fate,
  partAt,
  SPEAKERS,
  type Speaker,
  skipBeat,
} from '@/lib/art/toll-talk';
import { Marker } from './marker';
import { buildPostman, type PostMood } from './postman';
import { roadside, Sheet, Switches, stationKey } from './red-lamp-road';

export interface LampStatus {
  step: LampStep;
  film: LampFilm | null;
  line: { text: string; who?: string } | null;
  /** The talk on the road: who says what now, and what you can say to it. */
  talk: {
    id: string;
    who: Speaker;
    says?: string;
    choices?: readonly { id: string; text: string; cut?: true }[];
  } | null;
  prompt: Prompt | null;
  /** It all goes slow, and nothing but that button moves you. */
  held: boolean;
  /** The postman waits for what you do with him. */
  asks: boolean;
  goal: { name: string; far: number; side: number } | null;
  life: number;
  gun: string;
  lost: boolean;
  /** The strong one before you, and what is left of him (0 to 1). */
  foe: { name: string; life: number } | null;
}

/** The five of the toll road: what they are, which body, where they stand while he talks and where the
 * fight finds them (along the road, left of its middle). */
type Who = 'treads' | 'bat' | 'wrench' | 'magpie' | 'gunner';
type Along = [ahead: number, left: number];
const KNEEL: Along = [449.65, 0.6];
const GANG: Record<Who, { kind: RaiderKind; look: number; stands: Along; fights: Along }> = {
  treads: { kind: 'treads', look: 0, stands: [452.15, -0.45], fights: [454.4, -1.1] },
  bat: { kind: 'scavenger', look: 0, stands: [449.2, 1.6], fights: [448.3, 3.7] },
  wrench: { kind: 'scavenger', look: 1, stands: [449.1, -0.4], fights: [448.1, -2.5] },
  magpie: { kind: 'scavenger', look: 3, stands: [453.6, 2.9], fights: [455.2, 3.6] },
  gunner: { kind: 'gunner', look: 0, stands: [456.5, 4.8], fights: [456.5, 4.8] },
};
const TOGETHER = Object.keys(GANG) as Who[];
/** Behind your back, before you know. */
const BEHIND: Record<Who, Along> = {
  treads: [447.05, 0.75],
  bat: [447.2, 3.1],
  wrench: [446.1, -1.2],
  magpie: [445, 2.3],
  gunner: [444, 3.9],
};
/** Where he sits after it, his back in the sand by the space truck, and you before him. */
const SPENT: { him: Along; you: Along } = { him: [465.4, 9.4], you: [465.2, 6.9] };
/** Out of the hall, from behind it, and from the scrap by the road. */
const YARD_FROM = [byStation(9.6, 11.6), byStation(-17, 15), byStation(21, 13), byStation(-8, 44)];
const NAMES: Partial<Record<Foe['kind'], string>> = {
  scorpion: 'The road',
  treads: 'Treads',
  warlord: 'The chief of the Scavengers',
};
/** The scorpion of the road is a strong one. */
const STINGER = 3;
/** How far the kick carries you toward him (m), and how slowly everybody else moves meanwhile. */
const LUNGE = 1.35;
const SLOW = { prompt: 0.1, film: 0.42 };
/** You on your feet, and on your knees: how high your eyes are (m). */
const EYES = { up: 2.12, down: 1.5 };
const RIDE = { from: 590, pace: 15 };
const TIED = pose({
  chest: [0.12, 0, 0],
  head: [0.1, 0, 0],
  arms: [
    [0.55, 0.1, -0.6],
    [0.55, -0.1, -0.6],
  ],
});
/** The gunslinger: his arms a little out from him, his hand near the gun. */
const WARY = pose({
  legs: [
    [-0.12, 0.13, 0.16],
    [0.06, -0.13, 0.12],
  ],
  arms: [
    [0.05, 0.3, -0.5],
    [0.05, -0.34, -0.62],
  ],
});

const ease = (k: number) => {
  const u = Math.max(0, Math.min(1, k));
  return u * u * (3 - 2 * u);
};
const way = (a: Vec2, b: Vec2) => Math.atan2(b[0] - a[0], b[1] - a[1]);
const mix = (a: Vec2, b: Vec2, k: number): Vec2 => [
  a[0] + (b[0] - a[0]) * k,
  a[1] + (b[1] - a[1]) * k,
];

export class LampScene extends RideScene {
  onStory: (s: LampStatus) => void = () => {};
  onTale: (e: LampEvent) => void = () => {};
  readonly tale: LampRun;
  readonly station: LoneView;
  readonly postman;
  /** You stand on the roof: the floor is up there. */
  private up = false;
  private base: number;
  /** Those of the toll road who are ours to move; in a fight they are the ride's. */
  private own = new Map<Who, RaiderView>();
  private chief: RaiderView;
  private shown = false;
  private saying: string | null = null;
  private says = 0;
  /** What your body does now, eased from one thing to the next. */
  private bent: BodyPose | null = null;
  private turned = 0;
  private clock = 0;
  private seenAt = -1;
  private sand: Sand;
  private gun: { it: THREE.Object3D; v: THREE.Vector3 } | null = null;
  private key = stationKey();
  private marker = new Marker();
  private switches: Switches;
  private mail: Vec2 = [...POSTMAN_AT];
  private mood: PostMood = 'calls';
  private biker: RebelView;
  private rope: THREE.Group;
  private sheet = new Sheet();
  private bikes: BikeView[] = [];
  private paint = new THREE.PointLight('#ffd9a6', 6, 6, 1.2);
  private late: number;
  private middleAt: Vec2 | null = null;
  private seen: string | null = null;
  private told = -1;
  /** What came of the postman, said once. */
  private after: Line | null = null;
  gone = false;
  readonly ready: Promise<void>;

  constructor(
    canvas: HTMLCanvasElement,
    opts: {
      step?: LampStep;
      fate?: Fate | null;
      autoplay?: boolean;
      rand?: () => number;
      who?: MainCharacter;
      world?: RideWorld;
    } = {},
  ) {
    const step = opts.step ?? 'signs';
    super(canvas, {
      autoplay: false,
      rand: opts.rand,
      who: opts.who,
      alone: lampStart(step),
      world: opts.world,
    });
    const { env } = this;
    const fine = !this.phone;
    const sandy = this.world.land.floor;
    this.base = sandy(...STATION);
    this.world.land.floor = (x, z) => this.deck(x, z) ?? sandy(x, z);
    const eggs = this.world.group.getObjectByName('eggs');
    if (eggs) eggs.visible = false;
    // The fallen ring would stand behind the station all the way, like a second and taller tower.
    this.world.group.traverse((o) => {
      if (o.userData.fallenRing) o.visible = false;
    });
    // Dust and nothing else along the old road: no orange moss up to its edge.
    this.world.ground.tread(...onRoad(290, 0), 340);
    const old = this.land;
    this.land = {
      floor: old.floor,
      hold: (p, r, y) => {
        if (this.up) return holdOnRoof(p, r);
        const mail = { x: this.mail[0], z: this.mail[1], r: 0.8 };
        return holdIn([mail], holdAtStation(old.hold(p, r, y), r), r, y);
      },
    };
    this.station = loneBuildings(this.base, ['station'], { road: [-556, 224], quarter: 2 });
    const house = this.station.group.getObjectByName('lone-station');
    house?.position.set(STATION[0], this.base, STATION[1]);
    if (house) house.rotation.y = STATION_YAW;
    this.drape(sandy);
    this.switches = new Switches(sandy);
    this.postman = buildPostman(env, fine);
    dressed(this.postman.group);
    this.sand = new Sand(this.phone ? 160 : 320, 0.95);
    const low = new THREE.Group();
    low.position.y = this.base;
    low.add(this.sand.points);

    for (const who of TOGETHER)
      later(() => {
        const { kind, look } = GANG[who];
        const v = buildRaiderMan(kind, env, look, fine);
        v.group.name = who;
        this.own.set(who, v);
        this.scene.add(v.group);
      });
    this.chief = buildRaiderMan('warlord', env, 0, fine);
    this.shelve(this.chief);
    this.biker = buildRebel('robot-plain', env, BIKER_LOOK, fine);
    dressed(this.biker.group);
    this.rope = ropes();
    this.biker.group.add(this.rope);
    for (const id of ['vintage', 'bobber'] as const) {
      const v = buildHoverBike(env, fine, id);
      const rider =
        id === 'vintage' ? yourBody(env, fine) : rebelRobot('plain', env, BIKER_LOOK, fine);
      v.seat(rider);
      v.group.userData.rider = rider.root;
      dressed(v.group);
      this.bikes.push(v);
    }
    this.sheet.mesh.position.set(BIKE_AT[0], this.base, BIKE_AT[1]);
    this.sheet.mesh.rotation.y = STATION_YAW + 0.5;
    this.scene.add(
      this.station.group,
      roadside(sandy),
      this.switches.group,
      this.postman.group,
      low,
      this.biker.group,
      this.sheet.mesh,
      ...this.bikes.map((b) => b.group),
      this.key,
      this.marker.group,
      this.paint,
    );
    this.tale = newLamp(step, opts.fate ?? null);
    this.late = LAMP_DUSK[step];
    this.enter(beginLamp(this.tale, step), lampStart(step));
    this.ready = opts.autoplay === false ? Promise.resolve() : this.open();
  }

  /** The road comes up out of a hollow, and goes down into another: it lies on the sand. */
  private drape(floor: (x: number, z: number) => number) {
    const road = this.station.group.getObjectByName('road');
    if (!(road instanceof THREE.Mesh)) return;
    road.updateWorldMatrix(true, false);
    const p = road.geometry.attributes.position;
    const at = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      road.localToWorld(at.fromBufferAttribute(p, i));
      p.setY(i, p.getY(i) + floor(at.x, at.z) - this.base);
    }
    p.needsUpdate = true;
    road.geometry.computeBoundingSphere();
  }

  /** Every shader is made before the first picture. */
  async open() {
    this.renderer.debug.checkShaderErrors = process.env.NODE_ENV !== 'production';
    // What only a later part shows is made ready with the rest.
    const hidden: THREE.Object3D[] = [];
    this.scene.traverse((o) => {
      if (!o.visible) hidden.push(o);
    });
    for (const o of hidden) o.visible = true;
    const made = this.renderer.compileAsync(this.scene, this.camera);
    for (const o of hidden) o.visible = false;
    await made;
    if (!this.gone) this.start();
  }

  /* ── What you press ───────────────────────────────────────── */

  /** The step again, where you fell; the talk you have had is not said twice. */
  retry() {
    const { step, talked } = this.tale;
    const start = lampStart(step);
    const r = this.ride;
    const at =
      step === 'mast' ? start.at : step === 'toll' && talked ? onRoad(...KNEEL) : r.you.pos;
    this.enter(againLamp(this.tale), { at, yaw: start.yaw });
  }

  /** Skip: the film that runs. */
  skip() {
    this.tell(endLampFilm(this.tale));
  }

  /** A tap: the next line of the talk. */
  next() {
    if (this.tale.talk && this.says > 0.25) skipBeat(this.tale.talk);
  }

  answer(id: string) {
    if (this.tale.talk) answerToll(this.tale.talk, id);
  }

  press() {
    this.tell(press(this.tale));
  }

  decide(fate: Fate) {
    if (!this.tale.asks) return;
    const f = FATES.find((x) => x.id === fate);
    this.after = f ? { at: 0.4, text: f.after, who: SPEAKERS[f.who] } : null;
    this.tell(decide(this.tale, fate));
  }

  /** Guns only; and with none left to change to, none. */
  swapGun() {
    if (this.tale.effects.includes('gun-gone') && this.tale.step === 'toll') return this.ride.gun;
    const gun = super.swapGun();
    return gun === 'saber' ? super.swapGun() : gun;
  }

  override roll(): boolean {
    return !this.frozen && super.roll();
  }

  /** Nothing you press moves you now. */
  private get frozen(): boolean {
    const d = this.tale;
    return !!(d.film || d.lost || d.talk || d.prompt || d.asks || d.done);
  }

  /* ── The rules' events ────────────────────────────────────── */

  private enter(events: LampEvent[], { at, yaw }: { at: Vec2; yaw: number }) {
    this.ride.crabs = [];
    this.ride.bolts = [];
    this.up = this.tale.step === 'mast' || this.tale.step === 'bike';
    this.place(at, yaw);
    this.world.ground.around(...at, true);
    this.tell(events);
    this.snapCamera();
  }

  private place(at: Vec2, yaw: number) {
    const { you } = this.ride;
    you.pos = this.land.hold(at, 0.6);
    you.y = this.land.floor(...you.pos);
    you.yaw = yaw;
    you.speed = 0;
  }

  private tell(events: LampEvent[]) {
    for (const e of events) {
      if (e.type === 'step') this.stepped(e.step);
      if (e.type === 'rush') this.send(e.foes, e.fight);
      if (e.type === 'film') this.filmed(e.film);
      if (e.type === 'over') this.over(e.film);
      if (e.type === 'talk') this.kneel();
      if (e.type === 'prompt' && e.prompt === 'pulse') this.turned = 0;
      if (e.type === 'lit') this.station.lamp()?.set(e.n, false);
      if (e.type === 'fate')
        this.mood = e.fate === 'finished' ? 'off' : e.fate === 'saved' ? 'rolls' : 'small';
      this.onTale(e);
    }
  }

  private stepped(step: LampStep) {
    const r = this.ride;
    r.life = LIFE;
    r.over = false;
    this.armed = true;
    this.bent = null;
    this.up = step === 'mast' || step === 'bike';
    const { fate } = this.tale;
    if (step === 'signs' || step === 'stinger' || step === 'toll') this.mood = 'calls';
    else if (fate) this.mood = fate === 'finished' ? 'off' : fate === 'saved' ? 'rolls' : 'small';
    else this.mood = 'small';
    // Whoever did not fight you on the road may be in the yard.
    if (step === 'yard') this.yield(TOGETHER);
    if (step === 'mast' || step === 'bike') {
      const { at, yaw } = lampStart(step);
      this.place(at, yaw);
      r.crabs = [];
    }
    const whole = step === 'mast' || step === 'bike';
    this.station.lamp()?.set(whole ? 3 : 0, whole);
  }

  private filmed(film: LampFilm) {
    const r = this.ride;
    r.you.speed = 0;
    r.target = null;
    this.clock = 0;
    this.seenAt = -1;
    if (film === 'look') this.place(onRoad(420, 0.4), ROAD_YAW);
    if (film === 'key') {
      const { him, you } = SPENT;
      this.reclaim('treads');
      this.place(onRoad(...you), way(onRoad(...you), onRoad(...him)));
    }
    if (film === 'roof') this.place(lampStart('mast').at, lampStart('mast').yaw);
    if (film === 'free') {
      const at = holdOnRoof(mix(TIED_AT, CHIEF_AT, 0.36), 0.4);
      this.place(at, way(at, TIED_AT));
    }
  }

  private over(film: LampFilm) {
    if (film === 'kick') {
      const { you } = this.ride;
      const him = onRoad(...GANG.treads.stands);
      const a = way(onRoad(...KNEEL), him);
      this.place([you.pos[0] + Math.sin(a) * LUNGE, you.pos[1] + Math.cos(a) * LUNGE], a);
      this.bent = null;
      this.armed = true;
    }
    if (film === 'key') this.place(onRoad(...KNEEL), way(onRoad(...KNEEL), POSTMAN_AT));
    if (film === 'look') this.bent = null;
  }

  /** Down by the postman, your back to the road. */
  private kneel() {
    this.place(onRoad(...KNEEL), way(onRoad(...KNEEL), POSTMAN_AT));
    this.saying = null;
    this.armed = false;
    this.clock = 0;
  }

  /** What comes at you, each from its own place. */
  private send(foes: Raider[], fight?: TollFight) {
    const r = this.ride;
    const { you } = r;
    if (foes[0] === 'scorpion') {
      const c = ambush(r, this.land, 'scorpion', [
        you.pos[0] + Math.sin(ROAD_YAW) * 19,
        you.pos[1] + Math.cos(ROAD_YAW) * 19,
      ]);
      c.hp *= STINGER;
      c.full = c.hp;
      c.scorpion = newScorpion(c.hp);
      return;
    }
    if (fight) {
      this.fight(foes, fight);
      return;
    }
    foes.forEach((kind, i) => {
      if (kind === 'scorpion') return;
      const c = stepsOut(r, this.land, kind, kind === 'warlord' ? CHIEF_AT : YARD_FROM[i % 4]);
      c.yaw = way(c.pos, you.pos);
      if (c.raider) c.raider.wait = 0.6 + i * 1.1;
    });
  }

  private fight(foes: Raider[], { down, hurt, slow, single, seen }: TollFight) {
    const r = this.ride;
    const men = (['bat', 'wrench', 'magpie'] as const).slice(
      0,
      foes.filter((k) => k === 'scavenger').length,
    );
    const all: Who[] = ['treads', ...men, 'gunner'];
    this.yield(all);
    all.forEach((who, i) => {
      const { kind, fights } = GANG[who];
      const at = who === 'gunner' && !seen ? HIDES[0] : fights;
      const c = stepsOut(r, this.land, kind, onRoad(...at));
      c.yaw = way(c.pos, r.you.pos);
      if (i < down) knockDown(c);
      if (who === 'treads') c.hp *= 1 - hurt;
      if (c.raider) c.raider.wait = slow + (single ? i * 7 : i * 0.9);
    });
  }

  /** They are the ride's now, and fight. */
  private yield(who: readonly Who[]) {
    for (const id of who) {
      const v = this.own.get(id);
      if (!v) continue;
      const on = v.group.visible;
      this.own.delete(id);
      this.shelve(v);
      // It is taken again in the next frame: until then he stays where he is.
      v.group.visible = on && !!this.tale.step && this.tale.step === 'toll';
    }
    this.shown = false;
  }

  /** One of them back from the fight. */
  private reclaim(who: Who) {
    const i = this.spare.findIndex((v) => v.kind === GANG[who].kind);
    if (this.own.has(who) || i < 0) return;
    this.own.set(who, this.spare.splice(i, 1)[0] as RaiderView);
  }

  /* ── A frame ──────────────────────────────────────────────── */

  protected deck(x: number, z: number): number | null {
    return this.up ? this.base + roofFloor([x, z]) : null;
  }

  /** In a film, and while he talks, nothing comes at you. */
  protected flow(dt: number): number {
    return this.tale && this.frozen ? 0 : dt;
  }

  step(dt: number) {
    // What you still hold down when the film is over moves you again.
    const pad = this.pad;
    if (this.frozen) {
      this.pad = { ...STILL };
      dropRoll(this.ride.you);
    }
    super.step(dt);
    this.pad = pad;
    const d = this.tale;
    const r = this.ride;
    const foes = r.crabs.filter((c) => c.state !== 'pop').length;
    this.tell(stepLamp(d, { you: r.you.pos, foes, down: r.life <= 0 }, dt));
    this.follows(dt);
    this.stage(dt);
    this.road(dt);
    this.house(dt);
    this.marker.show(lampGoal(d)?.at ?? null, this.world.land.floor);
    this.marker.update(this.camera);
    if (this.t - this.told > 0.1 || this.t < this.told) {
      this.told = this.t;
      this.onStory(this.now());
    }
  }

  /** A new line of the talk. */
  private follows(dt: number) {
    this.says += dt;
    const beat = this.tale.talk?.beat ?? null;
    if (beat === this.saying) return;
    this.saying = beat;
    this.says = 0;
    this.told = -1;
    if (beat === 'gun') this.shown = true;
    if (beat === 'sorry') this.mood = 'sorry';
    if (beat === 'grab') this.ride.you.yaw = way(onRoad(...KNEEL), onRoad(...GANG.treads.stands));
  }

  private get spoken(): Beat | null {
    return this.saying ? beatOf(this.saying) : null;
  }
  /** They have you. */
  private get held(): boolean {
    const d = this.tale;
    return !!(d.talk?.held || d.prompt || d.film?.id === 'pulse' || d.film?.id === 'kick');
  }

  /** The Scavengers while they are not fighting: where each stands, and what he does. */
  private stage(dt: number) {
    const d = this.tale;
    const film = d.film;
    const slow = d.prompt
      ? SLOW.prompt
      : film?.id === 'pulse' || film?.id === 'kick'
        ? SLOW.film
        : 1;
    this.clock += dt * slow;
    const at = film?.t ?? 0;
    const has = (e: Effect) => (d.talk?.effects ?? d.effects).includes(e);
    const crossed = (t: number) => this.seenAt < t && at >= t;
    const kicks = film?.id === 'kick';
    const blind = kicks || (film?.id === 'pulse' && at >= PULSE.blind) || d.prompt?.id === 'kick';
    for (const [who, v] of this.own) {
      const { stands, fights } = GANG[who];
      let on = this.shown && d.step === 'toll' && (this.held || !!d.talk);
      if (who === 'gunner') on &&= has('gunner-seen') && this.held;
      if (who === 'magpie' && has('magpie-gone') && this.saying !== 'coin') on = false;
      if (film?.id === 'key') on = who === 'treads';
      v.group.visible = on;
      if (!on) continue;
      if (film?.id === 'key') {
        const pos = onRoad(...SPENT.him);
        v.group.position.set(pos[0], 0, pos[1]);
        layDown(v.group, 0.56, this.base, STATION_YAW);
        v.body.update(this.clock * 0.7, 0, { gesture: { kind: 'spent', t: this.clock } });
        continue;
      }
      let pos = onRoad(...(this.held ? stands : BEHIND[who]));
      const eyes = this.ride.you.pos;
      let yaw = way(pos, who === 'magpie' && this.held ? onRoad(...KNEEL) : eyes);
      let down = 0;
      let high = 0;
      let kind: RaiderGesture | null =
        this.held && (who === 'bat' || who === 'wrench') ? 'grab' : null;
      let t = this.clock;
      const line = this.spoken;
      if (line?.who === who || (who === 'treads' && line?.who !== 'magpie')) {
        kind = who === 'treads' && line?.who !== 'treads' ? 'aim-at-head' : (line?.gesture ?? null);
        t = this.says;
      }
      if (who === 'treads' && (d.prompt?.id === 'pulse' || (film?.id === 'pulse' && !blind)))
        kind = 'aim-at-head';
      if (this.saying === 'three' && who === 'treads') {
        // He walks to and fro before you while he counts.
        const k = Math.sin(this.says * 0.55) * 0.75;
        pos = onRoad(stands[0] + 0.1, stands[1] + k);
        yaw = way(pos, eyes) + 0.35 * Math.cos(this.says * 0.55);
      }
      if (blind && who !== 'magpie' && who !== 'gunner') {
        kind = 'blinded';
        if (film?.id === 'pulse') {
          const back = 0.35 * ease((at - PULSE.blind) / 0.8);
          pos = mix(pos, onRoad(...fights), who === 'treads' ? back * 0.3 : back);
        } else pos = mix(pos, onRoad(...fights), who === 'treads' ? 0.105 : 0.35);
        const hit = who === 'treads' ? KICK.hit : KICK.land - 0.35 + (who === 'wrench' ? 0.25 : 0);
        if (kicks && at >= hit) {
          const u = Math.min(1, (at - hit) / 1.05);
          pos = mix(pos, onRoad(...fights), 1 - (1 - u) ** 2);
          high = 0.75 * Math.sin(Math.min(1, u * 1.1) * Math.PI);
          down = ease(u * 1.25);
        }
      }
      v.group.position.set(pos[0], 0, pos[1]);
      layDown(v.group, down, this.base + high, yaw);
      v.body.update(this.clock, 0, { gesture: kind && { kind, t } });
      if (blind && slow < 1 && this.ride.rand() < dt * 9) this.sand.hang(this.low(v.body.head()));
    }
    if (film?.id === 'pulse') this.throws(crossed);
    if (kicks && crossed(KICK.hit)) this.lands();
    this.seenAt = film ? at : -1;
    this.drops(dt * slow);
    this.sand.fit(this.height);
    this.sand.update(dt * (slow < 1 ? 0.5 : 1));
  }

  private low(p: THREE.Vector3) {
    return p.clone().setY(p.y - this.base);
  }

  /** The sand leaves your hand, and is in their eyes. */
  private throws(crossed: (t: number) => boolean) {
    const { you } = this.ride;
    const ahead = new THREE.Vector3(Math.sin(you.yaw), 0, Math.cos(you.yaw));
    const at = new THREE.Vector3(you.pos[0], 0, you.pos[1]);
    if (crossed(PULSE.throw)) {
      const hand = at.clone().addScaledVector(ahead, 0.85).setY(1.35);
      this.sand.handful(hand, ahead, this.phone ? 70 : 130);
      this.sand.pulse(at, this.phone ? 40 : 90);
      this.shake = 0.5;
    }
  }

  /** The heel lands: he goes down, and his gun goes somewhere else. */
  private lands() {
    this.shake = 1.1;
    const v = this.own.get('treads');
    const gun = v?.body.loose(this.scene);
    const at = v?.body.head();
    if (at)
      this.sand.handful(
        this.low(at),
        new THREE.Vector3(Math.sin(ROAD_YAW), 0, Math.cos(ROAD_YAW)),
        24,
      );
    if (gun)
      this.gun = {
        it: gun,
        v: new THREE.Vector3(Math.cos(ROAD_YAW) * -3.2, 5.4, Math.sin(ROAD_YAW) * 3.2),
      };
  }

  private drops(dt: number) {
    if (!this.gun) return;
    const { it, v } = this.gun;
    if (it.position.y <= this.base + 0.07 && v.y < 0) {
      it.position.y = this.base + 0.07;
      it.rotation.set(0, it.rotation.y, Math.PI / 2);
      this.gun = null;
      return;
    }
    v.y -= 9 * dt;
    it.position.addScaledVector(v, dt);
    it.rotation.x += dt * 9;
    it.rotation.z += dt * 4;
  }

  /** The postman, and the key. */
  private road(dt: number) {
    const d = this.tale;
    let speed = 0;
    if (this.mood === 'rolls') {
      // He goes ahead to the pumps, and waits by the road while there is shooting.
      const to = d.step === 'yard' ? onRoad(506, 1) : byStation(-4.2, 34);
      const far = Math.hypot(to[0] - this.mail[0], to[1] - this.mail[1]);
      if (far > 0.3) {
        speed = 5;
        this.mail = mix(this.mail, to, Math.min(1, (speed * dt) / far));
        this.postman.group.rotation.y = way(this.mail, to);
      }
    }
    const { group } = this.postman;
    group.visible = !this.up && d.film?.id !== 'ride';
    group.position.set(this.mail[0], this.base, this.mail[1]);
    if (this.mood !== 'rolls') group.rotation.y = ROAD_YAW + Math.PI + 1.5;
    const mood = d.asks ? 'asks' : d.step === 'toll' && !d.talk && d.talked ? 'small' : this.mood;
    this.postman.update(this.t, mood, dt, speed);
    this.key.visible = d.film?.id === 'key';
    const him = this.key.visible && this.own.get('treads');
    if (him) {
      const at = him.body.head();
      const you = this.ride.you.pos;
      const a = way([at.x, at.z], you);
      this.key.position.set(at.x + Math.sin(a) * 0.62, at.y - 0.42, at.z + Math.cos(a) * 0.62);
      this.key.rotation.set(0, a, 0.05 * Math.sin(this.t * 1.3));
    }
  }

  /** The station: its light, its switches, the old biker, the first motorbike; and the hour. */
  private house(dt: number) {
    const d = this.tale;
    const film = d.film;
    this.station.update(this.t);
    if (film?.id === 'lit' && film.t > 5) this.station.lamp()?.set(3, true);
    const whole = d.step === 'mast' || d.step === 'bike';
    this.switches.update(whole ? 3 : d.step === 'lamps' ? d.lit : 0, dt);

    const rides = film?.id === 'ride' || d.done;
    const yard = film?.id === 'free' && film.t >= 9.9;
    if (yard && this.up) {
      this.up = false;
      this.place(byStation(9.1, 20.8), way(byStation(9.1, 20.8), BIKE_AT));
    }
    const at = yard ? byStation(15.4, 21) : TIED_AT;
    const g = this.biker.group;
    g.visible = whole && !rides;
    if (g.visible) {
      const free = film?.id === 'free' && film.t >= 5.7;
      this.rope.visible = !free;
      g.position.set(at[0], this.world.land.floor(...at), at[1]);
      const eyes = yard && film && film.t < 18.2 ? BIKE_AT : this.ride.you.pos;
      g.rotation.y = free ? way(at, eyes) : STATION_YAW + 0.3;
      this.biker.update(this.t, 0);
      this.biker.pose(free ? null : TIED);
      this.biker.flow(dt);
    }
    const [mine, his] = this.bikes;
    this.sheet.mesh.visible = !this.up && !rides;
    this.sheet.slide(yard && film ? ease((film.t - 13.6) / 1.9) : 0);
    mine.group.visible = rides || (yard && !!film && film.t > 13.6);
    his.group.visible = rides;
    mine.group.userData.rider.visible = rides;
    if (rides) {
      const t = film?.t ?? 12;
      this.up = false;
      for (const [i, b] of this.bikes.entries()) {
        const [x, z] = onRoad(this.rode(t) - i * 2.6, i ? -1.9 : 1.2);
        b.group.position.set(x, this.world.land.floor(x, z) + 0.35 + 0.05 * Math.sin(t * 3 + i), z);
        b.group.rotation.y = ROAD_YAW;
        const own = 0.05 * Math.sin(t * 1.1 + i * 2);
        b.update({
          ...PARKED,
          t: this.t,
          burn: 0.8,
          boost: t < 2 ? 0.8 : 0.2,
          lean: 0.3,
          roll: own,
          bank: own,
          look: i ? 0.5 : 0,
        });
        if (dt > 0 && Math.random() < 0.6)
          this.burst(
            [x - Math.sin(ROAD_YAW) * 2, this.world.land.floor(x, z), z - Math.cos(ROAD_YAW) * 2],
            1,
            1.3,
            1.6,
          );
      }
    } else if (mine.group.visible) {
      mine.group.position.set(BIKE_AT[0], this.base + 0.3, BIKE_AT[1]);
      mine.group.rotation.y = STATION_YAW + 0.5;
      mine.update({ ...PARKED, t: this.t, burn: 0.1 });
    }

    const to = rides ? 0.12 : LAMP_DUSK[d.step];
    this.late += (to - this.late) * (1 - Math.exp(-dt / (rides ? 0.3 : 6)));
    AIR.uLate.value = this.late;
    const night = this.late ** 2;
    this.sun.intensity = MARS_SUNLIGHT.power * (1 - 0.86 * night);
    this.fill.intensity = MARS_SUNLIGHT.fill * (1 - 0.72 * night);
    this.scene.environmentIntensity = 1 - 0.76 * night;
  }

  private rode = (t: number) => RIDE.from + RIDE.pace * t;

  /** Your body in the films, before your cape falls over you. */
  protected film() {
    const d = this.tale;
    if (!d) return;
    const g = this.you.group;
    const film = d.film;
    g.visible = film?.id !== 'ride' && !d.done;
    let to: BodyPose | null = null;
    let quick = 5;
    if (film?.id === 'look') {
      const a = lookYaw(film.t);
      to = { ...WARY, chest: [0.02, 0.3 * a, 0], head: [0, 0.75 * a, 0] };
      quick = 30;
    } else if (film?.id === 'pulse' || film?.id === 'kick') {
      const t = film.t;
      to = film.id === 'pulse' ? pulsePose(t) : kickPose(t);
      quick = 60;
      this.armed = film.id === 'kick' && t > KICK.up - 0.4;
      if (film.id === 'kick') {
        const go = LUNGE * ease((t - KICK.wind) / (KICK.hit - KICK.wind));
        const { yaw } = this.ride.you;
        g.position.x += Math.sin(yaw) * go;
        g.position.z += Math.cos(yaw) * go;
      }
    } else if (d.prompt) to = d.prompt.id === 'pulse' ? HELD : pulsePose(9);
    else if (d.talk) to = d.talk.held ? HELD : d.talk.beat === 'gun' ? LOOKS_BACK : HELPS;
    else if (d.asks) to = HELPS;
    if (d.lost) {
      const { you } = this.ride;
      g.rotation.set(-1.5, you.yaw, 0, 'YXZ');
      g.position.set(you.pos[0], you.y + 0.1, you.pos[1]);
    }
    if (!to) {
      this.bent = null;
      return;
    }
    this.bent = this.bent ? between(this.bent, to, 1 - Math.exp(-quick * this.frameTime)) : to;
    this.you.pose(this.bent);
  }
  private frameTime = 1 / 60;

  /* ── What the page shows ──────────────────────────────────── */

  now(): LampStatus {
    const d = this.tale;
    const { you, life, gun, crabs } = this.ride;
    const goal = lampGoal(d);
    const beat = d.talk?.beat ? beatOf(d.talk.beat) : null;
    const part = beat && d.talk && partAt(beat, d.talk.t);
    const strong = crabs.find((c) => c.state !== 'pop' && NAMES[c.kind]);
    return {
      step: d.step,
      film: d.film?.id ?? null,
      line: this.line(),
      talk: beat &&
        d.talk && {
          id: beat.id,
          who: beat.who,
          says: part?.text,
          choices: !part || part.last ? beat.choices : undefined,
        },
      prompt: promptOf(d),
      held: d.prompt !== null,
      asks: d.asks,
      life,
      gun,
      lost: d.lost,
      foe:
        !this.frozen && strong
          ? { name: NAMES[strong.kind] ?? '', life: strong.hp / (strong.full ?? strong.hp) }
          : null,
      goal: goal && {
        name: goal.name,
        far: Math.round(Math.hypot(goal.at[0] - you.pos[0], goal.at[1] - you.pos[1])),
        side: this.sideOf(goal.at),
      },
    };
  }

  private line(): Line | null {
    const d = this.tale;
    if (d.film) return lineAt(LAMP_FILM_LINES[d.film.id], d.film.t);
    if (d.asks) return { at: 0, text: FATE_ASKS, who: SPEAKERS.postman };
    if (d.talk || d.prompt) return null;
    const { after } = this;
    if (after && d.step === 'yard' && d.t < after.at + readFor(after.text)) return after;
    return lineAt(LAMP_STEP_LINES[d.step], d.t);
  }

  private sideOf(at: Vec2): number {
    const { pos, yaw } = this.ride.you;
    const a = yaw - way(pos, at);
    return Math.atan2(Math.sin(a), Math.cos(a));
  }

  /** Where the face of whoever speaks is on the screen, for the plate his words are painted on. */
  speaks(): Mouth | null {
    const { clientWidth: w, clientHeight: h } = this.renderer.domElement;
    const { him, face, low } = this.cast();
    if (!this.tale.talk && !this.tale.asks) return null;
    const size = low ? 0.8 : Math.max(1, (face[1] - him[1]) / 2);
    return mouthOf(this.camera, { at: new THREE.Vector3(...face), size }, w, h);
  }

  /* ── The camera ───────────────────────────────────────────── */

  /** Whom it sees now. */
  private cast(): Cast {
    const { you } = this.ride;
    const d = this.tale;
    const down = this.held || d.talk || d.asks;
    const feet: Vec3 = [you.pos[0], you.y, you.pos[1]];
    const head: Vec3 = [you.pos[0], you.y + (down ? EYES.down : EYES.up), you.pos[1]];
    const film = d.film?.id;
    const of = (g: THREE.Object3D, face: THREE.Vector3) => ({
      him: [g.position.x, this.land.floor(g.position.x, g.position.z), g.position.z] as Vec3,
      face: face.toArray() as Vec3,
    });
    const base = { you: feet, head, floor: this.world.land.floor };
    if (film === 'roof') return { ...base, ...of(this.chief.group, this.chief.body.head()) };
    if (film === 'free') {
      const g = this.biker.group;
      return { ...base, ...of(g, g.position.clone().setY(g.position.y + 2.2)) };
    }
    const line = this.spoken;
    const lies = d.asks || (d.talk && line?.who === 'postman');
    if (lies) return { ...base, ...of(this.postman.group, this.postman.head()), low: true };
    const him = this.own.get(line?.who === 'magpie' ? 'magpie' : 'treads');
    if (him) return { ...base, ...of(him.group, him.body.head()) };
    return { ...base, him: feet, face: head };
  }

  private shot(dt: number): { shot: Shot; id: string } | null {
    const d = this.tale;
    if (!d) return null;
    const c = this.cast();
    if (d.film) {
      const { id, t } = d.film;
      const shot = lampShot(id, t, {
        ...c,
        yaw: this.ride.you.yaw,
        lamp: [STATION[0], this.base + 64, STATION[1]],
        key: this.key.visible
          ? (this.key.position
              .clone()
              .setY(this.key.position.y - 0.11)
              .toArray() as Vec3)
          : null,
        ahead: this.rode(t),
      });
      return { shot, id };
    }
    if (d.prompt) {
      this.turned += dt * 0.3;
      return { shot: orbitShot(d.prompt.id, this.turned, c), id: d.prompt.id };
    }
    if (d.asks) return { shot: talkShot('ground', this.clock, c), id: 'asks' };
    const beat = this.spoken;
    if (d.talk && beat) return { shot: talkShot(beat.shot, this.says, c), id: beat.id };
    return null;
  }

  protected middle(you: Vec2): Vec2 {
    return this.middleAt ?? you;
  }

  /** Low and close behind you, as in the desert before. */
  protected camWant() {
    const { pos, yaw, y } = this.ride.you;
    const { floor } = this.world.land;
    const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
    const [bx, bz] = [pos[0] - s * 6.4 - c * 0.95, pos[1] - c * 6.4 + s * 0.95];
    return {
      at: new THREE.Vector3(bx, Math.max(y + 2.5, floor(bx, bz) + 1.3), bz),
      look: new THREE.Vector3(pos[0] + s * 12, y + 2.5, pos[1] + c * 12),
    };
  }

  protected moveCamera(dt: number) {
    this.frameTime = dt;
    const { pos, y, yaw } = this.ride.you;
    this.paint.position.set(
      pos[0] - Math.sin(yaw) * 2.4 - Math.cos(yaw) * 0.8,
      y + 2.4,
      pos[1] - Math.cos(yaw) * 2.4 + Math.sin(yaw) * 0.8,
    );
    const now = this.shot(dt);
    const cam = this.camera;
    if (!now) {
      if (this.seen) {
        this.middleAt = null;
        cam.fov = this.wide;
        cam.updateProjectionMatrix();
        this.world.ground.around(...pos, true);
        this.snapCamera();
      }
      this.seen = null;
      super.moveCamera(dt);
      return;
    }
    const { shot, id } = now;
    const cut = this.seen !== id || cam.position.distanceTo(new THREE.Vector3(...shot.at)) > 6;
    this.seen = id;
    this.middleAt = [shot.at[0], shot.at[2]];
    if (cut) this.world.ground.around(...this.middleAt, true);
    cam.position.set(...shot.at);
    // On a tall screen the picture is opened up, so what matters still fits across it.
    const tall = Math.max(1, 1.45 / Math.max(0.45, cam.aspect));
    cam.fov = Math.min(80, shot.fov * (1 + (tall - 1) * 0.42));
    cam.updateProjectionMatrix();
    this.shake *= Math.exp(-3 * dt);
    if (this.shake > 0.01) cam.position.y += Math.sin(this.t * 67) * this.shake * 0.12;
    cam.lookAt(...shot.look);
  }

  dispose() {
    this.gone = true;
    AIR.uLate.value = 0;
    for (const v of this.own.values()) v.dispose();
    this.marker.dispose();
    this.biker.dispose();
    for (const b of this.bikes) b.dispose();
    super.dispose();
  }
}

/** Three turns of rope round an old bird. */
function ropes(): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: '#8a6a44', roughness: 0.95 });
  for (let i = 0; i < 4; i++) {
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.022, 8, 40), mat);
    r.scale.set(1, 0.86, 1);
    r.rotation.set(Math.PI / 2 + 0.07 * Math.sin(i * 3), 0.06 * Math.sin(i * 5), 0);
    r.position.y = 1.32 + i * 0.075;
    r.castShadow = true;
    g.add(r);
  }
  return g;
}
