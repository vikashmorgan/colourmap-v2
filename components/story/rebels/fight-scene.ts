/**
 * Your first fight in an arena, drawn (docs/specs/drive-story-rebels.md): the gang round the pit, you and
 * Hammer in it. The rules are lib/art/fist-fight.ts, how they move lib/art/fist-moves.ts, what is said
 * lib/art/rebel-pit.ts.
 */

import * as THREE from 'three';
import { Sparks, Streaks } from '@/components/blade/light';
import { Kit, place, type Stuff, skin } from '@/components/lake/kit';
import { type Biker, DUST_RIDERS_GANG } from '@/components/mothership/biker-cast';
import { rebelRobot } from '@/components/mothership/rebel-robot';
import { yourBody } from '@/components/mothership/your-robot';
import { PARKED, TALL } from '@/components/ride/bike-kit';
import { buildHoverBike } from '@/components/ride/hover-bike';
import { BIKER_LOOK } from '@/components/riders/buzzard';
import { later } from '@/components/space/slices';
import { SIZE } from '@/lib/art/biker-bar';
import type { BikeId } from '@/lib/art/bikes';
import { canFinish, duck, fightHint, finish, punch } from '@/lib/art/fist-fight';
import { DOWN_AT, guard, hisMove, type Move, triumphs, yourMove } from '@/lib/art/fist-moves';
import {
  canStandUp,
  newPit,
  nextInPit,
  type PitEvent,
  type PitPart,
  type PitRun,
  pitTalk,
  standUp,
  stepPit,
} from '@/lib/art/rebel-pit';
import {
  CROSSED,
  clap,
  fistUp,
  LAZY,
  laughs,
  points,
  type Stance,
  speaks,
  stance,
  strides,
} from '@/lib/art/stance';
import type { Beat } from '@/lib/art/talk';
import { Actor } from './actor';
import { fromFar } from './far-bike';
import { MECHANIC } from './overall';
import { BIKES, bikersPit, PIT, type Pit } from './pit';
import { type StageOpts, StageScene, type View } from './stage';

export interface PitStatus {
  part: PitPart;
  fight: { you: number; him: number; big: boolean; shows: boolean; hint: string } | null;
  /** You are down, and may get up again. */
  again: boolean;
}
type XZ = [number, number];
const PI = Math.PI;
/** Half of how far they stand from each other, fists up. */
const APART = 0.6;
/** Everything slows down for the big one (how much, and for how long once it has landed, s). */
const SLOW = { by: 0.32, after: 0.8 } as const;
const [LEAD, HOUND, BELL, BULLDOG, HAMMER, ANVIL] = [0, 1, 2, 3, 4, 5];
/** Who watches: by the angle round the pit, on the planks. On a phone only the first. */
const CROWD: { name: string; nr: number; a: number; r: number }[] = [
  { name: 'leader', nr: LEAD, a: PI - 0.02, r: 3.7 },
  { name: 'bulldog', nr: BULLDOG, a: PI + 0.36, r: 3.75 },
  { name: 'anvil', nr: ANVIL, a: PI - 0.4, r: 3.75 },
  { name: 'bell', nr: BELL, a: PI + 0.78, r: 3.8 },
  { name: 'hound', nr: HOUND, a: PI - 0.8, r: 3.8 },
];
const BIRD = { a: PI + 1.22, r: 3.7 };
const FIXER = { a: PI - 1.24, r: 3.75 };
const HIS_WAY: BikeId[] = ['bagger', 'cruiser', 'chopper', 'nomad'];
const ease = (u: number) => {
  const k = Math.max(0, Math.min(1, u));
  return k * k * (3 - 2 * k);
};
/** Rags wound round his hands for it. */
function wrapped(k: Kit, colour: string) {
  const rag: Stuff = { colour, metal: 0, rough: 0.9, wood: -1 };
  k.add(
    new THREE.SphereGeometry(1, 20, 14).scale(0.074, 0.088, 0.08),
    rag,
    place(0, -0.105, 0.016),
  );
  for (let i = 0; i < 5; i++)
    k.add(
      new THREE.TorusGeometry(0.052 + 0.007 * Math.sin((i + 0.5) * 0.7), 0.013, 8, 20)
        .rotateX(PI / 2)
        .rotateZ(0.2 * (i % 2 ? 1 : -1)),
      rag,
      place(0, 0.012 - i * 0.024, 0.01),
    );
}

