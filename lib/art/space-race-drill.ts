/**
 * How the robot soldiers march before the Canyon Race (docs/specs/drive-race-parade.md). Asked
 * 2026-12-29: "work on the Russian army steps gestures … They do a mini intro at the start of the
 * race." Legs kicked straight and high, a halt with a stamp, a salute to the riders, a sharp turn, and
 * off to both sides so that the way is free. All in one time, so all of them share one pose. Pure;
 * drawn by components/space/race-army.ts.
 */

import { KICK } from './knee-dance';
import type { DroneShot } from './space-race-opening';

/** How each limb is bent (radians), as three.js turns them: below 0 is forward. */
export interface Pose {
  /** Hip, knee and ankle: left, right. */
  legs: [Bend, Bend];
  /** Shoulder, how far the elbow turns in over the chest, elbow: left, right. */
  arms: [Bend, Bend];
  /** How far the chest turns to its left, and the whole body leans forward. */
  twist: number;
  lean: number;
  /** Chin up is below 0. */
  nod: number;
  /** How far the hips are under where they stand, in leg lengths. */
  low: number;
  /** 0 to 1: the right hand at the cap. */
  salute: number;
  /** The knee dance (knee-dance.ts), this many seconds in, and how much of it shows over the rest. */
  knee?: { t: number; k: number };
}
type Bend = [number, number, number];

const RAD = Math.PI / 180;
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const blend = (a: Bend, b: Bend, k: number): Bend => [
  mix(a[0], b[0], k),
  mix(a[1], b[1], k),
  mix(a[2], b[2], k),
];

/** From a leg's hip to its ankle, on a soldier as tall as they stand by the track (m). */
export const LEG_LONG = 1.43;

interface Gait {
  /** Seconds and metres for one step. */
  beat: number;
  step: number;
  /** How high the leg goes before it comes down, and how far the knee bends on its way (radians). */
  kick: number;
  knee: number;
  /** How far the arms swing, of a full swing. */
  arms: number;
  lean: number;
}
export const GAITS = {
  /** The parade step: a straight leg up to the belt, and down flat. */
  parade: { beat: 0.5, step: 1.3, kick: 68 * RAD, knee: 24 * RAD, arms: 1, lean: -0.03 },
  /** The quick march, off to the sides. */
  quick: { beat: 0.46, step: 1.62, kick: 47 * RAD, knee: 40 * RAD, arms: 0.75, lean: 0.03 },
  /** At the double, when there is no time left. */
  double: { beat: 0.27, step: 2.1, kick: 62 * RAD, knee: 95 * RAD, arms: 0.7, lean: 0.16 },
} satisfies Record<string, Gait>;
export type GaitKind = keyof typeof GAITS;

const REST: Pose = {
  legs: [
    [0, 0, 0],
    [0, 0, 0],
  ],
  arms: [
    [0.02, 0, -0.12],
    [0.02, 0, -0.12],
  ],
  twist: 0,
  lean: -0.02,
  nod: -0.06,
  low: 0,
  salute: 0,
};
export const attention = (salute = 0): Pose => ({ ...REST, salute });

/** A foot flat on the ground, `x` metres before the hips. */
const stands = (x: number): Bend => {
  const hip = -Math.asin(x / LEG_LONG);
  return [hip, 0, -hip];
};

/** A leg in the air, `s` 0 to 1 from behind to where it lands. */
function swings(g: Gait, s: number): Bend {
  const [from, to] = [-stands(-g.step / 2)[0], -stands(g.step / 2)[0]];
  const up = ease(s / 0.56);
  // Held high for a moment, then faster and faster down.
  const down = clamp((s - 0.7) / 0.3) ** 2;
  const hip = mix(mix(from, g.kick, up), to, down);
  const knee = g.knee * Math.sin(Math.PI * clamp(s / 0.56)) ** 1.3;
  // The toe points while the leg is up, and is flat again as it lands.
  const flat = hip - knee;
  const toe = mix(flat, 24 * RAD, ease(s / 0.4) * (1 - down));
  return [-hip, knee, toe];
}

/** Arms: one across the chest with its elbow bent, the other straight back. */
const FRONT: Bend = [-42 * RAD, 52 * RAD, -92 * RAD];
const BACK: Bend = [34 * RAD, 0, -6 * RAD];
const SIDE: Bend = [0, 0, -14 * RAD];
const armAt = (f: number, far: number): Bend =>
  blend(SIDE, f > 0 ? FRONT : BACK, Math.abs(f) ** 0.7 * far);

