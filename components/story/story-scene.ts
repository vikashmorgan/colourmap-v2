/**
 * The story's opening in the desert, drawn (docs/specs/drive-story.md). The rules are lib/art/story.ts
 * and the films lib/art/story-film.ts; this is the lizard ride's own desert with you alone in it, the
 * wreck, the lizard men, the dusk, and the camera of each film.
 */

import * as THREE from 'three';
import { RISE, RockCloth, rockClothMaterial } from '@/components/desert-lizards/rock-cloth';
import { buildLizardMan, type LizardManView } from '@/components/ride/lizard-men';
import { RideScene } from '@/components/ride/scene';
import type { RideWorld } from '@/components/ride/world';
import { AIR } from '@/components/space/mars-air';
import { fires } from '@/components/space/mars-fire';
import { MARS_SUNLIGHT } from '@/components/space/mars-props';
import { mouthOf } from '@/components/talk/framing';
import { canyonPosts, TORCHES } from '@/lib/art/canyon';
import type { ShipParts } from '@/lib/art/drive-design';
import { holdIn, type Post } from '@/lib/art/lizard-land';
import { ambush, FOES, type Foe, LIFE, STILL, type Vec2 } from '@/lib/art/lizard-ride';
import type { MainCharacter } from '@/lib/art/main-character';
import { FALLEN_RING } from '@/lib/art/mars-ring';
import { dropRoll } from '@/lib/art/roll';
import { SNAP_AT, SNAP_TIME } from '@/lib/art/space-crabs';
import type { SpaceDesign } from '@/lib/art/space-design';
import {
  type Answer,
  begin,
  CAMP,
  CHIEF_TALK,
  type Danger,
  type Desert,
  type DesertEvent,
  DUSK,
  endFilm,
  FILM_LINES,
  type Film,
  GAP,
  goalOf,
  isAnswer,
  lineAt,
  newDesert,
  PEAK,
  RADIO,
  RUSH_LINES,
  RUSHES,
  STEP_LINES,
  type Step,
  startOf,
  stepDesert,
  type Task,
  taskOf,
} from '@/lib/art/story';
import { CRASH, from, type Shot, shipAt, shotOf } from '@/lib/art/story-film';
import { type Mouth, type TalkChoice, TalkRun } from '@/lib/art/talk';
import { Camp, campPosts } from './camp';
import { Canyon } from './canyon';
import { wreckRadio } from './dead-radio';
import { farTower } from './far-tower';
import { FoeMarks } from './foe-marks';
import { Marker } from './marker';
import { Plume, THREAD } from './plume';
import { withSkirts } from './skirts';
import { Wreck } from './wreck';

export interface StoryStatus {
  step: Step;
  film: Film | null;
  /** What is said now, and by whom; no name is you. */
  line: { text: string; who?: string } | null;
  /** What you can say to the chief now. */
  choices: readonly TalkChoice[];
  goal: {
    name: string;
    why: string;
    far: number;
    /** + to your right (radians). */
    side: number;
  } | null;
  /** What to do while there is nowhere you have to go. */
  task: Task | null;
  life: number;
  gun: string;
  lost: boolean;
}

/** The land from the wreck to the gap. */
const WALKED = { x: -960, z: 2240, wide: 570, long: 700, cell: 2.5 };
/** At most this many lizard men come at you at once. */
const UP = { phone: 3, computer: 4 };
/** The rocks that are lizard men lie round you, this near and this far (m). */
const ROCKS = { near: 8, far: 11.5 };
/** Seconds: how long they are only rocks, and then from one who stands up to the next. */
const STIRS = { first: 1.9, next: 0.35 };
/** How deep each crouches in the sand under his cloth (m), and how much bigger the chief's is. */
const SUNK = { lizardman: 1.35, chief: 2 };
const CHIEF_CLOTH = 1.4;
/** The chief: how far off he rises (m), when; when you begin to fire at him, and how long you see
 * yourself fall before he speaks (s). He knocks you back this far (m). */
const CHIEF = { off: 14, rises: 1, fire: 3, falls: 1.3, back: 1.6 };
/** His face, over his feet, and his head's size against a robot's. */
const CHIEF_FACE = { up: 2.72, size: 1.4 };
/** How high over its feet the mark of each one hangs (m). */
const MARK = { lizardman: 2.75, scorpion: 3.4, other: 2 };
/** You, from your feet to your head (m). */
const TALL = 2.3;
/** One rock: the cloth, who is under it once he stirs, and how long until he does (s). */
interface Rock {
  cloth: RockCloth;
  at: Vec2;
  foe: Foe | null;
  wait: number;
}
/** How far you lie from the chief. */
const FELLED = 3.6;
/** Who is at home in their camp, by the angle from the fire and how far (m): some look at the fire, two
 * stand at the way in and look at whoever comes, and some walk to and fro. On a phone the first few. */
