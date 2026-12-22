/**
 * The space mode's soundtrack (asked 2026-12-21: "can you do like a soundtrack, like a background
 * soundtrack?"), made in code with Web Audio like every other sound (components/space/sound.ts).
 *
 * Deep, warm, slow synths with a little of the Rebels' desert in them: a wide pad moving through
 * four chords, a low pulse, a plucked arpeggio in a desert scale, and now and then a slow sliding
 * reed-like line. It builds with the fight (`setHeat`): calm, the pad and the reed float alone;
 * as the fight grows, the pulse, the arpeggio and soft drums come in.
 *
 * Notes are scheduled a little ahead of the clock (`schedule`), so it plays steadily live and
 * renders the same offline.
 */

export type Ctx = BaseAudioContext;

/** Beats a minute, and the bar (four beats). */
export const BPM = 84;
export const BEAT = 60 / BPM;
export const BAR = BEAT * 4;

/** D, and the desert scale over it (Phrygian dominant: D Eb F# G A Bb C), in semitones. */
export const ROOT = 38;
export const DESERT = [0, 1, 4, 5, 7, 8, 10];

/** The chords, two bars each: D minor (add 9), B flat, G minor, A (the turn back). */
export const CHORDS: number[][] = [
  [0, 7, 14, 15, 19],
  [-4, 3, 10, 14, 17],
  [-7, 5, 10, 12, 17],
  [-5, 4, 11, 14, 16],
];

/** The two tracks: Pulse (the first, which builds with the fight) and Drift (soft and psychedelic). */
export type Track = 'pulse' | 'drift';
export const TRACKS: Track[] = ['pulse', 'drift'];

/** How near a pirate must be to count toward the fight's heat. */
export const HEAT_RANGE = 500;
/** Pirates near you for a full-heat fight. */
export const HEAT_FULL = 4;

/** How hot the fight is, 0 calm .. 1 full: the pirates alive within reach of you. */
export function fightHeat(
  crafts: { side: string; alive: boolean; pos: readonly number[] }[],
  you: { pos: readonly number[] } | undefined,
): number {
  if (!you) return 0;
  let n = 0;
  for (const c of crafts) {
    if (c.side !== 'raider' || !c.alive) continue;
    const d = Math.hypot(c.pos[0] - you.pos[0], c.pos[1] - you.pos[1], c.pos[2] - you.pos[2]);
    if (d < HEAT_RANGE) n++;
  }
  return Math.min(1, n / HEAT_FULL);
}

export const midiHz = (m: number) => 440 * 2 ** ((m - 69) / 12);

/** Which layers sound at a heat (0 calm .. 1 full fight), each 0..1. */
export function layersAt(heat: number) {
  const h = Math.max(0, Math.min(1, heat));
  const ramp = (a: number, b: number) => Math.max(0, Math.min(1, (h - a) / (b - a)));
  return {
    pad: 1,
    reed: 1 - ramp(0.3, 0.7),
    pulse: ramp(0.2, 0.5),
    arp: ramp(0.35, 0.7),
    drums: ramp(0.55, 0.9),
  };
}

/** The chord (semitones over ROOT) at a bar. */
export const chordAt = (bar: number) => CHORDS[Math.floor(bar / 2) % CHORDS.length];

/** The arpeggio's note for a sixteenth within a bar: up and down the chord, desert notes between. */
export function arpNote(bar: number, step: number): number {
  const c = chordAt(bar);
  const shape = [0, 1, 2, 3, 2, 4, 3, 1, 0, 2, 3, 4, 3, 2, 1, 2];
  const n = c[shape[step % 16] % c.length];
  // Every fourth bar the off-beats lean on the scale's flat second, the desert's sound.
  if (bar % 4 === 3 && step % 4 === 3) return 12 + DESERT[1];
  return n + 12;
}

/** The song's form: a 48-bar cycle (about 2 minutes 15). */
export const CYCLE = 48;

/**
 * Which parts the form lets play at a bar (asked 2026-12-22: the fast plucked notes "can be just at
 * the start", then come back "but not all the time"; "I need something deep in some parts").
 * The fight's heat (`layersAt`) still decides how loud each part is.
 */
export function partsAt(bar: number) {
  const b = bar % CYCLE;
  const intro = bar < 8;
  return {
    /** The fast plucked notes: the intro, then one short return late in each cycle. */
    arp: intro || (b >= 32 && b < 36),
    /** The deep sub drone and low booms: two long passages per cycle, never in the intro. */
    deep: !intro && ((b >= 12 && b < 24) || (b >= 36 && b < 46)),
    /** The flute rests while the arpeggio's back, so the two never crowd each other. */
    reed: !(b >= 32 && b < 36),
  };
}