/** Somebody on the march, `steps` steps in: at 0, 2, 4 … the left foot lands, at 1, 3, 5 … the right. */
export function marching(kind: GaitKind, steps: number): Pose {
  const g = GAITS[kind];
  const leg = (late: number): Bend => {
    const u = (((steps + late) % 2) + 2) % 2;
    return u < 1 ? stands(g.step * (0.5 - u)) : swings(g, u - 1);
  };
  const u = steps - Math.floor(steps);
  const c = Math.cos(Math.PI * steps);
  return {
    legs: [leg(0), leg(1)],
    arms: [armAt(-c, g.arms), armAt(c, g.arms)],
    twist: -0.1 * c * g.arms,
    lean: g.lean,
    nod: -0.08 - g.lean,
    low: 1 - Math.cos(Math.asin((g.step * (0.5 - u)) / LEG_LONG)),
    salute: 0,
  };
}

/** From one pose into another. */
export function between(a: Pose, b: Pose, k: number): Pose {
  if (k <= 0) return a;
  if (k >= 1) return b;
  const dance = b.knee ?? a.knee;
  return {
    ...(dance && { knee: { t: dance.t, k: mix(a.knee?.k ?? 0, b.knee?.k ?? 0, k) } }),
    legs: [blend(a.legs[0], b.legs[0], k), blend(a.legs[1], b.legs[1], k)],
    arms: [blend(a.arms[0], b.arms[0], k), blend(a.arms[1], b.arms[1], k)],
    twist: mix(a.twist, b.twist, k),
    lean: mix(a.lean, b.lean, k),
    nod: mix(a.nod, b.nod, k),
    low: mix(a.low, b.low, k),
    salute: mix(a.salute, b.salute, k),
  };
}

/** One knee up and the boot down hard beside the other, `k` 0 to 1. */
function stamp(p: Pose, side: 0 | 1, k: number): Pose {
  if (k <= 0 || k >= 1) return p;
  const up = Math.sin(Math.PI * clamp(k) ** 0.8) ** 1.4;
  const legs: Pose['legs'] = [p.legs[0], p.legs[1]];
  const [hip, knee, ankle] = legs[side];
  legs[side] = [hip - 62 * RAD * up, knee + 88 * RAD * up, ankle - 16 * RAD * up];
  return { ...p, legs };
}

/** Where in the dance the film joins them: four kicks, then the leap that shows their backs, and the
 * one that brings them round again. */
export const DANCE_FROM = 4 * KICK;

/** How long each gesture takes (s). */
export const TAKES = { halt: 0.42, salute: 0.26, turn: 0.46, about: 0.62 };

/** Where they stand while they salute: files left and right of the middle, ranks behind each other.
 * Metres from the start line and from the middle of the way. */
export const BLOCK = { files: 3, wide: 2.1, first: 1.05, front: -4.6, deep: 2.6 };
export const RANKS = { desk: 4, phone: 2 };
/** The generals: the rank behind the first, these files on both sides of the middle. */
export const GENERALS = { rank: 1, files: 2 };
/** The officer, before the middle of the first rank (m). */
const OFFICER = { before: 3.4, side: 0.05 };
/** How far from the middle the nearest file stands once the way is free (m): before the crowd, whom they hold
 * back at the line, and past every rider on the grid. */
export const EDGE = 16.5;
/** And how far once the riders come, past every lane: they step back with the crowd (openAt). */
export const ASIDE = 29.4;

export interface Soldier {
  /** Metres from the start line, and to the left, where he salutes the riders. */
  at: [along: number, left: number];
  /** Which way he goes off: 1 left, -1 right. */
  side: 1 | -1;
  officer: boolean;
  /** Which of the heads he has. */
  look: number;
  /** One of the generals, who stand among them behind the first rank. */
  general: boolean;
}

export function soldiers(phone = false): Soldier[] {
  const out: Soldier[] = [
    {
      at: [BLOCK.front - OFFICER.before, -OFFICER.side],
      side: -1,
      officer: true,
      look: 0,
      general: false,
    },
  ];
  const ranks = phone ? RANKS.phone : RANKS.desk;
  for (let rank = 0; rank < ranks; rank++)
    for (let file = 0; file < BLOCK.files; file++)
      for (const side of [1, -1] as const)
        out.push({
          at: [BLOCK.front + rank * BLOCK.deep, side * (BLOCK.first + file * BLOCK.wide)],
          side,
          officer: false,
          look: (rank * 2 + file + (side > 0 ? 0 : 1)) % 3,
          general: rank === GENERALS.rank && file < GENERALS.files,
        });
  return out;
}

