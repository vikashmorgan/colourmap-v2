/**
 * The sound of the music room (docs/specs/drive-music-room.md). The recorded drones, hums and choirs and
 * the recipes of the five alien voices are Vikash's own, from his instrument Liquid Slide; here every
 * alien has one voice that never lets go of its string, and sounds from where it stands.
 */

import { loadMuted } from '@/components/space/sound';
import {
  type Chord,
  HARMONY,
  type Happening,
  LOOP,
  PARTS,
  type Sound,
  type Tone,
} from '@/lib/art/alien-jam';

const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);
const LOUD = 0.36;
/** The recorded drones go round between these two moments (s). */
const ROUND = [0.3, 12.3] as const;
const VOLUME: Record<Sound, number> = {
  melt: 0.46,
  giant: 0.95,
  voice: 0.56,
  water: 0.5,
  whale: 0.55,
};
/** How soon a voice comes, and how slowly it goes (s). */
const SWELL: Record<Sound, [number, number]> = {
  melt: [0.22, 0.7],
  giant: [0.3, 0.7],
  voice: [0.16, 0.42],
  water: [0.03, 0.34],
  whale: [0.3, 0.9],
};
const TREMBLE: Record<Sound, number> = { melt: 5, giant: 8, voice: 17, water: 9, whale: 13 };
/** From how far below a first note slides up (in semitones). */
const SCOOP: Record<Sound, number> = { melt: 0, giant: 2, voice: 2, water: 4.5, whale: 7 };

interface String {
  osc: OscillatorNode;
  /** Times the note, and how much slower than the others it gets there. */
  of: number;
  slow: number;
}
interface Voice {
  kind: Sound;
  strings: String[];
  amp: GainNode;
  low: BiquadFilterNode;
  mouth: BiquadFilterNode;
  tremble: GainNode;
  /** Water: how far its ripple moves it. */
  ripple?: { osc: OscillatorNode; deep: GainNode };
}
interface Loop {
  end(at: number, fade: number): void;
}

const curve = (f: (u: number) => number) => Float32Array.from({ length: 65 }, (_, i) => f(i / 64));
const UP = curve((u) => Math.sin((u * Math.PI) / 2));
const DOWN = curve((u) => (u === 1 ? 0 : Math.cos((u * Math.PI) / 2)));

const fileOf = (name: string) => `/sounds/music-room/${name}.mp3`;
/** Every recording the room plays. */
export const RECORDED: readonly string[] = [
  'air',
  ...LOOP.flatMap((c) => [`${HARMONY[c].drone}-${c}`, `hum-${c}`, `choir-${c}`]),
];

export class RoomSound {
  private ctx: BaseAudioContext | null = null;
  private out!: GainNode;
  private drones!: GainNode;
  private hums!: GainNode;
  private choirs!: GainNode;
  private air!: GainNode;
  private flow!: BiquadFilterNode;
  private heart!: GainNode;
  private voices: Voice[] = [];
  private kept = new Map<string, Promise<AudioBuffer>>();
  private going: Loop[] = [];
  private count = 0;
  private near = 1;

  constructor(
    private make: () => BaseAudioContext = () => new AudioContext({ latencyHint: 'interactive' }),
    private get: (url: string) => Promise<ArrayBuffer> = (url) =>
      fetch(url).then((r) => {
        if (!r.ok) throw new Error(`${url}: ${r.status}`);
        return r.arrayBuffer();
      }),
  ) {}

  get running(): boolean {
    return this.ctx !== null && this.ctx.state === 'running';
  }

  /** On a tap: browsers let sound begin only then. True the first time. */
  start(): boolean {
    if (this.ctx) {
      if (!this.running) this.rest(false);
      return false;
    }
    let ctx: BaseAudioContext;
    try {
      ctx = this.make();
    } catch {
      // No sound here: they play on without.
      return false;
    }
    this.ctx = ctx;
    if (typeof AudioContext !== 'undefined' && ctx instanceof AudioContext) void ctx.resume();
    this.wire(ctx);
    return true;
  }

  private gain(v: number, to?: AudioNode): GainNode {
    const g = (this.ctx as BaseAudioContext).createGain();
    g.gain.value = v;
    if (to) g.connect(to);
    return g;
  }
  private filter(type: BiquadFilterType, f: number, q: number, to?: AudioNode, lift = 0) {
    const n = (this.ctx as BaseAudioContext).createBiquadFilter();
    n.type = type;
    n.frequency.value = f;
    n.Q.value = q;
    n.gain.value = lift;
    if (to) n.connect(to);
    return n;
  }

