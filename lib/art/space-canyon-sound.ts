/**
 * What you hear in the canyon's old mine (docs/specs/drive-canyon-race.md, "What you feel in the
 * mine"). Asked 2026-12-28: "a deep echo, creaking wood, dripping water, chains, and a siren before
 * each blast". Pure: which sound comes when, by where you are; components/space/sound.ts plays them.
 */

import { FRAME_RUNS } from './space-canyon-frames';
import { inCave, roundCanyon } from './space-canyon-land';
import { MINERS } from './space-canyon-miners';
import type { Cue, MineKind } from './space-sound';

/** Where the siren starts as you come by, and how long after it the blast comes (s). */
export const ALARM = { s: 3500, blast: 3.6 };
/** Where the chains of the ore buckets hang. */
const CHAINS = { from: 3580, to: 3950 };
const HEARD = 70;

/** Seconds between one and the next of each: at least, and how much longer it may take. */
const EVERY: Record<Exclude<MineKind, 'siren' | 'blast'>, [number, number]> = {
  drip: [0.7, 1.6],
  creak: [2.2, 3.4],
  chain: [1.8, 2.6],
  pick: [0.55, 0.6],
};

/** Whether there is anything near you that makes this sound. */
function near(kind: keyof typeof EVERY, s: number): boolean {
  if (kind === 'drip') return true;
  if (kind === 'creak') return FRAME_RUNS.some((r) => s > r.from - 30 && s < r.to + 10);
  if (kind === 'chain') return s > CHAINS.from && s < CHAINS.to;
  return MINERS.some((m) => m.job === 'pick' && Math.abs(m.s - s) < HEARD);
}

export class MineSound {
  private wait = { drip: 0.3, creak: 1, chain: 0.4, pick: 0.2 };
  /** Seconds to the blast once the siren goes; null while neither is due. */
  private fuse: number | null = null;
  private was: number | null = null;

  constructor(private rand: () => number = Math.random) {}

  /** What is heard in this step, `s` along the loop, or null when you are not down in the canyon. */
  step(s: number | null, dt: number): Cue[] {
    const out: Cue[] = [];
    const at = s === null ? null : roundCanyon(s);
    const cue = (kind: MineKind, gain: number, pan: number, pitch: number, far?: number) =>
      out.push({ kind, gain, pan, pitch, far });
    if (this.fuse !== null) {
      this.fuse -= dt;
      if (this.fuse <= 0) {
        this.fuse = null;
        if (at !== null && inCave(at) > -200) cue('blast', 0.75, 0.3, 1, 0.45);
      }
    }
    const was = this.was;
    this.was = at;
    if (at === null || inCave(at) < 0) return out;
    // Once each time you ride through: not when you are only set down past it.
    if (was !== null && was < ALARM.s && at >= ALARM.s && at - was < 60 && this.fuse === null) {
      this.fuse = ALARM.blast;
      cue('siren', 0.3, -0.5, 1, 0.5);
    }
    for (const kind of ['drip', 'creak', 'chain', 'pick'] as const) {
      this.wait[kind] -= dt;
      if (this.wait[kind] > 0) continue;
      const [least, more] = EVERY[kind];
      this.wait[kind] = least + more * this.rand();
      if (!near(kind, at)) continue;
      const side = this.rand() * 1.6 - 0.8;
      const loud = { drip: 0.22, creak: 0.3, chain: 0.24, pick: 0.26 }[kind];
      cue(kind, loud * (0.6 + 0.4 * this.rand()), side, 0.88 + 0.24 * this.rand(), 0.15);
    }
    return out;
  }
}
