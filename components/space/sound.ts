/**
 * The space mode's sound, made in code with the browser's Web Audio (docs/specs/drive-space.md,
 * "Round 13: sound"). lib/art/space-sound.ts says what each event sounds like; this plays it: a
 * zap for a laser, a burst of filtered noise and a falling thump for a boom, a whoosh for the
 * sound barrier, a crackle and beep for the radio, and under it all your engine's hum.
 *
 * Browsers only let sound start after a tap or a key, so `start()` is called on the first one.
 * Without Web Audio (or before `start`) every call does nothing.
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
const LOUD = new Set<CueKind>(['boom', 'bigBoom', 'hitYou', 'sonic']);

/** How long the reverb rings on after a sound (s). */
export const VERB_TAIL = 2.4;

/** How much of each sound rings on in the reverb: lasers a little, booms a lot. */
export const SEND: Record<CueKind, number> = {
  laser: 0.22,
  laserFoe: 0.25,
  laserAlly: 0.2,
  echo: 0.4,
  lance: 0.45,
  nova: 0.4,
  shock: 0.3,
  hit: 0.2,
  hitYou: 0.15,
  boom: 0.45,
  bigBoom: 0.6,
  bump: 0.1,
  sonic: 0.4,
  warp: 0.45,
  chime: 0.4,
  radio: 0,
  jam: 0.1,
};

/** A dark, wide reverb: a stereo impulse of decaying noise, low end rolled off. */
function makeVerb(ctx: Ctx, into: AudioNode): GainNode {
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
  back.gain.value = 0.55;
  send.connect(hp);
  hp.connect(conv);
  conv.connect(lp);
  lp.connect(back);
  back.connect(into);
  return send;
}

/** A soft-clip curve: warms and thickens what goes through it (more `k`, more grit). */
export function gritCurve(k: number, n = 1024): Float32Array<ArrayBuffer> {
  const c = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1;
    c[i] = Math.tanh(k * x) / Math.tanh(k);
  }
  return c;
}

export class SpaceSound {
  private ctx: Ctx | null = null;
  private master: GainNode | null = null;
  /** The shared echo of the hull and the dark: a reverb every sound can send into. */
  private verb: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private space: AudioScheduledSourceNode[] = [];
  private hum: { a: OscillatorNode; b: OscillatorNode; gain: GainNode; rumble: GainNode } | null =
    null;
  private voices = 0;
  private last = new Map<CueKind, number>();
  /** The soundtrack, on its own bus so its switch never touches the effects, and theirs never it. */
  private musicBus: GainNode | null = null;
  private song: SpaceMusic | null = null;
  muted: boolean;
  musicChoice: MusicChoice;

  constructor(
    private make: () => Ctx | null = makeContext,
    muted = loadMuted(),
    music = loadMusic(),
  ) {
    this.muted = muted;
    this.musicChoice = music;
  }

