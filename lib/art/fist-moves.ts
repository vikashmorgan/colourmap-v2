/**
 * How the two in the pit move (docs/specs/drive-story-rebels.md): every punch, the duck, his big swings
 * and how he goes down, as stances over the state of the fight (fist-fight.ts). Pure.
 */

import { DUCK, type Fight, HAYMAKER, PUNCHES, type PunchId, SWINGS, slower } from './fist-fight';
import { mixStance, type P3, STAND, type Stance, stance, stanceAt } from './stance';

export interface Move {
  stance: Stance;
  /** How far he is before his place (m), and how far he is tipped over on his back (radians). */
  step: number;
  tilt: number;
  /** Follow this at once: it is quick. */
  snap?: boolean;
}

const TUCKED: [P3, P3] = [
  [0.9, -1, 0.1],
  [-0.9, -1, 0.1],
];
const FEET: [P3, P3] = [
  [0.13, 0.07, 0.25],
  [-0.18, 0.07, -0.24],
];
/** Fists up, on his toes. */
export const guard = (t: number): Stance => {
  const hop = Math.abs(Math.sin(t * 4.4));
  return stance({
    seat: STAND - 0.1 + 0.02 * hop,
    lean: 0.13,
    twist: -0.2 + 0.05 * Math.sin(t * 2.2),
    look: [0.02, 0.06, 0.03 * Math.sin(t * 2.2)],
    hands: [
      [0.13, 1.45 + 0.02 * hop, 0.43],
      [-0.13, 1.41 + 0.02 * Math.cos(t * 4.4), 0.3],
    ],
    elbows: TUCKED,
    feet: FEET,
  });
};
const G = guard(0);
const hit = (p: Partial<Stance>): Stance => ({ ...G, ...p });

/** Each punch wound up, and landing. */
const THROWS: Record<PunchId | 'haymaker', { wind: Stance; lands: Stance; step: number }> = {
  jab: {
    wind: hit({ twist: 0 }),
    lands: hit({
      twist: -0.5,
      lean: 0.2,
      hands: [
        [0.02, 1.52, 0.78],
        [-0.13, 1.44, 0.28],
      ],
    }),
    step: 0.16,
  },
  cross: {
    wind: hit({ twist: -0.35 }),
    lands: hit({
      twist: 0.62,
      lean: 0.24,
      hands: [
        [0.16, 1.44, 0.26],
        [-0.02, 1.52, 0.8],
      ],
      elbows: [
        [0.9, -1, 0.1],
        [-1, -0.3, -0.2],
      ],
    }),
    step: 0.2,
  },
  hook: {
    wind: hit({
      twist: 0.45,
      hands: [
        [0.5, 1.42, 0.16],
        [-0.13, 1.44, 0.3],
      ],
      elbows: [
        [1, 0.1, -0.4],
        [-0.9, -1, 0.1],
      ],
    }),
    lands: hit({
      twist: -0.7,
      lean: 0.16,
      hands: [
        [-0.08, 1.52, 0.62],
        [-0.18, 1.44, 0.26],
      ],
      elbows: [
        [1, 0.3, 0.2],
        [-0.9, -1, 0.1],
      ],
    }),
    step: 0.24,
  },
  upper: {
    wind: hit({
      seat: STAND - 0.27,
      twist: -0.45,
      lean: 0.32,
      hands: [
        [0.14, 1.32, 0.36],
        [-0.3, 0.86, 0.12],
      ],
    }),
    lands: hit({
      seat: STAND,
      twist: 0.5,
      lean: -0.1,
      look: [-0.15, 0, 0],
      hands: [
        [0.2, 1.3, 0.22],
        [-0.03, 1.74, 0.5],
      ],
      elbows: [
        [0.9, -1, 0.1],
        [-0.4, -1, 0.5],
      ],
    }),
    step: 0.26,
  },
  haymaker: {
    wind: hit({
      seat: STAND - 0.2,
      twist: -1,
      lean: -0.05,
      hands: [
        [0.22, 1.42, 0.42],
        [-0.62, 1.34, -0.38],
      ],
      elbows: [
        [0.9, -0.6, 0.1],
        [-1, 0.3, -0.6],
      ],
      feet: [
        [0.16, 0.07, 0.32],
        [-0.22, 0.07, -0.34],
      ],
    }),
    lands: hit({
      seat: STAND - 0.03,
      twist: 1,
      lean: 0.32,
      hands: [
        [0.34, 1.2, 0.02],
        [0.08, 1.56, 0.84],
      ],
      elbows: [
        [1, -0.4, -0.7],
        [-1, 0.2, 0.1],
      ],
      feet: [
        [0.16, 0.07, 0.32],
        [-0.16, 0.13, -0.12],
      ],
    }),
    step: 0.44,
  },
};
const DUCKED = stance({
  seat: STAND - 0.36,
  lean: 0.5,
  twist: 0.25,
  look: [-0.12, -0.15, 0.2],
  hands: [
    [0.17, 1.12, 0.52],
    [-0.13, 1.14, 0.46],
  ],
  elbows: TUCKED,
  feet: [
    [0.22, 0.07, 0.26],
    [-0.26, 0.07, -0.22],
  ],
});
const HIT_BACK = hit({
  lean: -0.26,
  twist: 0.35,
  look: [-0.3, 0.5, 0.2],
  hands: [
    [0.36, 1.2, 0.26],
    [-0.36, 1.16, 0.2],
  ],
});

