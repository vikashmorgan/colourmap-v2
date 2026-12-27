import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { saveMuted } from '@/components/space/sound';
import { COVER_TAKES, CoverAudio, TICK } from './sound';

const param = () => ({ value: 0, setTargetAtTime: vi.fn() });
function fake() {
  const node = () => ({
    connect: vi.fn(),
    start: vi.fn(),
    stop: vi.fn(),
    gain: param(),
    pan: param(),
    playbackRate: param(),
    threshold: param(),
    ratio: param(),
    loop: false,
    buffer: null as unknown,
  });
  const sources: ReturnType<typeof node>[] = [];
  const ctx = {
    state: 'running',
    currentTime: 0,
    destination: {},
    createGain: node,
    createStereoPanner: node,
    createDynamicsCompressor: node,
    createBufferSource: () => {
      const s = node();
      sources.push(s);
      return s;
    },
    decodeAudioData: vi.fn(async () => ({ duration: 1 })),
    resume: vi.fn(async () => {}),
    close: vi.fn(async () => {}),
  };
  return { ctx, sources, make: () => ctx as unknown as AudioContext };
}
const settle = () => new Promise((r) => setTimeout(r, 5));
const cue = { kind: 'gun' as const, gain: 0.5, pitch: 1, pan: 0 };

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(4) })),
  );
});
afterEach(() => vi.unstubAllGlobals());

describe('the sounds of the way up', () => {
  it('has a recording for every one', () => {
    for (const n of [...Object.values(COVER_TAKES).flat(), TICK])
      expect(existsSync(join(process.cwd(), 'public/sounds', `${n}.mp3`)), n).toBe(true);
  });

  it('plays its takes in turn once they have loaded', async () => {
    const f = fake();
    const a = new CoverAudio(f.make);
    expect(a.play(cue)).toBe(false);
    a.start();
    await settle();
    expect(a.play(cue)).toBe(true);
    expect(f.sources[0].start).toHaveBeenCalled();
  });

  it('ticks while time stands still, once, and stops', async () => {
    const f = fake();
    const a = new CoverAudio(f.make);
    a.start();
    await settle();
    a.still(true);
    a.still(true);
    expect(f.sources).toHaveLength(1);
    expect(f.sources[0].loop).toBe(true);
    a.still(false);
    expect(f.sources[0].stop).toHaveBeenCalled();
    a.dispose();
    expect(f.ctx.close).toHaveBeenCalled();
  });

  it('stays silent when Sound is off', () => {
    saveMuted(true);
    const f = fake();
    const make = vi.fn(f.make);
    new CoverAudio(make).start();
    expect(make).not.toHaveBeenCalled();
  });

  it('says so when a recording is missing, and goes on', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: false, status: 404 })),
    );
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const a = new CoverAudio(fake().make);
    a.start();
    await settle();
    expect(warn).toHaveBeenCalled();
    expect(a.play(cue)).toBe(false);
    warn.mockRestore();
  });
});
