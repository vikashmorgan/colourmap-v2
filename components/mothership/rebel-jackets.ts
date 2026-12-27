/**
 * The jackets of the bare robots (docs/specs/drive-mothership.md, "The Rebels"), always worn open.
 * Asked 2026-12-26: "make the jackets more straight, more loose … the lower and higher part of the
 * jacket don't really connect well"; "it needs like the other parts on that goes down, like a bit like
 * a blazer but more pirate, like captain style of jacket"; and "Second World War Air Force sort of
 * jackets … with the fur on the sides".
 *
 * They hang on the chest of Lantern's bones: the waist is at 0, the shoulders at 0.5.
 */

import * as THREE from 'three';
import { furMaterial, furOn } from '@/components/dali/fur';
import { BELT, collar, sleeves, yoke } from '@/components/mothership/cowboy';
import type { HungLimb } from '@/components/mothership/lantern-suit';
import { BRONZE, type Mats, STEEL } from '@/components/mothership/metals';
import { rolledSleeve } from '@/components/mothership/rebel-body';
import {
  clamp,
  cord,
  crease,
  ease,
  mix,
  noise,
  Piece,
  type Point,
  put,
  sheet,
  sleeve,
  strap,
  through,
  type Wear,
} from '@/components/mothership/tailor';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const SIDES = [1, -1] as const;

/** Above this height the coat hangs from the shoulders; below it, it swings with the legs. */
const WAISTLINE = 0.06;
const EDGE = '#a87746';

/** A leather button: a low dome in a ring, dull bronze. */
function button(p: Piece, at: THREE.Vector3, out: THREE.Vector3, r: number) {
  const turn = new THREE.Euler().setFromQuaternion(
    new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), out.clone().normalize()),
  );
  const line: Point[] = [
    [0, 0.42],
    [0.5, 0.36],
    [0.7, 0.2],
    [0.78, 0.34],
    [1, 0.26],
    [1, -0.1],
  ];
  p.add(
    'metal',
    put(
      new THREE.LatheGeometry(
        line.map(([x, y]) => new THREE.Vector2(x * r, y * r)),
        16,
      ),
      [at.x, at.y, at.z],
      [turn.x, turn.y, turn.z],
    ),
    BRONZE,
  );
}

/** A wide cuff folded back over the sleeve, with its row of buttons. */
function foldedCuff(arm: HungLimb, side: 1 | -1, mats: Mats, lining: Wear) {
  const p = new Piece();
  const wide = through([
    [0.076, -0.294],
    [0.092, -0.296],
    [0.099, -0.284],
    [0.108, -0.21],
    [0.112, -0.146],
    [0.104, -0.138],
    [0.082, -0.15],
  ]);
  const at = (u: number, v: number) => {
    const { x: r, y } = wide(v);
    const a = u * Math.PI * 2;
    const w = r + 0.003 * noise(Math.sin(a) * 2, y * 14, Math.cos(a) * 2);
    // It rises to a point on the outside.
    return V(Math.sin(a) * w, y + 0.022 * ease(v, 0.4, 0.8) * side * Math.sin(a), Math.cos(a) * w);
  };
  p.add('soft', sheet(at, [32, 18], { ...lining, edges: [0, 0.06, 0.06] }, true));
  p.add(
    'soft',
    cord(
      Array.from({ length: 32 }, (_, i) => at(i / 32, 0.74)),
      0.004,
      true,
      6,
      1,
    ),
    EDGE,
  );
  for (let i = 0; i < 3; i++) {
    const u = 0.09 + i * 0.075;
    const c = at(side > 0 ? u : 1 - u, 0.46);
    button(p, c, V(c.x, 0, c.z), 0.0105);
  }
  p.into(arm.low, mats, 'cuff');
}

/** How a long coat is cut. */
export interface CoatCut {
  /** How far the front is cut away toward the sides at the hem (radians), and from which height. */
  away: [much: number, from: number];
  /** How wide the front edge is turned back at a height, for tails this long (m). */
  breadth: (y: number, long: number) => number;
  /** The heights of its buttons, and how far they stand from the edge of what is turned back. */
  buttons: { at: readonly number[]; off: number; r: number };
  /** How much shorter it is in front, as a part of the tails. */
  rise: number;
  pocket: boolean;
  /** Its collar, and what lies on its shoulders. */
  neck: (p: Piece, leather: Wear, lining: Wear) => void;
}

