/**
 * The space mode's sound (docs/specs/drive-space.md, "Round 26: real sounds").
 * lib/art/space-sound.ts says what each event sounds like; this plays it from small recordings in
 * public/sounds/space (real blasts, metal and thunder, layered and mixed beforehand). Only space's
 * own faint chord is made in code, and the soundtrack (music.ts).
 *
 * Browsers only let sound start after a tap or a key, so `start()` is called on the first one; the
 * recordings load then. Without Web Audio (or before `start`) every call does nothing.
 *
 * It plays alongside your own music (asked 2026-12-21: "make it so I can still listen to my
 * Spotify music"): only Web Audio, never a media element, so the phone's music keeps its focus;
 * where the browser has an audio session it is set to 'ambient' (mix in, never interrupt); and the
 * whole mix sits at MIX, under the music.
 */

import type { Cue, CueKind, EngineTone } from '@/lib/art/space-sound';
import { SpaceMusic, type Track } from './music';

/** At most this many sounds at once; more are dropped (a hundred lasers sound like ten). */
export const MAX_VOICES = 14;
/** The same sound twice within this many seconds plays once. */
const SAME_GAP = 0.03;

/** How far ahead the soundtrack's notes are booked (s): enough to ride out a slow frame. */
export const MUSIC_AHEAD = 0.6;

const STORE = 'space.sound';
const MUSIC_STORE = 'space.music';

/** The soundtrack's level, under the effects. */
export const MUSIC_MIX = 0.32;

/** What the Music switch can be: one of the tracks, or off. Kept on this device. */
export type MusicChoice = Track | 'off';
export const MUSIC_CHOICES: MusicChoice[] = ['pulse', 'drift', 'off'];

/** The whole mix's level: under your own music, not over it. */
export const MIX = 0.5;
/** What is left of it under the story's narrator. */
export const UNDER_VOICE = 0.45;

function storage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** Whether you turned the sound off on this device. */
export function loadMuted(): boolean {
  return storage()?.getItem(STORE) === 'off';
}

export function saveMuted(muted: boolean) {
  try {
    storage()?.setItem(STORE, muted ? 'off' : 'on');
  } catch {
    // A full or blocked store only loses the choice.
  }
}

/** The soundtrack chosen on this device: Pulse unless you picked another or turned it off. */
export function loadMusic(): MusicChoice {
  const v = storage()?.getItem(MUSIC_STORE);
  return MUSIC_CHOICES.includes(v as MusicChoice) ? (v as MusicChoice) : 'pulse';
}

export function saveMusic(choice: MusicChoice) {
  try {
    storage()?.setItem(MUSIC_STORE, choice);
  } catch {
    // A full or blocked store only loses the choice.
  }
}

/** The next choice when the Music switch is pressed: Pulse, Drift, off, round again. */
export const nextMusic = (c: MusicChoice): MusicChoice =>
  MUSIC_CHOICES[(MUSIC_CHOICES.indexOf(c) + 1) % MUSIC_CHOICES.length];

type Ctx = AudioContext;

/** Asks the browser to mix the game in with other apps' audio, never interrupting them. */
export function shareAudio(
  nav: unknown = typeof navigator === 'undefined' ? undefined : navigator,
) {
  const session = (nav as { audioSession?: { type: string } } | undefined)?.audioSession;
  if (!session) return false;
  try {
    session.type = 'ambient';
    return true;
  } catch {
    // A browser that refuses the type keeps its default.
    return false;
  }
}

function makeContext(): Ctx | null {
  if (typeof window === 'undefined') return null;
  shareAudio();
  const W = window as unknown as {
    AudioContext?: new () => Ctx;
    webkitAudioContext?: new () => Ctx;
  };
  const C = W.AudioContext ?? W.webkitAudioContext;
  return C ? new C() : null;
}

/** Sounds that still play when the cap is reached. */
const LOUD = new Set<CueKind>(['boom', 'bigBoom', 'shockwave', 'hitYou', 'sonic', 'blast']);

/** What only a race on Mars needs, fetched as its film begins: the crowd at the start, and the drums
 * under the drone's views, whole and short (made by our own script, ATTRIBUTIONS.md). */
