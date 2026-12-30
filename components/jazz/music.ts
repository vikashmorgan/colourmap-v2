/**
 * The music of a room: that of the cellar (docs/specs/drive-jazz-bars.md): one tune that goes round without a break,
 * louder the nearer you are to the stage. It tells where in the tune it is, so that the hands on the
 * stage are where the sound is.
 */

import { loadMuted } from '@/components/space/sound';
import { TUNE } from '@/lib/art/cellar-band';

/** A recording that goes round: `lead` seconds before its beginning, then `loop` seconds. */
export interface Tune {
  file: string;
  lead: number;
  loop: number;
  /** How loud it is right beside it. */
  loud?: number;
}
const LOUD = 0.7;

export class CellarMusic {
  private ctx: AudioContext | null = null;
  private out: GainNode | null = null;
  /** The moment the tune was at 0, on the clock of the sound. */
  private zero: number | null = null;
  private near = 0.5;

  constructor(
    /** Where the band is, for the sound to come in at. */
    private at: () => number,
    private make: () => AudioContext = () => new AudioContext(),
    private get: (url: string) => Promise<ArrayBuffer> = (url) =>
      fetch(url).then((r) => r.arrayBuffer()),
    private tune: Tune = TUNE,
  ) {}

  /** On a tap: browsers let sound begin only then. */
  start() {
    if (this.ctx) {
      void this.ctx.resume();
      return;
    }
    let ctx: AudioContext;
    try {
      ctx = this.make();
    } catch {
      // No sound here: they play on without.
      return;
    }
    this.ctx = ctx;
    void ctx.resume();
    const out = ctx.createGain();
    this.out = out;
    out.gain.value = 0;
    out.connect(ctx.destination);
    this.get(this.tune.file)
      .then((raw) => ctx.decodeAudioData(raw))
      .then((buffer) => {
        if (this.ctx !== ctx) return;
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        source.loopStart = this.tune.lead;
        source.loopEnd = this.tune.lead + this.tune.loop;
        source.connect(out);
        const now = ctx.currentTime;
        const at = this.at() % this.tune.loop;
        source.start(now, this.tune.lead + at);
        this.zero = now - at;
        this.hear(this.near);
      })
      .catch(() => {
        // A tune that does not come is a quiet night.
      });
  }

  /** Where the tune is now (s), or null while nothing sounds. */
  now(): number | null {
    const ctx = this.ctx;
    if (!ctx || this.zero === null || ctx.state !== 'running') return null;
    return Math.max(0, ctx.currentTime - this.zero - (ctx.outputLatency || 0));
  }

  /** How near you are: 0 at the far end of the room, 1 before the stage. */
  hear(near: number) {
    this.near = near;
    if (!this.ctx || !this.out) return;
    const loud = loadMuted() ? 0 : (this.tune.loud ?? LOUD) * (0.45 + 0.55 * near);
    this.out.gain.setTargetAtTime(loud, this.ctx.currentTime, 0.3);
  }

  dispose() {
    void this.ctx?.close();
    this.ctx = null;
    this.zero = null;
  }
}
