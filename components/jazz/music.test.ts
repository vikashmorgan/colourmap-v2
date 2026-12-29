import { afterEach, describe, expect, it, vi } from 'vitest';

const muted = vi.hoisted(() => ({ on: false }));
vi.mock('@/components/space/sound', () => ({ loadMuted: () => muted.on }));

import { TUNE } from '@/lib/art/cellar-band';
import { CellarMusic } from './music';

const fake = () => {
  const source = {
    buffer: null as unknown,
    loop: false,
    loopStart: 0,
    loopEnd: 0,
    connect: vi.fn(),
    start: vi.fn(),
  };
  const gain = { value: 1, setTargetAtTime: vi.fn() };
  const ctx = {
    currentTime: 10,
    outputLatency: 0,
    state: 'running',
    destination: {},
    resume: vi.fn(async () => {}),
    close: vi.fn(async () => {}),
    decodeAudioData: vi.fn(async () => 'tune'),
    createGain: () => ({ gain, connect: vi.fn() }),
    createBufferSource: () => source,
  };
  return { ctx, source, gain };
};
const make = (f: ReturnType<typeof fake>, at = 0) => {
  const get = vi.fn(async () => new ArrayBuffer(1));
  const m = new CellarMusic(
    () => at,
    () => f.ctx as unknown as AudioContext,
    get,
  );
  return { m, get };
};
const settle = () => new Promise((r) => setTimeout(r, 0));
afterEach(() => {
  muted.on = false;
});

describe('the music of the cellar', () => {
  it('comes in where the band is, and goes round inside the recording', async () => {
    const f = fake();
    const { m, get } = make(f, TUNE.loop + 4);
    expect(m.now()).toBeNull();
    m.start();
    m.start();
    await settle();
    expect(get).toHaveBeenCalledOnce();
    expect(f.source.start.mock.calls[0][1]).toBeCloseTo(TUNE.lead + 4);
    expect(f.source).toMatchObject({ loop: true, loopStart: TUNE.lead });
    expect(f.source.loopEnd).toBeCloseTo(TUNE.lead + TUNE.loop);
    f.ctx.currentTime = 12;
    expect(m.now()).toBeCloseTo(6);
    f.ctx.state = 'suspended';
    expect(m.now()).toBeNull();
  });

  it('is louder near the stage, and silent when you turned the sound off', async () => {
    const f = fake();
    const { m } = make(f);
    m.hear(1);
    m.start();
    await settle();
    m.hear(0);
    m.hear(1);
    const loud = f.gain.setTargetAtTime.mock.calls.map((c) => c[0]);
    expect(loud.at(-1)).toBeGreaterThan(loud.at(-2));
    muted.on = true;
    m.hear(1);
    expect(f.gain.setTargetAtTime.mock.calls.at(-1)?.[0]).toBe(0);
  });

  it('lets them play on in silence when there is no sound, or no tune', async () => {
    const none = new CellarMusic(
      () => 0,
      () => {
        throw new Error('no sound');
      },
    );
    expect(() => none.start()).not.toThrow();
    const f = fake();
    f.ctx.decodeAudioData.mockRejectedValueOnce(new Error('broken'));
    const { m } = make(f);
    m.start();
    await settle();
    expect(m.now()).toBeNull();
    m.dispose();
    expect(f.ctx.close).toHaveBeenCalledOnce();
  });

  it('plays another tune in another room, as loud as that one is', async () => {
    const f = fake();
    const get = vi.fn(async () => new ArrayBuffer(1));
    const other = { file: '/other.mp3', lead: 1, loop: 20, loud: 0.1 };
    const m = new CellarMusic(
      () => 0,
      () => f.ctx as unknown as AudioContext,
      get,
      other,
    );
    m.start();
    await settle();
    expect(get).toHaveBeenCalledWith('/other.mp3');
    expect(f.source).toMatchObject({ loopStart: 1, loopEnd: 21 });
    m.hear(1);
    expect(f.gain.setTargetAtTime.mock.calls.at(-1)?.[0]).toBeCloseTo(0.1);
  });

  it('does not begin once you have left', async () => {
    const f = fake();
    const { m } = make(f);
    m.start();
    m.dispose();
    await settle();
    expect(f.source.start).not.toHaveBeenCalled();
  });
});
