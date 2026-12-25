import { existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { saveMuted } from '@/components/space/sound';
import { BLADE_TAKES, BladeAudio } from './sound';

const param = () => ({ value: 0, setTargetAtTime: vi.fn() });
function fake() {
  const sources: ReturnType<typeof node>[] = [];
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
    decodeAudioData: vi.fn(async () => ({ duration: 4 })),
    resume: vi.fn(async () => {}),
    close: vi.fn(async () => {}),
  };
  return { ctx, sources };
}

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(4) })),
  );
});
afterEach(() => vi.unstubAllGlobals());

const cue = { kind: 'swing' as const, gain: 0.5, pitch: 1, pan: 0 };

describe('the blade fight’s sounds', () => {
  it('has a small recording for every one', () => {
    for (const n of [...Object.values(BLADE_TAKES).flat(), 'hum']) {
      const at = join(process.cwd(), 'public/sounds/blade', `${n}.mp3`);
      expect(existsSync(at), n).toBe(true);
      expect(statSync(at).size, n).toBeLessThan(80_000);
    }
  });

  it('stays silent until started, then hums and plays', async () => {
    const { ctx, sources } = fake();
    const a = new BladeAudio(() => ctx as unknown as AudioContext);
    expect(a.play(cue)).toBe(false);
    a.hum(3, 4);
    a.start();
    a.start();
    await vi.waitFor(() => expect(sources).toHaveLength(2));
    expect(sources.every((s) => s.loop)).toBe(true);
    await vi.waitFor(() => expect(a.play(cue)).toBe(true));
    a.hum(30, null);
    expect(sources[0].playbackRate.setTargetAtTime).toHaveBeenCalled();
    a.dispose();
    expect(sources[0].stop).toHaveBeenCalled();
    expect(ctx.close).toHaveBeenCalled();
  });

  it('follows the space game’s Sound switch', () => {
    saveMuted(true);
    const make = vi.fn(() => null);
    new BladeAudio(make).start();
    expect(make).not.toHaveBeenCalled();
  });

  it('says so when a recording does not load, and plays on', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: false, status: 404 })),
    );
    const { ctx } = fake();
    const a = new BladeAudio(() => ctx as unknown as AudioContext);
    a.start();
    await vi.waitFor(() => expect(warn).toHaveBeenCalled());
    expect(a.play(cue)).toBe(false);
    warn.mockRestore();
  });
});