const AT_HOME: { at: [number, number]; to?: [number, number]; out?: boolean }[] = [
  { at: [-0.55, 5.4] },
  { at: [2.44, 21], out: true },
  { at: [-1.65, 6.8] },
  { at: [-2.3, 11.5], to: [-1.15, 13.5] },
  { at: [2.86, 21], out: true },
  { at: [1.7, 6.4] },
  { at: [-2.05, 7] },
  { at: [0.42, 14.2] },
  { at: [1.35, 12], to: [0.75, 14] },
];
const HOME_PHONE = 5;
/** The chief's look; the men's are 0 and up. And how often one is made ahead (s). */
const CHIEF_LOOK = 9;
const MAKE_EVERY = 0.6;
/** How fast they stroll (m/s), and how long they stand at each end (s). */
const STROLL = { pace: 1.5, rest: 4 };
/** No moss grows this near their fire (m). */
const TRODDEN = 46;
const CHIEF_AT = { a: 0.9, off: 5.4 };
const SHADE = { walk: 17, wide: 46 };
const ease = (k: number) => {
  const u = Math.max(0, Math.min(1, k));
  return u * u * (3 - 2 * u);
};

/** The dial, in time with /sounds/story/radio.mp3: it stutters, holds while he plays, and dies. */
const dialLit = (t: number) =>
  t < 1.4
    ? Math.sin(t * 31) + Math.sin(t * 17) > 0.2
    : t < 10.6 || (t < 12 && Math.sin(t * 27) > 0.4);

export class StoryScene extends RideScene {
  onStory: (s: StoryStatus) => void = () => {};
  onTale: (e: DesertEvent) => void = () => {};
  /** How loud the ship comes down, 0 to 1; and the moment it meets the sand. */
  onRoar: (k: number) => void = () => {};
  onHit: () => void = () => {};
  onAnswer: (id: Answer) => void = () => {};
  readonly tale: Desert;
  readonly wreck: Wreck;
  readonly camp: Camp;
  private seen: Film | null = null;
  private shotAt = -1;
  private talk: TalkRun | null = null;
  private clothing = rockClothMaterial();
  private cloths: RockCloth[] = [];
  private rocks: Rock[] = [];
  private stirs = 0;
  private marks = new FoeMarks();
  /** When the chief's blow landed, and when the lizard men's rush began for you. */
  private struck: number | null = null;
  private rushed = 0;
  /** Lizard men still to come up in this rush. */
  private due: Danger[] = [];
  /** The chief's men, who stand by; and the chief himself once he has spoken. */
  private home = false;
  private crowd: { view: LizardManView; foe: Foe; stroll?: [Vec2, Vec2] }[] = [];
  /** Made ahead for the camp, by their look, while you talk: all at once the picture would stop. */
  private waiting = new Map<number, LizardManView>();
  /** Those who stand still at home: you go round them. */
  private men: Post[] = [];
  private marker = new Marker();
  readonly canyon: Canyon;
  /** You walk toward the sun: a little light from behind, so that your robot shows its paint. */
  private paint = new THREE.PointLight('#ffd9a6', 6, 6, 1.2);
  private radio = wreckRadio();
  private thread = new Plume(THREAD);
  private beacon: THREE.Mesh;
  private late: number;
  private told = -1;
  private middleAt: Vec2 | null = null;
  gone = false;
  /** The first picture can be shown. */
  readonly ready: Promise<void>;