export const RACE_SOUNDS = [
  'crowd',
  'boots',
  'five',
  'applause',
  'start',
  'start-canyon',
  'start-short',
] as const;
type RaceSound = (typeof RACE_SOUNDS)[number];
export type Score = Extract<RaceSound, `start${string}`>;
/** The crowd's loop, away from the ends of its file (s). */
const CROWD_LOOP = { from: 0.5, long: 11 };
/** How loud the crowd at its wildest and the drums are, before the whole mix. */
const RACE_MIX = { crowd: 0.85, score: 1, boots: 0.9, five: 0.8, applause: 0.55 };
/** What is left of the soundtrack under the drums. */
const UNDER_SCORE = 0.15;

/** Where the recordings are. */
export const SAMPLES_AT = '/sounds/space/';

/** Each sound's recordings: several takes play in turn, so a held trigger never repeats itself. */
export const TAKES: Record<CueKind, string[]> = {
  laser: ['laser-1', 'laser-2', 'laser-3', 'laser-4'],
  cannon: ['cannon-1', 'cannon-2', 'cannon-3'],
  spread: ['spread-1', 'spread-2', 'spread-3'],
  laserFoe: ['foe-1', 'foe-2', 'foe-3'],
  laserAlly: ['ally-1', 'ally-2'],
  echo: ['echo-1', 'echo-2', 'echo-3', 'echo-4'],
  lance: ['lance-1'],
  nova: ['nova-1'],
  freeze: ['freeze-1'],
  shock: ['shock-1', 'shock-2'],
  shockwave: ['shockwave-1'],
  hit: ['hit-1', 'hit-2', 'hit-3'],
  hitYou: ['hit-you-1', 'hit-you-2'],
  boom: ['boom-1', 'boom-2', 'boom-3'],
  bigBoom: ['big-boom-1', 'big-boom-2'],
  bump: ['bump-1'],
  sonic: ['sonic-1'],
  warp: ['warp-1'],
  chime: ['chime-1'],
  radio: ['radio-1'],
  jam: ['jam-1'],
  drip: ['drip-1', 'drip-2'],
  creak: ['creak-1', 'creak-2'],
  chain: ['chain-1', 'chain-2'],
  pick: ['pick-1', 'pick-2', 'pick-3'],
  siren: ['siren-1'],
  blast: ['blast-1'],
};

/** Your engine's two loops: the hum, and the fire of the boost. */
export const LOOPS = ['engine', 'thrust'] as const;

/** Every recording's file. The offline worker keeps the same list (public/space-sw.js). */
export const sampleFiles = (): string[] =>
  [...Object.values(TAKES).flat(), ...LOOPS, ...RACE_SOUNDS].map((n) => `${SAMPLES_AT}${n}.mp3`);

/** A loop repeats this stretch of its file (s): away from the ends, where an mp3 has silence. */
const LOOP_FROM = 0.4;
const LOOP_LENGTH = 3;
/** The hum's pitch as recorded: an engine tone of this frequency plays it unchanged. */
const HUM_HZ = 70;

/** Each shot is this much higher or lower than the last, at most. */
const WANDER = 0.035;

/** Distance swallows the highs: what still comes through close by, and at the edge of hearing. */
const CLEAR_HZ = 18000;
const DULL_HZ = 900;

