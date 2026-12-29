/**
 * The story's opening in the desert, drawn (docs/specs/drive-story.md). The rules are lib/art/story.ts
 * and the films lib/art/story-film.ts; this is the lizard ride's own desert with you alone in it, the
 * wreck, the lizard men, the dusk, and the camera of each film.
 */

import * as THREE from 'three';
import { buildLizardMan, type LizardManView } from '@/components/ride/lizard-men';
import { RideScene } from '@/components/ride/scene';
import type { RideWorld } from '@/components/ride/world';
import { AIR } from '@/components/space/mars-air';
import { fires } from '@/components/space/mars-fire';
import { MARS_SUNLIGHT } from '@/components/space/mars-props';
import { canyonPosts, TORCHES } from '@/lib/art/canyon';
import type { ShipParts } from '@/lib/art/drive-design';
import { holdIn, type Post } from '@/lib/art/lizard-land';
import { ambush, type Foe, LIFE, STILL, type Vec2 } from '@/lib/art/lizard-ride';
import type { MainCharacter } from '@/lib/art/main-character';
import { FALLEN_RING } from '@/lib/art/mars-ring';
import { dropRoll } from '@/lib/art/roll';
import type { SpaceDesign } from '@/lib/art/space-design';
import {
  type Answer,
  begin,
  CAMP,
  CHIEF_NAME,
  type Danger,
  type Desert,
  type DesertEvent,
  DUSK,
  endFilm,
  FILM_LINES,
  type Film,
  GAP,
  goalOf,
  lineAt,
  newDesert,
  PEAK,
  RADIO,
  STEP_LINES,
  type Step,
  startOf,
  stepDesert,
  TALK,
  taskOf,
} from '@/lib/art/story';
import { CRASH, from, type Shot, shipAt, shotOf } from '@/lib/art/story-film';
import { Camp, campPosts } from './camp';
import { Canyon } from './canyon';
import { wreckRadio } from './dead-radio';
import { farTower } from './far-tower';
import { Marker } from './marker';
import { Plume, THREAD } from './plume';
import { withSkirts } from './skirts';
import { noseOf, Wreck } from './wreck';

export interface StoryStatus {
  step: Step;
  film: Film | null;
  /** What is said now, and by whom; no name is you. */
  line: { text: string; who?: string } | null;
  /** The chief waits for your answer. */
  asks: boolean;
  goal: { name: string; far: number /** + to your right (radians). */; side: number } | null;
  /** What to do while there is nowhere you have to go. */
  task: string | null;
  life: number;
  gun: string;
  lost: boolean;
}