export const COATS = {
  captain: {
    away: [0.52, 0.05],
    breadth: (y, long) => {
      // Narrow enough at the chest that its whole edge is clear of the arm.
      const chest = 0.05 * ease(y, 0.1, 0.4) * ease(y, 0.57, 0.5);
      return chest + 0.066 + 0.03 * ease(y, 0, -long * 0.8);
    },
    buttons: { at: [0.3, 0.215, 0.13], off: 0.075, r: 0.013 },
    rise: 0.24,
    pocket: true,
    neck: (p, leather) => {
      yoke(p, leather);
      collar(p, leather, 0.57);
    },
  },
  /**
   * An officer's of about 1800 (asked 2026-12-27: "opened with un col haut. A bit 1800 Napoleon
   * armies … le col relevé"): a stiff collar up to the jaw, wide facings with a row of buttons, cut
   * away from the waist, the corners of the tails turned back.
   */
  officer: {
    away: [0.7, 0.12],
    breadth: (y, long) =>
      0.04 + 0.1 * ease(y, 0.08, 0.42) + 0.1 * ease(y, -long * 0.35, -long * 0.95),
    buttons: { at: [0.47, 0.4, 0.33, 0.26, 0.19, 0.12], off: -0.024, r: 0.0125 },
    rise: 0.06,
    pocket: false,
    neck: (p, leather, lining) => {
      yoke(p, leather);
      highCollar(p, leather, lining);
    },
  },
} satisfies Record<string, CoatCut>;
export type CoatKind = keyof typeof COATS;

/** A stiff collar standing up round the head to the jaw, open in front, its lining showing inside. */
function highCollar(p: Piece, leather: Wear, lining: Wear) {
  const GAP = 0.66;
  const at = (u: number, v: number, off = 0) => {
    const s = u * 2 - 1;
    const a = Math.PI + s * (Math.PI - GAP);
    const front = ease(Math.abs(s), 0.62, 1);
    // It leans out as it rises, and its two front corners open outward.
    const r = 0.128 + 0.05 * v ** 1.3 + 0.028 * front * v * v + off;
    const tall = mix(0.215, 0.2, front);
    const [x, z] = [Math.sin(a), Math.cos(a)];
    return V(
      x * r + Math.sign(x) * 0.012 * front * v,
      0.578 - 0.012 * front + tall * v + 0.003 * noise(a * 3, v * 3, 2),
      z * r * 0.98 + 0.01 * front - 0.004,
    );
  };
  p.add(
    'soft',
    sheet((u, v) => at(u, v, 0.004), [64, 14], { ...leather, edges: [0.02, 0, 0.05] }),
  );
  p.add(
    'soft',
    sheet((u, v) => at(u, v, -0.004), [64, 14], { ...lining, edges: [0, 0, 0.05] }),
  );
  const up = (u: number) => Array.from({ length: 6 }, (_, i) => at(u, i / 6));
  const rim = [
    ...up(0),
    ...Array.from({ length: 49 }, (_, i) => at(i / 48, 1)),
    ...up(1).reverse(),
  ];
  p.add('soft', cord(rim, 0.0062, false, 6, 1), EDGE);
  // A band of the lining's colour round its foot, and one button on each side.
  const band = Array.from({ length: 49 }, (_, i) => at(i / 48, 0.16, 0.007));
  p.add('soft', cord(band, 0.0075, false, 6, 1), lining.base);
  for (const u of [0.075, 0.925]) {
    const c = at(u, 0.5, 0.006);
    button(p, c, V(c.x, 0, c.z), 0.0125);
  }
}

/**
 * The captain's coat: one straight, loose fall from the neck to the hem on each side; long lapels
 * that turn back and run all the way down the open front; cut away in front, long tails behind. Gives
 * back the two lower parts, which swing.
 */
