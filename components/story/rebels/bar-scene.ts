/**
 * The bikers' bar when you bring their bird home (docs/specs/drive-story-rebels.md): the room of
 * components/biker-bar/room.ts, the Dust Riders round an oil drum, you and one of them on it, the shots
 * and the burp of fire. What happens when is lib/art/rebel-bar.ts; how they move is lib/art/stance.ts.
 */

import * as THREE from 'three';
import { ACTS, type BarFolk, barFolk } from '@/components/biker-bar/folk';
import { type BikerBar, bikerBar } from '@/components/biker-bar/room';
import { Kit, place, skin } from '@/components/lake/kit';
import { type Biker, DUST_RIDERS_GANG } from '@/components/mothership/biker-cast';
import { rebelRobot } from '@/components/mothership/rebel-robot';
import { yourBody } from '@/components/mothership/your-robot';
import { FireBreath } from '@/components/ride/fire';
import { BIKER_LOOK } from '@/components/riders/buzzard';
import { later } from '@/components/space/slices';
import { SIZE } from '@/lib/art/biker-bar';
import {
  type BarEvent,
  type BarPart,
  type BarRun,
  type BarStep,
  barHint,
  canRetry,
  type Drink,
  newBar,
  nextPart,
  type Rebel,
  retryBar,
  stepBar,
  TALKS,
} from '@/lib/art/rebel-bar';
import {
  atDrum,
  burpAt,
  CROSSED,
  clap,
  DOWN_IN_ONE,
  DRUM,
  FIRE,
  fistUp,
  GLASS_LOW,
  LAZY,
  laughs,
  points,
  type Stance,
  SWALLOWS,
  shakesArm,
  speaks,
  stance,
  stanceAt,
  strides,
  TOAST,
} from '@/lib/art/stance';
import type { Beat } from '@/lib/art/talk';
import { Actor } from './actor';
import { drinks, oilDrum, shotGlass } from './drum';
import { type StageOpts, StageScene, type View } from './stage';

export interface RebelBarStatus {
  part: BarPart;
  /** The arm wrestling: where the hands are (-1 to 1), your breath (0 to 1), and what helps. */
  game: { at: number; breath: number; spent: boolean; tired: boolean; hint: string } | null;
  /** You have lost, and may put your arm up again. */
  again: boolean;
}

/** Where the drum stands in the bar. */
export const AT: [number, number] = [1.5, -1.5];
const round = (a: number, r: number): [number, number] => [
  AT[0] + Math.sin(a) * r,
  AT[1] + Math.cos(a) * r,
];
/** Round the drum: by the angle, and how far off. You stand on its left, whoever it is about on its
 * right. */
const PI = Math.PI;
const [LEAD, HOUND, BELL, BULLDOG, HAMMER, ANVIL] = [0, 1, 2, 3, 4, 5];
const CROWD: { name: string; nr: number; a: number; r: number }[] = [
  { name: 'leader', nr: LEAD, a: PI + 0.12, r: 1.45 },
  { name: 'hound', nr: HOUND, a: PI + 0.8, r: 1.75 },
  { name: 'bell', nr: BELL, a: PI - 0.82, r: 1.75 },
  { name: 'hammer', nr: HAMMER, a: PI - 0.42, r: 2.3 },
];
const BIRD = { a: PI + 1.42, r: 1.65 };
/** Whoever is not at the drum waits here, on the right. */
const ASIDE = round(PI - 1.35, 1.72);
/** The way in from the hole to `to`, round the pool table: how long it takes (s), and where you are on
 * it from 0 to 1, `off` metres beside its middle. */
const WALK = { from: [-5, 4.7], round: [-3.5, -2.9], time: 6 } as const;
function wayIn(to: [number, number], k: number, off = 0): [number, number] {
  const at = (i: 0 | 1) =>
    (1 - k) ** 2 * (WALK.from[i] + (i ? 0 : off)) + 2 * k * (1 - k) * WALK.round[i] + k * k * to[i];
  return [at(0), at(1)];
}

/** Where you stand at the drum. */
const YOUR_PLACE: [number, number] = [AT[0] - DRUM.stand, AT[1] - DRUM.aside];
const ease = (u: number) => {
  const k = Math.max(0, Math.min(1, u));
  return k * k * (3 - 2 * k);
};