  constructor(
    canvas: HTMLCanvasElement,
    opts: {
      step?: Step;
      autoplay?: boolean;
      rand?: () => number;
      who?: MainCharacter;
      ship?: SpaceDesign;
      parts?: Partial<ShipParts>;
      world?: RideWorld;
    } = {},
  ) {
    const step = opts.step ?? 'crash';
    super(canvas, {
      autoplay: false,
      rand: opts.rand,
      who: opts.who,
      alone: startOf(step),
      world: opts.world,
    });
    this.world.land.floor = withSkirts(this.world.land.floor, this.world.group, WALKED);
    const { floor } = this.world.land;
    this.tale = newDesert(step);
    this.wreck = new Wreck(this.env, floor, opts.ship, opts.parts, this.phone);
    // Out here it is only sand, stone and sky: the golden eggs belong to the ride.
    const eggs = this.world.group.getObjectByName('eggs');
    if (eggs) eggs.visible = false;
    this.camp = new Camp(floor);
    this.world.ground.tread(...CAMP, TRODDEN);
    this.canyon = new Canyon(floor);
    this.layRadio(floor);
    const stands = [
      Wreck.post(floor),
      { x: RADIO[0], z: RADIO[1], r: 1.1 },
      ...campPosts(),
      ...canyonPosts(),
    ];
    const base = this.land;
    this.land = {
      floor: base.floor,
      hold: (p, r, y) => holdIn(this.stones(), holdIn(stands, base.hold(p, r, y), r, y), r, y),
    };
    const inside: Vec2 = [GAP[0] - 74, GAP[1] + 10];
    this.thread.mesh.position.set(inside[0], floor(...inside) + 4, inside[1]);
    this.beacon = fires(
      TORCHES.map(({ off: [dx, dz], r, high, lag }) => {
        const [x, z] = [GAP[0] + dx, GAP[1] + dz];
        return { at: [x, floor(x, z), z] as [number, number, number], r, high, lag };
      }),
    );
    this.scene.add(
      this.camp.group,
      this.wreck.group,
      this.radio.group,
      this.canyon.group,
      this.marker.group,
      this.marks.group,
      this.thread.mesh,
      this.beacon,
      this.paint,
      farTower(),
    );
    // One of them is made while the desert loads, so the ambush does not stop to build them.
    const up = this.phone ? UP.phone : UP.computer;
    for (let i = 0; i < up; i++) this.shelve(buildLizardMan('lizardman', this.env, i, !this.phone));
    this.shelve(buildLizardMan('chief', this.env, 0, !this.phone));
    const rocks = (RUSHES.ambush ?? []).reduce((n, r) => n + r.foes.length, 0);
    for (let i = 0; i <= rocks; i++) {
      // The last one is the chief's.
      const size = i === rocks ? CHIEF_CLOTH : 0.92 + 0.07 * (i % 4);
      const cloth = new RockCloth(this.clothing, i * 1.7 + 1, size, !this.phone);
      this.cloths.push(cloth);
      this.scene.add(cloth.mesh);
    }
    this.late = DUSK[step] ?? 1;
    this.enter(step);
    this.ready = opts.autoplay === false ? Promise.resolve() : this.open();
  }

  /** Every shader is made before the first picture, so that the film does not stop to make one. */
  async open() {
    // Asking each one for its errors makes the picture wait; that is for us, not for players.
    this.renderer.debug.checkShaderErrors = process.env.NODE_ENV !== 'production';
    await this.renderer.compileAsync(this.scene, this.camera);
    if (!this.gone) this.start();
  }

  /** The step again, from its beginning, where you fell. */
  retry() {
    const { pos, yaw } = this.ride.you;
    this.enter(this.tale.step, { at: pos, yaw });
  }

  skip() {
    // The talk is not skipped: your answer ends it.
    if (this.tale.film?.id === 'talk') return;
    this.tell(endFilm(this.tale));
  }

  /** Your answer to the chief. The first one is kept. */
  say(id: string) {
    if (this.talk?.answer(id) && isAnswer(id)) this.onAnswer(id);
  }

  /** You want his next words. */
  goOn() {
    this.talk?.goOn();
  }

  /** Where the chief's face is on the screen, while he talks. */
  face(): Mouth | null {
    const c = this.ride.crabs.find((x) => x.kind === 'chief');
    if (!c || !this.talk) return null;
    const at = new THREE.Vector3(c.pos[0], c.y + CHIEF_FACE.up, c.pos[1]);
    const { clientWidth: w, clientHeight: h } = this.renderer.domElement;
    return mouthOf(this.camera, { at, size: CHIEF_FACE.size }, w, h);
  }

  private enter(step: Step, { at, yaw } = startOf(step)) {
    const r = this.ride;
    r.crabs = [];
    r.bolts = [];
    this.due = [];
    this.clearRocks();
    this.place(at, yaw);
    this.world.ground.around(...at, true);
    this.tell(begin(this.tale, step));
    if (step === 'gap' || step === 'outpost') this.camped(true);
    this.snapCamera();
  }

  /** Half in the sand where it fell, its dial toward where you get up. */
  private layRadio(floor: (x: number, z: number) => number) {
    const { group } = this.radio;
    const { at } = startOf('walk');
    group.position.set(RADIO[0], floor(...RADIO) - 0.12, RADIO[1]);
    group.rotation.set(0.1, Math.atan2(RADIO[1] - at[1], at[0] - RADIO[0]), 0.14, 'YXZ');
    group.scale.setScalar(0.8);
  }

  private place(at: Vec2, yaw: number) {
    const { you } = this.ride;
    you.pos = this.land.hold(at, 0.6);
    you.y = this.land.floor(...you.pos);
    you.yaw = yaw;
    you.speed = 0;
  }

  /* ── The rules' events ────────────────────────────────────── */

  private tell(events: DesertEvent[]) {
    for (const e of events) {
      if (e.type === 'step') this.stepped(e.step);
      if (e.type === 'rush') this.send(e.foes);
      if (e.type === 'film') this.filmed(e.film);
      // You turn from it, to the desert.
      if (e.type === 'over' && e.film === 'radio') this.ride.you.yaw = startOf('walk').yaw;
      if (e.type === 'over' && e.film === 'rise') this.rushed = this.t;
      this.onTale(e);
    }
  }