export function captainCoat(
  top: THREE.Group,
  arms: [HungLimb, HungLimb],
  mats: Mats,
  leather: Wear,
  lining: Wear,
  long: number,
  rolled = false,
  kind: CoatKind = 'captain',
): THREE.Group[] {
  const cut: CoatCut = COATS[kind];
  const fall = through([
    [0.1, 0.606],
    [0.2, 0.588],
    [0.268, 0.548],
    [0.284, 0.48],
    [0.272, 0.38],
    [0.264, 0.24],
    [0.264, 0.06],
    [0.272, -0.14],
    [0.288, -0.42 * long - 0.12],
    [0.312, -long],
  ]);
  const over = new Piece();
  cut.neck(over, leather, lining);
  over.into(top, mats, 'coat');
  const ROWS = 64;
  let row = 0;
  while (row < ROWS && fall(row / ROWS).y > WAISTLINE) row++;
  const pivot = fall(row / ROWS).y;

  return SIDES.map((side) => {
    /** On the coat: `u` from the front edge to the back seam, `v` from neck to hem, `off` above it. */
    const at = (u: number, v: number, off = 0) => {
      const { x: r, y } = fall(v);
      const low = ease(y, 0.35, -0.5);
      // The front edge hangs straight to the waist, then is cut away toward the side.
      const away = ease(y, cut.away[1], -long);
      const front =
        Math.asin(clamp(mix(0.13, 0.16, ease(y, 0.6, 0.1)) / r)) + cut.away[0] * away ** 1.3;
      // Behind, the two sides part below the hips.
      const a = mix(front, Math.PI - 0.1 * ease(y, -0.1, -0.6), u);
      const [s, c] = [Math.sin(a), Math.cos(a)];
      const w =
        r +
        off +
        low * 0.017 * Math.sin(a * 6.5 + 1.5 * noise(a * 1.4, side * 3) + side) +
        0.01 * crease(a * 1.6, y * 4.5, side + 2) * ease(v, 0.12, 0.3) +
        0.012 * low * noise(a * 2.2, y * 2.5, side + 5);
      // Shorter in front than behind.
      const hem = ease(v, 0.55, 1) * cut.rise * long * ease(u, 0.75, 0);
      const rag = ease(v, 0.97, 1) * 0.008 * noise(a * 8, side * 4);
      return V(side * s * w, y + hem + rag, c * w * mix(0.8, 0.94, low));
    };
    const tail = new THREE.Group();
    tail.position.y = pivot;
    const [high, below] = [new Piece(), new Piece()];
    /**
     * Sewn as one sheet, so its folds and its shading run through the waist; then cut there, so the
     * lower part can swing. `v` runs in the same rows for everything that hangs on the coat.
     */
    const sew = (
      on: (u: number, v: number) => THREE.Vector3,
      nu: number,
      wear: Wear,
      [from, to]: [number, number],
    ) => {
      const whole = sheet((u, v) => on(u, mix(from, to, v) / ROWS), [nu, to - from], wear);
      const index = Array.from((whole.index as THREE.BufferAttribute).array);
      const waist = clamp(row - from, 0, to - from) * nu * 6;
      if (waist > 0) high.add('soft', whole.clone().setIndex(index.slice(0, waist)));
      if (waist < index.length) below.add('soft', whole.clone().setIndex(index.slice(waist)));
      whole.dispose();
    };
    const trim = (on: (v: number) => THREE.Vector3, from: number, to: number) => {
      const rows = (a: number, b: number) =>
        Array.from({ length: b - a + 1 }, (_, i) => on((a + i) / ROWS));
      high.add('soft', cord(rows(from, row), 0.0045, false, 6, 1), EDGE);
      below.add('soft', cord(rows(row, to), 0.0045, false, 6, 1), EDGE);
    };
    sew(
      at,
      40,
      {
        ...leather,
        edges: [0.02, 0, 0.03],
        dust: (q) =>
          0.5 * ease(q.y, -0.4, -0.85) * (0.7 + 0.5 * noise(q.x * 22, q.y * 22, q.z * 22)),
      },
      [0, ROWS],
    );
    below.add(
      'soft',
      cord(
        Array.from({ length: 41 }, (_, i) => at(i / 40, 1)),
        0.0045,
        false,
        6,
        1,
      ),
      EDGE,
    );

    // The lapel: turned back from the front edge, a little wider at the chest, and on
    // down the open front to the hem.
    const FROM = 12;
    const breadth = (v: number) => cut.breadth(fall(v).y, long);
    const lapel = (u: number, v: number) => {
      const roll = Math.sin(Math.min(1, u * 3.2) * Math.PI * 0.5);
      return at(u * breadth(v), v, 0.004 + 0.013 * roll - 0.007 * ease(u, 0.6, 1));
    };
    sew(lapel, 10, { ...lining, edges: [0.09, 0.01, 0.01] }, [FROM, ROWS]);
    trim((v) => lapel(1, v), FROM, ROWS);
    trim((v) => lapel(0, v), FROM, ROWS);

    // Buttons down the chest, beside the lapel or on it.
    for (const y of cut.buttons.at) {
      let v = 0;
      while (fall(v).y > y) v += 0.002;
      const c = at(breadth(v) + cut.buttons.off, v, cut.buttons.off < 0 ? 0.016 : 0.004);
      button(high, c, V(c.x, 0, c.z), cut.buttons.r);
    }
    // A pocket on the hip under a wide flap.
    if (cut.pocket) {
      const rowAt = (y: number) => {
        let i = row;
        while (fall(i / ROWS).y > y) i++;
        return i;
      };
      const rows: [number, number] = [rowAt(-0.1), rowAt(-0.2)];
      const flap = (u: number, v: number) => {
        const t = (v * ROWS - rows[0]) / (rows[1] - rows[0]);
        const drop = 0.03 * Math.sin(u * Math.PI) * t;
        const p = at(mix(0.33, 0.56, u), v, 0.012);
        p.y -= drop;
        return p;
      };
      sew(flap, 10, { ...leather, edges: [0.07, 0.06, 0.1] }, rows);
      below.add(
        'soft',
        cord(
          [
            flap(0, rows[0] / ROWS),
            ...Array.from({ length: 11 }, (_, i) => flap(i / 10, rows[1] / ROWS)),
            flap(1, rows[0] / ROWS),
          ],
          0.0035,
          false,
          5,
          2,
        ),
        EDGE,
      );
      const mid = flap(0.5, (rows[1] - 0.8) / ROWS);
      button(below, mid, V(mid.x, 0, mid.z), 0.012);
    }

    high.into(top, mats, 'coat');
    const hung = new THREE.Group();
    hung.position.y = -pivot;
    below.into(hung, mats, 'tail');
    tail.add(hung);
    top.add(tail);
    const arm = arms[side > 0 ? 0 : 1];
    if (rolled) rolledSleeve(arm, side, mats, leather, lining);
    else {
      sleeves(arm, side, mats, leather);
      foldedCuff(arm, side, mats, lining);
    }
    return tail;
  });
}