export class FightScene extends StageScene<PitStatus> {
  onTale: (e: PitEvent | { type: 'thud' } | { type: 'leave' }) => void = () => {};
  readonly run: PitRun;
  protected views: Record<string, View> = {
    enter: (s, tall) => ({
      at: [2.1 - 0.1 * s, 1.25 + 0.1 * s, 1.9 + 0.05 * s],
      look: [(tall ? -0.95 : -0.5) + 0.1 * s, 1.15, -0.4],
      fov: tall ? 84 : 54,
    }),
    ready: (s, tall) => ({
      at: [-0.2 + 0.1 * s, 0.5 + 0.1 * s, tall ? 2.9 : 2.5],
      look: [0, 1.15, -0.2],
      fov: tall ? 66 : 50,
    }),
    /** Over your shoulder on the wide side, so that you see his whole arm. It breathes with them. */
    fight: (s, tall) => {
      const a = -0.5 + 0.1 * Math.sin(s * 0.23) + 0.9 * this.close;
      const r = (tall ? 3 : 2.35) - 0.5 * this.close;
      return {
        at: [Math.sin(a) * r, 1.5 - 0.35 * this.close, Math.cos(a) * r],
        look: [0.1 + 0.2 * this.close, 1.24, 0],
        fov: (tall ? 66 : 46) - 4 * this.close,
      };
    },
    falls: (s, tall) => ({
      at: [0.5 + 0.12 * s, 0.75 + 0.22 * s, (tall ? 2.95 : 2.3) - 0.05 * s],
      look: [0.75 + (tall ? 0.75 : 0.3) * Math.min(1, s), 0.95 - 0.2 * Math.min(1.6, s), 0],
      fov: tall ? 72 : 52,
    }),
    floor: (s, tall) => ({
      at: [1.75 + 0.03 * s, 1.35, 1.35],
      look: [2.12, 0.25, -0.05],
      fov: (tall ? 50 : 38) + s,
    }),
    round: (s, tall) => {
      const a = -0.7 + s * 0.2;
      return {
        at: [Math.sin(a) * 2.6, 1.35 + 0.05 * s, Math.cos(a) * 2.6],
        look: [-0.2, 1.3, -0.6],
        fov: tall ? 76 : 58,
      };
    },
  };
  private pit: Pit | null = null;
  private sparks = new Sparks(260);
  private streaks = new Streaks(300);
  private bolts: { m: THREE.Object3D; v: THREE.Vector3; w: number }[] = [];
  private since = 0;
  /** How near the camera has come for the big one (0 to 1), and how long all is slow (s). */
  private close = 0;
  private slow = 0;
  private shake = 0;
  private landed = false;

  constructor(canvas: HTMLCanvasElement, opts: StageOpts & { won?: boolean } = {}) {
    super(
      canvas,
      { size: SIZE, eye: [0, 1.6, 0.4], far: 420, exposure: 1.2, dark: '#120805' },
      opts,
    );
    this.run = newPit(opts.won ?? false);
    this.scene.add(this.streaks.mesh);
    this.enter();
  }