  private stepped(step: Step) {
    const r = this.ride;
    r.life = LIFE;
    r.over = false;
    if (step === 'walk' || step === 'crash' || step === 'camp') {
      this.place(startOf(step).at, startOf(step).yaw);
      r.crabs = [];
      this.clearRocks();
    }
    if (step === 'chief') this.stand();
    else if (step === 'camp') this.camped(false);
    else if (step !== 'gap' && step !== 'outpost') this.scatter();
  }

  private filmed(film: Film) {
    const r = this.ride;
    this.pad = { ...STILL };
    r.you.speed = 0;
    r.target = null;
    this.talk = null;
    this.struck = null;
    // Whoever was in the middle of a blow stands and looks.
    for (const c of r.crabs) if (c.state === 'snap' || c.state === 'back') c.state = 'run';
    if (film === 'radio') {
      const { pos } = r.you;
      r.you.yaw = Math.atan2(RADIO[0] - pos[0], RADIO[1] - pos[1]);
    }
    if (film === 'talk') {
      this.talk = new TalkRun(CHIEF_TALK, CHIEF_TALK[0].id);
      const c = r.crabs.find((x) => x.kind === 'chief');
      if (!c) return;
      // Skipped or not, he stands there, out of his cloth.
      Object.assign(c, { state: 'run', since: 0, calm: true, sunk: 0 });
      const rock = this.rocks.find((x) => x.foe === c);
      if (rock?.cloth.t === null) rock.cloth.hide();
      const yaw = Math.atan2(c.pos[0] - r.you.pos[0], c.pos[1] - r.you.pos[1]);
      r.you.yaw = yaw;
      c.pos = from(r.you.pos, yaw, FELLED);
      c.y = this.land.floor(...c.pos);
      c.yaw = yaw + Math.PI;
    }
    if (film === 'lights') {
      // You stand where the way in meets the fire, and look where he looks.
      const { at } = startOf('gap');
      this.place(at, Math.atan2(PEAK[0] - at[0], PEAK[1] - at[1]));
      this.show(PEAK);
    }
    if (film === 'gap') {
      this.place(startOf('gap').at, startOf('gap').yaw);
      this.camped(true);
    }
  }

  /** What comes at you, each at its own place round you. */
  private send(foes: Danger[]) {
    const { you } = this.ride;
    if (foes.includes('lizardman')) {
      // The rocks of all who will come lie there from the first moment.
      if (this.tale.rush === 0) this.layRocks();
      this.due.push(...foes);
      this.stirs = this.tale.rush === 0 ? STIRS.first : 0;
      return;
    }
    if (foes.includes('chief')) {
      const rock = this.lay(this.cloths[this.cloths.length - 1], from(you.pos, you.yaw, CHIEF.off));
      this.stir(rock, 'chief', CHIEF.rises);
      return;
    }
    foes.forEach((kind, i) => {
      ambush(
        this.ride,
        this.land,
        kind,
        from(you.pos, you.yaw + (i % 2 ? 1 : -1) * (0.25 + 0.3 * i), 17 + i * 3),
      );
    });
  }

  /* ── The rocks that are none ──────────────────────────────── */

  private lay(cloth: RockCloth, to: Vec2): Rock {
    const at = this.land.hold(to, 1.6);
    const { pos } = this.ride.you;
    cloth.lay(at, Math.atan2(pos[0] - at[0], pos[1] - at[1]), this.world.land.floor);
    const rock: Rock = { cloth, at, foe: null, wait: 0 };
    this.rocks.push(rock);
    return rock;
  }

  /** All round you, the nearest ones before you and at your sides. */
  private layRocks() {
    this.clearRocks();
    const { pos, yaw } = this.ride.you;
    const men = this.cloths.slice(0, -1);
    men.forEach((cloth, i) => {
      const a = yaw + 0.1 + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * ((Math.PI * 2) / men.length);
      const off = ROCKS.near + ((i * 2.7) % (ROCKS.far - ROCKS.near));
      this.lay(cloth, from(pos, a, off));
    });
  }

  private clearRocks() {
    for (const { cloth } of this.rocks) cloth.hide();
    this.rocks = [];
  }

  /** What you walk round: those who stand still at home, and the rocks. */
  private stones(): Post[] {
    const still = this.rocks.filter((x) => x.foe === null);
    return [...this.men, ...still.map(({ at }) => ({ x: at[0], z: at[1], r: 1.2 }))];
  }

  /** Somebody is under this one, and stands up in a moment. */
  private stir(rock: Rock, kind: 'lizardman' | 'chief', wait = 0) {
    const foe = ambush(this.ride, this.land, kind, rock.at);
    Object.assign(foe, {
      state: 'run',
      calm: true,
      sunk: SUNK[kind],
      y: this.land.floor(...rock.at),
    });
    foe.pos = [...rock.at];
    rock.foe = foe;
    rock.wait = wait;
  }