const FLEECE = ['#8a6c49', '#cdb58c', '#e6d5b2'].map((c) => new THREE.Color(c));

/** Sheepskin: short, thick, curling every way, dark at its roots. */
function fleece(skin: THREE.BufferGeometry, count: number, seed: number, fine: boolean) {
  const tone = new THREE.Color();
  return furOn(
    skin,
    {
      count,
      long: (_, r) => 0.015 + 0.011 * r,
      tint: (p, u, r) =>
        tone
          .copy(FLEECE[0])
          .lerp(FLEECE[1], ease(u, 0, 0.55))
          .lerp(FLEECE[2], ease(u, 0.45, 1) * (0.35 + 0.65 * r))
          .multiplyScalar(0.86 + 0.24 * noise(p.x * 40, p.y * 40, p.z * 40)),
      lay: (p) =>
        V(
          noise(p.x * 60, p.y * 60, p.z * 60),
          -0.35 + noise(p.y * 60, p.z * 60, p.x * 60 + 4),
          noise(p.z * 60, p.x * 60, p.y * 60 + 9),
        ),
      wide: 0.0034,
      lift: 0.95,
      seed,
    },
    fine,
  );
}

/**
 * The pilot's jacket: short, loose, gathered into a band at the waist, with sheepskin on its collar,
 * its cuffs, its hem and down both front edges. No badges.
 */
