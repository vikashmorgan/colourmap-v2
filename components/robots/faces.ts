/**
 * What a robot looks at you with (docs/specs/drive-robot-heads.md). A face may ask for a window in the
 * skull; the rest it lays on the skin it finds there. No yellow eyes, and no human face.
 */

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { type Solid, sheet, V } from '@/components/dali/solids';
import { mesh } from '@/components/pirates/paint';
import {
  ahead,
  bar,
  bead,
  bolts,
  hang,
  lamp,
  lens,
  meet,
  pierced,
  pipe,
  ring,
  type Site,
  turned,
} from './kit';
import type { Window } from './skulls';

/** `k` is how big it is, `y` where its middle is, `on` the skull it lies on. */
export interface Look {
  on: Solid;
  y: number;
  k: number;
}
export interface Face {
  win?: (l: Look) => Window;
  more: (s: Site, l: Look) => void;
}

/** A window with round corners. */
const pane =
  (w: number, h: number, y0: number, r: number, bow = 0): Window =>
  (x, y) => {
    const a = Math.abs(x) - w;
    const b = Math.abs(y - y0 + bow * x * x) - h;
    return Math.hypot(Math.max(a + r, 0), Math.max(b + r, 0)) + Math.min(0, Math.max(a, b) + r) - r;
  };

/** Dark glass over a patch of the skull, `deep` under its skin. */
function glaze(
  s: Site,
  on: Solid,
  x0: number,
  y0: number,
  w: number,
  h: number,
  deep: number,
  m: THREE.Material = s.p.black(),
) {
  const [M, N] = s.p.fine ? [24, 36] : [10, 14];
  mesh(
    sheet(
      Array.from({ length: M + 1 }, (_, j) =>
        Array.from({ length: N + 1 }, (_, i) => {
          const x = x0 + (i / N - 0.5) * 2 * w;
          const y = y0 + (j / M - 0.5) * 2 * h;
          return V(x, y, ahead(on, x, y) - deep);
        }),
      ),
    ),
    m,
    s.g,
  );
}

/** One great round lens. */
const lone: Face = {
  win: ({ y, k }) => pane(0.036 * k, 0.036 * k, y, 0.036 * k),
  more: (s, { on, y, k }) => {
    lens(s, s.g, V(0, y, ahead(on, 0, y) + 0.004), 0.039 * k);
  },
};

/** All black glass, brow to mouth: "just the black glass is good enough". */
const glass: Face = {
  win: ({ y, k }) => pane(0.058 * k, 0.05 * k, y + 0.002, 0.036 * k),
  more: (s, { on, y, k }) => glaze(s, on, 0, y + 0.002, 0.06 * k, 0.052 * k, 0.0035),
};

/** A narrow slot, a line of light far back in it. */
const slot: Face = {
  win: ({ y, k }) => pane(0.062 * k, 0.0125, y, 0.008, 1.2),
  more: (s, { on, y, k }) => {
    glaze(s, on, 0, y - 0.0015, 0.064 * k, 0.0175, 0.0095);
    if (!s.t.light) return;
    const pts = Array.from({ length: 17 }, (_, i) => {
      const x = (i / 8 - 1) * 0.048 * k;
      const q = y - 1.2 * x * x;
      return V(x, q, ahead(on, x, q) - 0.006);
    });
    pipe(s, s.g, pts, 0.0022, lamp(s));
  },
};

/** Three lenses of three sizes, like an old film camera's turret. */
const turret: Face = {
  more: (s, { on, y, k }) => {
    const { p, t } = s;
    const z = ahead(on, 0, y);
    const o = hang(s.g, V(0, y, z));
    turned(
      s,
      o,
      [
        [0.054 * k, -0.04],
        [0.054 * k, 0.004],
        [0.051 * k, 0.008],
        [0, 0.008],
      ],
      p.worn(t.second, t.painted),
    );
    ring(s, o, 0.0545 * k, 0.0018, 0.002, p.worn(t.trim));
    lens(s, o, V(0.017 * k, 0.014 * k, 0.026), 0.0215 * k, false, 1.0);
    lens(s, o, V(-0.026 * k, -0.006 * k, 0.018), 0.0135 * k, true, 0.9);
    lens(s, o, V(0.008 * k, -0.031 * k, 0.015), 0.0095 * k, false, 0.8);
    bar(s, hang(o, V(-0.017 * k, 0.029 * k, 0.006)), 0.006, 0, 0.007, p.worn(t.trim), 6);
  },
};

