/**
 * Plays the shooting on the way up to the radio tower (docs/specs/drive-radio-tower.md). Web Audio
 * only, so it never stops your own music, and it follows the same Sound switch as the other games.
 */

import { loadMuted, MIX, shareAudio } from '@/components/space/sound';
import type { CoverCue, CoverSound } from '@/lib/art/cover-sound';

/** Each sound's recordings, played in turn. They are the ones the other fights use. */
export const COVER_TAKES: Record<CoverSound, string[]> = {
  gun: ['space/cannon-1', 'space/cannon-2', 'space/cannon-3'],
  laser: ['space/laser-1', 'space/laser-2', 'space/laser-3', 'space/laser-4'],
  big: ['space/cannon-1', 'space/cannon-2', 'space/cannon-3'],
  thump: ['blade/slam'],
  slide: ['blade/swing-1', 'blade/swing-2'],
  swing: ['blade/swing-1', 'blade/swing-2'],
  fist: ['space/hit-you-1', 'space/hit-you-2'],
  hums: ['blade/hum'],
  opens: ['blade/wake'],
  armed: ['space/chime-1'],
  drum: ['space/foe-1', 'space/foe-2', 'space/foe-3'],
  rifle: ['space/lance-1'],
  chip: ['space/hit-1', 'space/hit-2', 'space/hit-3'],
  metal: ['blade/hit-1', 'blade/hit-2'],
  broke: ['blade/clash-1', 'blade/clash-2'],
  fell: ['blade/slam'],
  hurt: ['space/hit-you-1', 'space/hit-you-2'],
  cover: ['blade/land'],
  fill: ['blade/parry'],
  leap: ['blade/swing-1', 'blade/swing-2'],
  land: ['blade/slam'],
  freeze: ['space/freeze-1'],
  thaw: ['blade/flip'],
  pick: ['space/chime-1'],
  wake: ['blade/wake'],
  clear: ['blade/bell'],
};
/** What ticks while everything stands still. */
export const TICK = 'blade/clock';

function makeContext(): AudioContext | null {
  if (typeof window === 'undefined' || !window.AudioContext) return null;
  shareAudio();
  return new window.AudioContext();
}

export class CoverAudio {
  private ctx: AudioContext | null = null;
  private out: GainNode | null = null;
  private samples = new Map<string, AudioBuffer>();
  private turns = new Map<CoverSound, number>();
  private tick: { source: AudioBufferSourceNode; gain: GainNode } | null = null;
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
      for (const name of new Set([...Object.values(COVER_TAKES).flat(), TICK]))
        this.load(ctx, name);
    }
    // A refused resume only means no tap yet: the next tap tries again.
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }

  private async load(ctx: AudioContext, name: string) {
    try {
      const res = await fetch(`/sounds/${name}.mp3`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const b = await ctx.decodeAudioData(await res.arrayBuffer());
      if (this.ctx === ctx) this.samples.set(name, b);
    } catch (err) {
      console.warn(`The sound "${name}" did not load`, err);
    }
  }

  play(cue: CoverCue): boolean {
    const { ctx, out } = this;
    if (!ctx || !out) return false;
    const takes = COVER_TAKES[cue.kind];
    const n = this.turns.get(cue.kind) ?? 0;
    const buffer = this.samples.get(takes[n % takes.length]);
    if (!buffer) return false;
    this.turns.set(cue.kind, n + 1);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = cue.pitch * (0.96 + Math.random() * 0.08);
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

  /** The ticking, while time stands still. */
  still(on: boolean) {
    const { ctx, out } = this;
    if (!ctx || !out || on === !!this.tick) return;
    if (this.tick) {
      this.tick.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
      this.tick.source.stop(ctx.currentTime + 0.5);
      this.tick = null;
      return;
    }
    const buffer = this.samples.get(TICK);
    if (!buffer) return;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    gain.gain.setTargetAtTime(0.4, ctx.currentTime, 0.3);
    source.connect(gain);
    gain.connect(out);
    source.start();
    this.tick = { source, gain };
  }

  dispose() {
    this.tick?.source.stop();
    this.tick = null;
    this.samples.clear();
    this.ctx?.close().catch(() => {});
    this.ctx = null;
    this.out = null;
  }
}
