import { existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { saveMuted } from '@/components/space/sound';
import { BAR, barAfter, DISH, LONG, PARTS, TowerMusic, UNDER_VOICE } from './music';

function fake() {
  const node = () => ({
    connect: vi.fn(),
    start: vi.fn(),
    stop: vi.fn(),
    gain: { value: 1, setTargetAtTime: vi.fn() },
    loop: false,
    buffer: null as unknown,
  });
  const gains: ReturnType<typeof node>[] = [];
  const sources: ReturnType<typeof node>[] = [];
  const ctx = {
    state: 'running',
    currentTime: 0,
    destination: {},
    createGain: () => {
      gains.push(node());
      return gains[gains.length - 1];
    },
    createBufferSource: () => {
      const s = node();
      sources.push(s);
      return s;
    },
    decodeAudioData: vi.fn(async (b: ArrayBuffer) => ({ size: b.byteLength })),
    resume: vi.fn(async () => {}),
    close: vi.fn(async () => {}),
  };
  return { ctx, sources, gains };
}
const FIGHT = { fighting: true, won: false, out: false };
const WON = { fighting: false, won: true, out: false };

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(4) })),
  );
});
afterEach(() => vi.unstubAllGlobals());

async function playing() {
  const f = fake();
  const m = new TowerMusic(() => f.ctx as never);
  m.start();
  await vi.waitFor(() => expect(f.sources.length).toBe(2));
  return { ...f, m };
}

describe('the radio tower’s music', () => {
  it('has a recording for every part, light enough to load on the way up', () => {
    for (const part of [...PARTS, DISH]) {
      const at = join(process.cwd(), 'public/sounds/tower', `${part}.mp3`);
      expect(existsSync(at), part).toBe(true);
      expect(statSync(at).size, part).toBeLessThan(1_500_000);
    }
  });

  it('counts in bars', () => {
    expect(barAfter(0, 0)).toBe(0);
    expect(barAfter(1, 0)).toBe(BAR);
    expect(barAfter(BAR, 0)).toBe(BAR);
    expect(barAfter(5, 9)).toBe(9);
  });

  it('starts the climb and the robots together, both as loops', async () => {
    const { sources } = await playing();
    expect(sources[0].start.mock.calls).toEqual(sources[1].start.mock.calls);
    expect(sources.every((s) => s.loop)).toBe(true);
  });

  it('sends the signal on a bar line when it is won, and the top once you walk out', async () => {
    const { m, ctx, sources } = await playing();
    m.follow(FIGHT);
    ctx.currentTime = 20;
    m.follow(WON);
    const signal = sources[2].start.mock.calls[0][0];
    expect((signal - 0.05) / BAR).toBeCloseTo(4);
    expect(sources[0].stop).toHaveBeenCalled();
    m.follow(WON);
    expect(sources).toHaveLength(3);
    ctx.currentTime = 30;
    m.follow({ ...WON, out: true });
    expect(sources[3].start.mock.calls[0][0]).toBeCloseTo(signal + LONG.signal);
    expect(sources[4].start.mock.calls[0][0]).toBeCloseTo(signal + LONG.signal + LONG.top);
    m.follow({ ...WON, out: true });
    expect(sources).toHaveLength(5);
    // From the start again.
    m.follow(FIGHT);
    expect(sources).toHaveLength(7);
    expect(sources[3].stop).toHaveBeenCalled();
    m.dispose();
    expect(ctx.close).toHaveBeenCalled();
  });

  it('lets the great music go when the dish is to be heard, and plays that once', async () => {
    const f = fake();
    const m = new TowerMusic(() => f.ctx as never, true);
    m.start();
    await vi.waitFor(() => expect(f.ctx.decodeAudioData).toHaveBeenCalledTimes(PARTS.length + 1));
    await vi.waitFor(() => expect(f.sources.length).toBe(2));
    m.follow({ ...WON, out: true });
    const before = f.sources.length;
    m.listen();
    m.listen();
    m.follow({ ...WON, out: true });
    expect(f.sources).toHaveLength(before + 1);
    expect(f.sources.slice(0, before).every((s) => s.stop.mock.calls.length > 0)).toBe(true);
    m.dispose();
    expect(f.sources[before].stop).toHaveBeenCalled();
  });

  it('plays what the dish caught as soon as it has loaded', async () => {
    const f = fake();
    const m = new TowerMusic(() => f.ctx as never, true);
    m.listen();
    m.start();
    await vi.waitFor(() => expect(f.sources).toHaveLength(1));
    expect(f.sources[0].loop).toBe(false);
  });

  it('makes room for the narrator over the dish', () => {
    const f = fake();
    const m = new TowerMusic(() => f.ctx as never, true);
    m.duck(true);
    m.start();
    const { gain } = f.gains[0];
    m.duck(true);
    m.duck(false);
    const [[low], [back]] = gain.setTargetAtTime.mock.calls;
    expect(low).toBeCloseTo(back * UNDER_VOICE);
    expect(back).toBe(gain.value);
  });

  it('stays silent when the sound is off', () => {
    saveMuted(true);
    const make = vi.fn();
    new TowerMusic(make).start();
    expect(make).not.toHaveBeenCalled();
  });
});
