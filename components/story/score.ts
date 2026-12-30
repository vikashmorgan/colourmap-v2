/**
 * The music of the opening (docs/specs/drive-story.md, "Music"): five parts on one slow breath. A new
 * part always comes in on a bar line, over the tail of the one before; the danger lies over the walk
 * and only its loudness moves. And the roar of the ship on its way down.
 */

import { loadMuted } from '@/components/space/sound';

export type Part = 'waking' | 'walk' | 'wide' | 'lights';
type Track = Part | 'danger' | 'radio';

export const PARTS: Record<Track, string> = {
  radio: '/sounds/story/radio.mp3',
  waking: '/sounds/story/1-waking.mp3',
  walk: '/sounds/story/2-walk-loop.mp3',
  wide: '/sounds/story/3-wide-view.mp3',
  danger: '/sounds/story/4-scorpions-loop.mp3',
  lights: '/sounds/story/5-first-lights.mp3',
};
/** A bar: one breath of Mars (s). A part that does not loop is four of them, then its tail. */
export const BAR = 6.25;
const FOUR = BAR * 4;
/** Where a loop goes round, inside the file (s). */
const LOOP = { from: 0.3, to: 50.3 };
/** How the walk gives way, and how the danger comes and goes (s). */
const FADE = { walk: 2, up: 1, down: 6 };
const LOUD = 0.85;
/** What is left of it under the narrator. */
export const UNDER_VOICE = 0.4;
/** How loud the wind is while there is no music. */
export const WIND = 0.06;

/** The next bar line at or after `now`, counted from `first`. */
export const nextBar = (first: number, now: number) =>
  first + Math.max(0, Math.ceil((now - first) / BAR - 1e-6)) * BAR;

interface Voice {
  track: Track;
  from: number;
  source: AudioBufferSourceNode;
  gain: GainNode;
}

export class Score {
  private ctx: AudioContext | null = null;
  private out: GainNode | null = null;
  private buffers = new Map<Track, AudioBuffer>();
  private voices: Voice[] = [];
  private first: number | null = null;
  private risky = false;
  private wants: Part | null = null;
  private wind: { gain: GainNode; filter: BiquadFilterNode; source: AudioBufferSourceNode } | null =
    null;
  /** The ship's radio is on; and what it plays. */
  private air = false;
  private tape: { source: AudioBufferSourceNode; gain: GainNode } | null = null;
  playing: Part | null = null;

  constructor(
    private make: () => AudioContext = () => new AudioContext(),
    private get: (url: string) => Promise<ArrayBuffer> = (url) =>
      fetch(url).then((r) => r.arrayBuffer()),
  ) {}

  /** On a tap: browsers let sound begin only then. Loads the parts, once. */
  start() {
    if (this.ctx) {
      void this.ctx.resume();
      return;
    }
    let ctx: AudioContext;
    try {
      ctx = this.make();
    } catch {
      // No sound here: the story plays on without.
      return;
    }
    this.ctx = ctx;
    void ctx.resume();
    this.out = ctx.createGain();
    this.out.gain.value = loadMuted() ? 0 : LOUD;
    this.out.connect(ctx.destination);
    for (const [track, url] of Object.entries(PARTS) as [Track, string][])
      this.get(url)
        .then((raw) => ctx.decodeAudioData(raw))
        .then((buffer) => {
          this.buffers.set(track, buffer);
          this.catchUp();
        })
        .catch(() => {
          // A part that does not come is left out.
        });
  }

  /** The narrator speaks, or has said it: the music makes room for him and comes back slowly. */
  duck(on: boolean) {
    const { ctx, out } = this;
    if (!ctx || !out || loadMuted()) return;
    out.gain.setTargetAtTime(on ? LOUD * UNDER_VOICE : LOUD, ctx.currentTime, on ? 0.12 : 0.5);
  }

  /** What was asked for before it had loaded begins now. */
  private catchUp() {
    if (this.wants && this.ready(this.wants)) this.play(this.wants);
    if (this.air) this.radio(true);
  }

  private ready(part: Part) {
    const has = (t: Track) => this.buffers.has(t);
    return has(part) && has('walk') && has('danger');
  }

  /** A part comes in on the next bar line; after `waking`, `wide` and `lights` the walk goes on. */
  play(part: Part) {
    this.wants = part;
    const { ctx } = this;
    if (!ctx || !this.ready(part)) return;
    this.wants = null;
    this.playing = part;
    const soon = ctx.currentTime + 0.05;
    this.first ??= soon;
    const at = nextBar(this.first, soon);
    this.clear(at);
    if (part === 'walk') this.walk(at);
    else {
      this.sound(part, at);
      this.walk(at + FOUR);
    }
  }