const throwAt = (id: PunchId | 'haymaker', s: number): Move => {
  const { wind, lands, step } = THROWS[id];
  const p =
    id === 'haymaker'
      ? HAYMAKER
      : (PUNCHES.find((q) => q.id === id) as { lands: number; lasts: number });
  const from = p.lands * (id === 'haymaker' ? 0.72 : 0.45);
  const after = p.lands + 0.06;
  const k = s < p.lands ? Math.max(0, (s - from) / (p.lands - from)) : (p.lasts - s) / 0.3;
  return {
    stance: stanceAt(
      [
        [0, G],
        [from, wind],
        [p.lands, lands],
        [after, lands],
        [p.lasts, G],
      ],
      s,
    ),
    step: step * Math.max(0, Math.min(1, k)),
    tilt: 0,
    snap: true,
  };
};

/** Up with both fists: it is over, and it is yours. */
export const triumphs = (t: number): Stance =>
  stance({
    seat: STAND - 0.02 * Math.abs(Math.sin(t * 5)),
    lean: -0.1,
    look: [-0.2, 0.1 * Math.sin(t * 1.4), 0],
    hands: [
      [0.36, 1.86 + 0.05 * Math.sin(t * 5), 0.1],
      [-0.36, 1.86 + 0.05 * Math.sin(t * 5 + 1), 0.1],
    ],
    elbows: [
      [1, 0, -0.1],
      [-1, 0, -0.1],
    ],
  });

export function yourMove(f: Fight): Move {
  const { act, s } = f.you;
  if (f.over === 'lost') return { step: -0.2, ...sits(s) };
  if (act === 'ready') return { stance: guard(f.t), step: 0, tilt: 0 };
  if (act === 'duck') {
    const k = Math.min(1, s / 0.09, (DUCK.lasts - s) / 0.14);
    return { stance: mixStance(G, DUCKED, Math.max(0, k)), step: 0.05 * k, tilt: 0, snap: true };
  }
  if (act === 'hurt') {
    const k = Math.exp(-s * 5);
    return { stance: mixStance(G, HIT_BACK, k), step: -0.28 * k, tilt: 0, snap: true };
  }
  return throwAt(act, s);
}
/** On the seat of his trousers: he only has to get up again. */
const sits = (s: number) => {
  const k = Math.min(1, s / 0.45);
  const low = STAND - 0.7 * k * k;
  return {
    stance: stance({
      seat: low,
      lean: -0.18,
      look: [0.2, 0.2 * Math.sin(s * 2), 0.16 * Math.sin(s * 3)],
      hands: [
        [0.42, 0.98 - 0.8 * k, -0.22],
        [-0.42, 0.98 - 0.8 * k, -0.22],
      ],
      feet: [
        [0.2, 0.09, 0.1 + 0.62 * k],
        [-0.22, 0.09, 0.1 + 0.5 * k],
      ],
    }),
    tilt: 0,
    snap: true,
  };
};

/** What he shows before each swing, and where it ends. */
const HIS: Record<keyof typeof SWINGS, { shows: Stance; ends: Stance; step: number }> = {
  hook: {
    shows: hit({
      twist: -0.85,
      lean: -0.02,
      look: [0, 0.4, 0],
      hands: [
        [0.24, 1.42, 0.38],
        [-0.72, 1.5, -0.26],
      ],
      elbows: [
        [0.9, -0.8, 0],
        [-1, 0.4, -0.5],
      ],
    }),
    ends: hit({
      twist: 0.95,
      lean: 0.28,
      hands: [
        [0.3, 1.22, 0.1],
        [0.24, 1.5, 0.66],
      ],
      elbows: [
        [1, -0.5, -0.4],
        [-1, 0.3, 0.3],
      ],
    }),
    step: 0.3,
  },
  straight: {
    shows: hit({
      twist: -0.7,
      lean: 0.02,
      look: [0.05, 0.3, 0],
      hands: [
        [0.12, 1.46, 0.5],
        [-0.36, 1.42, -0.2],
      ],
      elbows: [
        [0.9, -0.8, 0.1],
        [-0.6, -0.2, -1],
      ],
    }),
    ends: hit({
      twist: 0.75,
      lean: 0.3,
      hands: [
        [0.3, 1.26, 0.1],
        [0.02, 1.5, 0.86],
      ],
      elbows: [
        [1, -0.5, -0.4],
        [-1, -0.2, 0],
      ],
    }),
    step: 0.3,
  },
  slam: {
    shows: hit({
      seat: STAND,
      twist: 0,
      lean: -0.24,
      look: [0.1, 0, 0],
      hands: [
        [0.1, 2.02, -0.02],
        [-0.1, 2.02, -0.02],
      ],
      elbows: [
        [1, 0, 0.2],
        [-1, 0, 0.2],
      ],
    }),
    ends: hit({
      seat: STAND - 0.2,
      twist: 0,
      lean: 0.6,
      hands: [
        [0.09, 0.86, 0.66],
        [-0.09, 0.86, 0.66],
      ],
      elbows: [
        [1, -0.2, 0],
        [-1, -0.2, 0],
      ],
    }),
    step: 0.32,
  },
};
/** He does not know which of you to hit. */
const reels = (t: number): Stance =>
  stance({
    seat: STAND - 0.13 + 0.03 * Math.sin(t * 3.1),
    lean: 0.1 + 0.2 * Math.sin(t * 2.3),
    twist: 0.25 * Math.sin(t * 1.9),
    look: [0.22 + 0.12 * Math.sin(t * 2.9), 0.35 * Math.sin(t * 2.1), 0.32 * Math.sin(t * 1.7)],
    hands: [
      [0.42, 1.02 + 0.07 * Math.sin(t * 2.7), 0.24],
      [-0.44, 0.98 + 0.07 * Math.cos(t * 2.4), 0.2],
    ],
    feet: [
      [0.24, 0.07, 0.12 + 0.08 * Math.sin(t * 2.3)],
      [-0.26, 0.07, -0.1],
    ],
  });

