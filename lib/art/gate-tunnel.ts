/**
 * The ride behind every gate: a short straight tunnel of energy (docs/specs/drive-space.md, "The
 * energy tunnel"). Asked 2026-12-29: "the tunnel from space to Mars is way too long, way too complex,
 * too fast on the turns … we just need something like orange lights, energy tunnel, speed, and like
 * 2-3 seconds max". This is its plan: how fast you go. The picture is
 * `components/space/gate-tunnel.ts`.
 */

/** Seconds from the gate to the other side, and when (out of sight) the other place is swapped in. */
export const TUNNEL_TIME = 2.6;
export const TUNNEL_SWAP = 0.6;

/** Metres a second at either end, and what comes on top of it half way (on average half of that). */
const SLOW = 230;
const PUSH = 130;

/** Metres between two rings of lamps: under three pass you in a second, so the light never flickers. */
export const RING_GAP = 125;

const ease = (x: number) => {
  const k = Math.min(1, Math.max(0, x));
  return k * k * (3 - 2 * k);
};

/** How far in you are `u` seconds into the ride: the gate you flew through is its mouth. */
export function alongAt(u: number): number {
  const turn = (2 * Math.PI) / TUNNEL_TIME;
  return SLOW * u + (PUSH / 2) * (u - Math.sin(turn * u) / turn);
}

/** Seconds until the haze that hangs in the gate has thinned round you. */
const HAZE = 0.45;

/** How thick that haze still is `u` seconds in: 1 as you fly in, then 0. */
export const hazeAt = (u: number) => 1 - ease(u / HAZE);

/** Metres a second the world comes nearer as you leave, and how far short of the way out you start. */
const FLYING = 70;
const RUN_OUT = 90;

/**
 * How far the view of the world is still from where you come out, `u` seconds in, so it never stands
 * still at the tunnel's end: up to 0 as the ride ends, at flying speed.
 */
export function shortAt(u: number): number {
  const left = Math.max(0, TUNNEL_TIME - u);
  return RUN_OUT * (1 - Math.exp((-FLYING * left) / RUN_OUT));
}

/** How long the tunnel is: you leave its far end as the ride ends. */
export const TUNNEL_LONG = alongAt(TUNNEL_TIME) + 6;