  private wire(ctx: BaseAudioContext) {
    this.out = this.gain(0, ctx.destination);
    const shelf = this.filter('lowshelf', 130, 0, this.out, -5);
    const press = ctx.createDynamicsCompressor();
    press.threshold.value = -15;
    press.ratio.value = 3;
    press.attack.value = 0.02;
    press.release.value = 0.4;
    press.knee.value = 18;
    press.connect(shelf);
    const top = this.filter('lowpass', 5200, -3, press);
    this.flow = this.filter('lowpass', 2400, -3, top);
    this.drones = this.gain(1.05, this.flow);
    this.hums = this.gain(0.42, top);
    this.choirs = this.gain(0.5, top);
    this.air = this.gain(0.2, top);
    this.heart = this.gain(0.34, press);

    // The hall: dry, two echoes that cross, and a large dark room.
    const wet = this.gain(0.9);
    const warm = this.filter('lowpass', 2100, -3);
    const clear = this.filter('highpass', 85, -3);
    wet.connect(warm).connect(clear);
    clear.connect(this.gain(0.6, top));
    const room = ctx.createConvolver();
    room.buffer = this.hall(ctx, 5, 1.5, 2300);
    room.connect(this.gain(0.9, top));
    clear.connect(room);
    const [l, r] = [-0.6, 0.6].map((side) => {
      const d = ctx.createDelay(2);
      d.delayTime.value = 0.62;
      const pan = ctx.createStereoPanner();
      pan.pan.value = side;
      d.connect(pan).connect(this.gain(0.8, top));
      pan.connect(room);
      return d;
    });
    clear.connect(this.gain(0.5, l));
    l.connect(this.gain(0.5, r));
    r.connect(this.gain(0.5, l));

    const slow = (f: number) => {
      const o = ctx.createOscillator();
      o.frequency.value = f;
      o.start();
      return o;
    };
    const [tremble, sweep, mouth] = [slow(4.4), slow(0.19), slow(0.085)];
    this.voices = PARTS.map(({ sound, side, low }) => {
      const amp = this.gain(0, wet);
      const pan = ctx.createStereoPanner();
      pan.pan.value = side * 0.62;
      pan.connect(amp);
      const peak = this.filter('peaking', 600, 1.5, pan, 7.5);
      sweep.connect(this.gain(380)).connect(peak.detune);
      const lp = this.filter('lowpass', 900, sound === 'voice' ? 3 : -3, peak);
      if (sound === 'giant') {
        // A huge mouth: two hollows of the throat that move against each other.
        const throat = this.filter('peaking', 760, 2.2, peak, 9);
        lp.disconnect();
        lp.connect(throat);
        mouth.connect(this.gain(480)).connect(peak.detune);
        mouth.connect(this.gain(-420)).connect(throat.detune);
      }
      const shake = this.gain(0);
      tremble.connect(shake);
      const strings = this.strings(ctx, sound).map(({ wave, detune, loud, of, slow: s }) => {
        const osc = ctx.createOscillator();
        if (wave) osc.setPeriodicWave(wave);
        osc.detune.value = detune;
        osc.frequency.value = hz(low) * of;
        shake.connect(osc.detune);
        osc.connect(this.gain(loud, lp));
        osc.start();
        return { osc, of, slow: s };
      });
      const v: Voice = { kind: sound, strings, amp, low: lp, mouth: peak, tremble: shake };
      if (sound === 'water') {
        const osc = ctx.createOscillator();
        const deep = this.gain(0);
        osc.connect(deep);
        osc.start();
        for (const s of strings) deep.connect(s.osc.frequency);
        v.ripple = { osc, deep };
      }
      return v;
    });
    this.loud(0.8);
    for (const n of RECORDED) void this.recording(n).catch(() => {});
    this.loop('air', this.air, ctx.currentTime, 5, true);
  }

