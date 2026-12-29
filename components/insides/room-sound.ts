/**
 * What you hear in the communists' rooms (docs/specs/drive-communist-insides.md): the choir's hymn under the
 * dome of the generals, the same hymn thin and small from an old radio in the factory, and the radio signals
 * and radars of the old launch station.
 */

import { loadMuted } from '@/components/space/sound';
import type { RoomId } from '@/lib/art/communist-insides';
import { RATE, signals } from '@/lib/art/station-signals';

/** Nearly four minutes, to a great last chord: it does not go round, it is sung again after a rest (s). */
export const HYMN = {
  file: '/sounds/insides/hymn.mp3',
  rest: 25,
  /** Where you come in: shortly before the first refrain, and on the radio in the refrain itself. */
  from: { hall: 60, works: 72 },
} as const;
const LOUD = { hall: 0.8, works: 1, pit: 0.8 } as const;
/** An old radio has no deep and no high notes. */
const RADIO = { low: 500, high: 2600 };

export class RoomSound {
  private ctx: AudioContext | null = null;
  private out: GainNode | null = null;
  private hymn: HTMLAudioElement | null = null;
  private again: ReturnType<typeof setTimeout> | undefined;
  private near = 1;

  constructor(
    private room: RoomId,
    private make: () => AudioContext = () => new AudioContext(),
    private play: (file: string) => HTMLAudioElement = (file) => new Audio(file),
  ) {}

  /** On a tap or a key: browsers let sound begin only then. */
  start() {
    if (loadMuted()) return;
    if (this.ctx) {
      void this.ctx.resume();
      return;
    }
    let ctx: AudioContext;
    try {
      ctx = this.make();
    } catch {
      // No sound here: the room stays quiet.
      return;
    }
    this.ctx = ctx;
    void ctx.resume();
    const out = ctx.createGain();
    out.gain.value = 0;
    out.connect(ctx.destination);
    this.out = out;
    if (this.room === 'pit') this.radars(ctx, out);
    else this.sing(ctx, out, HYMN.from[this.room]);
    this.hear(this.near);
  }

  private radars(ctx: AudioContext, out: AudioNode) {
    const line = signals();
    const buffer = ctx.createBuffer(1, line.length, RATE);
    buffer.copyToChannel(line, 0);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(out);
    source.start();
  }

  private sing(ctx: AudioContext, out: AudioNode, from: number) {
    const hymn = this.play(HYMN.file);
    this.hymn = hymn;
    // A hymn that does not come leaves the room quiet.
    const go = () => void hymn.play().catch(() => {});
    hymn.addEventListener(
      'loadedmetadata',
      () => {
        hymn.currentTime = from;
      },
      { once: true },
    );
    hymn.addEventListener('ended', () => {
      this.again = setTimeout(go, HYMN.rest * 1000);
    });
    let last: AudioNode = ctx.createMediaElementSource(hymn);
    if (this.room === 'works')
      for (const [type, at] of [
        ['highpass', RADIO.low],
        ['highpass', RADIO.low],
        ['lowpass', RADIO.high],
      ] as const) {
        const f = ctx.createBiquadFilter();
        f.type = type;
        f.frequency.value = at;
        last.connect(f);
        last = f;
      }
    last.connect(out);
    go();
  }

  /** How near you are to where it comes from: 0 at the far end of the room, 1 beside it. */
  hear(near: number) {
    this.near = near;
    if (!this.ctx || !this.out) return;
    const loud = LOUD[this.room] * (0.2 + 0.8 * near ** 2);
    this.out.gain.setTargetAtTime(loadMuted() ? 0 : loud, this.ctx.currentTime, 0.5);
  }

  dispose() {
    clearTimeout(this.again);
    this.hymn?.pause();
    void this.ctx?.close();
    this.ctx = null;
    this.out = null;
    this.hymn = null;
  }
}