  protected build() {
    const few = this.phone;
    const fine = !few;
    later(() => {
      this.pit = bikersPit({ fine, few, size: SIZE });
      this.pit.dress(this.env);
      this.scene.add(this.pit.group);
    });
    const rider = (nr: number, near = false) =>
      rebelRobot('plain', this.env, (DUST_RIDERS_GANG[nr] as Biker).choice, near && fine);
    const onPlank = (name: string, a: number, r: number, body: ReturnType<typeof rider>) => {
      const him = this.add(
        name,
        new Actor(body, { at: [Math.sin(a) * r, Math.cos(a) * r], yaw: a + PI }),
      );
      him.group.position.y = PIT.plank;
    };
    for (const { name, nr, a, r } of CROWD.slice(0, few ? 3 : 5))
      later(() => onPlank(name, a, r, rider(nr)));
    later(() => onPlank('bird', BIRD.a, BIRD.r, rebelRobot('plain', this.env, BIKER_LOOK, false)));
    if (!few)
      later(() =>
        onPlank('mechanic', FIXER.a, FIXER.r, rebelRobot('plain', this.env, MECHANIC, false)),
      );
    BIKES.slice(few ? 1 : 0, few ? 3 : 4).forEach((a, i) =>
      later(() => {
        const near = buildHoverBike(this.env, false, HIS_WAY[i]);
        near.update({ ...PARKED, t: i, burn: 0.12 });
        const b = fromFar(near.group);
        b.scale.setScalar(1 / TALL);
        b.position.set(
          Math.sin(a) * (PIT.out + 0.9),
          PIT.plank - 0.1,
          Math.cos(a) * (PIT.out + 0.9),
        );
        b.rotation.y = a + PI + 0.25 * (i % 2 ? 1 : -1);
        this.inside.add(b);
      }),
    );
    const fighter = (name: string, x: number, body: ReturnType<typeof rider>, rag: string) =>
      later(() => {
        const a = this.add(
          name,
          new Actor(body, { at: [x, 0], yaw: x < 0 ? PI / 2 : -PI / 2 }, undefined, true),
        );
        const stuff = skin(this.env, fine);
        for (const arm of body.arms) {
          const k = new Kit(fine);
          wrapped(k, rag);
          const m = new THREE.Mesh(k.done(), stuff);
          m.castShadow = true;
          arm.tip.add(m);
        }
        a.group.rotation.order = 'YXZ';
      });
    fighter('you', -APART, yourBody(this.env, fine), '#c9b48c');
    fighter('hammer', APART, rider(HAMMER, true), '#8a3a24');
    later(() => {
      // What comes off him at the end.
      const nut = new Kit(fine);
      const iron: Stuff = { colour: '#c9a878', metal: 1, rough: 0.35 };
      nut.add(new THREE.CylinderGeometry(0.026, 0.026, 0.018, 6), iron);
      nut.add(new THREE.CylinderGeometry(0.012, 0.012, 0.06, 8), iron, place(0, -0.03, 0));
      const [geo, stuff] = [nut.done(), skin(this.env, false)];
      for (let i = 0; i < 14; i++) {
        const m = new THREE.Mesh(geo, stuff);
        m.scale.setScalar(0.8 + 0.5 * ((i * 0.37) % 1));
        m.visible = false;
        this.inside.add(m);
        this.bolts.push({ m, v: new THREE.Vector3(), w: 0 });
      }
    });
  }

  private enter() {
    this.since = 0;
    const beats = pitTalk(this.run);
    if (beats) this.begin(beats);
    else this.talk = null;
  }
  protected onBeat(beat: Beat | null) {
    if (!beat) this.talk = null;
  }
  private go(events: PitEvent[]) {
    for (const e of events) {
      this.onTale(e);
      if (e.type === 'part') this.enter();
      if (e.type === 'hit') this.struck('hammer', e.hard, e.punch === 'haymaker', e.guarded);
      if (e.type === 'hurt') this.struck('you', e.hard, false, false);
    }
    if (this.run.part === 'done') this.onTale({ type: 'leave' });
  }

  /* ── Your buttons ─────────────────────────────────────────── */

  punch = () => this.run.part === 'fight' && punch(this.run.fight);
  duck = () => this.run.part === 'fight' && duck(this.run.fight);
  big = () => this.run.part === 'fight' && finish(this.run.fight);
  retry() {
    if (standUp(this.run)) this.since = 0;
    this.say();
  }

  /* ── What a punch does ────────────────────────────────────── */

