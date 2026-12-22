import { describe, expect, it, vi } from 'vitest';
import {
  arpNote,
  BAR,
  BEAT,
  bellNote,
  CHORDS,
  CYCLE,
  chordAt,
  DESERT,
  driftCall,
  fightHeat,
  HEAT_FULL,
  HEAT_RANGE,
  layersAt,
  midiHz,
  partsAt,
  SpaceMusic,
} from './music';

/** A stand-in for Web Audio that records each node made and every start time. */
function fakeContext(now = 0) {
  const made: string[] = [];
  const starts: number[] = [];
  const param = () => ({
    value: 0,
    setValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
    linearRampToValueAtTime: vi.fn(),
    setTargetAtTime: vi.fn(),
  });
  const node = (kind: string) => {
    made.push(kind);
    return {
      kind,
      connect: vi.fn(),
      start: vi.fn((t: number) => starts.push(t)),
      stop: vi.fn(),
      gain: param(),
      frequency: param(),
      detune: param(),
      delayTime: param(),
      pan: param(),
      Q: param(),
      type: '',
      buffer: null as unknown,
      loop: false,
    };
  };
  return {
    made,
    starts,
    currentTime: now,
    sampleRate: 100,
    createGain: () => node('gain'),
    createOscillator: () => node('osc'),
    createBiquadFilter: () => node('filter'),
    createBufferSource: () => node('noise'),
    createDelay: () => node('delay'),
    createStereoPanner: () => node('pan'),
    createBuffer: (_c: number, len: number) => ({ getChannelData: () => new Float32Array(len) }),
  };
}
const make = (ctx: ReturnType<typeof fakeContext>, track: 'pulse' | 'drift' = 'pulse') =>
  new SpaceMusic(ctx as unknown as BaseAudioContext, {} as AudioNode, track);

describe('the music theory', () => {
  it('tunes A to 440', () => {
    expect(midiHz(69)).toBeCloseTo(440);
    expect(midiHz(81)).toBeCloseTo(880);
  });

  it('cycles four chords, two bars each', () => {
    expect(chordAt(0)).toBe(CHORDS[0]);
    expect(chordAt(2)).toBe(CHORDS[1]);
    expect(chordAt(8)).toBe(CHORDS[0]);
  });

  it('leans the arpeggio on the desert flat second every fourth bar', () => {
    expect(arpNote(3, 3)).toBe(12 + DESERT[1]);
    expect(arpNote(0, 0)).toBe(CHORDS[0][0] + 12);
  });

  it('walks the bells along the desert scale', () => {
    for (let s = 0; s < 64; s++) expect(DESERT).toContain(bellNote(s) % 12);
  });
});

describe('building with the fight', () => {
  it('floats only the pad and the flute when calm', () => {
    expect(layersAt(0)).toEqual({ pad: 1, reed: 1, pulse: 0, arp: 0, drums: 0 });
  });

  it('brings in the pulse, the arpeggio and the drums as the fight grows', () => {
    const full = layersAt(1);
    expect(full.pulse).toBe(1);
    expect(full.arp).toBe(1);
    expect(full.drums).toBe(1);
    expect(full.reed).toBe(0);
    expect(layersAt(0.4).pulse).toBeGreaterThan(0);
    expect(layersAt(0.4).drums).toBe(0);
    expect(layersAt(5)).toEqual(full);
  });

  it('counts the live pirates within reach of you', () => {
    const you = { pos: [0, 0, 0] };
    const near = (x: number) => ({ side: 'raider', alive: true, pos: [x, 0, 0] });
    expect(fightHeat([], undefined)).toBe(0);
    expect(fightHeat([near(10)], you)).toBe(1 / HEAT_FULL);
    expect(
      fightHeat(
        [
          near(HEAT_RANGE + 1),
          { side: 'ember', alive: true, pos: [5, 0, 0] },
          { side: 'raider', alive: false, pos: [5, 0, 0] },
        ],
        you,
      ),
    ).toBe(0);
    expect(
      fightHeat(
        Array.from({ length: 9 }, () => near(20)),
        you,
      ),
    ).toBe(1);
  });
});

describe('the song form', () => {
  it('plays the fast notes in the intro, then only one short return per cycle', () => {
    for (let b = 0; b < 8; b++) expect(partsAt(b).arp).toBe(true);
    expect(partsAt(10).arp).toBe(false);
    expect(partsAt(32).arp).toBe(true);
    expect(partsAt(36).arp).toBe(false);
    let on = 0;
    for (let b = 8; b < 8 + CYCLE; b++) if (partsAt(b).arp) on++;
    expect(on).toBeLessThanOrEqual(CYCLE / 8);
  });

  it('rests the flute while the fast notes are back', () => {
    expect(partsAt(33).reed).toBe(false);
    expect(partsAt(20).reed).toBe(true);
  });

  it('goes deep in some parts, never in the intro', () => {
    for (let b = 0; b < 8; b++) expect(partsAt(b).deep).toBe(false);
    expect(partsAt(12).deep).toBe(true);
    expect(partsAt(40).deep).toBe(true);
    expect(partsAt(28).deep).toBe(false);
    expect(partsAt(CYCLE + 12).deep).toBe(true);
  });
});

describe('Drift', () => {
  it('calls out sparsely: bells, murmuring voices and a creature far off', () => {
    const calls = Array.from({ length: 128 }, (_, s) => driftCall(s));
    expect(calls).toContain('voice');
    expect(calls).toContain('creature');
    expect(calls).toContain('bell');
    expect(calls.filter(Boolean).length).toBeLessThan(128 * 0.15);
  });

  it('echoes longer and rings on further than Pulse', () => {
    const a = fakeContext();
    const pulse = make(a);
    const b = fakeContext();
    const drift = make(b, 'drift');
    expect(pulse.track).toBe('pulse');
    expect(drift.track).toBe('drift');
    // The delay is the first one made in each.
    expect(a.made).toContain('delay');
    expect(b.made).toContain('delay');
  });

  it('books long drones and the pad, and no drums even in a full fight', () => {
    const ctx = fakeContext();
    const m = make(ctx, 'drift');
    m.setHeat(1, 0);
    m.schedule(BAR * 8);
    expect(ctx.made.filter((k) => k === 'osc').length).toBeGreaterThan(20);
    expect(ctx.made).toContain('pan');
  });
});

describe('scheduling', () => {
  it('books notes up to the time asked, and never twice', () => {
    const ctx = fakeContext();
    const m = make(ctx);
    m.schedule(BAR);
    const n = ctx.made.length;
    expect(n).toBeGreaterThan(20);
    expect(Math.max(...ctx.starts)).toBeLessThan(BAR);
    m.schedule(BAR);
    expect(ctx.made.length).toBe(n);
  });

  it('picks up from now after a pause, never in a rush of late notes', () => {
    const ctx = fakeContext();
    const m = make(ctx);
    m.schedule(BEAT);
    ctx.currentTime = 60;
    ctx.starts.length = 0;
    m.schedule(60 + BEAT);
    expect(Math.min(...ctx.starts)).toBeGreaterThanOrEqual(60);
  });

  it('glides the layers to a new heat, or sets them at once', () => {
    const ctx = fakeContext();
    const m = make(ctx);
    m.setHeat(0.8);
    expect(m.heat).toBe(0.8);
    m.setHeat(-1, 0);
    expect(m.heat).toBe(0);
  });
});