const VIEWS: Record<string, View> = {
  /** Everybody turns round to the hole in the wall. */
  door: (s, tall) => {
    const [x, z] = wayIn(YOUR_PLACE, ease(s / WALK.time));
    return {
      at: [2.1 - 0.1 * s, 1.75, -0.4 + 0.22 * s],
      look: [x, 1.4, z],
      fov: (tall ? 62 : 44) + 1.5 * s,
    };
  },
  drum: (s, tall) => ({
    at: [AT[0] - 0.45 + 0.1 * Math.sin(s * 0.4), 1.5, AT[1] + (tall ? 1.95 : 1.62)],
    look: [AT[0], 1.27, AT[1]],
    fov: tall ? 62 : 46,
  }),
  slam: (s, tall) => ({
    at: [AT[0] + 0.55, 1.28 + 0.03 * s, AT[1] + (tall ? 1.7 : 1.25)],
    look: [AT[0] - 0.02, 1.16, AT[1]],
    fov: (tall ? 58 : 42) + 3 * s,
  }),
  crowd: (s, tall) => ({
    at: [AT[0] - 0.9 + 0.35 * s, 1.35 + 0.05 * s, AT[1] + 1.9],
    look: [AT[0], 1.45, AT[1] - 0.6],
    fov: tall ? 74 : 54,
  }),
  toast: (s, tall) => ({
    at: [AT[0] + 0.1, 1.42, AT[1] + (tall ? 1.9 : 1.55) - 0.08 * s],
    look: [AT[0], 1.42, AT[1]],
    fov: tall ? 66 : 48,
  }),
  glasses: (s, tall) => ({
    at: [AT[0] - 0.15 + 0.1 * s, 1.3, AT[1] + (tall ? 1.7 : 1.4)],
    look: [AT[0], 1.5, AT[1]],
    fov: tall ? 66 : 50,
  }),
  /** Up from under him, so that there is room for what comes. */
  burp: (s, tall) => {
    const k = Math.min(1, Math.max(0, (s - 1.4) / 0.6));
    return {
      at: [AT[0] - 0.95 + 0.25 * k, 1.35 - 0.2 * k, AT[1] + 1.75 + 0.25 * k],
      look: [AT[0] + 0.28, 1.4 + 0.27 * k, AT[1] - 0.05],
      fov: (tall ? 58 : 40) + 12 * k,
    };
  },
  /** Once round all of them while they clap. */
  round: (s, tall) => {
    const a = -0.95 + s * 0.27;
    return {
      at: [AT[0] + Math.sin(a) * 2.05, 1.5 + 0.04 * s, AT[1] + Math.cos(a) * 2.05],
      look: [AT[0], 1.35, AT[1] - 0.25],
      fov: tall ? 74 : 56,
    };
  },
};

export class RebelBarScene extends StageScene<RebelBarStatus> {
  /** The one button of the game is held. */
  holds = false;
  touch = true;
  onTale: (e: BarEvent | { type: 'burp' } | { type: 'over' }) => void = () => {};
  readonly run: BarRun;
  protected views = VIEWS;
  private bar: BikerBar | null = null;
  private folk: BarFolk | null = null;
  private fire = new FireBreath(160);
  private glasses = new Map<string, THREE.Object3D[]>();
  private drink: Drink = 'gasoline';
  private since = 0;
  /** The hands on the drum, a little behind the rules, so they never jump. */
  private hands = 0;
  private burnt = false;

  constructor(canvas: HTMLCanvasElement, opts: StageOpts & { step?: BarStep } = {}) {
    super(
      canvas,
      { size: SIZE, eye: [0.8, 1.7, -0.9], far: 420, exposure: 1.22, dark: '#120805' },
      opts,
    );
    this.run = newBar(opts.step);
    this.scene.add(this.fire.group);
    this.enter();
  }