  private strings(ctx: BaseAudioContext, kind: Sound) {
    const wave = (a: number[]) =>
      ctx.createPeriodicWave(new Float32Array(a.length + 1), new Float32Array([0, ...a]));
    const one = (w: PeriodicWave | null, detune: number, loud: number, of = 1, slow = 1) => ({
      wave: w,
      detune,
      loud,
      of,
      slow,
    });
    if (kind === 'melt')
      // Every overtone travels to the new note at its own pace: it dissolves, and comes together again.
      return [
        one(null, -3, 1),
        one(null, 7, 0.5),
        one(null, 4, 0.42, 2, 3),
        one(null, -3, 0.3, 3, 6),
        one(null, 4, 0.15, 4, 4.5),
        one(null, -3, 0.11, 5, 8),
        one(null, 4, 0.05, 6, 6),
      ];
    if (kind === 'water') {
      const w = wave([1, 0.1, 0.05]);
      return [one(w, 0, 1), one(w, 6, 0.5)];
    }
    if (kind === 'whale') {
      const w = wave([1, 0.3, 0.12, 0.05]);
      return [one(w, 0, 1), one(w, 5, 0.4, 1, 1.5), one(null, 0, 0.55, 0.5, 2.2)];
    }
    const sung = wave([1, 2, 3, 4, 5, 6, 7, 8].map((k) => 1 / k ** 0.9));
    if (kind === 'giant')
      return [one(sung, 0, 0.45), one(sung, 6, 0.35, 1, 1.6), one(sung, -5, 0.45, 0.5, 2)];
    return [one(sung, -7, 0.42), one(sung, 0, 0.42), one(sung, 6, 0.42), one(sung, 0, 0.25, 0.5)];
  }

  /** A large dark room, made from noise that dies away. */
  private hall(ctx: BaseAudioContext, long: number, tau: number, dark: number): AudioBuffer {
    const n = Math.floor(long * ctx.sampleRate);
    const b = ctx.createBuffer(2, n, ctx.sampleRate);
    const k = 1 - Math.exp((-2 * Math.PI * dark) / ctx.sampleRate);
    for (const c of [0, 1]) {
      const d = b.getChannelData(c);
      let [y, z] = [0, 0];
      for (let i = 0; i < n; i++) {
        const t = i / ctx.sampleRate;
        y += k * (Math.random() * 2 - 1 - y);
        z += k * (y - z);
        d[i] = z * Math.exp(-t / tau) * Math.min(1, t / 0.05);
      }
    }
    return b;
  }

  private recording(name: string): Promise<AudioBuffer> {
    let it = this.kept.get(name);
    if (!it) {
      const ctx = this.ctx as BaseAudioContext;
      it = this.get(fileOf(name)).then((raw) => ctx.decodeAudioData(raw));
      it.catch(() => this.kept.delete(name));
      this.kept.set(name, it);
    }
    return it;
  }
  /** Everything it plays is here: for a film, which cannot wait. */
  ready() {
    return Promise.all(RECORDED.map((n) => this.recording(n)));
  }

  /** One recording that comes in softly; a loop goes round until it is ended. */
  private loop(name: string, to: GainNode, when: number, fade: number, round: boolean): Loop {
    const ctx = this.ctx as BaseAudioContext;
    let over = false;
    let end: Loop['end'] | null = null;
    const begin = (buffer: AudioBuffer) => {
      if (over || this.ctx !== ctx) return;
      const at = Math.max(when, ctx.currentTime + 0.02);
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      if (round) {
        src.loop = true;
        [src.loopStart, src.loopEnd] = ROUND;
      }
      const go = this.gain(1, to);
      const come = this.gain(0, go);
      come.gain.setValueCurveAtTime(UP, at, Math.max(0.1, fade));
      src.connect(come);
      src.start(at, round ? ROUND[0] + ((this.count * 3.7) % 11) : 0);
      end = (t, f) => {
        const from = Math.max(t, at + 0.01, ctx.currentTime + 0.01);
        go.gain.setValueCurveAtTime(DOWN, from, f);
        src.stop(from + f + 0.05);
      };
    };
    const have = this.instant.get(name);
    if (have) begin(have);
    else
      this.recording(name)
        .then(begin)
        .catch(() => {
          // A drone that does not come leaves the others more room.
        });
    return {
      end: (t, f) => {
        if (over) return;
        over = true;
        end?.(t, f);
      },
    };
  }
  /** Recordings that are whole already, for a film. */
  readonly instant = new Map<string, AudioBuffer>();

  /** Nobody is looking: it waits, and goes on when you are back. */
  rest(on: boolean) {
    if (typeof AudioContext === 'undefined' || !(this.ctx instanceof AudioContext)) return;
    void (on ? this.ctx.suspend() : this.ctx.resume());
  }

  /** How near you are, 0 to 1. */
  hear(near: number) {
    if (Math.abs(near - this.near) < 0.01) return;
    this.near = near;
    this.loud(0.3);
  }
  private loud(slow: number) {
    if (!this.ctx) return;
    const v = loadMuted() ? 0 : LOUD * (0.55 + 0.45 * this.near);
    this.out.gain.setTargetAtTime(v, this.ctx.currentTime, slow);
  }

