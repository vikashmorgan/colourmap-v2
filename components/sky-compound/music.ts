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

/** The parts of the sound that are listened to, as shares of all its tones: deep, middle, high. */
const PARTS = [
  [0, 0.012],
  [0.012, 0.05],
  [0.05, 0.25],
] as const;

/** Hears how the music moves. A quiet piece moves as much as a loud one: each part is measured against
 * what it has been in the last seconds. */
export class Ear {
  private low = PARTS.map(() => 1);
  private high = PARTS.map(() => 0);
  readonly now = PARTS.map(() => 0);

  /** `tones`: how loud each tone is, 0 to 255. */
  hear(tones: Uint8Array, dt: number): readonly number[] {
    for (const [i, [a, b]] of PARTS.entries()) {
      const [from, to] = [Math.floor(a * tones.length), Math.ceil(b * tones.length)];
      let sum = 0;
      for (let k = from; k < to; k++) sum += tones[k];
      const v = sum / (to - from) / 255;
      const away = 1 - Math.exp(-dt / 5);
      this.low[i] = Math.min(v, this.low[i] + (v - this.low[i]) * away);
      this.high[i] = Math.max(v, this.high[i] + (v - this.high[i]) * away);
      const want = (v - this.low[i]) / Math.max(0.06, this.high[i] - this.low[i]);
      // Up at once, down as a liquid falls.
      const k = 1 - Math.exp(-dt / (want > this.now[i] ? 0.04 : 0.28));
      this.now[i] += (want - this.now[i]) * k;
    }
    return this.now;
  }
}

export class AtRest {
  private ears: { node: AnalyserNode; tones: Uint8Array<ArrayBuffer> } | null = null;
  private ear = new Ear();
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
    // It listens before the sound is turned down, so the liquid moves as much where it is soft.
    const node = ctx.createAnalyser();
    node.fftSize = 1024;
    node.smoothingTimeConstant = 0.3;
    this.ears = { node, tones: new Uint8Array(node.frequencyBinCount) };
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
    if (this.ears) source.connect(this.ears.node);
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

  /** How deep, middle and high tones move now, 0 to 1; null before it plays. */
  moves(dt: number): readonly number[] | null {
    if (!this.ears || this.ctx?.state !== 'running') return null;
    this.ears.node.getByteFrequencyData(this.ears.tones);
    return this.ear.hear(this.ears.tones, dt);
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
    this.ears = null;
    void ctx?.close();
  }
}