  protected build() {
    const few = this.phone;
    const fine = !few;
    later(() => {
      const photos = new THREE.TextureLoader().load('/biker-bar/riders.webp');
      photos.colorSpace = THREE.SRGBColorSpace;
      photos.anisotropy = 8;
      this.bar = bikerBar(photos, { fine, size: SIZE, lamps: few ? 'few' : 'most' });
      this.bar.dress(this.env);
      this.scene.add(this.bar.group);
      if (few) return;
      // The lamp somebody has pulled over the drum.
      const lamp = new THREE.SpotLight('#ffdcae', 56, 0, 0.72, 0.7, 1.6);
      lamp.name = 'live';
      lamp.position.set(AT[0] * SIZE, 5.4, (AT[1] + 0.3) * SIZE);
      lamp.target.position.set(AT[0] * SIZE, 0, AT[1] * SIZE);
      lamp.castShadow = true;
      lamp.shadow.mapSize.set(1024, 1024);
      lamp.shadow.normalBias = 0.03;
      this.scene.add(lamp, lamp.target);
    });
    later(() => {
      if (!this.bar) return;
      this.folk = barFolk(this.env, this.bar.lamp, { fine: false, few, without: ACTS });
      this.inside.add(this.folk.group);
    });
    later(() => {
      const k = new Kit(fine);
      oilDrum(k, place(AT[0], 0, AT[1]));
      drinks(k, place(-0.5, 1.09, -5));
      const things = new THREE.Mesh(k.done(), skin(this.env, fine));
      things.castShadow = things.receiveShadow = true;
      this.inside.add(things);
    });
    const rider = (nr: number, near = false) =>
      rebelRobot('plain', this.env, (DUST_RIDERS_GANG[nr] as Biker).choice, near && fine);
    const { stand, aside } = DRUM;
    later(() =>
      this.add(
        'you',
        new Actor(yourBody(this.env, fine), { at: YOUR_PLACE, yaw: PI / 2 }, undefined, true),
      ),
    );
    for (const [name, nr] of [
      ['anvil', ANVIL],
      ['bulldog', BULLDOG],
    ] as const)
      later(() =>
        this.add(
          name,
          new Actor(
            rider(nr, true),
            { at: [AT[0] + stand, AT[1] + aside], yaw: -PI / 2 },
            undefined,
            true,
          ),
        ),
      );
    for (const { name, nr, a, r } of CROWD)
      later(() => this.add(name, new Actor(rider(nr), { at: round(a, r), yaw: a + PI })));
    later(() =>
      this.add(
        'bird',
        new Actor(
          rebelRobot('plain', this.env, BIKER_LOOK, false),
          { at: round(BIRD.a, BIRD.r), yaw: BIRD.a + PI },
          undefined,
          true,
        ),
      ),
    );
    // A glass in the hand of whoever drinks: one of each, and only one shows.
    later(() => {
      const stuff = skin(this.env, fine);
      for (const name of ['you', 'bulldog'])
        this.glasses.set(
          name,
          (['gasoline', 'oil', null] as const).map((of) => {
            const k = new Kit(fine);
            shotGlass(k, new THREE.Matrix4(), of);
            const m = new THREE.Mesh(k.done(), stuff);
            m.position.set(0.012, -0.12, 0.045);
            m.rotation.x = PI / 2;
            m.visible = false;
            this.who(name).fist.add(m);
            return m;
          }),
        );
    });
  }

  private enter() {
    this.since = 0;
    const beats = TALKS[this.run.part];
    if (beats) this.begin(beats);
    else this.talk = null;
  }
  private go(events: BarEvent[]) {
    for (const e of events) {
      this.onTale(e);
      if (e.type === 'part') this.enter();
    }
    if (this.run.part === 'done') this.onTale({ type: 'over' });
  }
  protected onBeat(beat: Beat | null) {
    this.burnt = false;
    // The next part begins with the next step: this one is still being left.
    if (!beat) this.talk = null;
  }
  answer(id: string) {
    if (id === 'oil' || id === 'both') this.drink = 'oil';
    if (id === 'gasoline') this.drink = 'gasoline';
    super.answer(id);
  }
  retry() {
    retryBar(this.run);
    this.say();
  }

  /* ── Everybody ────────────────────────────────────────────── */

  /** What somebody of the crowd does. */
  private crowd(name: string, nr: number, t: number): Stance {
    const { run } = this;
    const beat = this.talk?.beat;
    if (beat?.who === name) return this.gesture(beat.gesture, t, nr);
    if (name === 'hammer') return CROSSED;
    const loud = beat?.id === 'applause' || beat?.id === 'roar' || beat?.id === 'burp';
    if (loud && (beat?.id !== 'burp' || (this.talk?.s ?? 0) > FIRE[0] + 0.5))
      return nr % 3 === 1 ? fistUp(t, nr) : clap(t, nr);
    if (run.part === 'wrestle')
      return Math.abs(this.hands) > 0.5 || nr % 2 ? fistUp(t * 0.8, nr) : clap(t * 0.7, nr);
    const s = nr % 2 ? LAZY : CROSSED;
    return { ...s, look: [0.03, 0.12 * Math.sin(t * 0.5 + nr * 2), 0.03 * Math.sin(t * 0.8 + nr)] };
  }
  private gesture(name: string | undefined, t: number, nr: number): Stance {
    if (name === 'points') return points(t);
    if (name === 'laughs') return laughs(t);
    if (name === 'cross') return CROSSED;
    if (name === 'shakes') return shakesArm(t);
    if (name === 'swallows') return SWALLOWS;
    return speaks(t, nr);
  }

