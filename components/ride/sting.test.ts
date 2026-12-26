import { afterEach, describe, expect, it, vi } from 'vitest';
import { STING_AT, Sting } from './sting';

function fake() {
  const source = { buffer: null as unknown, connect: vi.fn(), start: vi.fn() };
  const ctx = {
    state: 'suspended',
    currentTime: 0,
    destination: {},
    resume: vi.fn(async () => {}),
    close: vi.fn(async () => {}),
    decodeAudioData: vi.fn(async () => ({ duration: 7 })),
    createGain: () => ({ gain: { value: 1 }, connect: vi.fn() }),
    createBufferSource: () => source,
  };
  return { ctx, source, sting: new Sting(() => ctx as unknown as AudioContext) };
}
const served = (ok = true) =>
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({
      ok,
      status: ok ? 200 : 404,
      arrayBuffer: async () => new ArrayBuffer(8),
    })),
  );

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
});

describe('the guitar', () => {
  it('is fetched once and played on the moment', async () => {
    served();
    const { ctx, source, sting } = fake();
    sting.start();
    expect(ctx.resume).toHaveBeenCalled();
    sting.fetch();
    await sting.play();
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledWith(STING_AT);
    expect(source.start).toHaveBeenCalledTimes(1);
  });

  it('stays silent before a tap, with the sound off, too late, and without its file', async () => {
    served();
    const early = fake();
    await early.sting.play();
    expect(fetch).not.toHaveBeenCalled();

    const off = fake();
    localStorage.setItem('space.sound', 'off');
    off.sting.start();
    await off.sting.play();
    localStorage.clear();

    const late = fake();
    late.ctx.decodeAudioData = vi.fn(async () => {
      late.ctx.currentTime = 2;
      return { duration: 7 };
    });
    late.sting.start();
    await late.sting.play();

    served(false);
    const said = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const gone = fake();
    gone.sting.start();
    await gone.sting.play();
    expect(said).toHaveBeenCalled();
    for (const f of [early, off, late, gone]) expect(f.source.start).not.toHaveBeenCalled();
  });

  it('lets the sound go with the ride', () => {
    const { ctx, sting } = fake();
    sting.start();
    sting.dispose();
    expect(ctx.close).toHaveBeenCalled();
  });

  it('does nothing where there is no Web Audio', async () => {
    vi.stubGlobal('AudioContext', undefined);
    const s = new Sting();
    s.start();
    await expect(s.play()).resolves.toBeUndefined();
  });
});