/** Louvres: metal eyelids, one above the other, lit from behind. */
const shutters: Face = {
  win: ({ y, k }) => pane(0.052 * k, 0.037 * k, y, 0.01),
  more: (s, { on, y, k }) => {
    const { p, t } = s;
    glaze(s, on, 0, y, 0.054 * k, 0.039 * k, 0.017, t.light ? p.glow(t.light, 1.1) : p.black());
    for (let i = 0; i < 5; i++) {
      const q = y + (i - 2) * 0.0148 * k;
      const row = (dy: number, out: number) =>
        Array.from({ length: 13 }, (_, j) => {
          const x = (j / 6 - 1) * 0.052 * k;
          return V(x, q + dy, ahead(on, x, q) + out);
        });
      mesh(
        sheet([
          row(0.0078 * k, -0.011),
          row(0.006 * k, -0.007),
          row(-0.0036 * k, 0.003),
          row(-0.0052 * k, 0.0025),
          row(-0.0052 * k, 0.0008),
          row(0.005 * k, -0.01),
        ]),
        p.worn(i === 3 ? t.trim : t.second, t.painted && i !== 3),
        s.g,
      );
    }
  },
};

/** Two round black glasses in metal, side by side. */
const specs: Face = {
  more: (s, { on, y, k }) => {
    const { p, t } = s;
    const x = 0.033 * k;
    const z = Math.max(ahead(on, x, y), ahead(on, 0, y) - 0.012) + 0.012;
    for (const q of [-1, 1]) {
      const o = lens(s, s.g, V(q * x, y, z), 0.0235 * k, false, 1.5);
      o.rotation.y = q * 0.16;
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const b = mesh(new THREE.BoxGeometry(0.003, 0.003, 0.012), p.worn(t.trim), o);
        b.position.set(Math.cos(a) * 0.033 * k, Math.sin(a) * 0.033 * k, -0.008);
        b.rotation.z = a;
      }
    }
    pipe(
      s,
      s.g,
      [V(-0.01, y + 0.008, z), V(0, y + 0.013, z + 0.004), V(0.01, y + 0.008, z)],
      0.0034,
      p.worn(t.trim),
    );
  },
};

/** No eyes: a round of pierced metal it hears and speaks through. */
const grille: Face = {
  more: (s, { on, y, k }) => {
    const { p, t } = s;
    const o = hang(s.g, V(0, y - 0.004, ahead(on, 0, y) - 0.002));
    turned(
      s,
      o,
      [
        [0.055 * k, -0.045],
        [0.055 * k, 0.01],
        [0.051 * k, 0.014],
        [0.046 * k, 0.014],
        [0.045 * k, 0.006],
      ],
      p.worn(t.dark),
    );
    bar(s, o, 0.045 * k, -0.02, 0.0, t.light ? p.glow(t.light, 0.8) : p.black());
    const holes: [number, number, number][] = [];
    [0, 6, 12, 18].forEach((n, i) => {
      for (let j = 0; j < Math.max(1, n); j++) {
        const a = (j / Math.max(1, n)) * Math.PI * 2;
        holes.push([Math.cos(a) * i * 0.0118 * k, Math.sin(a) * i * 0.0118 * k, 0.0038 * k]);
      }
    });
    pierced(s, hang(o, V(0, 0, 0.004)), 0.0455 * k, holes, 0.003, p.worn(t.trim, false, 0.28));
    bolts(s, o, 8, 0.0505 * k, 0.0145, 0.0026, p.worn(t.trim));
  },
};

/** One long lens far out to one side, a small one beside it: always aiming. */
const scope: Face = {
  more: (s, { on, y, k }) => {
    const { p, t } = s;
    const x = 0.026 * k;
    const z = ahead(on, x, y);
    const o = hang(s.g, V(x, y + 0.004, z));
    turned(
      s,
      o,
      [
        [0.031 * k, -0.04],
        [0.031 * k, 0.012],
        [0.027 * k, 0.014],
        [0.027 * k, 0.04],
        [0.0305 * k, 0.042],
        [0.0305 * k, 0.05],
        [0.025 * k, 0.052],
      ],
      p.worn(t.plate, t.painted),
    );
    for (const q of [0.02, 0.027, 0.034]) ring(s, o, 0.027 * k, 0.0014, q, p.worn(t.dark));
    lens(s, o, V(0, 0, 0.062), 0.0245 * k, false, 0.5);
    const w = -0.032 * k;
    lens(s, s.g, V(w, y - 0.004, ahead(on, w, y) + 0.008), 0.0125 * k, true, 1.6);
    lens(s, s.g, V(w, y + 0.03 * k, ahead(on, w, y + 0.03 * k) + 0.004), 0.0072 * k, false, 1.8);
  },
};

