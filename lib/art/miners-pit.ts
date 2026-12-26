/**
 * The miners' pit: the old round shaft of a dead mine that people moved into (docs/specs/drive-space.md,
 * "The duel arenas"). Asked 2026-12-26: a mine arena that looks "more sober", "the old mine that
 * becomes an arena", a market with "cloth on the roofs … toit de tôle", "but there's still an arena in
 * the center", with gradins round it, "those old school like dusty arena for fighting". Metres, the
 * fighting floor's middle at 0,0, the best view toward -z. Pure: no three.js.
 */

const TAU = Math.PI * 2;
export const chance = (i: number, k = 0) => {
  const v = Math.sin(i * 127.1 + k * 311.7 + 4.1) * 43758.5453;
  return v - Math.floor(v);
};

/** Half the width of the two ways cut through the seats: to the tunnel (+z) and to the slot (-z). */
export const WAY = 2.6;
/** The rows of stone seats: where they start, how deep and how high one is, and how many. */
export const SEATS = { from: 22.4, deep: 0.98, high: 0.74, rows: 6, foot: 0.7 };
/** Two broad low steps lead up to them; the camera passes over these. */
export const LOW_STEPS = [
  { r: 16.2, y: 0.32 },
  { r: 19.4, y: SEATS.foot },
];
/** A row's front edge, and how high you sit on it. */
export const rowAt = (k: number) => ({
  r: SEATS.from + k * SEATS.deep,
  y: SEATS.foot + (k + 1) * SEATS.high,
});
/** The market stands on the level behind the last row. */
export const MARKET = {
  r: rowAt(SEATS.rows).r,
  y: rowAt(SEATS.rows - 1).y,
  back: 33.4,
  bays: 26,
  storey: 3.6,
};
/** The shaft's wall: its foot, the ledge that winds up it, and the slot the last red runs down. */
export const SHAFT = { r: 34, pitch: 12, turns: 7, step: 2.4, slot: 1.7, slotHigh: 58 };
/** Where the mine's own tunnel comes out, at the end of the way behind you, and where its rails stop. */
export const TUNNEL = { wide: 3, high: 2.6, gauge: 0.7, railsStop: 14.5 };

/** Six bowls of fire outside the kerb: two beside each way, so they frame the slot and the tunnel, and
 * one on each side. */
export const BOWLS: [number, number][] = [
  -1.27,
  -Math.PI + 1.27,
  0,
  Math.PI,
  1.27,
  Math.PI - 1.27,
].map((a) => [Math.cos(a) * 15.1, Math.sin(a) * 15.1]);

/** The box of honour, for the people who matter: a raised floor among the seats on the sunny side,
 * just left of the slot as you start, with cloth over it against the sun ("let's say the important
 * people who have this better area with like fabric over their heads"). `a` is which way it lies. */
export const BOX = { a: -Math.PI / 2 - 0.5, r: 22.7, wide: 8.4, deep: 5.4, y: 3.1, cloth: 3.3 };
/** A place in the box's own metres (x along its front, z out from the front edge), in the pit's. */
export const inBox = (x: number, z: number): [number, number] => {
  const [c, s] = [Math.cos(BOX.a), Math.sin(BOX.a)];
  return [c * (BOX.r + z) - s * x, s * (BOX.r + z) + c * x];
};
/** Whether a spot lies on the box or right against it, where nobody else can sit. */
export const byBox = (x: number, z: number) => {
  const [c, s] = [Math.cos(BOX.a), Math.sin(BOX.a)];
  return (
    Math.abs(c * z - s * x) < BOX.wide / 2 + 0.5 &&
    c * x + s * z > BOX.r - 1 &&
    c * x + s * z < BOX.r + BOX.deep + 0.4
  );
};

/** The angle at which a ring of radius r clears the way beside it. */
export const clearOfWay = (r: number) => Math.asin(Math.min(1, WAY / r));