  protected act(dt: number) {
    const { run } = this;
    if (dt > 0) {
      this.since += dt;
      if (!this.talk?.beat && run.part !== 'wrestle' && run.part !== 'done') this.go(nextPart(run));
      else this.go(stepBar(run, this.holds, dt));
    }
    const t = this.clock;
    this.bar?.update(t);
    this.folk?.update(t);
    const beat = this.talk?.beat ?? null;
    const s = this.talk?.s ?? 0;
    CROWD.forEach(({ name, nr }) => {
      this.who(name).toward(this.crowd(name, nr, t), dt);
    });
    this.birdAndYou(beat, s, t, dt);
    this.atTheDrum(beat, s, t, dt);
    this.burn(beat, s, dt);
  }

  /** In through the hole, side by side; the bird goes to his old friends. */
  private birdAndYou(beat: Beat | null, s: number, t: number, dt: number) {
    const [bird, you] = [this.who('bird'), this.who('you')];
    const comes = beat?.id === 'door';
    const k = comes ? ease(s / WALK.time) : 1;
    const walk = comes ? Math.min(1, s * 3) * ease((WALK.time - s) / 0.7) : 0;
    const step = (a: Actor, to: [number, number], yaw: number, off: number) => {
      const [x, z] = wayIn(to, k, off);
      const [x1, z1] = wayIn(to, Math.min(1, k + 0.01), off);
      const [x0, z0] = wayIn(to, Math.min(1, k + 0.01) - 0.01, off);
      a.group.position.set(x, 0, z);
      const way = Math.atan2(x1 - x0, z1 - z0);
      const turn = ease((k - 0.86) / 0.14);
      a.group.rotation.y = way + turn * Math.atan2(Math.sin(yaw - way), Math.cos(yaw - way));
    };
    step(bird, round(BIRD.a, BIRD.r), BIRD.a + PI, 0.55);
    step(you, YOUR_PLACE, PI / 2, -0.45);
    if (comes) {
      bird.lay(strides(t, walk, 0.4));
      you.lay(strides(t, walk, 0));
      return;
    }
    const loud = beat?.id === 'applause' || beat?.id === 'roar' || this.run.part === 'wrestle';
    const does = beat?.who === 'bird' ? this.gesture(beat.gesture, t, 7) : loud ? clap(t, 7) : LAZY;
    bird.toward(does, dt);
  }