/** A pressure gauge: you read its temper off the needle. */
const gauge: Face = {
  more: (s, { on, y, k }) => {
    const { p, t } = s;
    const o = hang(s.g, V(0, y, ahead(on, 0, y) - 0.004));
    const R = 0.05 * k;
    turned(
      s,
      o,
      [
        [R * 1.12, -0.045],
        [R * 1.12, 0.014],
        [R * 1.04, 0.02],
        [R * 0.96, 0.02],
        [R * 0.94, 0.01],
      ],
      p.worn(t.trim),
    );
    bar(s, o, R * 0.95, 0, 0.009, p.metal('#150e0a', 0.1, 0.55));
    for (let i = 0; i <= 20; i++) {
      const a = Math.PI * (1.25 - (i / 20) * 1.5);
      const long = i % 5 ? 0.0045 : 0.0095;
      const hot = i > 14;
      const m = mesh(
        new THREE.BoxGeometry(long, i % 5 ? 0.0012 : 0.0022, 0.0012),
        hot ? lamp(s, 1.8) : p.metal('#e6d3b0', 0, 0.6),
        o,
      );
      m.position.set(
        Math.cos(a) * (R * 0.86 - long / 2),
        Math.sin(a) * (R * 0.86 - long / 2),
        0.0098,
      );
      m.rotation.z = a;
    }
    const hand = hang(o, V(0, 0, 0.0125));
    hand.rotation.z = 0.62;
    const h = mesh(new THREE.ConeGeometry(0.003, R * 0.74, 4), lamp(s, 1.6), hand);
    h.rotation.z = -Math.PI / 2;
    h.position.x = R * 0.3;
    bar(s, hand, 0.0062, -0.002, 0.004, p.worn(t.trim), 20);
    const g = mesh(
      new THREE.SphereGeometry(R * 1.6, p.n(36), p.n(10), 0, Math.PI * 2, 0, 0.62),
      p.clear(),
      o,
    );
    g.rotation.x = Math.PI / 2;
    g.position.z = 0.02 - R * 1.6 * Math.cos(0.62);
  },
};

/** Fifteen small bulbs, some of them lit: the only one that can smile. */
const bulbs: Face = {
  win: ({ y, k }) => pane(0.055 * k, 0.034 * k, y, 0.012),
  more: (s, { on, y, k }) => {
    glaze(s, on, 0, y, 0.057 * k, 0.036 * k, 0.012, s.p.metal('#150e0a', 0.5, 0.5));
    const lit = ['.#.#.', '.....', '#...#', '.###.'];
    lit.forEach((row, j) => {
      [...row].forEach((c, i) => {
        const x = (i - 2) * 0.0205 * k;
        const q = y + (1.5 - j) * 0.0152 * k;
        const z = ahead(on, x, q) - 0.01;
        ring(s, hang(s.g, V(x, q, z)), 0.0062 * k, 0.0013, 0, s.p.worn(s.t.trim));
        bead(s, s.g, 0.0054 * k, V(x, q, z + 0.002), c === '#' ? lamp(s, 2) : s.p.black());
      });
    });
  },
};

/** A bubble of black glass that stands out of the skull. */
const bubble: Face = {
  more: (s, { on, y, k }) => {
    const { p, t } = s;
    const z = ahead(on, 0, y);
    const o = hang(s.g, V(0, y, z - 0.03));
    o.scale.set(1.08, 0.94, 1);
    turned(
      s,
      o,
      [
        [0.064 * k, -0.03],
        [0.064 * k, 0.02],
        [0.06 * k, 0.026],
        [0.054 * k, 0.026],
      ],
      p.worn(t.dark),
    );
    ring(s, o, 0.0625 * k, 0.0028, 0.021, p.worn(t.trim));
    const g = mesh(
      new THREE.SphereGeometry(0.057 * k, p.n(44), p.n(20), 0, Math.PI * 2, 0, 1.6),
      p.black(),
      o,
    );
    g.rotation.x = Math.PI / 2;
    g.position.z = 0.018;
    if (t.light)
      for (const [x, r] of [
        [-0.02, 0.0034],
        [0.02, 0.0034],
      ])
        bead(s, o, r, V(x * k, 0.006, 0.018 + Math.sqrt(0.057 ** 2 - 0.02 ** 2) * k), lamp(s, 2.4));
  },
};

