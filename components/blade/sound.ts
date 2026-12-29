/**
 * Plays the blade fight's recordings (docs/specs/drive-blade.md). Like the space game's sounds it is
 * Web Audio only, so it never stops your own music, sits under it, and follows the same Sound switch.
 */

import { loadMuted, MIX, shareAudio } from '@/components/space/sound';
import { type BladeCue, type BladeSound, humOf } from '@/lib/art/blade-sound';

export const BLADE_SOUNDS_AT = '/sounds/blade/';

export const BLADE_TAKES: Record<BladeSound, string[]> = {
  swing: ['swing-1', 'swing-2', 'swing-3'],
  clash: ['clash-1', 'clash-2', 'clash-3'],
  parry: ['parry'],
  hit: ['hit-1', 'hit-2'],
  slice: ['slice'],
  push: ['push'],
  fly: ['fly'],
  flip: ['flip'],
  land: ['land'],
  slam: ['slam'],
  ignite: ['ignite'],
  wake: ['wake'],
  ring: ['ring'],
  sand: ['sand'],
  bell: ['bell'],
  jet: ['jet'],
  beam: ['beam'],
  clock: ['clock'],
  dark: ['dark'],
  blaze: ['blaze'],
  storm: ['storm'],
  danger: ['danger'],
  great: ['great'],
};
/** These run beside something seen: never stretched. */
const TIMED = new Set<BladeSound>([
  'ring',
  'sand',
  'bell',
  'jet',
  'beam',
  'clock',
  'dark',
  'blaze',
  'storm',
  'danger',
]);
const HUM = 'hum';
const HUM_FROM = 0.5;
const HUM_LENGTH = 3;

function makeContext(): AudioContext | null {
  if (typeof window === 'undefined' || !window.AudioContext) return null;
  shareAudio();
  return new window.AudioContext();
}

export class BladeAudio {
  private ctx: AudioContext | null = null;
  private out: GainNode | null = null;
  private samples = new Map<string, AudioBuffer>();
  private turns = new Map<BladeSound, number>();
  private hums: { source: AudioBufferSourceNode; gain: GainNode }[] = [];
  readonly muted = loadMuted();

  constructor(private make: () => AudioContext | null = makeContext) {}

  /** Browsers only let sound start on a tap or a key; safe to call on each. */
  start() {
    if (this.muted) return;
    if (!this.ctx) {
      const ctx = this.make();
      if (!ctx) return;
      this.ctx = ctx;
      const limit = ctx.createDynamicsCompressor();
      limit.threshold.value = -14;
      limit.ratio.value = 6;
      limit.connect(ctx.destination);
      this.out = ctx.createGain();
      this.out.gain.value = MIX;
      this.out.connect(limit);
      for (const name of [...Object.values(BLADE_TAKES).flat(), HUM]) this.load(ctx, name);
    }
    // A refused resume only means no tap yet: the next tap tries again.
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }

  private async load(ctx: AudioContext, name: string) {
    try {
      const res = await fetch(`${BLADE_SOUNDS_AT}${name}.mp3`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const b = await ctx.decodeAudioData(await res.arrayBuffer());
      if (this.ctx !== ctx) return;
      this.samples.set(name, b);
      if (name === HUM) this.hums = [0, 1].map(() => this.loop(ctx, b));
    } catch (err) {
      console.warn(`Blade sound "${name}" did not load`, err);
    }
  }

  private loop(ctx: AudioContext, buffer: AudioBuffer) {
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.loopStart = HUM_FROM;
    source.loopEnd = HUM_FROM + HUM_LENGTH;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    source.connect(gain);
    if (this.out) gain.connect(this.out);
    source.start();
    return { source, gain };
  }

  /** The blades' voices, every frame: yours, and the fastest of theirs (null when there is none). */
  hum(mine: number, theirs: number | null) {
    const ctx = this.ctx;
    if (!ctx) return;
    [mine, theirs].forEach((speed, i) => {
      const h = this.hums[i];
      if (!h) return;
      const to = speed === null ? { gain: 0, pitch: 1 } : humOf(speed);
      h.gain.gain.setTargetAtTime(to.gain * (i ? 0.6 : 1), ctx.currentTime, 0.03);
      h.source.playbackRate.setTargetAtTime(to.pitch * (i ? 0.8 : 1), ctx.currentTime, 0.03);
    });
  }

  play(cue: BladeCue): boolean {
    const { ctx, out } = this;
    if (!ctx || !out) return false;
    const takes = BLADE_TAKES[cue.kind];
    const n = this.turns.get(cue.kind) ?? 0;
    const buffer = this.samples.get(takes[n % takes.length]);
    if (!buffer) return false;
    this.turns.set(cue.kind, n + 1);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = cue.pitch * (TIMED.has(cue.kind) ? 1 : 0.96 + Math.random() * 0.08);
    const gain = ctx.createGain();
    gain.gain.value = cue.gain;
    const pan = ctx.createStereoPanner();
    pan.pan.value = cue.pan * 0.7;
    source.connect(gain);
    gain.connect(pan);
    pan.connect(out);
    source.start();
    return true;
  }

  dispose() {
    for (const h of this.hums) h.source.stop();
    this.hums = [];
    this.samples.clear();
    this.ctx?.close().catch(() => {});
    this.ctx = null;
    this.out = null;
  }
}