  /** Whether sound is running (Web Audio there, started, not off). */
  get playing() {
    return this.ctx !== null && !this.muted;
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
      this.verb = makeVerb(ctx, this.master);
      const len = ctx.sampleRate;
      this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      let seed = 1;
      for (let i = 0; i < len; i++) {
        seed = (seed * 16807) % 2147483647;
        data[i] = (seed / 2147483647) * 2 - 1;
      }
      this.startHum();
      this.startSpace();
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

  /** Your engine's hum, every frame. */
  engine(tone: EngineTone) {
    if (!this.ctx || !this.hum) return;
    const t = this.ctx.currentTime;
    this.hum.a.frequency.setTargetAtTime(tone.freq, t, 0.25);
    this.hum.b.frequency.setTargetAtTime(tone.freq * 2.01, t, 0.25);
    // Kept under the guns and booms: a bed, not a drone.
    this.hum.gain.gain.setTargetAtTime(tone.gain * 0.45, t, 0.2);
    this.hum.rumble.gain.setTargetAtTime(tone.rumble * 0.3, t, 0.3);
  }

  /** Plays one cue. Returns whether it played. */
  play(cue: Cue): boolean {
    const ctx = this.ctx;
    if (!ctx || !this.master || this.muted) return false;
    const t = ctx.currentTime;
    const prev = this.last.get(cue.kind);
    if (prev !== undefined && t - prev < SAME_GAP) return false;
    // Past the cap only the big moments still play: a boom never goes missing under gunfire.
    if (this.voices >= MAX_VOICES && !(this.voices < MAX_VOICES + 4 && LOUD.has(cue.kind)))
      return false;
    this.last.set(cue.kind, t);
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
    const length = this.voice(cue, out, t);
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
    this.hum?.a.stop();
    this.hum?.b.stop();
    for (const o of this.space) o.stop();
    this.space = [];
    // Closing an already closed context is harmless.
    this.ctx?.close().catch(() => {});
    this.ctx = null;
    this.master = null;
    this.verb = null;
    this.hum = null;
    this.musicBus = null;
    this.song = null;
  }

  /* ── The instruments ─────────────────────────────────────── */

  private startHum() {
    const ctx = this.ctx;
    const master = this.master;
    if (!ctx || !master || !this.noise) return;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 320;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    const a = ctx.createOscillator();
    a.type = 'sawtooth';
    a.frequency.value = 50;
    const b = ctx.createOscillator();
    b.type = 'sine';
    b.frequency.value = 100;
    a.connect(lp);
    b.connect(lp);
    lp.connect(gain);
    gain.connect(master);
    a.start();
    b.start();
    // The rumble: noise kept low, swelling under boost.
    const n = ctx.createBufferSource();
    n.buffer = this.noise;
    n.loop = true;
    const nlp = ctx.createBiquadFilter();
    nlp.type = 'lowpass';
    nlp.frequency.value = 180;
    const rumble = ctx.createGain();
    rumble.gain.value = 0;
    n.connect(nlp);
    nlp.connect(rumble);
    rumble.connect(master);
    n.start();
    this.hum = { a, b, gain, rumble };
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

  /** A falling tone. */
  private tone(
    out: AudioNode,
    t: number,
    type: OscillatorType,
    from: number,
    to: number,
    len: number,
    level: number,
  ) {
    const ctx = this.ctx as Ctx;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(1, to), t + len);
    const g = ctx.createGain();
    g.gain.setValueAtTime(level, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + len);
    o.connect(g);
    g.connect(out);
    o.start(t);
    o.stop(t + len + 0.02);
  }

  /** A soft sine that swells in and out, so beats laid one over another flow as one. */
  private swell(out: AudioNode, t: number, hz: number, len: number, level: number) {
    const ctx = this.ctx as Ctx;
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(hz, t);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.exponentialRampToValueAtTime(level, t + len * 0.4);
    g.gain.exponentialRampToValueAtTime(0.001, t + len);
    o.connect(g);
    g.connect(out);
    o.start(t);
    o.stop(t + len + 0.02);
  }

  /** A burst of noise through a filter that sweeps from one frequency to another. */
  private burst(
    out: AudioNode,
    t: number,
    type: BiquadFilterType,
    from: number,
    to: number,
    len: number,
    level: number,
    attack = 0.005,
  ) {
    const ctx = this.ctx as Ctx;
    const n = ctx.createBufferSource();
    n.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(from, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(1, to), t + len);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.exponentialRampToValueAtTime(level, t + attack);
    g.gain.exponentialRampToValueAtTime(0.001, t + len);
    n.connect(f);
    f.connect(g);
    g.connect(out);
    n.start(t, Math.random() * 0.5);
    n.stop(t + len + 0.02);
  }

  /**
   * A gun's beam: detuned saws diving in pitch through a resonant filter that closes as they fall,
   * driven for grit. This is the snarl of a laser.
   */
  private zap(
    out: AudioNode,
    t: number,
    o: {
      from: number;
      to: number;
      len: number;
      level: number;
      cut: [number, number];
      q: number;
      wave?: OscillatorType;
      spread?: number;
    },
  ) {
    const ctx = this.ctx as Ctx;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.Q.value = o.q;
    f.frequency.setValueAtTime(o.cut[0], t);
    f.frequency.exponentialRampToValueAtTime(o.cut[1], t + o.len);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.exponentialRampToValueAtTime(o.level, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.001, t + o.len);
    const shaper = ctx.createWaveShaper();
    shaper.curve = gritCurve(2.4);
    f.connect(shaper);
    shaper.connect(g);
    g.connect(out);
    for (const d of [-(o.spread ?? 14), 0, o.spread ?? 14]) {
      const osc = ctx.createOscillator();
      osc.type = o.wave ?? 'sawtooth';
      osc.detune.value = d;
      osc.frequency.setValueAtTime(o.from, t);
      osc.frequency.exponentialRampToValueAtTime(o.to, t + o.len);
      osc.connect(f);
      osc.start(t);
      osc.stop(t + o.len + 0.02);
    }
  }

  /** A run of tiny random cracks after a blast: debris and fire popping. */
  private crackle(out: AudioNode, t: number, len: number, level: number, count: number) {
    let seed = Math.floor(t * 1000) + 3;
    for (let i = 0; i < count; i++) {
      seed = (seed * 16807) % 2147483647;
      const at = t + (seed / 2147483647) * len;
      this.burst(out, at, 'highpass', 3500, 2200, 0.03, level * (1 - (at - t) / len));
    }
  }

  /** Builds one sound into `out`; returns its length in seconds. */
  private voice(cue: Cue, out: AudioNode, t: number): number {
    const p = cue.pitch;
    switch (cue.kind) {
      case 'laser':
        // Yours: a hard snap, a snarling beam diving down, and a punch of weight under it.
        this.burst(out, t, 'highpass', 6000, 3000, 0.025, 0.7, 0.001);
        this.zap(out, t, {
          from: 2600 * p,
          to: 210 * p,
          len: 0.24,
          level: 0.55,
          cut: [9000, 500],
          q: 9,
        });
        this.tone(out, t, 'sine', 190 * p, 48 * p, 0.16, 0.9);
        this.tone(out, t + 0.01, 'triangle', 1400 * p, 700 * p, 0.09, 0.25);
        return 0.26;
      case 'echo':
        // One beat of the liquid ray: soft, long enough to melt into the next, never a click.
        for (const f of [196, 294, 441]) this.swell(out, t, f * p, 0.36, 0.16);
        return 0.4;
      case 'lance':
        // A bright strike that rings on, over a deep push.
        this.burst(out, t, 'highpass', 7000, 2400, 0.05, 0.6, 0.001);
        this.tone(out, t, 'triangle', 1320 * p, 660 * p, 0.7, 0.4);
        this.tone(out, t, 'sine', 990 * p, 495 * p, 0.9, 0.3);
        this.tone(out, t, 'sine', 160 * p, 40 * p, 0.35, 1);
        return 0.95;
      case 'nova':
        // A heavy launch: a deep thump and a rising breath.
        this.tone(out, t, 'sine', 120 * p, 42 * p, 0.4, 1);
        this.burst(out, t, 'bandpass', 300, 1800, 0.6, 0.5, 0.05);
        return 0.65;
      case 'shock':
        // Lightning: a hard crack, then spitting sparks.
        this.burst(out, t, 'highpass', 6500, 2500, 0.04, 0.9, 0.001);
        this.zap(out, t, {
          from: 900 * p,
          to: 110 * p,
          len: 0.22,
          level: 0.45,
          cut: [7000, 900],
          q: 6,
          wave: 'square',
          spread: 40,
        });
        this.crackle(out, t + 0.03, 0.35, 0.5, 9);
        return 0.45;
      case 'laserAlly':
        this.burst(out, t, 'highpass', 5000, 2600, 0.02, 0.4, 0.001);
        this.zap(out, t, {
          from: 2200 * p,
          to: 240 * p,
          len: 0.2,
          level: 0.4,
          cut: [7000, 500],
          q: 7,
        });
        this.tone(out, t, 'sine', 170 * p, 55 * p, 0.12, 0.5);
        return 0.22;
      case 'laserFoe':
        // Theirs: lower and buzzier, a growl with a wobble in it.
        this.zap(out, t, {
          from: 1100 * p,
          to: 75 * p,
          len: 0.3,
          level: 0.5,
          cut: [4200, 260],
          q: 12,
          wave: 'square',
          spread: 30,
        });
        this.tone(out, t, 'sine', 120 * p, 40 * p, 0.2, 0.6);
        return 0.32;
      case 'hit':
        // A strike on armour: a metal ping and a spit of sparks.
        this.burst(out, t, 'bandpass', 3200, 1800, 0.08, 0.6, 0.001);
        this.tone(out, t, 'triangle', 2300, 1900, 0.18, 0.25);
        this.tone(out, t, 'triangle', 3460, 2900, 0.12, 0.12);
        this.tone(out, t, 'sine', 140, 60, 0.08, 0.5);
        return 0.18;
      case 'hitYou':
        this.burst(out, t, 'lowpass', 2500, 300, 0.25, 1, 0.002);
        this.tone(out, t, 'sine', 110, 38, 0.3, 1);
        this.tone(out, t, 'square', 260, 120, 0.12, 0.2);
        this.crackle(out, t + 0.04, 0.2, 0.4, 5);
        return 0.32;
      case 'boom':
        // A crack, a roaring body that darkens, a deep thump, and debris popping after.
        this.burst(out, t, 'highpass', 5000, 1500, 0.06, 0.8, 0.001);
        this.burst(out, t, 'lowpass', 4200 * p, 90 * p, 1.2, 1, 0.006);
        this.tone(out, t, 'sine', 95 * p, 26 * p, 0.8, 1);
        this.tone(out, t, 'triangle', 60 * p, 30 * p, 0.6, 0.5);
        this.crackle(out, t + 0.15, 0.9, 0.35, 9);
        return 1.25;
      case 'bigBoom':
        this.burst(out, t, 'highpass', 4000, 900, 0.1, 0.9, 0.001);
        this.burst(out, t, 'lowpass', 2600 * p, 50 * p, 2.6, 1, 0.012);
        this.tone(out, t, 'sine', 70 * p, 16 * p, 2, 1);
        this.tone(out, t + 0.04, 'triangle', 44 * p, 20 * p, 1.6, 0.6);
        this.burst(out, t + 0.25, 'bandpass', 600 * p, 80 * p, 1.8, 0.6, 0.15);
        this.crackle(out, t + 0.3, 1.8, 0.35, 16);
        return 2.7;
      case 'bump':
        this.tone(out, t, 'sine', 150, 42, 0.22, 1);
        this.burst(out, t, 'lowpass', 1600, 200, 0.14, 0.7, 0.001);
        this.tone(out, t, 'triangle', 620, 380, 0.25, 0.15);
        return 0.25;
      case 'sonic':
        // The air piling up, then the barrier breaking: a double crack and a deep boom.
        this.burst(out, t, 'bandpass', 250, 3200, 0.42, 0.7, 0.3);
        this.burst(out, t + 0.4, 'highpass', 4500, 1200, 0.05, 1, 0.001);
        this.burst(out, t + 0.47, 'highpass', 4000, 1100, 0.05, 0.8, 0.001);
        this.burst(out, t + 0.4, 'lowpass', 3000, 90, 0.7, 1, 0.004);
        this.tone(out, t + 0.4, 'sine', 80, 24, 0.7, 1);
        return 1.1;
      case 'warp':
        this.tone(out, t, 'sine', 90 * p, 900 * p, 1, 0.5);
        this.zap(out, t, {
          from: 60 * p,
          to: 700 * p,
          len: 1,
          level: 0.25,
          cut: [400, 6000],
          q: 6,
        });
        this.burst(out, t, 'bandpass', 200 * p, 2400 * p, 1, 0.5, 0.5);
        return 1;
      case 'chime':
        this.tone(out, t, 'sine', 880 * p, 870 * p, 0.6, 0.4);
        this.tone(out, t + 0.07, 'sine', 1320 * p, 1310 * p, 0.6, 0.3);
        this.tone(out, t + 0.14, 'sine', 1760 * p, 1750 * p, 0.5, 0.15);
        return 0.65;
      case 'radio':
        this.burst(out, t, 'bandpass', 2600, 2200, 0.12, 0.4);
        this.tone(out, t + 0.1, 'square', 1250, 1240, 0.06, 0.15);
        return 0.18;
      case 'jam':
        this.zap(out, t, {
          from: 75,
          to: 62,
          len: 0.4,
          level: 0.3,
          cut: [2400, 800],
          q: 4,
          wave: 'square',
          spread: 40,
        });
        this.burst(out, t, 'highpass', 3000, 2000, 0.35, 0.3);
        this.crackle(out, t, 0.35, 0.4, 7);
        return 0.4;
    }
  }
}