  private walk(at: number) {
    this.sound('walk', at);
    this.sound('danger', at).gain.gain.setValueAtTime(this.risky ? 1 : 0, at);
  }

  /** From a bar line on: what was to come does not, and what goes round fades away. */
  private clear(at: number) {
    this.voices = this.voices.filter((v) => {
      if (v.from >= at) {
        v.source.stop();
        v.gain.disconnect();
        return false;
      }
      if (v.track !== 'walk' && v.track !== 'danger') return true;
      const now = v.track === 'danger' && !this.risky ? 0 : 1;
      v.gain.gain.cancelScheduledValues(at);
      v.gain.gain.setValueAtTime(now, at);
      v.gain.gain.linearRampToValueAtTime(0, at + FADE.walk);
      v.source.stop(at + FADE.walk + 0.1);
      return false;
    });
  }

  private sound(track: Track, at: number): Voice {
    const ctx = this.ctx as AudioContext;
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    source.buffer = this.buffers.get(track) ?? null;
    source.connect(gain);
    gain.connect(this.out as GainNode);
    if (track === 'walk' || track === 'danger') {
      source.loop = true;
      source.loopStart = LOOP.from;
      source.loopEnd = LOOP.to;
      source.start(at, LOOP.from);
    } else source.start(at);
    const voice = { track, from: at, source, gain };
    this.voices.push(voice);
    return voice;
  }

  /** Something comes at you, or it is over. */
  danger(on: boolean) {
    if (this.risky === on) return;
    this.risky = on;
    const { ctx } = this;
    if (!ctx) return;
    for (const v of this.voices) {
      if (v.track !== 'danger') continue;
      const now = Math.max(ctx.currentTime, v.from);
      v.gain.gain.cancelScheduledValues(now);
      v.gain.gain.setValueAtTime(on ? 0.05 : 1, now);
      v.gain.gain.linearRampToValueAtTime(on ? 1 : 0, now + (on ? FADE.up : FADE.down));
    }
  }

  /** The broken radio in the wreck: nine seconds of him, once, and off. */
  radio(on: boolean) {
    this.air = on;
    const { ctx } = this;
    if (!ctx) return;
    if (!on) {
      this.tape?.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
      this.tape?.source.stop(ctx.currentTime + 0.5);
      this.tape = null;
      return;
    }
    const buffer = this.buffers.get('radio');
    if (this.tape || !buffer) return;
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    source.buffer = buffer;
    source.connect(gain);
    gain.connect(this.out as GainNode);
    source.start();
    this.tape = { source, gain };
  }

  /** The ship on its way down, 0 (still) to 1 (as loud as it gets). */
  roar(k: number) {
    const { ctx } = this;
    if (!ctx) return;
    if (!this.wind) {
      if (k <= 0) return;
      const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = noise.getChannelData(0);
      let low = 0;
      for (let i = 0; i < d.length; i++) {
        low = low * 0.97 + (Math.random() * 2 - 1) * 0.03;
        d[i] = low * 7;
      }
      const source = ctx.createBufferSource();
      source.buffer = noise;
      source.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      const gain = ctx.createGain();
      gain.gain.value = 0;
      source.connect(filter);
      filter.connect(gain);
      gain.connect(this.out as GainNode);
      source.start();
      this.wind = { gain, filter, source };
    }
    this.wind.gain.gain.setTargetAtTime(k * 0.8, ctx.currentTime, 0.12);
    this.wind.filter.frequency.setTargetAtTime(180 + 1500 * k, ctx.currentTime, 0.2);
  }

  /** Metal meets sand: one deep blow. */
  hit() {
    const { ctx } = this;
    if (!ctx) return;
    const now = ctx.currentTime;
    const drop = ctx.createOscillator();
    const gain = ctx.createGain();
    drop.frequency.setValueAtTime(95, now);
    drop.frequency.exponentialRampToValueAtTime(26, now + 0.9);
    gain.gain.setValueAtTime(0.9, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.6);
    drop.connect(gain);
    gain.connect(this.out as GainNode);
    drop.start(now);
    drop.stop(now + 1.7);
  }

  dispose() {
    void this.ctx?.close();
    this.ctx = null;
    this.voices = [];
    this.tape = null;
    this.wind = null;
  }
}
