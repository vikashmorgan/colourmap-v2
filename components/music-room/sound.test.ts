import { afterEach, describe, expect, it, vi } from 'vitest';

const muted = vi.hoisted(() => ({ on: false }));
vi.mock('@/components/space/sound', () => ({ loadMuted: () => muted.on }));

import { type Happening, LOOP, PARTS } from '@/lib/art/alien-jam';
import { RECORDED, RoomSound } from './sound';

/** A Web Audio that remembers what was asked of it. */
const param = () => ({
  value: 0,
  setTargetAtTime: vi.fn(),
  setValueAtTime: vi.fn(),
  setValueCurveAtTime: vi.fn(),
  linearRampToValueAtTime: vi.fn(),
  cancelScheduledValues: vi.fn(),
});
const fake = () => {
  const made: Record<string, Record<string, unknown>[]> = {};
  const node = (kind: string, more: object = {}) => {
    const n: Record<string, unknown> = {
      connect: vi.fn((to: unknown) => to),
      disconnect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
      setPeriodicWave: vi.fn(),
      ...more,
    };
    made[kind] = [...(made[kind] ?? []), n];
    return n;
  };
  const ctx = {
    currentTime: 1,
    sampleRate: 400,
    state: 'suspended',
    destination: {},
    decodeAudioData: vi.fn(async () => ({ duration: 13 })),
    createGain: () => node('gain', { gain: param() }),
    createBiquadFilter: () =>
      node('filter', { frequency: param(), Q: param(), gain: param(), detune: param() }),
    createDynamicsCompressor: () =>
      node('press', {
        threshold: param(),
        ratio: param(),
        attack: param(),
        release: param(),
        knee: param(),
      }),
    createConvolver: () => node('hall', { buffer: null }),
    createDelay: () => node('delay', { delayTime: param() }),
    createStereoPanner: () => node('pan', { pan: param() }),
    createOscillator: () => node('osc', { frequency: param(), detune: param() }),
    createPeriodicWave: () => ({}),
    createBufferSource: () => node('source', { buffer: null, loop: false }),
    createBuffer: (_c: number, n: number) => ({ getChannelData: () => new Float32Array(n) }),
  };
  return { ctx: ctx as unknown as BaseAudioContext, made };
};
const get = () => vi.fn(async (_url: string) => new ArrayBuffer(1));
const settle = () => new Promise((r) => setTimeout(r, 0));
afterEach(() => {
  muted.on = false;
});

describe('the sound of the music room', () => {
  it('begins on a tap, and fetches every recording once', async () => {
    const f = fake();
    const g = get();
    const s = new RoomSound(() => f.ctx, g);
    s.play([{ kind: 'heart', at: 0 }]);
    expect(s.start()).toBe(true);
    expect(s.start()).toBe(false);
    await s.ready();
    expect(new Set(g.mock.calls.map(([u]) => u)).size).toBe(RECORDED.length);
    expect(g).toHaveBeenCalledTimes(RECORDED.length);
    // Each alien has strings of its own, that never stop.
    expect(f.made.osc.length).toBeGreaterThan(PARTS.length);
    s.dispose();
  });

  it('melts one chord into the next, and every fourth one goes without the choir', async () => {
    const f = fake();
    const s = new RoomSound(() => f.ctx, get());
    s.start();
    await settle();
    const air = f.made.source.length;
    const sources = async (nr: number) => {
      const before = f.made.source.length;
      s.play([{ kind: 'chord', at: nr, nr, melt: 5 }], 0);
      await settle();
      return f.made.source.length - before;
    };
    expect(air).toBe(1);
    expect(await sources(0)).toBe(3);
    const first = f.made.source[1];
    expect(first.loop).toBe(true);
    expect(await sources(1)).toBe(3);
    expect(first.stop).toHaveBeenCalled();
    expect(await sources(2)).toBe(3);
    expect(await sources(3)).toBe(2);
    expect(LOOP.length).toBe(8);
  });

  it('plays what everybody sings, slides and ends', () => {
    const f = fake();
    const s = new RoomSound(() => f.ctx, get());
    s.start();
    const calls = () =>
      f.made.osc.reduce(
        (n, o) => n + (o.frequency as ReturnType<typeof param>).setTargetAtTime.mock.calls.length,
        0,
      );
    for (const who of PARTS.keys()) {
      const before = calls();
      const on: Happening = { kind: 'on', at: 0, who, midi: 62, bright: 0.5 };
      s.play([on, { ...on, kind: 'slide', midi: 64 }, { kind: 'off', at: 0, who }]);
      expect(calls()).toBeGreaterThan(before);
    }
    const beats = f.made.osc.length;
    s.play([{ kind: 'heart', at: 0 }]);
    expect(f.made.osc.length).toBe(beats + 2);
  });

  it('is silent when you turned the sound off, and softer further away', () => {
    const loud = (on: boolean, near: number) => {
      muted.on = on;
      const f = fake();
      const s = new RoomSound(() => f.ctx, get());
      s.start();
      s.hear(near);
      const { calls } = (f.made.gain[0].gain as ReturnType<typeof param>).setTargetAtTime.mock;
      return calls[calls.length - 1][0] as number;
    };
    expect(loud(true, 0.5)).toBe(0);
    expect(loud(false, 0.2)).toBeLessThan(loud(false, 0.9));
  });

  it('lets them play on without a sound when there is none here', async () => {
    const none = new RoomSound(() => {
      throw new Error('no audio');
    });
    expect(none.start()).toBe(false);
    expect(none.running).toBe(false);
    none.rest(true);
    none.dispose();
    // A recording that does not come leaves the others to play.
    const f = fake();
    const s = new RoomSound(
      () => f.ctx,
      async () => {
        throw new Error('gone');
      },
    );
    s.start();
    s.play([{ kind: 'chord', at: 0, nr: 0, melt: 2 }]);
    await settle();
    expect(f.made.source).toBeUndefined();
  });
});
