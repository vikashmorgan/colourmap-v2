/** What you can change on everything in the big dome at once: how round, which colours, how much it glows.
 * Each from 0 to 1, as it is made in the middle. */
export interface Dials {
  round: number;
  warmth: number;
  glow: number;
}
export const PLAIN: Dials = { round: 0.5, warmth: 0.5, glow: 0.5 };