/** What, if anything, Drift sounds on a sixteenth beside its drone and pad: sparse and uneven. */
export function driftCall(step: number): 'bell' | 'voice' | 'creature' | null {
  const inCycle = step % (16 * 8);
  if (inCycle === 36 || inCycle === 100) return 'voice';
  if (inCycle === 70) return 'creature';
  if (step % 16 === 0 || step % 16 === 6 || step % 16 === 11) {
    if ((step * 7) % 5 === 0) return 'bell';
  }
  return null;
}

/** Drift's bell notes walk the desert scale. */
export const bellNote = (step: number) =>
  DESERT[(step * 3) % DESERT.length] + (step % 32 < 16 ? 0 : 12);

/** The reed's slow line: a few long notes per four bars, sliding between them. */
export const REED = [7, 8, 7, 4, 5, 4, 1, 0];

export class SpaceMusic {
  readonly out: GainNode;
  private layers: Record<keyof ReturnType<typeof layersAt>, GainNode>;
  private delay: DelayNode;
  private noise: AudioBuffer;
  private deepOut: GainNode;
  private next = 0;
  private step = 0;
  heat = 0;

  constructor(
    private ctx: Ctx,
    into: AudioNode,
    readonly track: Track = 'pulse',
  ) {
    this.out = ctx.createGain();
    this.out.gain.value = 0.55;
    this.out.connect(into);
    const layer = () => {
      const g = ctx.createGain();
      g.gain.value = 0;
      g.connect(this.out);
      return g;
    };
    this.layers = { pad: layer(), reed: layer(), pulse: layer(), arp: layer(), drums: layer() };
    this.deepOut = ctx.createGain();
    this.deepOut.gain.value = 0.22;
    this.deepOut.connect(this.out);
    // A dotted-eighth echo on the arpeggio and the reed: the wide, open feel.
    // Drift's echoes are longer and ring on far more (asked: "I like the echoes behind").
    const drift = track === 'drift';
    this.delay = ctx.createDelay(3);
    this.delay.delayTime.value = BEAT * (drift ? 1.5 : 0.75);
    const fb = ctx.createGain();
    fb.gain.value = drift ? 0.62 : 0.38;
    const tone = ctx.createBiquadFilter();
    tone.type = 'lowpass';
    tone.frequency.value = 2400;
    this.delay.connect(tone);
    tone.connect(fb);
    fb.connect(this.delay);
    const wet = ctx.createGain();
    wet.gain.value = 0.5;
    tone.connect(wet);
    wet.connect(this.out);
    const len = ctx.sampleRate;
    this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    let seed = 5;
    for (let i = 0; i < len; i++) {
      seed = (seed * 16807) % 2147483647;
      d[i] = (seed / 2147483647) * 2 - 1;
    }
    this.setHeat(0, 0);
  }

  /** How hot the fight is, 0..1; the layers swell or fade over a few seconds. */
  setHeat(heat: number, glide = 2.5) {
    this.heat = Math.max(0, Math.min(1, heat));
    const l = layersAt(this.heat);
    const t = this.ctx.currentTime;
    for (const k of Object.keys(l) as (keyof typeof l)[]) {
      const level =
        this.track === 'drift'
          ? { pad: 0.5, reed: 0.3, pulse: 0, arp: 0.3, drums: 0 }[k] *
            (k === 'pad' || k === 'arp' ? 1 : l[k])
          : { pad: 0.45, reed: 0.32, pulse: 0.55, arp: 0.24, drums: 0.6 }[k] * l[k];
      if (glide <= 0) this.layers[k].gain.value = level;
      else this.layers[k].gain.setTargetAtTime(level, t, glide / 3);
    }
  }