  /** Plays what has happened. `zero`: when the jam's own clock was at 0 on the clock of the sound. */
  play(news: readonly Happening[], zero: number | null = null) {
    const ctx = this.ctx;
    if (!ctx) return;
    for (const n of news) {
      const at = Math.max(ctx.currentTime, zero === null ? 0 : zero + n.at);
      if (n.kind === 'chord') this.chord(LOOP[n.nr], at, n.melt);
      else if (n.kind === 'heart') this.beat(at);
      else if (n.kind === 'off') this.still(this.voices[n.who], at);
      else this.sing(this.voices[n.who], n, n.kind === 'on', at);
    }
  }

  private chord(c: Chord, at: number, melt: number) {
    for (const l of this.going) l.end(at, melt);
    this.count++;
    this.going = [
      this.loop(`${HARMONY[c].drone}-${c}`, this.drones, at, melt, true),
      this.loop(`hum-${c}`, this.hums, at + melt * 0.25, 0.5, false),
    ];
    // The choir rests every fourth chord.
    if (this.count % 4)
      this.going.push(this.loop(`choir-${c}`, this.choirs, at + melt * 0.35, 0.5, false));
    // The drone closes and opens again as it changes, like a wave.
    const f = this.flow.frequency;
    f.setTargetAtTime(1500, at, melt * 0.16);
    f.setTargetAtTime(2400, at + melt * 0.55, melt * 0.3);
  }

  /** The heart of the floor: a soft low drop. */
  private beat(at: number) {
    const ctx = this.ctx as BaseAudioContext;
    for (const [late, loud] of [
      [0, 1],
      [0.34, 0.5],
    ]) {
      const o = ctx.createOscillator();
      const g = this.gain(0, this.heart);
      const t = at + late;
      o.frequency.setValueAtTime(88, t);
      o.frequency.setTargetAtTime(hz(33), t, 0.07);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(loud, t + 0.018);
      g.gain.setTargetAtTime(0, t + 0.03, 0.16);
      o.connect(g);
      o.start(t);
      o.stop(t + 1.2);
    }
  }

  private sing(v: Voice, { midi, bright }: Tone, fresh: boolean, at: number) {
    const f = hz(midi);
    const { kind } = v;
    const water = kind === 'water';
    const slide = fresh ? (water ? 0.05 : 0.16) : 0.1;
    for (const { osc, of, slow } of v.strings) {
      const p = osc.frequency;
      p.cancelScheduledValues(at);
      if (fresh && SCOOP[kind]) p.setValueAtTime(f * of * 2 ** (-SCOOP[kind] / 12), at);
      p.setTargetAtTime(f * of, at, slide * slow);
    }
    if (v.ripple) {
      v.ripple.osc.frequency.setTargetAtTime(f, at, slide);
      v.ripple.deep.gain.setTargetAtTime(f * 0.5, at, slide);
    }
    const open = {
      giant: [300, 1.5],
      whale: [380, 1.4],
      voice: [420, 1.3],
      melt: [460, 1.75],
      water: [620, 1.75],
    } as const;
    const [base, up] = open[kind];
    v.low.frequency.setTargetAtTime(base * 2 ** (bright * up), at, 0.08);
    v.mouth.frequency.setTargetAtTime(
      (kind === 'voice' ? 300 : 430) * 2 ** (bright * 1.4),
      at,
      0.08,
    );
    const g = v.amp.gain;
    if (fresh) {
      g.cancelScheduledValues(at);
      g.setTargetAtTime(VOLUME[kind], at, SWELL[kind][0]);
      // A drop is struck: it rings, and is gone.
      if (water) g.setTargetAtTime(VOLUME[kind] * 0.25, at + 0.12, 0.3);
      else g.setTargetAtTime(VOLUME[kind] * 0.7, at + 1.4, 4);
    }
    v.tremble.gain.cancelScheduledValues(at);
    v.tremble.gain.setTargetAtTime(0, at, 0.08);
    v.tremble.gain.setTargetAtTime(TREMBLE[kind], at + 0.8, 0.5);
  }
  private still(v: Voice, at: number) {
    const g = v.amp.gain;
    g.cancelScheduledValues(at);
    g.setTargetAtTime(0, at, SWELL[v.kind][1]);
    // The far call sinks as it goes.
    if (v.kind === 'whale')
      for (const { osc } of v.strings) {
        osc.frequency.cancelScheduledValues(at);
        osc.frequency.setTargetAtTime(osc.frequency.value * 0.8, at, 1.3);
      }
  }

  dispose() {
    const ctx = this.ctx;
    this.ctx = null;
    this.kept.clear();
    if (typeof AudioContext !== 'undefined' && ctx instanceof AudioContext) void ctx.close();
  }
}