export function pilotJacket(
  top: THREE.Group,
  arms: [HungLimb, HungLimb],
  mats: Mats,
  leather: Wear,
  env: THREE.Texture | null,
  fine: boolean,
  rolled = false,
) {
  const wool = furMaterial(env);
  const hide = new THREE.Color('#a98c62');
  /** Lays sheepskin on a skin, and the skin under it. */
  const line = (on: THREE.Object3D, skin: THREE.BufferGeometry, count: number, seed: number) => {
    const hair = new THREE.Mesh(fleece(skin, count, seed, fine), wool);
    hair.userData.part = 'fleece hair';
    hair.castShadow = true;
    on.add(hair);
    const p = new Piece();
    p.add('weave', skin, hide);
    p.into(on, mats, 'fleece');
  };
  const pale: Wear = { base: '#a98c62' };

  const fall = through([
    [0.1, 0.606],
    [0.2, 0.588],
    [0.27, 0.55],
    [0.292, 0.48],
    [0.288, 0.36],
    [0.29, 0.22],
    [0.288, 0.11],
    [0.264, 0.045],
    [0.24, 0.02],
  ]);
  const p = new Piece();
  yoke(p, leather);
  SIDES.forEach((side, i) => {
    const at = (u: number, v: number, off = 0) => {
      const { x: r, y } = fall(v);
      const front = Math.asin(clamp(mix(0.13, 0.165, ease(y, 0.6, 0.1)) / r));
      const a = mix(front, Math.PI + 0.02, u);
      const [s, c] = [Math.sin(a), Math.cos(a)];
      const w =
        r +
        off +
        // Gathered above the band.
        0.011 * Math.sin(a * 15 + 2 * noise(a * 2, side)) * ease(y, 0.2, 0.06) +
        0.013 * crease(a * 1.6, y * 6, side + 2) * ease(v, 0.12, 0.3);
      return V(side * s * w, y, c * w * 0.82);
    };
    p.add('soft', sheet(at, [40, 34], { ...leather, edges: [0, 0, 0] }));
    // The band at the waist.
    p.add(
      'soft',
      sheet(
        (u, v) => {
          const q = at(u, 1, 0.006 + 0.01 * Math.sin(v * Math.PI));
          return q.setY(0.03 - 0.055 * v);
        },
        [40, 6],
        { ...leather, base: BELT.base, worn: BELT.worn },
      ),
    );
    // A seam from the arm to the band, and a slanted pocket closed by a strap.
    p.add(
      'soft',
      cord(
        Array.from({ length: 16 }, (_, k) => at(0.36, mix(0.38, 0.96, k / 15), 0.003)),
        0.0032,
        false,
        5,
        1,
      ),
      EDGE,
    );
    const slit = (t: number, off = 0) => at(mix(0.13, 0.27, t), mix(0.62, 0.8, t), 0.006 + off);
    p.add(
      'soft',
      strap(
        (t) => slit(t),
        (t) => slit(t).setY(0),
        0.03,
        0.006,
        12,
        { ...leather, base: BELT.base, worn: BELT.worn },
      ),
    );
    const stud = slit(0.5, 0.008);
    button(p, stud, V(stud.x, 0, stud.z), 0.009);
    // Half of the zip, beside the sheepskin.
    p.add(
      'metal',
      cord(
        Array.from({ length: 24 }, (_, k) => at(0.052, mix(0.3, 0.98, k / 23), 0.004)),
        0.0034,
        false,
        5,
        1,
      ),
      STEEL,
    );

    // Sheepskin turned out along the front edge.
    const edge = sheet(
      (u, v) => {
        const h = Math.sin(u * Math.PI);
        return at(mix(-0.012, 0.045, u), mix(0.2, 1, v), 0.018 * h - 0.004);
      },
      [6, 40],
      pale,
    );
    line(top, edge, 1900, 11 + i);

    const arm = arms[i];
    if (rolled) rolledSleeve(arm, side, mats, leather, pale);
    else sleeves(arm, side, mats, leather);
    const cuff = sleeve(
      rolled
        ? [
            [0.08, -0.256],
            [0.104, -0.262],
            [0.117, -0.245],
            [0.118, -0.2],
            [0.108, -0.17],
            [0.09, -0.174],
          ]
        : [
            [0.07, -0.306],
            [0.092, -0.3],
            [0.104, -0.272],
            [0.105, -0.236],
            [0.094, -0.206],
            [0.078, -0.2],
          ],
      [30, 12],
      pale,
    );
    line(rolled ? arm.group : arm.low, cuff, 1900, 31 + i);
  });

  // The big collar: standing behind the neck, folded out and down over the shoulders in front.
  const ring = sheet(
    (u, v) => {
      const s = u * 2 - 1;
      const a = Math.PI + s * (Math.PI - 0.62);
      const [x, z] = [Math.sin(a), Math.cos(a)];
      const front = ease(Math.abs(s), 0.45, 1);
      // Across it: up from the neck, over the fold, and out.
      const over = v * Math.PI;
      const tall = mix(0.135, 0.075, front);
      const out = mix(0.085, 0.13, front) * (1 - Math.cos(over)) * 0.5;
      const r = 0.125 + out + 0.006 * noise(a * 4, v * 4);
      return V(
        x * r * 1.06,
        0.585 - 0.05 * front + tall * Math.sin(over) - 0.05 * v * (0.5 + front),
        z * r * 0.95 + 0.016 * front,
      );
    },
    [54, 16],
    pale,
  );
  line(top, ring, 5600, 5);
  // Under the band, the sheepskin shows all round.
  const under = sheet(
    (u, v) => {
      const a = mix(0.64, Math.PI * 2 - 0.64, u);
      const r = 0.25 + 0.018 * Math.sin(v * Math.PI);
      return V(Math.sin(a) * r, -0.02 - 0.05 * v, Math.cos(a) * r * 0.82);
    },
    [60, 6],
    pale,
  );
  line(top, under, 3000, 7);
  p.into(top, mats, 'coat');
}
