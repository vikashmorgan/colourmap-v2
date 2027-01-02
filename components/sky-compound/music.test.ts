import { afterEach, describe, expect, it, vi } from 'vitest';

const muted = vi.hoisted(() => ({ on: false }));
vi.mock('@/components/space/sound', () => ({ loadMuted: () => muted.on }));

import { AtRest, Ear, OVER, SOFT, TRACK } from './music';

const tone = { now: 0 };

const fake = () => {
  const starts: number[] = [];
  const gain = { value: 1, setTargetAtTime: vi.fn() };
  const ctx = {
    currentTime: 0,
    state: 'running',
    destination: {},
    resume: vi.fn(async () => {}),
    suspend: vi.fn(async () => {}),
    close: vi.fn(async () => {}),
    decodeAudioData: vi.fn(async () => ({ duration: 300 })),
    createGain: () => ({ gain, connect: vi.fn() }),
    createAnalyser: () => ({
      fftSize: 0,
      smoothingTimeConstant: 0,
      frequencyBinCount: 512,
      getByteFrequencyData: (to: Uint8Array) => to.fill(tone.now),
    }),
    createBufferSource: () => ({
      buffer: null,
      connect: vi.fn(),
      start: (at: number) => starts.push(at),
    }),
  };
  return { ctx, gain, starts };
};
const level = (f: ReturnType<typeof fake>) => f.gain.setTargetAtTime.mock.lastCall?.[0];
afterEach(() => {
  muted.on = false;
  vi.useRealTimers();
});

describe('the music of the compound', () => {
  it('comes in again over the end of the time before', async () => {
    vi.useFakeTimers();
    const f = fake();
    const get = vi.fn(async () => new ArrayBuffer(1));
    const m = new AtRest(() => f.ctx as unknown as AudioContext, get);
    m.start();
    m.start();
    await vi.advanceTimersByTimeAsync(0);
    expect(get).toHaveBeenCalledExactlyOnceWith(TRACK);
    expect(f.starts).toHaveLength(1);
    for (let i = 0; i < 20; i++) {
      f.ctx.currentTime += 20;
      await vi.advanceTimersByTimeAsync(20_000);
    }
    expect(f.starts[1]).toBeCloseTo(f.starts[0] + 300 - OVER);
    m.dispose();
    const n = f.starts.length;
    f.ctx.currentTime += 600;
    await vi.advanceTimersByTimeAsync(60_000);
    expect(f.starts).toHaveLength(n);
    expect(f.ctx.close).toHaveBeenCalled();
  });

  it('is soft, softer at work, silent when the sound is off, and waits while you are away', () => {
    const f = fake();
    f.ctx.state = 'suspended';
    const m = new AtRest(
      () => f.ctx as unknown as AudioContext,
      () => new Promise(() => {}),
    );
    m.rest(true);
    m.start();
    expect(level(f)).toBe(SOFT);
    m.hear(0.5);
    expect(level(f)).toBe(SOFT / 2);
    muted.on = true;
    m.hear(1);
    expect(level(f)).toBe(0);
    m.rest(true);
    expect(f.ctx.suspend).toHaveBeenCalledOnce();
    m.rest(false);
    m.start();
    expect(f.ctx.resume).toHaveBeenCalledTimes(3);
  });

  it('tells how the music moves, also where it is turned off, and nothing before it plays', () => {
    muted.on = true;
    const f = fake();
    const m = new AtRest(
      () => f.ctx as unknown as AudioContext,
      () => new Promise(() => {}),
    );
    expect(m.moves(0.02)).toBeNull();
    m.start();
    for (let i = 0; i < 50; i++) m.moves(0.02);
    tone.now = 200;
    for (let i = 0; i < 20; i++) m.moves(0.02);
    expect(Math.min(...(m.moves(0.02) ?? [0]))).toBeGreaterThan(0.8);
    f.ctx.state = 'suspended';
    expect(m.moves(0.02)).toBeNull();
    m.dispose();
    expect(m.moves(0.02)).toBeNull();
  });

  it('hears a quiet piece move as much as a loud one', () => {
    const most = (loud: number) => {
      const ear = new Ear();
      let top = 0;
      for (let i = 0; i < 600; i++) {
        const v = loud * (0.6 + 0.4 * Math.sin(i / 20));
        top = i < 300 ? 0 : Math.max(top, ear.hear(new Uint8Array(512).fill(v), 1 / 60)[0]);
      }
      return top;
    };
    expect(most(60)).toBeCloseTo(most(220), 0);
    expect(most(60)).toBeGreaterThan(0.7);
  });

  it('leaves the compound quiet when there is no sound or no recording', async () => {
    const none = new AtRest(() => {
      throw new Error('no audio');
    });
    none.start();
    none.dispose();
    const f = fake();
    const m = new AtRest(
      () => f.ctx as unknown as AudioContext,
      async () => {
        throw new Error('gone');
      },
    );
    m.start();
    await new Promise((r) => setTimeout(r, 0));
    expect(f.starts).toHaveLength(0);
  });
});