  /** Schedules every note that starts before `until` (seconds on the audio clock). */
  schedule(until: number) {
    const sixteenth = BEAT / 4;
    // After a pause (music switched off, tab hidden), pick up from now, never in a rush of late notes.
    const now = this.ctx.currentTime;
    if (this.next < now) {
      const skip = Math.ceil((Math.max(now, 0.05) - this.next) / sixteenth);
      this.next += skip * sixteenth;
      this.step += skip;
    }
    while (this.next < until) {
      if (this.track === 'drift') {
        this.driftStep();
        continue;
      }
      const s = this.step;
      const bar = Math.floor(s / 16);
      const inBar = s % 16;
      const t = this.next;
      const parts = partsAt(bar);
      if (inBar === 0 && bar % 2 === 0) this.pad(t, chordAt(bar), BAR * 2);
      if (inBar % 2 === 0) this.pulse(t, chordAt(bar)[0], inBar % 8 === 0);
      if (parts.arp) this.pluck(t, arpNote(bar, inBar), inBar % 4 === 0 ? 1 : 0.6);
      if (inBar === 0 && bar % 2 === 0 && parts.reed) this.reed(t, bar);
      if (inBar === 0 && bar % 2 === 0 && parts.deep) this.deep(t, chordAt(bar)[0], BAR * 2);
      if (inBar === 0 && parts.deep && !partsAt(bar - 1).deep) this.boom(t);
      this.drums(t, inBar, parts.arp);
      this.step++;
      this.next += sixteenth;
    }
  }

  /**
   * One sixteenth of Drift: long drones, the slow pad, sparse bells deep in the echo, and far-off
   * alien voices and creature calls (asked 2026-12-22: "soft, psychedelic … long drones …
   * voices or murmurs or alien animal sounds in the distance").
   */
  private driftStep() {
    const s = this.step;
    const bar = Math.floor(s / 16);
    const inBar = s % 16;
    const t = this.next;
    const chord = chordAt(bar);
    if (inBar === 0 && bar % 4 === 0) this.drone(t, chord[0], BAR * 4);
    if (inBar === 0 && bar % 2 === 0) this.pad(t, chord, BAR * 2);
    const call = driftCall(s);
    if (call === 'bell') this.bell(t, bellNote(s));
    if (call === 'voice') this.voice(t, s);
    if (call === 'creature') this.creature(t, s);
    const parts = partsAt(bar);
    if (inBar === 0 && bar % 2 === 0 && parts.deep) this.deep(t, chord[0], BAR * 2);
    this.step++;
    this.next += BEAT / 4;
  }

  /* ── The instruments ─────────────────────────────────────── */

  /** Sends a sound to the far side of the stereo field, when the browser can pan. */
  private pan(node: AudioNode, where: number): AudioNode {
    if (typeof this.ctx.createStereoPanner !== 'function') return node;
    const p = this.ctx.createStereoPanner();
    p.pan.value = where;
    node.connect(p);
    return p;
  }

  /** Drift's drone: low detuned saws through a slowly wandering band, for four bars. */
  private drone(t: number, n: number, len: number) {
    const ctx = this.ctx;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 3;
    bp.frequency.setValueAtTime(180, t);
    bp.frequency.exponentialRampToValueAtTime(900, t + len * 0.45);
    bp.frequency.exponentialRampToValueAtTime(220, t + len);
    const g = this.env(t, len * 0.3, len * 0.5, len * 0.4, 0.15);
    bp.connect(g);
    g.connect(this.layers.pad);
    const send = ctx.createGain();
    send.gain.value = 0.25;
    g.connect(send);
    send.connect(this.delay);
    for (const [semi, d] of [
      [0, -6],
      [0, 7],
      [7, 3],
      [12, -4],
    ] as const) {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = midiHz(ROOT + n + semi);
      o.detune.value = d;
      o.connect(bp);
      o.start(t);
      o.stop(t + len * 1.25);
    }
  }

  /** A soft glass bell, mostly heard in its echoes. */
  private bell(t: number, n: number) {
    const ctx = this.ctx;
    const g = this.env(t, 0.02, 0.05, 3.2, 0.14);
    for (const [ratio, lvl] of [
      [1, 1],
      [2.76, 0.35],
      [5.4, 0.12],
    ] as const) {
      const o = ctx.createOscillator();
      o.frequency.value = midiHz(ROOT + 24 + n) * ratio;
      const og = ctx.createGain();
      og.gain.value = lvl;
      o.connect(og);
      og.connect(g);
      o.start(t);
      o.stop(t + 3.4);
    }
    const out = this.pan(g, ((n % 5) - 2) * 0.35);
    out.connect(this.layers.arp);
    const send = ctx.createGain();
    send.gain.value = 0.9;
    out.connect(send);
    send.connect(this.delay);
  }