/** When they do what, in seconds from the first picture of the film. */
export interface Drill {
  /** The last step lands. Before it they march, from up the way. */
  halt: number;
  /** They are up at the cap from here to here. */
  salute: [number, number];
  /** They dance on their knees from here to here, when the film shows it. */
  dance: [number, number] | null;
  /** They turn to the sides, already this far from the middle (m), and are there at `there`. */
  leave: number;
  apart: number;
  there: number;
}

/** The count after the film (s). */
const COUNT = 3;
/** The whole drill for a film that shows them, and a short one for a film already seen. */
export function drillFor(shots: DroneShot[]): Drill {
  let at = 0;
  const cut = new Map<string, number>();
  for (const s of shots) {
    cut.set(s.id, at);
    at += s.secs;
  }
  const show = cut.get('army');
  if (show === undefined)
    return {
      halt: -9,
      salute: [-9, 0.5],
      dance: null,
      leave: 0.75,
      apart: 9,
      there: at + COUNT - 0.5,
    };
  const { halt } = TAKES;
  const stop = show + 2.5;
  const past = show + (shots.find((s) => s.id === 'army')?.secs ?? 0);
  const knee = shots.find((s) => s.id === 'knee')?.secs ?? 0;
  const leave = past + knee + 0.3;
  return {
    halt: stop,
    salute: [stop + halt + 0.3, knee ? past : leave - 0.05],
    dance: knee ? [past, past + knee] : null,
    leave,
    apart: 0,
    there: at + COUNT - 0.3,
  };
}

/** Where all of them are and what they do, at one moment. */
export interface Moment {
  /** Metres up the way from where they salute, and out to their own side. */
  ahead: number;
  out: number;
  /** Which way they face: 0 the riders, 1 out to their side, -1 in over the way. */
  turn: number;
  pose: Pose;
  /** The officer, who is a little before them in all he does. */
  officer: Pose;
  /** How many boots have come down so far. */
  boots: number;
}

/** Whole steps they march up before the halt; until then they stand and wait up the way, however long the
 * film is. */
export const MARCH_UP = 22;

/** Seconds the officer is before the others. */
const EARLY = 0.42;

const all = (over: Omit<Moment, 'officer'>): Moment => ({ officer: over.pose, ...over });

