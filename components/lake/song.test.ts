import { existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const muted = vi.hoisted(() => ({ on: false }));
vi.mock('@/components/space/sound', () => ({ loadMuted: () => muted.on }));

import { LakeSong, SONG, songAt } from './song';

const setup = () => {
  const gain = { value: 1, setTargetAtTime: vi.fn() };
  const ctx = {
    currentTime: 0,
    destination: {},
    resume: vi.fn(async () => {}),
    close: vi.fn(async () => {}),
    createMediaElementSource: () => ({ connect: vi.fn() }),
    createGain: () => ({ gain, connect: vi.fn() }),
  };
  const audio = Object.assign(new EventTarget(), { play: vi.fn(async () => {}), pause: vi.fn() });
  const make = vi.fn(() => ctx as unknown as AudioContext);
  const play = vi.fn(() => audio as unknown as HTMLAudioElement);
  return { song: new LakeSong(make, play), gain, ctx, audio, make, play };
};
const settled = () => vi.advanceTimersByTimeAsync(0);
beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  muted.on = false;
  vi.useRealTimers();
});

describe('Crocodile Life at the lake', () => {
  it('is there, and light enough for a phone', () => {
    const file = join(process.cwd(), 'public', SONG.file);
    expect(existsSync(file)).toBe(true);
    expect(statSync(file).size).toBeLessThan(2.6e6);
  });

  it('grows as you come near, and steps back while Jack speaks', () => {
    expect(songAt('in', 90)).toBe(SONG.far);
    expect(songAt('in', 20)).toBeGreaterThan(songAt('in', 50));
    expect(songAt('jack', 5)).toBeLessThan(songAt('in', 60));
    expect(songAt('free', 0)).toBe(SONG.loud);
  });

  it('begins once, on a tap, and comes in as loud as it was asked for', async () => {
    const s = setup();
    s.song.hear(0.5);
    s.song.start();
    s.song.start();
    await settled();
    expect(s.make).toHaveBeenCalledOnce();
    expect(s.play).toHaveBeenCalledWith(SONG.file);
    expect(s.audio.play).toHaveBeenCalledOnce();
    expect(s.gain.value).toBe(0);
    expect(s.gain.setTargetAtTime.mock.calls.at(-1)?.[0]).toBe(0.5);
  });

  it('does not run on unheard before the browser allows sound', async () => {
    const s = setup();
    let allow = () => {};
    s.ctx.resume.mockReturnValueOnce(
      new Promise<void>((yes) => {
        allow = yes;
      }),
    );
    s.song.start();
    await settled();
    expect(s.audio.play).not.toHaveBeenCalled();
    allow();
    await settled();
    expect(s.audio.play).toHaveBeenCalledOnce();
  });

  it('tries again on the next tap when the browser refused', async () => {
    const s = setup();
    s.audio.play.mockRejectedValueOnce(new Error('not allowed'));
    s.song.start();
    await settled();
    s.song.start();
    await settled();
    expect(s.audio.play).toHaveBeenCalledTimes(2);
    expect(s.make).toHaveBeenCalledOnce();
  });

  it('is sung again after a rest, but not once you have left', async () => {
    const s = setup();
    s.song.start();
    await settled();
    s.audio.dispatchEvent(new Event('ended'));
    vi.advanceTimersByTime(SONG.rest * 1000);
    expect(s.audio.play).toHaveBeenCalledTimes(2);
    s.audio.dispatchEvent(new Event('ended'));
    s.song.dispose();
    vi.advanceTimersByTime(SONG.rest * 1000);
    expect(s.audio.play).toHaveBeenCalledTimes(2);
    expect(s.audio.pause).toHaveBeenCalled();
    expect(s.ctx.close).toHaveBeenCalledOnce();
  });

  it('stays quiet when you turned the sound off, or where there is none', () => {
    const s = setup();
    muted.on = true;
    s.song.start();
    expect(s.make).not.toHaveBeenCalled();
    muted.on = false;
    s.make.mockImplementationOnce(() => {
      throw new Error('no sound');
    });
    expect(() => s.song.start()).not.toThrow();
    expect(s.play).not.toHaveBeenCalled();
  });
});