  /** Far-off murmuring voices: breath through two moving vowel bands, low and blurred. */
  private voice(t: number, s: number) {
    const ctx = this.ctx;
    const len = BAR * 1.2;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const g = this.env(t, len * 0.35, len * 0.2, len * 0.45, 5);
    const vowels = [
      [300, 870],
      [400, 2000],
      [700, 1100],
      [350, 600],
    ];
    const a = vowels[s % 4];
    const b = vowels[(s + 1) % 4];
    for (const k of [0, 1]) {
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.Q.value = 9;
      f.frequency.setValueAtTime(a[k], t);
      f.frequency.linearRampToValueAtTime(b[k], t + len * 0.6);
      f.frequency.linearRampToValueAtTime(a[k] * 0.9, t + len);
      src.connect(f);
      f.connect(g);
    }
    const far = ctx.createBiquadFilter();
    far.type = 'lowpass';
    far.frequency.value = 1500;
    g.connect(far);
    const out = this.pan(far, s % 2 ? 0.7 : -0.7);
    out.connect(this.layers.reed);
    const send = ctx.createGain();
    send.gain.value = 0.8;
    out.connect(send);
    send.connect(this.delay);
    src.start(t, (s * 0.137) % 0.8);
    src.stop(t + len + 0.1);
  }

  /** A creature calling in the distance: a slow, wavering, bending howl. */
  private creature(t: number, s: number) {
    const ctx = this.ctx;
    const len = 2.4;
    const base = midiHz(ROOT + 19 + ((s * 5) % 7));
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(base * 0.8, t);
    o.frequency.exponentialRampToValueAtTime(base * 1.25, t + len * 0.35);
    o.frequency.exponentialRampToValueAtTime(base * 0.66, t + len);
    const vib = ctx.createOscillator();
    vib.frequency.setValueAtTime(3, t);
    vib.frequency.linearRampToValueAtTime(9, t + len);
    const depth = ctx.createGain();
    depth.gain.value = 40;
    vib.connect(depth);
    depth.connect(o.detune);
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = 3;
    f.frequency.value = base * 2;
    const g = this.env(t, 0.5, 0.6, 1.3, 0.5);
    o.connect(f);
    f.connect(g);
    const out = this.pan(g, s % 3 === 0 ? 0.85 : -0.55);
    out.connect(this.layers.reed);
    const send = ctx.createGain();
    send.gain.value = 1;
    out.connect(send);
    send.connect(this.delay);
    for (const n of [o, vib]) {
      n.start(t);
      n.stop(t + len + 0.1);
    }
  }

  private env(t: number, attack: number, hold: number, release: number, level: number) {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(level, t + attack);
    g.gain.setValueAtTime(level, t + attack + hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + hold + release);
    return g;
  }

  /** The pad: each chord note as three slightly detuned saws, through a slowly opening filter. */
  private pad(t: number, chord: number[], len: number) {
    const ctx = this.ctx;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.Q.value = 0.7;
    f.frequency.setValueAtTime(380, t);
    f.frequency.linearRampToValueAtTime(900, t + len * 0.5);
    f.frequency.linearRampToValueAtTime(420, t + len);
    const g = this.env(t, len * 0.3, len * 0.62, len * 0.6, 0.08);
    f.connect(g);
    g.connect(this.layers.pad);
    for (const n of chord) {
      for (const d of [-9, 0, 8]) {
        const o = ctx.createOscillator();
        o.type = 'sawtooth';
        o.frequency.value = midiHz(ROOT + 12 + n);
        o.detune.value = d;
        o.connect(f);
        o.start(t);
        o.stop(t + len * 1.6);
      }
    }
  }

  /** The pulse: a low, round eighth-note bass on the chord's root. */
  private pulse(t: number, n: number, accent: boolean) {
    const ctx = this.ctx;
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.value = midiHz(ROOT + n);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = accent ? 420 : 300;
    const g = this.env(t, 0.008, 0.06, BEAT * 0.35, accent ? 0.9 : 0.6);
    o.connect(lp);
    lp.connect(g);
    g.connect(this.layers.pulse);
    o.start(t);
    o.stop(t + BEAT * 0.6);
  }

  /** The arpeggio: a short warm pluck, echoed. */
  private pluck(t: number, n: number, level: number) {
    const ctx = this.ctx;
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.value = midiHz(ROOT + 12 + n);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(3200, t);
    lp.frequency.exponentialRampToValueAtTime(500, t + 0.25);
    const g = this.env(t, 0.004, 0.02, 0.28, 0.5 * level);
    o.connect(lp);
    lp.connect(g);
    g.connect(this.layers.arp);
    const send = ctx.createGain();
    send.gain.value = 0.6;
    g.connect(send);
    send.connect(this.delay);
    o.start(t);
    o.stop(t + 0.35);
  }