  private atTheDrum(beat: Beat | null, s: number, t: number, dt: number) {
    const { run, hands } = this;
    const [you, anvil, bulldog] = [this.who('you'), this.who('anvil'), this.who('bulldog')];
    const drinking = run.part === 'drinks' || run.part === 'done';
    const put = (a: Actor, at: [number, number], yaw: number) => {
      a.group.position.set(at[0], 0, at[1]);
      a.group.rotation.y = yaw;
    };
    const drum: [number, number] = [AT[0] + DRUM.stand, AT[1] + DRUM.aside];
    put(drinking ? anvil : bulldog, ASIDE, -1.35);
    put(drinking ? bulldog : anvil, drum, -PI / 2);

    const game = run.game;
    if (run.part === 'wrestle' || beat?.id === 'slam') {
      const want = game?.at ?? 1;
      this.hands += (want - hands) * Math.min(1, dt * 16);
      // Whoever has the worse of it shows it.
      const [mine, his] = [
        0.45 + 0.5 * Math.max(0, -this.hands) + (this.holds ? 0.25 : 0),
        game?.mood === 'tires' ? 0.95 : 0.35 + 0.5 * Math.max(0, this.hands),
      ];
      you.toward(atDrum(this.hands, Math.min(1, mine), t), dt, 14);
      anvil.toward(atDrum(-this.hands, Math.min(1, his), t + 1), dt, 14);
      you.wrestle(this.hands, 1);
      anvil.wrestle(-this.hands, -1);
      bulldog.toward(clap(t, 3), dt);
      return;
    }
    if (!drinking) this.hands = 0;
    const loud = beat?.id === 'roar' || beat?.id === 'applause';
    if (beat?.id !== 'door') you.toward(this.yours(beat, s, t), dt);
    const other = (who: Rebel, nr: number, a: Actor) =>
      a.toward(
        beat?.who === who
          ? this.gesture(beat.gesture, t, nr)
          : loud
            ? who === 'anvil' && beat?.id === 'roar'
              ? shakesArm(t)
              : clap(t, nr)
            : LAZY,
        dt,
      );
    if (drinking) {
      other('anvil', 5, anvil);
      if (beat?.gesture === 'burp') bulldog.lay(burpAt(s));
      else bulldog.toward(this.drinks(beat, s) ?? this.bulldog(beat, t), dt, 9);
    } else {
      other('anvil', 5, anvil);
      other('bulldog', 3, bulldog);
    }
    this.pour(beat, s);
  }
  private bulldog(beat: Beat | null, t: number): Stance {
    if (beat?.who === 'bulldog') return this.gesture(beat.gesture, t, 3);
    return beat?.id === 'applause' ? laughs(t) : GLASS_LOW;
  }
  /** The glass goes up, and down in one. */
  private drinks(beat: Beat | null, s: number): Stance | null {
    if (beat?.gesture === 'toast') return s < 0.4 ? GLASS_LOW : TOAST;
    if (beat?.gesture === 'down')
      return stanceAt(
        [
          [0, GLASS_LOW],
          [0.45, DOWN_IN_ONE],
          [1.1, DOWN_IN_ONE],
          [1.6, GLASS_LOW],
        ],
        s,
      );
    return null;
  }
  private yours(beat: Beat | null, s: number, t: number): Stance {
    const drinks = this.drinks(beat, s - 0.12);
    if (drinks) return drinks;
    if (beat?.id === 'burp') return s < 1 ? DOWN_IN_ONE : { ...LAZY, lean: -0.16 };
    if (beat?.id === 'roar') return fistUp(t, 0);
    if (beat?.id === 'applause') return s < 2.4 ? fistUp(t, 0) : LAZY;
    return stance({ look: [0, 0.06 * Math.sin(t * 0.7), 0] });
  }
  private pour(beat: Beat | null, s: number) {
    const drinking = this.run.part === 'drinks';
    const gone =
      (beat?.gesture === 'down' && s > 0.8) ||
      ['good', 'applause', 'swallows'].includes(beat?.id ?? '') ||
      (beat?.id === 'burp' && s > 0.5);
    const has =
      drinking && ['toast', 'first', 'good', 'second', 'wait', 'burp'].includes(beat?.id ?? '');
    for (const [name, [gasoline, oil, empty]] of this.glasses) {
      const drops = beat?.id === 'burp' && s > 1.2 && name === 'bulldog';
      gasoline.visible = has && !gone && this.drink === 'gasoline';
      oil.visible = has && !gone && this.drink === 'oil';
      empty.visible = has && gone && !drops;
    }
  }

  /** The flame out of his mouth, at the roof. */
  private burn(beat: Beat | null, s: number, dt: number) {
    const tall = this.renderer.domElement.height;
    this.fire.update(dt, [], tall);
    if (beat?.gesture !== 'burp' || s < FIRE[0] || s > FIRE[1]) return;
    if (!this.burnt) {
      this.burnt = true;
      this.onTale({ type: 'burp' });
    }
    const { head } = this.who('bulldog').body;
    head.updateWorldMatrix(true, false);
    const at = new THREE.Vector3(0, 0, 0.13).applyMatrix4(head.matrixWorld);
    const way = new THREE.Vector3(0, 0.1, 1.1).applyMatrix4(head.matrixWorld).sub(at).normalize();
    // It comes with a jolt, and dies away.
    const k = Math.min(1, (s - FIRE[0]) / 0.18) * Math.min(1, (FIRE[1] - s) / 0.5);
    this.fire.blow(at, way, 0.35 + 0.6 * k, dt);
  }

  protected watch() {
    return { view: VIEWS.drum, s: this.since };
  }
  protected extra(): RebelBarStatus {
    const { run } = this;
    const g = run.game;
    return {
      part: run.part,
      game:
        g && run.part === 'wrestle'
          ? {
              at: Math.round(g.at * 50) / 50,
              breath: Math.round(g.breath * 50) / 50,
              spent: g.spent,
              tired: g.mood === 'tires',
              hint: barHint(run, this.touch),
            }
          : null,
      again: canRetry(run),
    };
  }
  dispose() {
    this.fire.dispose();
    super.dispose();
  }
}