/** The drill at second `t`. `cut` is when the film was ended before its time, if it was. */
export function drillAt(d: Drill, t: number, cut: number | null = null): Moment {
  const wide = EDGE - BLOCK.first;
  if (cut !== null && t > cut && cut < d.there - 1.6) {
    // No time left: at the double, straight to where they should be.
    const was = drillAt(d, cut);
    const g = GAITS.double;
    const secs = Math.min(3, d.there - cut);
    const k = clamp((t - cut) / secs);
    const [ahead, out] = [was.ahead * (1 - k), mix(was.out, wide, k)];
    const over = t - cut - secs;
    const way = Math.atan2(wide - was.out, was.ahead) / (Math.PI / 2);
    if (over < 0) {
      return all({
        ahead,
        out,
        turn: mix(was.turn, way, ease((t - cut) / 0.25)),
        pose: between(was.pose, marching('double', (t - cut) / g.beat), ease((t - cut) / 0.2)),
        boots: was.boots + Math.floor((t - cut) / g.beat),
      });
    }
    return guard(wide, over, marching('double', secs / g.beat), was.boots + 11, way);
  }

  const parade = GAITS.parade;
  if (t < d.halt) {
    // Counted back from the halt, so that the last boot lands on it.
    const steps = Math.max(-MARCH_UP, (t - d.halt) / parade.beat);
    return all({
      // Half a step after the last boot has landed the body is over it.
      ahead: (-steps + 0.5) * parade.step,
      out: 0,
      turn: 0,
      pose: between(attention(), marching('parade', steps), ease((steps + MARCH_UP) / 0.8)),
      boots: Math.floor(steps + 40),
    });
  }
  const since = t - d.halt;
  let boots = 40;
  if (t < d.leave) {
    const k = since / TAKES.halt;
    const last = marching('parade', 0);
    // The body comes over the front foot while the other knee goes up, and stamps.
    let pose = between(last, attention(), ease(k / 0.55));
    pose = stamp(pose, 1, (k - 0.1) / 0.9);
    const hand = (late: number) =>
      ease((t - d.salute[0] - late) / TAKES.salute) * (1 - ease((t - d.salute[1]) / TAKES.salute));
    const up = hand(0);
    if (d.dance && t > d.dance[0] - 0.05) {
      // Already low as the picture cuts to it, and up again once it has cut away.
      const into = t - d.dance[0];
      const k = ease((into + 0.05) / 0.05) * (1 - ease((t - d.dance[1]) / 0.25));
      const dancing = (t: number): Pose => ({ ...attention(), knee: { t, k } });
      return {
        ahead: 0,
        out: d.apart,
        turn: 0,
        pose: dancing(DANCE_FROM + into),
        // He stands with his arms folded, and gives the beat.
        officer: dancing(into - 100 * KICK),
        boots: boots + 1 + Math.floor(Math.max(0, Math.min(into, d.dance[1] - d.dance[0])) / KICK),
      };
    }
    return {
      ahead: 0.5 * parade.step * (1 - ease(k / 0.55)),
      out: d.apart,
      turn: 0,
      pose: { ...pose, salute: up },
      officer: { ...pose, salute: Math.max(up, hand(-EARLY)) },
      boots: boots + (k >= 1 ? 1 : 0),
    };
  }
  if (d.dance) boots += Math.floor((d.dance[1] - d.dance[0]) / KICK);
  const { turn } = TAKES;
  const gone = t - d.leave;
  if (gone < turn) {
    const k = gone / turn;
    const down = 1 - ease((t - d.salute[1]) / TAKES.salute);
    return all({
      ahead: 0,
      out: d.apart,
      turn: ease(k / 0.62),
      pose: { ...stamp(attention(), 0, (k - 0.35) / 0.65), salute: down },
      boots: boots + 1 + (k > 0.98 ? 1 : 0),
    });
  }
  const quick = GAITS.quick;
  const secs = d.there - d.leave - turn;
  // As many whole steps as fit, each as long as it must be.
  const n = Math.round(secs / quick.beat);
  if (t < d.there) {
    const steps = ((gone - turn) / secs) * n;
    const from = marching('quick', steps);
    return all({
      ahead: 0,
      out: mix(d.apart, wide, (gone - turn) / secs),
      turn: 1,
      pose: between(attention(), from, ease(steps / 0.6)),
      boots: boots + 2 + Math.floor(steps),
    });
  }
  return guard(wide, t - d.there, marching('quick', n), boots + 2 + n);
}

/** There: about turn, to face the way, and up to the cap for whoever rides by. */
function guard(out: number, since: number, from: Pose, boots: number, way = 1): Moment {
  const { about, salute } = TAKES;
  const k = since / about;
  const pose = stamp(between(from, attention(), ease(k / 0.35)), 0, (k - 0.45) / 0.55);
  return all({
    ahead: 0,
    out,
    turn: mix(way, -1, ease((k - 0.12) / 0.6)),
    pose: { ...pose, salute: ease((since - about - 0.05) / salute) },
    boots: boots + (k >= 1 ? 1 : 0),
  });
}

/** Back to the edges once everybody is gone, `metres` farther out. */
export function retreat(metres: number, since: number): Moment {
  const g = GAITS.quick;
  const wide = EDGE - BLOCK.first;
  const { turn, about } = TAKES;
  const secs = (metres / g.step) * g.beat;
  const walked = since - about - turn;
  if (walked < 0) {
    const down = 1 - ease(since / TAKES.salute);
    const k = (since - 0.3) / about;
    return all({
      ahead: 0,
      out: wide,
      turn: -1 + 2 * ease(k / 0.7),
      pose: { ...stamp(attention(), 0, (k - 0.3) / 0.7), salute: down },
      boots: 200,
    });
  }
  if (walked < secs)
    return all({
      ahead: 0,
      out: wide + (metres * walked) / secs,
      turn: 1,
      pose: between(attention(), marching('quick', walked / g.beat), ease(walked / 0.3)),
      boots: 201 + Math.floor(walked / g.beat),
    });
  const last = guard(wide + metres, walked - secs, marching('quick', secs / g.beat), 400);
  return { ...last, pose: { ...last.pose, salute: 0 }, officer: { ...last.pose, salute: 0 } };
}