  private struck(who: 'you' | 'hammer', hard: number, big: boolean, guarded: boolean) {
    const at = this.who(who).face();
    const way = new THREE.Vector3(who === 'hammer' ? 1 : -1, 0.25, 0);
    if (guarded) at.addScaledVector(way, -0.42).y -= 0.12;
    const thrown = way.clone().multiplyScalar(guarded ? -1 : 1);
    this.sparks.burst(at, big ? 90 : Math.round(8 + 26 * hard), big ? 13 : 5 + 5 * hard, thrown);
    this.shake = Math.max(this.shake, big ? 1 : hard * 0.45);
    if (!big) return;
    this.slow = SLOW.after;
    this.landed = false;
    const from = this.who('hammer').group.position;
    this.bolts.forEach(({ m, v }, i) => {
      m.visible = true;
      m.position.set(from.x, 1.35 + 0.3 * ((i * 0.61) % 1), 0.1 * Math.sin(i));
      const a = i * 2.4;
      v.set(1.3 + 1.1 * Math.cos(a), 2.2 + 1.8 * ((i * 0.37) % 1), 1.5 * Math.sin(a));
      this.bolts[i].w = 9 + i;
    });
  }
  private fly(dt: number) {
    for (const { m, v, w } of this.bolts) {
      if (!m.visible) continue;
      v.y -= 9 * dt;
      m.position.addScaledVector(v, dt);
      if (m.position.y < 0.03) {
        m.position.y = 0.03;
        v.set(v.x * 0.5, Math.abs(v.y) * 0.35, v.z * 0.5);
      }
      const rolls = v.length();
      if (rolls > 0.3)
        m.rotation.set(m.rotation.x + w * dt, m.rotation.y, m.rotation.z + w * 0.6 * dt);
    }
  }

  /* ── Everybody ────────────────────────────────────────────── */