  /** They stand up one after the other, as many as may be up at once, the nearest to you first. */
  private rouse(dt: number) {
    const r = this.ride;
    this.stirs -= dt;
    const most = this.phone ? UP.phone : UP.computer;
    const up = r.crabs.filter((c) => c.state !== 'pop').length;
    if (this.due.length === 0 || up >= most || this.stirs > 0) return;
    this.stirs = STIRS.next;
    const far = ({ at }: Rock) => Math.hypot(at[0] - r.you.pos[0], at[1] - r.you.pos[1]);
    const next = this.rocks.filter((x) => x.foe === null).sort((a, b) => far(a) - far(b))[0];
    const kind = this.due.shift() as Danger;
    if (next) this.stir(next, 'lizardman');
    else ambush(r, this.land, kind, from(r.you.pos, r.you.yaw, ROCKS.near));
  }

  /** The cloths, and whoever stands up under them. */
  private stepRocks(dt: number) {
    for (const rock of this.rocks) {
      const { cloth, foe } = rock;
      if (!foe) continue;
      rock.wait -= dt;
      if (rock.wait > 0) continue;
      if (cloth.t === null) {
        cloth.t = 0;
        this.burst([rock.at[0], foe.y, rock.at[1]], this.phone ? 5 : 9, 1.6 * cloth.size, 2.4);
      }
      const deep = SUNK[foe.kind === 'chief' ? 'chief' : 'lizardman'];
      const tall = TALL * (foe.kind === 'chief' ? 1.3 : 1);
      if (foe.sunk) foe.sunk = deep * (1 - ease(cloth.t / RISE.up));
      const here = cloth.t < RISE.off + 0.3;
      const feet = -(foe.sunk ?? 0);
      cloth.step(dt, here ? { feet, top: feet + tall } : null);
      if (foe.calm && cloth.t >= RISE.off && this.tale.film?.id !== 'talk') foe.calm = false;
    }
  }

  /** He walks up to you through your shots, and one blow is enough (asked 2026-12-30: "it's better that he
   * just beats me"). */
  private beaten(dt: number) {
    const film = this.tale.film;
    if (film?.id !== 'chief') return;
    const c = this.ride.crabs.find((x) => x.kind === 'chief');
    if (!c || this.struck === null) return;
    c.since = Math.min(SNAP_TIME, c.since + dt);
    const { you } = this.ride;
    const s = this.t - this.struck;
    if (s < 0.45) {
      const [x, z] = from(you.pos, you.yaw, (-CHIEF.back / 0.45) * dt);
      you.pos = this.land.hold([x, z], 0.6);
      you.y = this.land.floor(...you.pos);
      if (s + dt >= 0.45) this.burst([you.pos[0], you.y, you.pos[1]], this.phone ? 10 : 18, 2.4, 4);
    }
    if (s > CHIEF.falls) this.tell(endFilm(this.tale));
  }

  private add(kind: 'lizardman' | 'chief', pos: Vec2, look: number, eyes: Vec2) {
    const view = this.waiting.get(look) ?? buildLizardMan(kind, this.env, look, !this.phone);
    this.waiting.delete(look);
    view.group.name = kind;
    this.scene.add(view.group);
    const foe: Foe = {
      id: -1 - look,
      kind,
      pos,
      y: this.land.floor(...pos),
      hp: 1,
      yaw: Math.atan2(eyes[0] - pos[0], eyes[1] - pos[1]),
      state: 'run',
      since: 0,
      side: 1,
      turnAt: 9,
      push: [0, 0],
      hurt: 0,
    };
    this.crowd.push({ view, foe });
  }

  /** The chief's men stand round while he fights you. */
  private stand() {
    this.scatter();
    const { pos, yaw } = this.ride.you;
    const n = this.phone ? 2 : 4;
    for (let i = 0; i < n; i++) {
      const a = yaw + (i % 2 ? 1 : -1) * (0.3 + 0.24 * i);
      this.add('lizardman', this.land.hold(from(pos, a, 17 + (i % 3) * 1.5), 1), i, pos);
    }
  }

  private atHome() {
    return this.phone ? AT_HOME.slice(0, HOME_PHONE) : AT_HOME;
  }

  /** The next of them is made, one every so often, once you lie before the chief. */
  private makeReady() {
    const { film } = this.tale;
    if (film?.id !== 'talk' || film.t < (this.waiting.size + 1) * MAKE_EVERY) return;
    const looks = [CHIEF_LOOK, ...this.atHome().keys()];
    const look = looks.find((l) => !this.waiting.has(l));
    if (look === undefined) return;
    const kind = look === CHIEF_LOOK ? 'chief' : 'lizardman';
    this.waiting.set(look, buildLizardMan(kind, this.env, look, !this.phone));
  }