/** When he lies flat, after the big one (s). */
export const DOWN_AT = 0.62;
const FLUNG = stance({
  lean: -0.2,
  look: [-0.45, 0.2, 0.2],
  hands: [
    [0.62, 1.5, 0.24],
    [-0.6, 1.66, 0.2],
  ],
  elbows: [
    [1, 0, -0.3],
    [-1, 0, -0.3],
  ],
  feet: [
    [0.2, 0.12, 0.3],
    [-0.2, 0.1, 0.12],
  ],
});
/** On his back, all four from him, his head still rattling. */
const lies = (s: number): Stance => ({
  ...FLUNG,
  lean: 0,
  look: [0.06, 0.4 * Math.exp(-s) * Math.sin(s * 9), 0.1],
  hands: [
    [0.66, 1.28, 0.02],
    [-0.62, 1.5, 0.02],
  ],
  feet: [
    [0.24, 0.07, 0.06],
    [-0.28, 0.1, 0.1 + 0.05 * Math.exp(-s) * Math.sin(s * 11)],
  ],
});
export function goesDown(s: number): Move {
  const k = Math.min(1, s / DOWN_AT);
  // Off his feet at once, then as heavy as he is; and once more up a little.
  const bounce =
    s > DOWN_AT ? 0.09 * Math.max(0, Math.sin((s - DOWN_AT) * 12)) * (s < 0.88 ? 1 : 0) : 0;
  return {
    stance: k < 1 ? FLUNG : mixStance(FLUNG, lies(s - DOWN_AT), Math.min(1, (s - DOWN_AT) / 0.25)),
    step: -0.1 - 0.1 * (1 - (1 - k) ** 2),
    tilt: (Math.PI / 2) * k ** 1.7 - bounce,
    snap: true,
  };
}

export function hisMove(f: Fight): Move {
  const { act, s, swing, hit: since, hard } = f.him;
  if (act === 'down') return goesDown(s);
  const w = SWINGS[swing];
  const { shows, ends, step } = HIS[swing];
  let m: Move;
  if (act === 'shows') {
    const u = s / (w.shows * slower(f));
    // He is there early, and trembles with it: that is what you watch for.
    const shake = 0.02 * Math.sin(s * 38) * Math.min(1, u * 2);
    const drawn = mixStance(G, shows, Math.min(1, u * 2.6));
    m = {
      stance: { ...drawn, twist: drawn.twist + shake },
      step: -0.1 * u,
      tilt: 0,
      snap: u > 0.1,
    };
  } else if (act === 'swings') {
    const k = Math.min(1, s / w.comes);
    m = { stance: mixStance(shows, ends, k), step: -0.1 + (step + 0.1) * k, tilt: 0, snap: true };
  } else if (act === 'after') {
    const k = Math.max(0, Math.min(1, (s - w.after * 0.45) / (w.after * 0.55)));
    m = { stance: mixStance(ends, G, k), step: step * (1 - k), tilt: 0 };
  } else if (act === 'reels') m = { stance: reels(f.t), step: 0.06 * Math.sin(f.t * 1.7), tilt: 0 };
  else m = { stance: guard(f.t * 0.8 + 2), step: 0, tilt: 0 };
  const k = hard * Math.exp(-since * 7);
  if (k < 0.02) return m;
  // Each punch goes through him, from the side it came.
  const side = f.you.chain % 2 ? 1 : -1;
  const [nod, turn, roll] = m.stance.look;
  return {
    ...m,
    step: m.step - 0.22 * k,
    snap: true,
    stance: {
      ...m.stance,
      lean: m.stance.lean - 0.42 * k,
      twist: m.stance.twist + 0.4 * k * side,
      look: [nod - 0.55 * k, turn + 0.7 * k * side, roll + 0.25 * k * side],
    },
  };
}