  protected act(real: number) {
    const { run } = this;
    const { fight } = run;
    const big = fight.you.act === 'haymaker' && !fight.over;
    this.slow = Math.max(0, this.slow - real);
    const dt = real * (this.slow > 0 || (big && !fight.you.done) ? SLOW.by : 1);
    if (real > 0) {
      this.since += real;
      if (run.part === 'fight') this.go(stepPit(run, dt));
      else if (run.part !== 'done' && !this.talk?.beat) this.go(nextInPit(run));
      // Once he is down the rules only count on.
      if (run.part === 'down' || run.part === 'done') fight.him.s += dt;
    }
    const near = big || this.slow > 0 ? 1 : 0;
    this.close += (near - this.close) * (1 - Math.exp(-(near ? 7 : 3) * real));
    this.shake *= Math.exp(-7 * real);
    const t = this.clock;
    this.pit?.update(t);
    const beat = this.talk?.beat ?? null;
    this.watchers(beat, t, real);
    this.fighters(beat, t, real);
    this.fly(dt);
    this.streaks.clear();
    this.sparks.draw(dt, this.streaks);
    this.streaks.flush();
  }
  private watchers(beat: Beat | null, t: number, dt: number) {
    const { fight, part } = this.run;
    const all = [...CROWD, { name: 'bird', nr: 7 }, { name: 'mechanic', nr: 9 }];
    const wild = part === 'fight' || beat?.id === 'cheer' || beat?.id === 'ready';
    for (const { name, nr } of all) {
      const a = this.cast.get(name);
      if (!a) continue;
      let does: Stance = nr % 2 ? LAZY : CROSSED;
      if (beat?.who === name) does = this.gesture(beat.gesture, t, nr);
      else if (beat?.id === 'falls') does = nr % 2 ? fistUp(t, nr) : grabs(t);
      else if (wild) {
        const hot = fight.him.hit < 0.8 || beat?.id === 'cheer';
        does = (nr + (hot ? 1 : 0)) % 2 ? fistUp(t * (hot ? 1 : 0.7), nr) : clap(t, nr);
      } else does = { ...does, look: [0.12, 0.12 * Math.sin(t * 0.5 + nr * 2), 0] };
      a.toward(does, dt);
      // Nobody stands still at a fight.
      const hop = wild ? 0.035 * Math.abs(Math.sin(t * 4.2 + nr * 1.7)) : 0;
      a.group.position.y = PIT.plank + hop;
    }
  }
  private gesture(name: string | undefined, t: number, nr: number): Stance {
    if (name === 'points') return points(t);
    if (name === 'laughs') return laughs(t);
    if (name === 'fists') return guard(t);
    return speaks(t, nr);
  }
  private fighters(beat: Beat | null, t: number, dt: number) {
    const { run } = this;
    const [you, him] = [this.who('you'), this.who('hammer')];
    if (run.part === 'meet') {
      const s = this.talk?.s ?? 0;
      const comes = beat?.id === 'enter';
      const k = comes ? ease(s / 3.4) : 1;
      const walk = comes ? Math.min(1, s * 3) * ease((3.4 - s) / 0.6) : 0;
      const from: XZ = [-0.9, 3.2];
      const fists = beat?.id === 'ready';
      const x = -APART - 0.15;
      you.group.position.set(from[0] + (x - from[0]) * k, 0, from[1] * (1 - k));
      you.group.rotation.set(0, PI + (PI / 2 - PI) * ease((k - 0.6) / 0.4), 0);
      if (walk > 0.02) you.lay(strides(t, walk));
      else you.toward(fists ? guard(t) : stance({ look: [0, 0.06 * Math.sin(t * 0.7), 0] }), dt);
      him.group.position.set(APART + 0.15, 0, 0);
      him.group.rotation.set(0, -PI / 2, 0);
      const his =
        fists || beat?.id === 'rule'
          ? guard(t * 0.9 + 1)
          : beat?.who === 'hammer'
            ? this.gesture(beat.gesture, t, 4)
            : CROSSED;
      him.toward(his, dt);
      return;
    }
    const down = run.part !== 'fight';
    const mine = yourMove(run.fight);
    const wins = down && run.fight.him.s > 0.9;
    const calm = down && beat !== null && !['falls', 'cheer'].includes(beat.id);
    this.put(you, -1, wins ? { stance: calm ? LAZY : triumphs(t), step: 0, tilt: 0 } : mine, dt);
    this.put(him, 1, hisMove(run.fight), dt);
    if (down && !this.landed && run.fight.him.s > DOWN_AT) {
      this.landed = true;
      this.shake = 0.8;
      this.onTale({ type: 'thud' });
      this.sparks.burst(him.face(), 40, 6, new THREE.Vector3(0.4, 0.8, 0));
    }
  }
  private put(a: Actor, side: -1 | 1, m: Move, dt: number) {
    const x = side * (APART - m.step);
    const g = a.group;
    const k = m.snap || dt <= 0 ? 1 : 1 - Math.exp(-14 * dt);
    // Tipped over his heels, and never through the sand.
    g.position.set(g.position.x + (x - g.position.x) * k, 0.12 * Math.sin(Math.abs(m.tilt)), 0);
    g.rotation.set(-m.tilt, (side * -PI) / 2, 0);
    if (m.snap) a.toward(m.stance, dt, 34);
    else a.toward(m.stance, dt, 12);
  }

  protected watch() {
    const { fight } = this.views;
    const j = this.shake;
    const t = this.clock;
    const view: View = (s, tall) => {
      const v = fight(s, tall);
      const [x, y, z] = v.look;
      const shaken: typeof v.look = [
        x + 0.05 * j * Math.sin(t * 61),
        y + 0.06 * j * Math.sin(t * 73 + 1),
        z,
      ];
      return { ...v, look: shaken };
    };
    return { view, s: this.since };
  }
  protected extra(): PitStatus {
    const { run } = this;
    const { fight: f } = run;
    return {
      part: run.part,
      fight:
        run.part === 'fight'
          ? {
              you: Math.round(f.you.life),
              him: Math.round(f.him.life),
              big: canFinish(f),
              shows: f.him.act === 'shows',
              hint: fightHint(f),
            }
          : null,
      again: canStandUp(run),
    };
  }
}
/** Both hands on his head: Hammer is never down. */
const grabs = (t: number): Stance =>
  stance({
    lean: 0.1,
    look: [0.22, 0.1 * Math.sin(t * 3), 0],
    hands: [
      [0.2, 1.72, 0.08],
      [-0.2, 1.72, 0.08],
    ],
    elbows: [
      [1, 0.2, 0.3],
      [-1, 0.2, 0.3],
    ],
    palms: -0.6,
  });
