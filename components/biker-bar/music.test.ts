import { afterEach, describe, expect, it, vi } from 'vitest';

const muted = vi.hoisted(() => ({ on: false }));
vi.mock('@/components/space/sound', () => ({ loadMuted: () => muted.on }));

import { RECORDS } from '@/lib/art/juke-box';
import { JukeMusic } from './music';

const param = () => ({
  value: 1,
  setTargetAtTime: vi.fn(),
  setValueAtTime: vi.fn(),
  exponentialRampToValueAtTime: vi.fn(),
});
const fake = () => {
  const sources: Record<string, unknown>[] = [];
  const gains: ReturnType<typeof param>[] = [];
  const thumps: { start: ReturnType<typeof vi.fn> }[] = [];
  const node = { connect: vi.fn((to: unknown) => to) };
  const ctx = {
    currentTime: 10,
    outputLatency: 0,
    state: 'running',
    destination: {},
    resume: vi.fn(async () => {}),
    close: vi.fn(async () => {}),
    decodeAudioData: vi.fn(async () => 'record'),
    createGain: () => {
      gains.push(param());
      return { ...node, gain: gains.at(-1) };
    },
    createOscillator: () => {
      thumps.push({ start: vi.fn() });
      return { ...node, frequency: param(), start: thumps.at(-1)?.start, stop: vi.fn() };
    },
    createBufferSource: () => {
      sources.push({ ...node, start: vi.fn(), stop: vi.fn() });
      return sources.at(-1);
    },
  };
  const get = vi.fn(async (_url: string) => new ArrayBuffer(1));
  const m = new JukeMusic(() => ctx as unknown as AudioContext, get);
  return { ctx, sources, gains, thumps, get, m };
};
const settle = () => new Promise((r) => setTimeout(r, 0));
afterEach(() => {
  muted.on = false;
});

describe('the jukebox', () => {
  it('plays the first record from its beginning, round and round', async () => {
    const f = fake();
    expect(f.m.now()).toBeNull();
    f.m.start();
    f.m.start();
    await settle();
    expect(f.get.mock.calls).toEqual([[RECORDS[0].file]]);
    expect(f.sources[0]).toMatchObject({ loop: true, loopStart: RECORDS[0].lead });
    expect(f.sources[0].loopEnd).toBeCloseTo(RECORDS[0].lead + RECORDS[0].loop);
    f.ctx.currentTime = 14;
    expect(f.m.now()).toBeCloseTo(4);
    f.ctx.state = 'suspended';
    expect(f.m.now()).toBeNull();
  });

  it('thumps when you kick it, stops, and lets the next record fall', async () => {
    const f = fake();
    f.m.start();
    await settle();
    expect(f.m.kick()).toBe(1);
    expect(f.thumps[0].start).toHaveBeenCalled();
    expect(f.sources[0].stop).toHaveBeenCalled();
    await settle();
    expect(f.get).toHaveBeenLastCalledWith(RECORDS[1].file);
    const at = (f.sources[1].start as ReturnType<typeof vi.fn>).mock.calls[0][0];
    expect(at).toBeGreaterThan(f.ctx.currentTime);
    // Before the needle is down it is at its beginning.
    expect(f.m.now()).toBe(0);
  });

  it('plays only the last one when it is kicked again and again, and fetches each once', async () => {
    const f = fake();
    f.m.start();
    f.m.kick();
    f.m.kick();
    await settle();
    expect(f.sources).toHaveLength(1);
    for (let i = 0; i < 3; i++) f.m.kick();
    await settle();
    expect(f.get).toHaveBeenCalledTimes(3);
  });

  it('is louder from near, and silent when you turned the sound off', () => {
    const f = fake();
    f.m.hear(1);
    f.m.start();
    f.m.hear(0);
    f.m.hear(1);
    const loud = f.gains[0].setTargetAtTime.mock.calls.map((c) => c[0]);
    expect(loud.at(-1)).toBeGreaterThan(loud.at(-2));
    muted.on = true;
    f.m.hear(1);
    expect(f.gains[0].setTargetAtTime.mock.calls.at(-1)?.[0]).toBe(0);
  });

  it('still counts the records when there is no sound, or one does not come', async () => {
    const none = new JukeMusic(() => {
      throw new Error('no sound');
    });
    expect(none.kick()).toBe(1);
    const f = fake();
    f.get.mockRejectedValueOnce(new Error('gone'));
    f.m.start();
    await settle();
    expect(f.m.now()).toBeNull();
    f.m.dispose();
    expect(f.ctx.close).toHaveBeenCalledOnce();
  });
});