  /** They are home, round the fire; `shows`: the chief shows you the way to the rocks. */
  private camped(shows: boolean) {
    if (!this.home) {
      this.scatter();
      this.home = true;
      this.atHome().forEach(({ at, to, out }, i) => {
        const pos = from(CAMP, ...at);
        this.add('lizardman', pos, i, out ? startOf('camp').at : CAMP);
        if (to) this.crowd[i].stroll = [pos, from(CAMP, ...to)];
        else this.men.push({ x: pos[0], z: pos[1], r: 0.7 });
      });
      this.add('chief', from(CAMP, CHIEF_AT.a, CHIEF_AT.off), CHIEF_LOOK, CAMP);
    }
    if (shows) this.show(GAP);
  }

  /** Half turned to a place, his left arm out toward it. */
  private show(at: Vec2) {
    const him = this.crowd.find((c) => c.foe.kind === 'chief');
    if (!him) return;
    him.foe.yaw = Math.atan2(at[0] - him.foe.pos[0], at[1] - him.foe.pos[1]) - 0.7;
    him.view.point(at);
  }

  private scatter() {
    for (const { view } of this.crowd) {
      view.group.removeFromParent();
      view.dispose();
    }
    this.crowd = [];
    this.men = [];
    this.home = false;
  }

  /* ── A frame ──────────────────────────────────────────────── */

  /** In a film nothing comes at you, but for the chief in his. */
  protected flow(dt: number): number {
    if (!this.tale) return dt;
    if (this.tale.lost) return 0;
    const film = this.tale.film?.id;
    if (!film) return dt;
    if (film !== 'chief' || this.struck !== null) return 0;
    const c = this.ride.crabs.find((x) => x.kind === 'chief');
    if (c?.state === 'snap' && c.since + dt >= SNAP_TIME * SNAP_AT) {
      this.struck = this.t;
      this.shake = 1.4;
      this.onHit();
      return 0;
    }
    return dt;
  }

  override roll(): boolean {
    return !this.tale.film && !this.tale.lost && super.roll();
  }

  step(dt: number) {
    const { film } = this.tale;
    if (film || this.tale.lost) {
      const shoots = film?.id === 'chief' && film.t > CHIEF.fire && this.struck === null;
      // One quick shot after the other.
      const fire = shoots && film.t % 0.5 < 0.25;
      this.pad = { ...STILL, fire };
      if (shoots) this.faceChief();
      dropRoll(this.ride.you);
    }
    this.stepRocks(dt);
    super.step(dt);
    const r = this.ride;
    const d = this.tale;
    if (!d.film || d.film.id === 'rise') this.rouse(dt);
    this.beaten(dt);
    if (this.talk) {
      this.talk.step(dt);
      if (!this.talk.beat) this.tell(endFilm(d));
    }
    const foes = this.foes();
    const open = d.step === 'walk' && this.viewIsOpen();
    this.tell(stepDesert(d, { you: r.you.pos, foes, down: r.life <= 0, open }, dt));
    this.fall(dt);
    this.homeLife();
    this.makeReady();
    this.marker.show(goalOf(d)?.at ?? null, this.world.land.floor);
    this.marker.update(this.camera);
    this.marks.update(this.camera, this.marked(), this.height);
    this.canyon.update(this.camera);
    const near = this.crowd.filter(
      ({ foe }) => Math.hypot(foe.pos[0] - r.you.pos[0], foe.pos[1] - r.you.pos[1]) < 90,
    );
    for (const { view, foe } of this.crowd) {
      view.group.visible = near.some((c) => c.foe === foe);
      if (view.group.visible) view.update(this.t, foe, this.land.floor, dt);
    }
    if (this.t - this.told > 0.1 || this.t < this.told) {
      this.told = this.t;
      this.onStory(this.now());
    }
  }

  /** In his film your robot aims for itself: at the chief, wherever you looked last. */
  private faceChief() {
    const { crabs, sight, you } = this.ride;
    const him = crabs.find((x) => x.kind === 'chief');
    if (!him || !sight) return;
    const [dx, dz] = [him.pos[0] - you.pos[0], him.pos[1] - you.pos[1]];
    const up = him.y + FOES.chief.mid - (you.y + 2);
    const yaw = Math.atan2(dx, dz);
    Object.assign(sight, { yaw, pitch: Math.atan2(up, Math.hypot(dx, dz)), eye: null, dir: null });
  }

  /** How many are still to take down in this rush. */
  private foes() {
    return this.ride.crabs.filter((c) => c.state !== 'pop').length + this.due.length;
  }

