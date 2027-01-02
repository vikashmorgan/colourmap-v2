/**
 * What the compound sounds like (docs/specs/drive-sky-compound.md): "Alien city at rest", made by Vikash,
 * very soft. It has a beginning and an end, so each time round comes in over the last of the one before.
 */

import { loadMuted } from '@/components/space/sound';

export const TRACK = '/sounds/sky-compound/alien-city-at-rest.mp3';
/** How loud it is at its nearest: under your own music, and under your thoughts. */
export const SOFT = 0.3;
/** For how long two times round are heard together (s). */
export const OVER = 24;

export class AtRest {
  private ctx: AudioContext | null = null;
  private out: GainNode | null = null;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private near = 1;

  constructor(
    private make: () => AudioContext = () => new AudioContext(),
    private get: (url: string) => Promise<ArrayBuffer> = (url) =>
      fetch(url).then((r) => {
        if (!r.ok) throw new Error(`${url}: ${r.status}`);
        return r.arrayBuffer();
      }),
  ) {}

  /** On a tap: browsers let sound begin only then. */
  start() {
    if (this.ctx) {
      if (this.ctx.state !== 'running') void this.ctx.resume();
      return;
    }
    let ctx: AudioContext;
    try {
      ctx = this.make();
    } catch {
      // No sound here: the compound is quiet.
      return;
    }
    this.ctx = ctx;
    void ctx.resume();
    const out = ctx.createGain();
    out.gain.value = 0;
    out.connect(ctx.destination);
    this.out = out;
    this.loud();
    this.get(TRACK)
      .then((raw) => ctx.decodeAudioData(raw))
      .then((buffer) => {
        if (this.ctx === ctx) this.round(buffer, ctx.currentTime + 0.05);
      })
      .catch(() => {
        // Without the recording the compound is quiet.
      });
  }

  private round(buffer: AudioBuffer, at: number) {
    const { ctx, out } = this;
    if (!ctx || !out) return;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(out);
    source.start(at);
    const next = at + Math.max(1, buffer.duration - OVER);
    const look = () => {
      if (this.ctx !== ctx) return;
      // The clock of the sound stands still while nobody is here.
      const left = next - ctx.currentTime;
      if (left < 2) this.round(buffer, next);
      else this.timer = setTimeout(look, Math.min(left - 1, 20) * 1000);
    };
    look();
  }

  /** How near it is, 0 to 1. */
  hear(near: number) {
    if (near === this.near) return;
    this.near = near;
    this.loud();
  }
  private loud() {
    if (!this.ctx || !this.out) return;
    const v = loadMuted() ? 0 : SOFT * this.near;
    this.out.gain.setTargetAtTime(v, this.ctx.currentTime, 1.5);
  }

  /** Nobody is looking: it waits, and goes on when you are back. */
  rest(on: boolean) {
    if (this.ctx) void (on ? this.ctx.suspend() : this.ctx.resume());
  }

  dispose() {
    clearTimeout(this.timer);
    const { ctx } = this;
    this.ctx = null;
    this.out = null;
    void ctx?.close();
  }
}
