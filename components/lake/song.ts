/**
 * The song at Jack's party (docs/specs/drive-jack-lake.md, "The song"): Crocodile Life, sung by a very deep
 * crocodile. Far off on the sand it is small; at the house it is loud; while Jack speaks it steps back.
 */

import { loadMuted } from '@/components/space/sound';
import type { LakeStage } from '@/lib/art/jack-lake';

export const SONG = {
  file: '/sounds/lake/crocodile-life.mp3',
  /** It is sung again after a rest (s). */
  rest: 8,
  loud: 0.8,
  /** While he speaks. */
  low: 0.22,
  /** From the foot of the jetty, and how far off that is (m). */
  far: 0.3,
  from: 60,
} as const;

/** How loud it is, `far` metres from him. */
export function songAt(stage: LakeStage, far: number): number {
  if (stage === 'jack') return SONG.low;
  if (stage === 'free') return SONG.loud;
  const near = 1 - Math.min(1, Math.max(0, far / SONG.from));
  return SONG.far + (SONG.loud - SONG.far) * near ** 1.5;
}

export class LakeSong {
  private ctx: AudioContext | null = null;
  private out: GainNode | null = null;
  private song: HTMLAudioElement | null = null;
  private again: ReturnType<typeof setTimeout> | undefined;
  private playing = false;
  private loud: number = SONG.far;

  constructor(
    private make: () => AudioContext = () => new AudioContext(),
    private play: (file: string) => HTMLAudioElement = (file) => new Audio(file),
  ) {}

  /** On every tap or key: browsers let sound begin only then, and may have refused the first time. */
  start() {
    if (loadMuted()) return;
    if (!this.ctx) {
      try {
        this.ctx = this.make();
      } catch {
        // No sound here: the party goes on without.
        return;
      }
      this.out = this.ctx.createGain();
      this.out.gain.value = 0;
      this.out.connect(this.ctx.destination);
      this.song = this.play(SONG.file);
      this.song.addEventListener('ended', () => {
        this.again = setTimeout(() => this.sing(), SONG.rest * 1000);
      });
      this.ctx.createMediaElementSource(this.song).connect(this.out);
      this.hear(this.loud);
    }
    // It waits for the browser's yes: else it would run on unheard, and you would come in in the middle.
    void this.ctx.resume().then(() => {
      if (this.ctx && !this.playing) this.sing();
    });
  }

  private sing() {
    this.playing = true;
    this.song?.play().catch(() => {
      // Not allowed yet, or it did not come: the next tap tries again.
      this.playing = false;
    });
  }

  hear(loud: number) {
    this.loud = loud;
    if (this.ctx) this.out?.gain.setTargetAtTime(loud, this.ctx.currentTime, 0.6);
  }

  dispose() {
    clearTimeout(this.again);
    this.song?.pause();
    void this.ctx?.close();
    this.ctx = null;
    this.out = null;
    this.song = null;
  }
}