/** A crack from the brow down, with a light in it; bars hold it shut. */
const crack: Face = {
  win: ({ y, k }) => {
    const pts = [
      [0.012, 0.058],
      [-0.004, 0.034],
      [0.009, 0.014],
      [-0.007, -0.01],
      [0.005, -0.034],
    ].map(([a, b]) => [a * k, y + b * k]);
    return (x, q) => {
      let d = 1;
      for (let i = 0; i < pts.length - 1; i++) {
        const [[ax, ay], [bx, by]] = [pts[i], pts[i + 1]];
        const u = Math.max(
          0,
          Math.min(
            1,
            ((x - ax) * (bx - ax) + (q - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2),
          ),
        );
        d = Math.min(
          d,
          Math.hypot(x - ax - (bx - ax) * u, q - ay - (by - ay) * u) -
            0.0085 * Math.sin(Math.PI * (0.16 + 0.68 * ((i + u) / 4))),
        );
      }
      return d;
    };
  },
  more: (s, { on, y, k }) => {
    const { p, t } = s;
    glaze(
      s,
      on,
      0,
      y + 0.012 * k,
      0.02 * k,
      0.052 * k,
      0.0065,
      t.light ? p.glow(t.light, 1.7) : p.black(),
    );
    for (const [dy, tilt] of [
      [0.04, 0.1],
      [0.002, -0.12],
      [-0.024, 0.08],
    ]) {
      const q = y + dy * k;
      const at = (x: number) => V(x, q + x * tilt, ahead(on, x, q) + 0.007);
      pipe(s, s.g, [at(-0.023), at(0), at(0.023)], 0.0026, p.worn(t.trim));
      for (const x of [-0.024, 0.024])
        bar(s, hang(s.g, at(x).setZ(at(x).z - 0.008)), 0.0052, 0, 0.0105, p.worn(t.trim), 6);
    }
  },
};

/**
 * The hammerhead's glass eye ("absolutely perfect"), two of them, one toward each side. `turn` is how
 * far round the skull from the nose it sits (radians), `up` over the middle of the face.
 */
interface Eye {
  turn: number;
  up?: number;
  r: number;
  /** How far it stands out of the skull. */
  out?: number;
  lid?: boolean;
}
const eyes = (...all: Eye[]): Face => ({
  more: (site, { on, y, k }) => {
    // The brass ring round it is part of it, whatever else the robot is made of.
    const s = { ...site, t: { ...site.t, trim: '#b98a52' } };
    for (const { turn, up = 0, r: size, out = 0.004, lid } of all) {
      const r = size * k;
      const way = V(Math.sin(turn), 0, Math.cos(turn));
      const back = way.clone().negate();
      const hit = (h: number) => meet(on, way.clone().multiplyScalar(0.25).setY(h), back);
      // A low skull has its eyes as high as it can.
      let h = y + up * k;
      while (!hit(h) && h > y) h -= 0.004;
      const at = (hit(h) ?? V(0, y, 0)).addScaledVector(way, out);
      // On a flat front it is pushed out until the skull is behind its ring and its glass.
      const side = V(way.z, 0, back.x);
      const buried = (wide: number, deep: number) =>
        Array.from({ length: 12 }, (_, i) => (i / 12) * Math.PI * 2).some((a) => {
          const q = at.clone().addScaledVector(side, Math.cos(a) * wide * r);
          q.addScaledVector(way, deep * r);
          return on(q.x, q.y + Math.sin(a) * wide * r, q.z) < 0.001;
        });
      for (let i = 0; i < 25 && (buried(1.42, 0.1) || buried(1, -0.24)); i++)
        at.addScaledVector(way, 0.002);
      const o = lens(s, s.g, at, r, false, 1.5 + out / r);
      o.rotation.set(0, turn, 0);
      if (lid) eyelid(s, o, r);
    }
  },
});

/** A metal lid down over the top of a lens: it looks tired, or it looks at you. */
function eyelid({ p, t }: Site, o: THREE.Group, r: number) {
  const at = (u: number, v: number) => {
    const low = r * (0.22 + 0.1 * (u * 2 - 1) ** 2);
    const y = low + (r - low) * v;
    const x = (u * 2 - 1) * Math.sqrt(Math.max(0, (1.03 * r) ** 2 - y * y));
    return V(x, y, Math.sqrt(Math.max(0, (1.29 * r) ** 2 - x * x - y * y)) - r * 0.95);
  };
  const row = (v: number) => Array.from({ length: 17 }, (_, i) => at(i / 16, v));
  mesh(sheet([0, 0.25, 0.5, 0.75, 1].map(row)), p.worn(t.plate, t.painted), o);
  pipe({ p }, o, row(0), r * 0.05, p.worn(t.trim));
}

/** Two glass eyes, each turned a little to its own side. */
const pair = eyes({ turn: -0.62, r: 0.031 }, { turn: 0.62, r: 0.031 });
/** High and far apart, standing out like a frog's: over the ears, its face bare metal. */
const wide = eyes(
  { turn: -0.8, up: 0.064, r: 0.028, out: 0.012 },
  { turn: 0.8, up: 0.064, r: 0.028, out: 0.012 },
);
/** One big, one small. */
const uneven = eyes({ turn: 0.42, r: 0.038 }, { turn: -0.72, up: 0.006, r: 0.02 });
/** The pair, half asleep. */
const sleepy = eyes({ turn: -0.62, r: 0.031, lid: true }, { turn: 0.62, r: 0.031, lid: true });

/** A line of light on glass far back in a slot, from x0 to x1. */
function beam(s: Site, on: Solid, y: number, x0: number, x1: number, bow = 0) {
  if (!s.t.light) return;
  const pts = Array.from({ length: 13 }, (_, i) => {
    const x = x0 + (i / 12) * (x1 - x0);
    const q = y - bow * x * x;
    return V(x, q, ahead(on, x, q) - 0.006);
  });
  pipe(s, s.g, pts, 0.0021, lamp(s));
}

/** Two glass eyes side by side, both looking straight ahead ("not the eyes going sideways"). */
const straight: Face = {
  more: (site, { on, y, k }) => {
    const s = { ...site, t: { ...site.t, trim: '#b98a52' } };
    const [x, r] = [0.0375 * k, 0.0265 * k];
    // Past the edge of a round skull there is no skin: then a little behind its middle.
    const z = Math.max(ahead(on, x, y), ahead(on, 0, y) - 0.02) + 0.006;
    for (const q of [-1, 1]) lens(s, s.g, V(q * x, y, z), r, false, 1.8);
  },
};

/** Tape's slot, taller, with two lines of light in it. */
const lines: Face = {
  win: ({ y, k }) => pane(0.06 * k, 0.02, y, 0.01, 1),
  more: (s, { on, y, k }) => {
    glaze(s, on, 0, y - 0.0015, 0.062 * k, 0.025, 0.0095);
    for (const q of [-0.0065, 0.0065]) beam(s, on, y + q, -0.046 * k, 0.046 * k, 1);
  },
};

/** Three of the glass eyes in a row, the middle one the biggest. */
const three: Face = {
  more: (site, { on, y, k }) => {
    const s = { ...site, t: { ...site.t, trim: '#b98a52' } };
    for (const [x, r] of [
      [-0.046, 0.0145],
      [0, 0.024],
      [0.046, 0.0145],
    ])
      lens(
        s,
        s.g,
        V(x * k, y, Math.max(ahead(on, x * k, y), ahead(on, 0, y) - 0.02) + 0.006),
        r * k,
        false,
        2,
      );
  },
};

/** One long glass eye lying across, bulging out of a brass ring. */
const lozenge: Face = {
  more: (site, { on, y, k }) => {
    const s = { ...site, t: { ...site.t, trim: '#b98a52' } };
    const o = lens(s, s.g, V(0, y, ahead(on, 0, y) + 0.006), 0.03 * k, false, 1.6);
    o.scale.x = 1.62;
  },
};

/* Asked 2026-12-27: "neon eyes with one neon circle and black glass inside or two outer neon circles
   around the lens like some of the reactors we had. With black lens inside." */

/** Light in the air round a neon circle: brightest at the tube, gone a little way off. */
function halo(s: Site, o: THREE.Object3D, r: number, wide: number, z: number) {
  if (!s.t.light) return;
  const geo = new THREE.RingGeometry(r - wide, r + wide, s.p.n(48), 8);
  const c = new THREE.Color(s.t.light);
  const at = geo.attributes.position;
  const colors = new Float32Array(at.count * 3);
  for (let i = 0; i < at.count; i++) {
    const off = Math.abs(Math.hypot(at.getX(i), at.getY(i)) - r) / wide;
    c.toArray(colors, i * 3);
    for (let j = 0; j < 3; j++) colors[i * 3 + j] *= 0.42 * Math.max(0, 1 - off) ** 2;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  mesh(geo, s.p.haze(), o).position.z = z;
}

/** A black lens with one neon circle round it, or two. */
function neonEye(s: Site, on: Solid, x: number, y: number, r: number, circles: 1 | 2) {
  const { p } = s;
  const edge = circles === 2 ? 1.78 : 1.36;
  const z = Math.max(ahead(on, x, y), ahead(on, 0, y) - 0.02) + 0.007;
  const o = hang(s.g, V(x, y, z));
  turned(
    s,
    o,
    (
      [
        [edge, -1.7],
        [edge, 0.02],
        [edge - 0.06, 0.1],
        [1.02, 0.16],
        [1, 0.1],
        [1, -0.3],
      ] as const
    ).map(([a, b]) => [a * r, b * r]),
    p.pad('#0c0907'),
  );
  const glass = mesh(
    new THREE.SphereGeometry(r * 1.25, p.n(36), p.n(16), 0, Math.PI * 2, 0, 0.93),
    p.black(),
    o,
  );
  glass.rotation.x = Math.PI / 2;
  glass.position.z = -r * 0.9;
  for (const [a, h] of [
    [1.14, 0.17],
    [1.55, 0.13],
  ].slice(0, circles)) {
    ring(s, o, a * r, r * 0.07, h * r, lamp(s, 1.25));
    halo(s, o, a * r, r * 0.18, (h + 0.07) * r);
  }
}
const neonEyes = (circles: 1 | 2, r: number, x = 0): Face => ({
  more: (s, { on, y, k }) => {
    for (const q of x ? [-1, 1] : [0]) neonEye(s, on, q * x * k, y, r * k, circles);
  },
});
const neon = neonEyes(1, 0.036);
const neonDouble = neonEyes(2, 0.0285);
const neonPair = neonEyes(1, 0.0265, 0.0375);
const neonDoublePair = neonEyes(2, 0.0205, 0.038);

/**
 * One straight bar of light bolted across the face, a little wider than it (asked 2026-12-27: "those
 * middle light neon bar as eyes"). It shows from the side too.
 */
const neonBar: Face = {
  more: (s, { on, y, k }) => {
    const { p, t } = s;
    const [w, z] = [0.074 * k, ahead(on, 0, y)];
    const o = hang(s.g, V(0, y, z));
    // Its housing: a dark rail let into the face, and a clamp at each end.
    const rail = mesh(new RoundedBoxGeometry(w * 2, 0.031 * k, 0.034, 3, 0.005), p.worn(t.dark), o);
    rail.position.z = -0.009;
    for (const q of [-1, 1]) {
      const clamp = mesh(
        new RoundedBoxGeometry(0.013, 0.036 * k, 0.046, 3, 0.004),
        p.worn(t.trim),
        o,
      );
      clamp.position.set(q * w, 0, -0.006);
    }
    const tube = mesh(
      new THREE.CapsuleGeometry(0.0074 * k, w * 2 - 0.02, 4, p.n(18)),
      t.light ? lamp(s, 2.6) : p.black(),
      o,
    );
    tube.rotation.z = Math.PI / 2;
    tube.position.z = 0.0095;
    if (!t.light) return;
    // The light in the air round it.
    const [W, H] = [w + 0.035, 0.045 * k];
    const geo = new THREE.PlaneGeometry(W * 2, H * 2, 16, 10);
    const c = new THREE.Color(t.light);
    const at = geo.attributes.position;
    const colors = new Float32Array(at.count * 3);
    for (let i = 0; i < at.count; i++) {
      const off = Math.hypot(Math.max(0, Math.abs(at.getX(i)) - w + 0.01) / 0.045, at.getY(i) / H);
      c.toArray(colors, i * 3);
      for (let j = 0; j < 3; j++) colors[i * 3 + j] *= 0.34 * Math.max(0, 1 - off) ** 2;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    mesh(geo, p.haze(), o).position.z = 0.02;
  },
};

export const FACES = {
  lone,
  glass,
  slot,
  turret,
  shutters,
  specs,
  grille,
  scope,
  gauge,
  bulbs,
  bubble,
  crack,
  pair,
  wide,
  uneven,
  sleepy,
  straight,
  lines,
  three,
  lozenge,
  neon,
  neonDouble,
  neonPair,
  neonDoublePair,
  neonBar,
};
export type FaceKind = keyof typeof FACES;
export const FACE_KINDS = Object.keys(FACES) as FaceKind[];