  /** Over whose heads a mark hangs: everybody who can be hit. */
  private marked(): THREE.Vector3[] {
    if (this.tale.film || this.tale.lost) return [];
    return this.ride.crabs
      .filter((c) => c.state !== 'pop' && !c.calm)
      .map((c) => {
        const up = c.kind === 'lizardman' || c.kind === 'scorpion' ? MARK[c.kind] : MARK.other;
        return new THREE.Vector3(c.pos[0], c.y + up, c.pos[1]);
      });
  }

  /** No dune stands between you and the ring with the moon in it. */
  private viewIsOpen(): boolean {
    const { pos, y } = this.ride.you;
    const way = Math.atan2(FALLEN_RING.x - pos[0], FALLEN_RING.z - pos[1]);
    for (let far = 12; far <= 156; far += 12)
      if (this.world.land.floor(...from(pos, way, far)) > y + 1.5) return false;
    return true;
  }

  /** Those who walk to and fro in the camp. */
  private homeLife() {
    this.crowd.forEach(({ foe, stroll }, i) => {
      if (!stroll) return;
      const [a, b] = stroll;
      const long = Math.hypot(b[0] - a[0], b[1] - a[1]) / STROLL.pace;
      const turn = long + STROLL.rest;
      const t = (this.t + i * 3) % (turn * 2);
      const back = t >= turn;
      const u = Math.min(1, (back ? t - turn : t) / long);
      const [p, q] = back ? [b, a] : [a, b];
      foe.pos = [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u];
      foe.y = this.land.floor(...foe.pos);
      foe.yaw = Math.atan2(q[0] - p[0], q[1] - p[1]);
    });
  }

  /** The day goes, step by step; and what burns. */
  private fall(dt: number) {
    const d = this.tale;
    this.late += ((DUSK[d.step] ?? 1) - this.late) * (1 - Math.exp(-dt / 6));
    AIR.uLate.value = this.late;
    const night = this.late ** 2;
    this.sun.intensity = MARS_SUNLIGHT.power * (1 - 0.86 * night);
    this.fill.intensity = MARS_SUNLIGHT.fill * (1 - 0.78 * night);
    this.scene.environmentIntensity = 1 - 0.82 * night;
    this.radio.dial.visible = d.film?.id === 'radio' && dialLit(d.film.t);
    const crash = d.film?.id === 'crash' ? d.film.t : null;
    const { floor } = this.world.land;
    const pose = shipAt(crash ?? CRASH.still, floor);
    if (this.wreck.update(crash ?? this.t, dt, pose, crash !== null)) {
      this.onHit();
      this.shake = crash !== null && crash < CRASH.hit ? 1.8 : 3;
    }
    // Far off at first, loudest right behind it, and dying away with the slide.
    if (crash !== null)
      this.onRoar(
        crash < CRASH.behind
          ? 0.15 + 0.1 * crash
          : crash < CRASH.along
            ? 1
            : Math.min(0.8, pose.slide / 50),
      );
    const [cx, cz] = [this.camera.position.x - GAP[0], this.camera.position.z - GAP[1]];
    this.thread.update(this.t, 0.35 + 0.65 * this.late);
    this.beacon.visible = Math.hypot(cx, cz) < 700;
    const eye = this.camera.position;
    this.camp.update(this.t, Math.hypot(eye.x - CAMP[0], eye.z - CAMP[1]) < 420, this.camera);
  }

  /** What the page shows now. */
  now(): StoryStatus {
    const d = this.tale;
    const { you } = this.ride;
    const goal = goalOf(d);
    const film = d.film?.id ?? null;
    const base = {
      step: d.step,
      film,
      choices: this.talk?.choices ?? [],
      life: this.ride.life,
      gun: this.ride.gun,
      lost: d.lost,
      task: taskOf(d, this.foes()),
      goal: goal && {
        name: goal.name,
        why: goal.why,
        far: Math.round(Math.hypot(goal.at[0] - you.pos[0], goal.at[1] - you.pos[1])),
        side: this.sideOf(goal.at),
      },
    };
    if (this.talk) return { ...base, line: this.talk.line };
    if (d.film) return { ...base, line: lineAt(FILM_LINES[d.film.id], d.film.t) };
    const rushed = d.out ? lineAt(RUSH_LINES[d.step], this.t - this.rushed) : null;
    // Once they have come, nothing is said of the quiet before them.
    const quiet = !d.out && d.rush === 0;
    return { ...base, line: rushed ?? (quiet ? lineAt(STEP_LINES[d.step], d.t) : null) };
  }

  private sideOf(at: Vec2): number {
    const { you, sight } = this.ride;
    const { pos } = you;
    const a = (sight?.yaw ?? you.yaw) - Math.atan2(at[0] - pos[0], at[1] - pos[1]);
    return Math.atan2(Math.sin(a), Math.cos(a));
  }

  /* ── The camera ───────────────────────────────────────────── */

