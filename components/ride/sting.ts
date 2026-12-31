/**
 * The guitar that plays as a town comes into sight (docs/specs/drive-trails.md): one short recording,
 * fetched when you are on the road and played once. Like the rest of the game's sound it is Web Audio
 * only, so your own music keeps playing, and it is silent where you have turned the sound off.
 */

import { MIX, shareAudio } from '@/components/space/sound';
import { speaker } from '@/lib/audio/sound-switch';

export const STING_AT = '/sounds/trail/town-rebels.mp3';

const makeContext = (): AudioContext | null => {
  if (typeof window === 'undefined' || !window.AudioContext) return null;
  shareAudio();
  return new window.AudioContext();
};

async function load(ctx: AudioContext): Promise<AudioBuffer | null> {
  try {
    const res = await fetch(STING_AT);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await ctx.decodeAudioData(await res.arrayBuffer());
  } catch (err) {
    console.warn('The guitar did not load', err);
    return null;
  }
}

export class Sting {
  private ctx: AudioContext | null = null;
  private sound: Promise<AudioBuffer | null> | null = null;

  constructor(private make: () => AudioContext | null = makeContext) {}

  /** On a tap or a key: browsers ask for one before they let sound start. */
  start() {
    this.ctx ??= this.make();
    if (this.ctx?.state === 'suspended') this.ctx.resume().catch(() => {});
  }

  /** Fetches it, so that it is there on the very moment. */
  fetch() {
    const { ctx } = this;
    if (!ctx) return;
    if (!this.sound) this.sound = load(ctx);
  }

  async play() {
    this.fetch();
    const { ctx, sound } = this;
    if (!ctx || !sound) return;
    const asked = ctx.currentTime;
    const buffer = await sound;
    // Too late, it would play over something else.
    if (!buffer || ctx.state === 'closed' || ctx.currentTime - asked > 0.4) return;
    const gain = ctx.createGain();
    gain.gain.value = MIX;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(gain);
    gain.connect(speaker(ctx));
    source.start();
  }

  dispose() {
    this.ctx?.close().catch(() => {});
    this.ctx = null;
  }
}