  /** The reed: a slow sliding line with a gentle vibrato, like a desert flute far off. */
  private reed(t: number, bar: number) {
    const ctx = this.ctx;
    const i = (bar / 2) % REED.length;
    const from = REED[i];
    const to = REED[(i + 1) % REED.length];
    const len = BAR * 1.6;
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(midiHz(ROOT + 24 + from), t);
    o.frequency.setValueAtTime(midiHz(ROOT + 24 + from), t + len * 0.6);
    o.frequency.exponentialRampToValueAtTime(midiHz(ROOT + 24 + to), t + len * 0.75);
    const vib = ctx.createOscillator();
    vib.frequency.value = 5.2;
    const depth = ctx.createGain();
    depth.gain.value = 4;
    vib.connect(depth);
    depth.connect(o.detune);
    // A breath of noise in the tone, for a reed's edge.
    const breath = ctx.createBufferSource();
    breath.buffer = this.noise;
    breath.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = midiHz(ROOT + 24 + from) * 2;
    bp.Q.value = 6;
    const bg = ctx.createGain();
    bg.gain.value = 0.15;
    breath.connect(bp);
    bp.connect(bg);
    const g = this.env(t, len * 0.25, len * 0.45, len * 0.3, 0.3);
    o.connect(g);
    bg.connect(g);
    g.connect(this.layers.reed);
    const send = ctx.createGain();
    send.gain.value = 0.5;
    g.connect(send);
    send.connect(this.delay);
    for (const s of [o, vib, breath]) {
      s.start(t);
      s.stop(t + len + 0.1);
    }
  }

  /** The deep part: a sub-bass sine an octave under the pulse, with a slow growl of filtered noise. */
  private deep(t: number, n: number, len: number) {
    const ctx = this.ctx;
    const g = this.env(t, len * 0.25, len * 0.65, len * 0.4, 0.8);
    g.connect(this.deepOut);
    const sub = ctx.createOscillator();
    sub.frequency.value = midiHz(ROOT - 12 + n);
    const fifth = ctx.createOscillator();
    fifth.frequency.value = midiHz(ROOT - 12 + n + 7);
    const fg = ctx.createGain();
    fg.gain.value = 0.25;
    fifth.connect(fg);
    fg.connect(g);
    sub.connect(g);
    const growl = ctx.createBufferSource();
    growl.buffer = this.noise;
    growl.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 140;
    lp.Q.value = 4;
    const ng = ctx.createGain();
    ng.gain.value = 0.35;
    growl.connect(lp);
    lp.connect(ng);
    ng.connect(g);
    for (const s of [sub, fifth, growl]) {
      s.start(t);
      s.stop(t + len * 1.35);
    }
  }

  /** A low boom that opens each deep passage: a falling sine, felt more than heard. */
  private boom(t: number) {
    const ctx = this.ctx;
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(90, t);
    o.frequency.exponentialRampToValueAtTime(28, t + 2.5);
    const g = this.env(t, 0.01, 0.2, 3, 1);
    o.connect(g);
    g.connect(this.deepOut);
    const send = ctx.createGain();
    send.gain.value = 0.3;
    g.connect(send);
    send.connect(this.delay);
    o.start(t);
    o.stop(t + 3.4);
  }

  /** Soft drums: a deep kick on 1 and 3, a brushed snare on 2 and 4, a shaker on the eighths. */
  private drums(t: number, inBar: number, fast: boolean) {
    const ctx = this.ctx;
    if (inBar === 0 || inBar === 8 || inBar === 14) {
      const o = ctx.createOscillator();
      o.frequency.setValueAtTime(110, t);
      o.frequency.exponentialRampToValueAtTime(38, t + 0.22);
      const g = this.env(t, 0.003, 0.02, 0.3, inBar === 14 ? 0.5 : 1);
      o.connect(g);
      g.connect(this.layers.drums);
      o.start(t);
      o.stop(t + 0.4);
    }
    const hit = (type: BiquadFilterType, freq: number, len: number, level: number) => {
      const n = ctx.createBufferSource();
      n.buffer = this.noise;
      const f = ctx.createBiquadFilter();
      f.type = type;
      f.frequency.value = freq;
      const g = this.env(t, 0.002, 0.01, len, level);
      n.connect(f);
      f.connect(g);
      g.connect(this.layers.drums);
      n.start(t, (inBar * 0.031) % 0.5);
      n.stop(t + len + 0.05);
    };
    if (inBar === 4 || inBar === 12) hit('bandpass', 1800, 0.18, 0.35);
    if (fast && inBar % 2 === 0) hit('bandpass', 6500, 0.05, inBar % 4 === 2 ? 0.07 : 0.035);
  }
}