/** Fetches one recording; null when it cannot be had (that sound then stays silent). */
async function fetchSample(ctx: Ctx, name: string): Promise<AudioBuffer | null> {
  try {
    const res = await fetch(`${SAMPLES_AT}${name}.mp3`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await ctx.decodeAudioData(await res.arrayBuffer());
  } catch (err) {
    console.warn(`Space sound "${name}" did not load`, err);
    return null;
  }
}

/** How long the reverb rings on after a sound (s). */
export const VERB_TAIL = 2.4;

/** How much of each sound rings on in the reverb: guns a little, booms a lot. */
export const SEND: Record<CueKind, number> = {
  laser: 0.12,
  cannon: 0.16,
  spread: 0.12,
  laserFoe: 0.2,
  laserAlly: 0.2,
  echo: 0.3,
  lance: 0.3,
  nova: 0.3,
  freeze: 0.35,
  shock: 0.2,
  shockwave: 0.45,
  hit: 0.15,
  hitYou: 0.1,
  boom: 0.35,
  bigBoom: 0.5,
  bump: 0.1,
  sonic: 0.35,
  warp: 0.35,
  chime: 0.35,
  radio: 0,
  jam: 0.1,
  drip: 0.8,
  creak: 0.6,
  chain: 0.6,
  pick: 0.7,
  siren: 0.9,
  blast: 0.8,
};

/** The echo's level out in the open, and in the depth of a cave. */
const ECHO = { open: 0.55, cave: 1.15 };

/** A dark, wide reverb: a stereo impulse of decaying noise, low end rolled off. */
function makeVerb(ctx: Ctx, into: AudioNode): { send: GainNode; back: GainNode } {
  const sr = ctx.sampleRate;
  const len = Math.floor(sr * VERB_TAIL);
  const ir = ctx.createBuffer(2, len, sr);
  let seed = 9;
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    for (let i = 0; i < len; i++) {
      seed = (seed * 16807) % 2147483647;
      const u = i / len;
      d[i] = ((seed / 2147483647) * 2 - 1) * (1 - u) ** 3.2;
    }
  }
  const conv = ctx.createConvolver();
  conv.buffer = ir;
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 180;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 5200;
  const send = ctx.createGain();
  send.gain.value = 1;
  const back = ctx.createGain();
  back.gain.value = ECHO.open;
  send.connect(hp);
  hp.connect(conv);
  conv.connect(lp);
  lp.connect(back);
  back.connect(into);
  return { send, back };
}

export class SpaceSound {
  private ctx: Ctx | null = null;
  private master: GainNode | null = null;
  /** The shared echo of the hull and the dark: a reverb every sound can send into. */
  private verb: GainNode | null = null;
  /** How loud that echo comes back, and how much of your engine goes into it: more in a cave. */
  private back: GainNode | null = null;
  private roar: GainNode | null = null;
  private deep = 0;
  private noise: AudioBuffer | null = null;
  private space: AudioScheduledSourceNode[] = [];
  private samples = new Map<string, AudioBuffer>();
  private loops = new Map<
    (typeof LOOPS)[number],
    { source: AudioBufferSourceNode; gain: GainNode }
  >();
  private turn = new Map<CueKind, number>();
  private voices = 0;
  private last = new Map<CueKind, number>();
  /** The soundtrack, on its own bus so its switch never touches the effects, and theirs never it. */
  private musicBus: GainNode | null = null;
  private song: SpaceMusic | null = null;
  private fans: { gain: GainNode; level: number } | null = null;
  private playingScore: { name: Score; source: AudioBufferSourceNode; gain: GainNode } | null =
    null;
  private wanted: Score | null = null;
  private fetched = new Map<string, Promise<AudioBuffer | null>>();
  muted: boolean;
  musicChoice: MusicChoice;

  constructor(
    private make: () => Ctx | null = makeContext,
    muted = loadMuted(),
    music = loadMusic(),
    /** The deep chord space hums with; left out where a score of its own plays. */
    private hum = true,
  ) {
    this.muted = muted;
    this.musicChoice = music;
  }

  /** Whether sound is running (Web Audio there, started, not off). */
  get playing() {
    return this.ctx !== null && !this.muted;
  }

  /** The story's narrator speaks over it, or has said it. */
  duck(on: boolean) {
    if (!this.ctx || !this.master || this.muted) return;
    const level = on ? MIX * UNDER_VOICE : MIX;
    this.master.gain.setTargetAtTime(level, this.ctx.currentTime, on ? 0.12 : 0.5);
  }

