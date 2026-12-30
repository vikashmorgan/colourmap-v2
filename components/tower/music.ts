/**
 * The radio tower's music (docs/specs/drive-radio-tower.md): five parts of one piece, all on the same
 * slow bar. The climb runs from the first step; the robots' part lies over it, silent until there is a
 * fight; the signal comes when the last of them falls; the top opens as you walk out over the drop;
 * then one quiet loop for as long as you stay. In the story the dish catches one thing more (`listen`).
 */

import { loadMuted, shareAudio } from '@/components/space/sound';
import type { TowerMood } from '@/lib/art/tower-fight';

export const TOWER_MUSIC_AT = '/sounds/tower/';
export const PARTS = ['climb', 'robots', 'signal', 'top', 'stay'] as const;
export type Part = (typeof PARTS)[number];
/** What the dish catches in the story (docs/specs/drive-story.md). */
export const DISH = 'dish';
/** How the music makes room for it (s). */
const ROOM = 3;
/** One bar (s): one breath of Mars. */
export const BAR = 6.25;
/** Every part starts this far into its file, past what the mp3 adds before it (s). */
const LEAD = 0.3;
/** How long each part is, without the tail it rings out in (s). */
export const LONG: Record<Part, number> = {
  climb: 50,
  robots: 50,
  signal: 12.5,
  top: 75,
  stay: 25,
};
const LEVEL = 0.5;
/** What is left of it under the narrator. */
export const UNDER_VOICE = 0.55;

/** The first bar line at or after `now`, counted from `from`. */
export const barAfter = (now: number, from: number): number =>
  from + Math.ceil(Math.max(0, now - from) / BAR - 1e-6) * BAR;

function makeContext(): AudioContext | null {
  if (typeof window === 'undefined' || !window.AudioContext) return null;
  shareAudio();
  return new window.AudioContext();
}

interface Voice {
  source: AudioBufferSourceNode;
  gain: GainNode;
  at: number;
}

export class TowerMusic {
  private ctx: AudioContext | null = null;
  private out: GainNode | null = null;
  private parts = new Map<Part | typeof DISH, AudioBuffer>();
  private playing = new Map<Part, Voice>();
  private mood: TowerMood = { fighting: false, won: false, out: false };
  /** The dish is to be heard now; and what it plays, from when it does. */
  private listens = false;
  private caught: AudioBufferSourceNode | null = null;
  readonly muted = loadMuted();

  constructor(
    private make: () => AudioContext | null = makeContext,
    /** A story comes to hear the dish: it is fetched with the rest. */
    private dish = false,
  ) {}

  /** Browsers only let sound start on a tap or a key; safe to call on each. */
  start() {
    if (this.muted) return;
    if (!this.ctx) {
      this.ctx = this.make();
      if (!this.ctx) return;
      this.out = this.ctx.createGain();
      this.out.gain.value = LEVEL;
      this.out.connect(this.ctx.destination);
      for (const p of PARTS) this.load(this.ctx, p);
      if (this.dish) this.load(this.ctx, DISH);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }

  private async load(ctx: AudioContext, part: Part | typeof DISH) {
    try {
      const res = await fetch(`${TOWER_MUSIC_AT}${part}.mp3`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const b = await ctx.decodeAudioData(await res.arrayBuffer());
      if (this.ctx !== ctx) return;
      this.parts.set(part, b);
      if (this.listens) this.listen();
      else this.follow(this.mood);
    } catch (err) {
      console.warn(`The tower's music "${part}" did not load`, err);
    }
  }

  private play(part: Part, at: number, volume = 1): Voice | null {
    const buffer = this.parts.get(part);
    if (!this.ctx || !this.out || !buffer) return null;
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    if (part !== 'signal' && part !== 'top') {
      source.loop = true;
      source.loopStart = LEAD;
      source.loopEnd = LEAD + LONG[part];
    }
    const gain = this.ctx.createGain();
    gain.gain.value = volume;
    source.connect(gain);
    gain.connect(this.out);
    source.start(at, LEAD);
    const voice = { source, gain, at };
    this.playing.set(part, voice);
    return voice;
  }

  private stop(part: Part, at: number, over: number) {
    const v = this.playing.get(part);
    if (!v) return;
    v.gain.gain.setTargetAtTime(0, at, over / 4);
    v.source.stop(at + over * 2);
    this.playing.delete(part);
  }

  /** The great music goes, and what the dish caught is heard, once. */
  listen() {
    this.listens = true;
    const { ctx, out } = this;
    const buffer = this.parts.get(DISH);
    if (!ctx || !out) return;
    for (const p of PARTS) this.stop(p, ctx.currentTime, ROOM);
    if (!buffer || this.caught) return;
    this.caught = ctx.createBufferSource();
    this.caught.buffer = buffer;
    this.caught.connect(out);
    this.caught.start();
  }

  /** The narrator speaks over it, or has said it. */
  duck(on: boolean) {
    const { ctx, out } = this;
    if (!ctx || !out) return;
    out.gain.setTargetAtTime(on ? LEVEL * UNDER_VOICE : LEVEL, ctx.currentTime, on ? 0.12 : 0.5);
  }

  /** Every so often: how things stand on the mountain. */
  follow(mood: TowerMood) {
    this.mood = mood;
    const { ctx } = this;
    if (!ctx || this.listens) return;
    const now = ctx.currentTime;
    if (!mood.won) {
      // From the start again, after it was won.
      for (const p of ['signal', 'top', 'stay'] as const) this.stop(p, now, 0.6);
      if (!this.playing.has('climb') && this.parts.has('climb') && this.parts.has('robots')) {
        const at = now + 0.05;
        this.play('climb', at);
        this.play('robots', at, 0);
      }
      this.playing.get('robots')?.gain.gain.setTargetAtTime(mood.fighting ? 1 : 0, now, 0.5);
      return;
    }
    const climb = this.playing.get('climb');
    if (!this.playing.has('signal') && !this.playing.has('top') && !this.playing.has('stay')) {
      const at = barAfter(now + 0.05, climb?.at ?? now);
      if (!this.play('signal', at)) return;
      this.stop('climb', at, 1);
      this.stop('robots', at, 1);
    }
    const signal = this.playing.get('signal');
    if (mood.out && signal && !this.playing.has('top')) {
      const top = this.play(
        'top',
        Math.max(signal.at + LONG.signal, barAfter(now + 0.05, signal.at)),
      );
      if (top) this.play('stay', top.at + LONG.top);
    }
  }

  dispose() {
    for (const v of this.playing.values()) v.source.stop();
    this.caught?.stop();
    this.playing.clear();
    this.parts.clear();
    this.ctx?.close().catch(() => {});
    this.ctx = null;
  }
}