  private shot(): Shot | null {
    const film = this.tale?.film;
    if (!film) return null;
    const { you, crabs } = this.ride;
    const c =
      crabs.find((x) => x.kind === 'chief') ??
      this.crowd.find((x) => x.foe.kind === 'chief')?.foe ??
      null;
    return shotOf(film.id, film.t, {
      you: [you.pos[0], you.y, you.pos[1]],
      yaw: you.yaw,
      chief: c && [c.pos[0], this.land.floor(...c.pos), c.pos[1]],
      floor: this.world.land.floor,
    });
  }

  /** In a film the fine sand lies round what the camera sees, not round you. */
  protected middle(you: Vec2): Vec2 {
    return this.middleAt ?? you;
  }

  private shade(half: number) {
    const cam = this.sun.shadow.camera;
    if (cam.right === half) return;
    [cam.left, cam.right, cam.top, cam.bottom] = [-half, half, half, -half];
    cam.updateProjectionMatrix();
  }

  protected moveCamera(dt: number) {
    this.follow(dt);
    // Behind his shoulder, wherever the picture is taken from.
    const { pos, y, yaw } = this.ride.you;
    const [x, z] = from(pos, yaw, -2.4, -0.8);
    this.paint.position.set(x, y + 2.4, z);
  }

  private follow(dt: number) {
    const shot = this.shot();
    this.lie();
    if (!shot || !this.tale.film) {
      if (this.seen) {
        this.middleAt = null;
        this.shade(SHADE.walk);
        this.camera.fov = this.wide;
        this.camera.updateProjectionMatrix();
        this.world.ground.around(...this.ride.you.pos, true);
        this.snapCamera();
      }
      this.seen = null;
      super.moveCamera(dt);
      return;
    }
    const { id, t } = this.tale.film;
    const crash = id === 'crash';
    // A new shot: the sand under it is laid out before it is seen.
    const cut = crash
      ? [CRASH.behind, CRASH.ground, CRASH.along, CRASH.still].filter((c) => t >= c).length
      : 0;
    const ship = shipAt(t, this.world.land.floor);
    const wide = crash && t < CRASH.ground;
    this.middleAt = crash && !wide ? [ship.pos[0], ship.pos[2]] : [shot.at[0], shot.at[2]];
    if (this.seen !== id || cut !== this.shotAt) {
      this.world.ground.around(...this.middleAt, true);
      this.shade(crash ? SHADE.wide : SHADE.walk);
    }
    this.seen = id;
    this.shotAt = cut;
    const cam = this.camera;
    cam.position.set(...shot.at);
    // On a tall screen the picture is opened up, so what matters still fits across it.
    const tall = Math.max(1, 1.45 / Math.max(0.45, cam.aspect));
    cam.fov = Math.min(80, shot.fov * (1 + (tall - 1) * 0.42));
    cam.updateProjectionMatrix();
    this.shake *= Math.exp(-3 * dt);
    if (this.shake > 0.01) cam.position.y += Math.sin(this.t * 67) * this.shake * 0.35;
    cam.lookAt(...shot.look);
  }

  /** On your back in the sand: after the crash, and when the chief has put you there. */
  private lie() {
    const film = this.tale?.film;
    const g = this.you.group;
    g.visible = film?.id !== 'crash';
    const down =
      this.tale?.lost || film?.id === 'talk'
        ? 1
        : film?.id === 'wake'
          ? 1 - ease((film.t - 5.4) / 2.6)
          : film?.id === 'chief' && this.struck !== null
            ? Math.min(1, (this.t - this.struck) / 0.45) ** 1.6
            : 0;
    if (down <= 0) return;
    const { you } = this.ride;
    // Flat along the slope: your head as low as the sand there lets it.
    const [hx, hz] = from(you.pos, you.yaw, -TALL);
    const rise = this.world.land.floor(hx, hz) - you.y;
    const flat = Math.acos(Math.max(-0.5, Math.min(0.5, rise / TALL)));
    g.rotation.set(-flat * down, you.yaw, 0, 'YXZ');
    g.position.set(you.pos[0], you.y + 0.06 * down, you.pos[1]);
  }

  /** One ray gun is all he has: the laser waits on the mountain, the light blade after it. */
  swapGun() {
    return this.ride.gun;
  }

  punch(): boolean {
    return !this.tale.film && !this.tale.lost && super.punch();
  }

  dispose() {
    this.gone = true;
    AIR.uLate.value = 0;
    this.scatter();
    for (const v of this.waiting.values()) v.dispose();
    this.waiting.clear();
    this.camp.dispose();
    this.canyon.dispose();
    this.marker.dispose();
    this.marks.dispose();
    for (const c of this.cloths) c.dispose();
    this.clothing.map?.dispose();
    this.clothing.dispose();
    this.wreck.dispose();
    this.thread.dispose();
    super.dispose();
  }
}