  /** Starts sound on a tap or key (browsers ask for one). Safe to call again. */
  start() {
    if (!this.ctx) {
      const ctx = this.make();
      if (!ctx) return;
      this.ctx = ctx;
      this.master = ctx.createGain();
      this.master.gain.value = this.muted ? 0 : MIX;
      // A gentle limiter last, so big moments hit hard without clipping.
      const limit = ctx.createDynamicsCompressor();
      limit.threshold.value = -14;
      limit.knee.value = 8;
      limit.ratio.value = 6;
      limit.attack.value = 0.003;
      limit.release.value = 0.25;
      this.master.connect(limit);
      limit.connect(ctx.destination);
      this.musicBus = ctx.createGain();
      this.musicBus.gain.value = this.musicChoice === 'off' ? 0 : MUSIC_MIX;
      this.musicBus.connect(limit);
      const { send, back } = makeVerb(ctx, this.master);
      this.verb = send;
      this.back = back;
      this.roar = ctx.createGain();
      this.roar.gain.value = 0;
      this.roar.connect(send);
      this.deep = 0;
      const len = ctx.sampleRate;
      this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      let seed = 1;
      for (let i = 0; i < len; i++) {
        seed = (seed * 16807) % 2147483647;
        data[i] = (seed / 2147483647) * 2 - 1;
      }
      if (this.hum) this.startSpace();
      this.load(ctx);
    }
    // A refused resume only means no tap yet: the next tap tries again.
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    saveMuted(muted);
    if (this.ctx && this.master)
      this.master.gain.setTargetAtTime(muted ? 0 : MIX, this.ctx.currentTime, 0.05);
  }

  /** Picks the soundtrack, or turns it off; the effects carry on as they were. */
  setMusic(choice: MusicChoice) {
    this.musicChoice = choice;
    saveMusic(choice);
    if (!this.ctx || !this.musicBus) return;
    this.musicBus.gain.setTargetAtTime(choice === 'off' ? 0 : MUSIC_MIX, this.ctx.currentTime, 0.3);
    // A new track starts fresh; the old one's last notes fade with the bus.
    if (this.song && this.song.track !== choice) this.song = null;
  }

  /** Keeps the soundtrack going, every frame, following how hot the fight is (0..1). */
  music(heat: number) {
    const ctx = this.ctx;
    if (!ctx || !this.musicBus || this.musicChoice === 'off') return;
    if (!this.song) this.song = new SpaceMusic(ctx, this.musicBus, this.musicChoice);
    if (Math.abs(heat - this.song.heat) >= 0.1) this.song.setHeat(heat);
    this.song.schedule(ctx.currentTime + MUSIC_AHEAD);
  }