export interface Bay {
  /** Which way it lies from the middle (radians, 0 along +x, -π/2 along -z). */
  a: number;
  seed: number;
  /** Corrugated iron, or cloth. */
  roof: 'tole' | 'cloth';
  /** A counter with somebody behind it, or a drawn curtain. */
  open: boolean;
  /** Storeys of scaffolding over the stall. */
  up: number;
}
const STOREYS = [0, 2, 1, 1, 2, 1, 0, 1, 2, 1, 1, 0, 1];
/** The stalls, the same rhythm left and right; none stands over a way. */
export function bays(): Bay[] {
  const out: Bay[] = [];
  const half = MARKET.bays / 2;
  for (let i = 1; i < MARKET.bays; i++) {
    if (i === half) continue;
    const k = i > half ? MARKET.bays - i : i;
    out.push({
      a: -Math.PI / 2 + (i / MARKET.bays) * TAU,
      seed: k * 7 + (i > half ? 3 : 0),
      roof: k % 2 ? 'tole' : 'cloth',
      open: k % 3 !== 0,
      up: STOREYS[k % STOREYS.length],
    });
  }
  return out;
}

export interface Soul {
  at: [number, number, number];
  /** Which way they face: always the fight. */
  yaw: number;
  tall: number;
  /** 0 to 1: their cloth, and how soon they jump up at a blow. */
  tint: number;
  /** Wears a miner's lamp. */
  lamp: boolean;
  /** One of the guests of honour, in the shade of the box. */
  guest: boolean;
}
/** Everyone who came to watch: sitting on the rows, more of them near the front, and leaning on the
 * market's rail. `share` thins them for a phone. */
export function crowd(share = 1): Soul[] {
  const out: Soul[] = [];
  const add = (a: number, r: number, y: number, n: number, tall: number) => {
    const at: Soul['at'] = [Math.cos(a) * r, y, Math.sin(a) * r];
    if (Math.abs(at[0]) < WAY + 0.45 || byBox(at[0], at[2])) return;
    out.push({
      at,
      yaw: Math.atan2(-at[0], -at[2]),
      tall: tall * (0.9 + 0.2 * chance(n, 3)),
      tint: chance(n, 5),
      lamp: chance(n, 7) > 0.72,
      guest: false,
    });
  };
  for (let k = 0; k <= SEATS.rows; k++) {
    const rail = k === SEATS.rows;
    const r = rail ? MARKET.r + 0.5 : rowAt(k).r + SEATS.deep * 0.56;
    const n = Math.floor((TAU * r) / 0.86);
    const full = (rail ? 0.22 : 0.62 - 0.05 * k) * share;
    for (let i = 0; i < n; i++) {
      const id = k * 1000 + i;
      // They come in groups, with bare stone between.
      const near = 0.5 + 0.5 * Math.sin(i * 0.31 + k * 1.9) * Math.sin(i * 0.13 + k * 0.7);
      if (chance(id) > full * (0.55 + 0.9 * near)) continue;
      const a = ((i + 0.3 * (chance(id, 1) - 0.5)) / n) * TAU;
      add(a, r, rail ? MARKET.y : rowAt(k).y, id, rail ? 1.5 : 1);
    }
  }
  // Five guests on the bench, the chief in the middle, and a guard standing at each side.
  for (const [i, x] of [-2.5, -1.35, 0, 1.35, 2.5, -3.6, 3.6].entries()) {
    const guard = i > 4;
    const [px, pz] = inBox(x, guard ? 0.7 : 2.1);
    out.push({
      at: [px, BOX.y + (guard ? 0 : 0.45), pz],
      yaw: Math.atan2(-px, -pz),
      tall: guard ? 1.65 : i === 2 ? 1.32 : 1.08,
      tint: [0.9, 0.2, 0.05, 0.5, 0.95, 0.7, 0.72][i],
      lamp: false,
      guest: true,
    });
  }
  return out;
}
