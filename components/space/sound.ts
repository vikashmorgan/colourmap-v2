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

/** At most this many sounds at once; more are dropped (a hundred lasers sound like ten). */
export const MAX_VOICES = 14;
/** The same sound twice within this many seconds plays once. */
const SAME_GAP = 0.03;

const STORE = 'space.sound';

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

export class SpaceSound {
  private ctx: Ctx | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private space: AudioScheduledSourceNode[] = [];
  private hum: { a: OscillatorNode; b: OscillatorNode; gain: GainNode; rumble: GainNode } | null =
    null;
  private voices = 0;
  private last = new Map<CueKind, number>();
  muted: boolean;

  constructor(
    private make: () => Ctx | null = makeContext,
    muted = loadMuted(),
  ) {
    this.muted = muted;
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
      this.master.connect(ctx.destination);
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
    if (this.voices >= MAX_VOICES) return false;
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
    this.hum = null;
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

  /** Builds one sound into `out`; returns its length in seconds. */
  private voice(cue: Cue, out: AudioNode, t: number): number {
    const p = cue.pitch;
    switch (cue.kind) {
      case 'laser':
        this.tone(out, t, 'square', 1500 * p, 200 * p, 0.13, 0.22);
        this.tone(out, t, 'sine', 900 * p, 120 * p, 0.16, 0.3);
        return 0.16;
      case 'laserAlly':
        this.tone(out, t, 'square', 1300 * p, 220 * p, 0.12, 0.18);
        return 0.12;
      case 'laserFoe':
        this.tone(out, t, 'sawtooth', 700 * p, 90 * p, 0.18, 0.22);
        return 0.18;
      case 'hit':
        this.burst(out, t, 'highpass', 2600, 1400, 0.07, 0.5);
        return 0.07;
      case 'hitYou':
        this.burst(out, t, 'bandpass', 900, 300, 0.18, 0.8);
        this.tone(out, t, 'sine', 95, 40, 0.22, 0.8);
        return 0.22;
      case 'boom':
        this.burst(out, t, 'lowpass', 1200 * p, 110 * p, 0.7, 0.9, 0.01);
        this.tone(out, t, 'sine', 70 * p, 28 * p, 0.55, 0.8);
        return 0.7;
      case 'bigBoom':
        this.burst(out, t, 'lowpass', 700 * p, 60 * p, 1.9, 1, 0.02);
        this.tone(out, t, 'sine', 52 * p, 18 * p, 1.5, 1);
        this.burst(out, t + 0.12, 'bandpass', 400 * p, 90 * p, 1.2, 0.5, 0.05);
        return 1.95;
      case 'bump':
        this.tone(out, t, 'sine', 130, 45, 0.18, 0.9);
        this.burst(out, t, 'lowpass', 900, 200, 0.1, 0.5);
        return 0.18;
      case 'sonic':
        this.burst(out, t, 'bandpass', 300, 2800, 0.4, 0.8, 0.25);
        this.burst(out, t + 0.38, 'lowpass', 2400, 150, 0.35, 0.9);
        return 0.75;
      case 'warp':
        this.tone(out, t, 'sine', 110 * p, 880 * p, 0.9, 0.5);
        this.burst(out, t, 'bandpass', 200 * p, 1800 * p, 0.9, 0.5, 0.4);
        return 0.9;
      case 'chime':
        this.tone(out, t, 'sine', 880 * p, 870 * p, 0.45, 0.4);
        this.tone(out, t + 0.07, 'sine', 1320 * p, 1310 * p, 0.45, 0.3);
        return 0.55;
      case 'radio':
        this.burst(out, t, 'bandpass', 2600, 2200, 0.12, 0.4);
        this.tone(out, t + 0.1, 'square', 1250, 1240, 0.06, 0.15);
        return 0.18;
      case 'jam':
        this.tone(out, t, 'square', 72, 60, 0.35, 0.3);
        this.burst(out, t, 'highpass', 3000, 2000, 0.35, 0.3);
        return 0.35;
    }
  }
}