/** The land from the wreck to the gap. */
const WALKED = { x: -960, z: 2240, wide: 570, long: 700, cell: 2.5 };
/** At most this many lizard men come at you at once. */
const UP = { phone: 3, computer: 4 };
/** Seconds: the chief's two questions, his answer to yours, and that you may come. */
const SPEAKS = { ask: 4.2, reply: 5, comes: 4.6 };
/** You, from your feet to your head (m). */
const TALL = 2.3;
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
  private answer: { id: Answer; t: number } | null = null;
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
  private hit = false;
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
    this.wreck = new Wreck(this.env, floor, opts.ship, opts.parts);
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
      hold: (p, r, y) => holdIn(this.men, holdIn(stands, base.hold(p, r, y), r, y), r, y),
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
      this.thread.mesh,
      this.beacon,
      this.paint,
      farTower(),
    );
    // One of them is made while the desert loads, so the ambush does not stop to build them.
    const up = this.phone ? UP.phone : UP.computer;
    for (let i = 0; i < up; i++) this.shelve(buildLizardMan('lizardman', this.env, i, !this.phone));
    this.shelve(buildLizardMan('chief', this.env, 0, !this.phone));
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

  say(id: Answer) {
    if (this.tale.film?.id !== 'talk' || this.answer) return;
    this.answer = { id, t: 0 };
    this.onAnswer(id);
  }

  private enter(step: Step, { at, yaw } = startOf(step)) {
    const r = this.ride;
    r.crabs = [];
    r.bolts = [];
    this.due = [];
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
    this.hit = false;
    this.answer = null;
    // Whoever was in the middle of a blow stands and looks.
    for (const c of r.crabs) if (c.state === 'snap' || c.state === 'back') c.state = 'run';
    if (film === 'radio') {
      const { pos } = r.you;
      r.you.yaw = Math.atan2(RADIO[0] - pos[0], RADIO[1] - pos[1]);
    }
    if (film === 'talk') {
      const c = r.crabs.find((x) => x.kind === 'chief');
      if (!c) return;
      const yaw = Math.atan2(c.pos[0] - r.you.pos[0], c.pos[1] - r.you.pos[1]);
      r.you.yaw = yaw;
      c.pos = from(r.you.pos, yaw, FELLED);
      c.y = this.land.floor(...c.pos);
      c.yaw = yaw + Math.PI;
      this.shake = 1.2;
      this.burst([r.you.pos[0], r.you.y, r.you.pos[1]], 16, 2.4, 4);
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
      this.due.push(...foes);
      this.rouse();
      return;
    }
    foes.forEach((kind, i) => {
      const off = kind === 'chief' ? 11 : 17 + i * 3;
      const a = kind === 'chief' ? 0 : (i % 2 ? 1 : -1) * (0.25 + 0.3 * i);
      ambush(this.ride, this.land, kind, from(you.pos, you.yaw + a, off));
    });
  }

  /** As many as may be up at once. */
  private rouse() {
    const r = this.ride;
    const most = this.phone ? UP.phone : UP.computer;
    let up = r.crabs.filter((c) => c.state !== 'pop').length;
    while (this.due.length > 0 && up < most) {
      const kind = this.due.shift() as Danger;
      const a = r.you.yaw + [0.1, -0.75, 0.85, -1.7][up % 4];
      ambush(r, this.land, kind, from(r.you.pos, a, 9.5 + (up % 3) * 1.4));
      up++;
    }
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

  /** In a film nothing comes at you; but whoever comes up out of the sand does come up. */
  protected flow(dt: number): number {
    if (!this.tale) return dt;
    if (this.tale.lost) return 0;
    const film = this.tale.film?.id;
    if (!film) return dt;
    const rises = this.ride.crabs.some((c) => c.state === 'drop');
    return (film === 'rise' || film === 'chief') && rises ? dt : 0;
  }

  override roll(): boolean {
    return !this.tale.film && !this.tale.lost && super.roll();
  }

  step(dt: number) {
    if (this.tale.film || this.tale.lost) {
      this.pad = { ...STILL };
      dropRoll(this.ride.you);
    }
    super.step(dt);
    const r = this.ride;
    const d = this.tale;
    if (!d.film && this.due.length > 0) this.rouse();
    if (this.answer) {
      this.answer.t += dt;
      if (this.answer.t > SPEAKS.reply + SPEAKS.comes) this.tell(endFilm(d));
    }
    const foes = r.crabs.filter((c) => c.state !== 'pop').length + this.due.length;
    const open = d.step === 'walk' && this.viewIsOpen();
    this.tell(stepDesert(d, { you: r.you.pos, foes, down: r.life <= 0, open }, dt));
    this.fall(dt);
    this.homeLife();
    this.makeReady();
    this.marker.show(goalOf(d)?.at ?? null, this.world.land.floor);
    this.marker.update(this.camera);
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
    this.wreck.update(crash ?? this.t, dt, pose, crash !== null);
    if (crash !== null && crash > CRASH.hit && !this.hit) {
      this.hit = true;
      this.onHit();
      this.wreck.blasts.burst(pose.pos, 34, 2.2);
      this.shake = 1.4;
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
    if (pose.slide > 1 && dt > 0) {
      const [x, z] = noseOf(pose);
      this.burst([x, floor(x, z), z], this.phone ? 5 : 11, 4.5, 6 + pose.slide * 0.22);
    }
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
      asks: false,
      life: this.ride.life,
      gun: this.ride.gun,
      lost: d.lost,
      task: taskOf(d),
      goal: goal && {
        name: goal.name,
        far: Math.round(Math.hypot(goal.at[0] - you.pos[0], goal.at[1] - you.pos[1])),
        side: this.sideOf(goal.at),
      },
    };
    if (film === 'talk' && d.film) {
      const who = CHIEF_NAME;
      const a = this.answer;
      if (a) {
        const text = a.t < SPEAKS.reply ? TALK.replies[a.id] : TALK.comes;
        return { ...base, line: { text, who } };
      }
      const asks = d.film.t > SPEAKS.ask;
      return { ...base, asks, line: { text: TALK.asks[asks ? 1 : 0], who } };
    }
    const line = d.film ? lineAt(FILM_LINES[d.film.id], d.film.t) : lineAt(STEP_LINES[d.step], d.t);
    return { ...base, line };
  }

  private sideOf(at: Vec2): number {
    const { pos, yaw } = this.ride.you;
    const a = yaw - Math.atan2(at[0] - pos[0], at[1] - pos[1]);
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

  /** Low and close behind you: more sky, and you are small under it. */
  protected camWant() {
    const { you } = this.ride;
    const { floor } = this.world.land;
    const { pos, yaw, y } = you;
    const [bx, bz] = from(pos, yaw, -6.4, -0.95);
    const [lx, lz] = from(pos, yaw, 12);
    const rise = Math.max(-4, Math.min(5, floor(lx, lz) - y));
    return {
      at: new THREE.Vector3(bx, Math.max(y + 2.5, floor(bx, bz) + 1.3), bz),
      look: new THREE.Vector3(lx, y + 2.5 + rise * 0.6, lz),
    };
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

  /** Guns only: the light blade comes later in the story. */
  swapGun() {
    const gun = super.swapGun();
    return gun === 'saber' ? super.swapGun() : gun;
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
    this.wreck.dispose();
    this.thread.dispose();
    super.dispose();
  }
}