  /** Your engine, every frame: the hum follows your speed, the fire swells under boost. */
  engine(tone: EngineTone) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const hum = this.loops.get('engine');
    hum?.source.playbackRate.setTargetAtTime(tone.freq / HUM_HZ, t, 0.25);
    // Kept under the guns and booms: a bed, not a drone.
    hum?.gain.gain.setTargetAtTime(tone.gain * 0.6, t, 0.2);
    this.loops.get('thrust')?.gain.gain.setTargetAtTime(tone.rumble * 0.5, t, 0.3);
  }

  /** How deep in a cave you are, 0 to 1, every frame: there everything rings, your engine too. */
  cave(deep: number) {
    if (!this.ctx || Math.abs(deep - this.deep) < 0.02) return;
    this.deep = deep;
    const t = this.ctx.currentTime;
    this.back?.gain.setTargetAtTime(ECHO.open + (ECHO.cave - ECHO.open) * deep, t, 0.25);
    this.roar?.gain.setTargetAtTime(0.7 * deep, t, 0.25);
  }

  private race(ctx: Ctx, name: RaceSound) {
    const had = this.fetched.get(name) ?? fetchSample(ctx, name);
    this.fetched.set(name, had);
    return had;
  }

  /** How loud the crowd at a race's start is where you are, 0 to 1, every frame. */
  crowd(level: number) {
    const { ctx, master } = this;
    if (!ctx || !master) return;
    if (!this.fans) {
      if (level < 0.02) return;
      const gain = ctx.createGain();
      gain.gain.value = 0;
      gain.connect(master);
      this.fans = { gain, level: 0 };
      this.race(ctx, 'crowd').then((buffer) => {
        if (!buffer || this.ctx !== ctx) return;
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        source.loopStart = CROWD_LOOP.from;
        source.loopEnd = CROWD_LOOP.from + CROWD_LOOP.long;
        source.connect(gain);
        source.start();
        this.space.push(source);
      });
    }
    if (Math.abs(level - this.fans.level) < 0.02 && level > 0) return;
    if (level === this.fans.level) return;
    this.fans.level = level;
    this.fans.gain.gain.setTargetAtTime(level * RACE_MIX.crowd, ctx.currentTime, 0.25);
  }

  /** All the soldiers' boots come down at once (race-army.ts), `level` 0 to 1. */
  boots(level: number) {
    // On the step or not at all.
    this.once('boots', level, 0.08);
  }

  /** After a race: two hands meet, or everybody claps (finale-show.ts). */
  hands(what: 'five' | 'applause') {
    this.once(what, 1, what === 'five' ? 0.08 : 1);
  }

  /** One of the race's sounds, once, unless it comes more than `late` seconds after it was asked for. */
  private once(name: 'boots' | 'five' | 'applause', level: number, late: number) {
    const { ctx, master } = this;
    if (!ctx || !master || level < 0.02) return;
    const asked = ctx.currentTime;
    this.race(ctx, name).then((buffer) => {
      if (!buffer || this.ctx !== ctx || ctx.currentTime - asked > late) return;
      const gain = ctx.createGain();
      gain.gain.value = level * RACE_MIX[name];
      gain.connect(master);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(gain);
      source.start();
    });
  }

  /** Plays the drums under the film before a race, the soundtrack low beneath them; null ends them.
   * `from`: where in the piece it begins (s). */
  score(name: Score | null, from = 0) {
    const { ctx, master } = this;
    this.wanted = name;
    if (!ctx || !master) return;
    const now = this.playingScore;
    if (now) {
      now.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.25);
      now.source.stop(ctx.currentTime + 1.5);
      this.playingScore = null;
    }
    const music = this.musicChoice === 'off' ? 0 : MUSIC_MIX;
    this.musicBus?.gain.setTargetAtTime(name ? music * UNDER_SCORE : music, ctx.currentTime, 0.5);
    if (!name) return;
    const asked = ctx.currentTime;
    this.race(ctx, name).then((buffer) => {
      // Skipped, or another race began, while it was on its way.
      if (!buffer || this.ctx !== ctx || this.wanted !== name || this.playingScore) return;
      const late = from + ctx.currentTime - asked;
      if (late > buffer.duration) return;
      const gain = ctx.createGain();
      gain.gain.value = RACE_MIX.score;
      gain.connect(master);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(gain);
      // On the beat of the pictures, however long it took.
      source.start(ctx.currentTime, late);
      this.playingScore = { name, source, gain };
    });
  }

  /** The film is over: the soundtrack comes back, and the drums ring out or are cut short. */
  endScore(cut: boolean) {
    if (cut || !this.playingScore) return this.score(null);
    this.wanted = null;
    this.playingScore = null;
    const music = this.musicChoice === 'off' ? 0 : MUSIC_MIX;
    if (this.ctx) this.musicBus?.gain.setTargetAtTime(music, this.ctx.currentTime, 1.5);
  }

  /** Plays one cue. Returns whether it played (not before its recording has loaded). */
  play(cue: Cue): boolean {
    const ctx = this.ctx;
    if (!ctx || !this.master || this.muted) return false;
    const takes = TAKES[cue.kind];
    const turn = this.turn.get(cue.kind) ?? 0;
    const sample = this.samples.get(takes[turn % takes.length]);
    if (!sample) return false;
    const t = ctx.currentTime;
    const prev = this.last.get(cue.kind);
    if (prev !== undefined && t - prev < SAME_GAP) return false;
    // Past the cap only the big moments still play: a boom never goes missing under gunfire.
    if (this.voices >= MAX_VOICES && !(this.voices < MAX_VOICES + 4 && LOUD.has(cue.kind)))
      return false;
    this.last.set(cue.kind, t);
    this.turn.set(cue.kind, turn + 1);
    const out = ctx.createGain();
    out.gain.value = cue.gain;
    let tail: AudioNode = out;
    if (typeof ctx.createStereoPanner === 'function') {
      const pan = ctx.createStereoPanner();
      pan.pan.value = cue.pan;
      out.connect(pan);
      tail = pan;
    }
    tail.connect(this.master);
    const wet = SEND[cue.kind];
    if (this.verb && wet > 0) {
      const send = ctx.createGain();
      send.gain.value = wet;
      tail.connect(send);
      send.connect(this.verb);
    }
    const source = ctx.createBufferSource();
    source.buffer = sample;
    const rate = cue.pitch * (1 + (Math.random() * 2 - 1) * WANDER);
    source.playbackRate.value = rate;
    if (cue.far) {
      const air = ctx.createBiquadFilter();
      air.type = 'lowpass';
      air.frequency.value = CLEAR_HZ * (DULL_HZ / CLEAR_HZ) ** Math.min(1, cue.far);
      source.connect(air);
      air.connect(out);
    } else {
      source.connect(out);
    }
    source.start(t);
    const length = sample.duration / rate;
    this.voices++;
    setTimeout(
      () => {
        this.voices = Math.max(0, this.voices - 1);
        out.disconnect();
      },
      (length + 0.1) * 1000,
    );
    return true;
  }

  dispose() {
    for (const l of this.loops.values()) l.source.stop();
    this.loops.clear();
    this.samples.clear();
    for (const o of this.space) o.stop();
    this.space = [];
    // Closing an already closed context is harmless.
    this.ctx?.close().catch(() => {});
    this.ctx = null;
    this.master = null;
    this.verb = null;
    this.back = null;
    this.roar = null;
    this.musicBus = null;
    this.song = null;
    this.fans = null;
    this.playingScore = null;
    this.fetched.clear();
  }

  /* ── The recordings ──────────────────────────────────────── */

  /** Loads every recording; each can play as soon as it is in. */
  private load(ctx: Ctx) {
    for (const name of Object.values(TAKES).flat()) {
      fetchSample(ctx, name).then((b) => {
        if (b && this.ctx === ctx) this.samples.set(name, b);
      });
    }
    for (const name of LOOPS) {
      fetchSample(ctx, name).then((b) => {
        if (b && this.ctx === ctx) this.startLoop(ctx, name, b);
      });
    }
  }

  /** Starts one of the engine's loops, silent until `engine` says how loud. */
  private startLoop(ctx: Ctx, name: (typeof LOOPS)[number], buffer: AudioBuffer) {
    if (!this.master) return;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.loopStart = LOOP_FROM;
    source.loopEnd = LOOP_FROM + LOOP_LENGTH;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    source.connect(gain);
    gain.connect(this.master);
    if (this.roar) gain.connect(this.roar);
    source.start();
    this.loops.set(name, { source, gain });
  }

  /** Space itself: a deep, slow-breathing chord and a faint airy hiss, always there, very low. */
  private startSpace() {
    const ctx = this.ctx;
    const master = this.master;
    if (!ctx || !master || !this.noise) return;
    const bed = ctx.createGain();
    bed.gain.value = 0.05;
    bed.connect(master);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 420;
    lp.connect(bed);
    // A fifth and an octave over a low A, each a touch detuned so the chord drifts.
    for (const [f, g] of [
      [55, 0.5],
      [82.6, 0.35],
      [110.3, 0.25],
    ]) {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = f;
      const v = ctx.createGain();
      v.gain.value = g;
      o.connect(v);
      v.connect(lp);
      o.start();
      this.space.push(o);
    }
    // The breath: a very slow swell of the whole bed.
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const depth = ctx.createGain();
    depth.gain.value = 0.02;
    lfo.connect(depth);
    depth.connect(bed.gain);
    lfo.start();
    this.space.push(lfo);
    // The hiss: noise through a narrow high band, barely there.
    const n = ctx.createBufferSource();
    n.buffer = this.noise;
    n.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2400;
    bp.Q.value = 0.8;
    const air = ctx.createGain();
    air.gain.value = 0.006;
    n.connect(bp);
    bp.connect(air);
    air.connect(master);
    n.start();
    this.space.push(n);
  }
}
