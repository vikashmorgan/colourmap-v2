import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const muted = vi.hoisted(() => ({ on: false }));
vi.mock('@/components/space/sound', () => ({ loadMuted: () => muted.on }));

import type { RoomId } from '@/lib/art/communist-insides';
import { LONG, RATE } from '@/lib/art/station-signals';
import { HYMN, RoomSound } from './room-sound';

const setup = (room: RoomId) => {
  const source = { buffer: null as unknown, loop: false, connect: vi.fn(), start: vi.fn() };
  const gain = { value: 1, setTargetAtTime: vi.fn() };
  const filters: { type: string; frequency: { value: number } }[] = [];
  const ctx = {
    currentTime: 0,
    destination: {},
    resume: vi.fn(async () => {}),
    close: vi.fn(async () => {}),
    createBuffer: vi.fn(() => ({ copyToChannel: vi.fn() })),
    createBufferSource: () => source,
    createMediaElementSource: () => ({ connect: vi.fn() }),
    createBiquadFilter: () => {
      const f = { type: '', frequency: { value: 0 }, connect: vi.fn() };
      filters.push(f);
      return f;
    },
    createGain: () => ({ gain, connect: vi.fn() }),
  };
  const hymn = Object.assign(new EventTarget(), {
    currentTime: 0,
    play: vi.fn(async () => {}),
    pause: vi.fn(),
  });
  const make = vi.fn(() => ctx as unknown as AudioContext);
  const play = vi.fn(() => hymn as unknown as HTMLAudioElement);
  const loud = () => gain.setTargetAtTime.mock.calls.at(-1)?.[0] as number;
  return {
    sound: new RoomSound(room, make, play),
    ctx,
    source,
    gain,
    make,
    play,
    hymn,
    filters,
    loud,
  };
};
beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  muted.on = false;
  vi.useRealTimers();
});

describe('the sound of a room', () => {
  it('lets the station signal round and round, once, and comes in softly', () => {
    const s = setup('pit');
    s.sound.start();
    s.sound.start();
    expect(s.make).toHaveBeenCalledOnce();
    expect(s.play).not.toHaveBeenCalled();
    expect(s.ctx.createBuffer).toHaveBeenCalledWith(1, LONG * RATE, RATE);
    expect(s.source.loop).toBe(true);
    expect(s.source.start).toHaveBeenCalledOnce();
    expect(s.gain.value).toBe(0);
    s.sound.dispose();
    expect(s.ctx.close).toHaveBeenCalledOnce();
  });

  it('sings to the generals from near the refrain, and again after a rest', () => {
    const s = setup('hall');
    s.sound.start();
    expect(s.play).toHaveBeenCalledWith(HYMN.file);
    s.hymn.dispatchEvent(new Event('loadedmetadata'));
    expect(s.hymn.currentTime).toBe(HYMN.from.hall);
    expect(s.filters).toHaveLength(0);
    s.hymn.dispatchEvent(new Event('ended'));
    expect(s.hymn.play).toHaveBeenCalledOnce();
    vi.advanceTimersByTime(HYMN.rest * 1000);
    expect(s.hymn.play).toHaveBeenCalledTimes(2);
  });

  it('is not sung again once you have left', () => {
    const s = setup('hall');
    s.sound.start();
    s.hymn.dispatchEvent(new Event('ended'));
    s.sound.dispose();
    vi.advanceTimersByTime(HYMN.rest * 2000);
    expect(s.hymn.play).toHaveBeenCalledOnce();
    expect(s.hymn.pause).toHaveBeenCalledOnce();
  });

  it('comes thin out of the radio in the factory, louder beside it', () => {
    const s = setup('works');
    s.sound.hear(0);
    s.sound.start();
    expect(s.filters.map((f) => f.type)).toEqual(['highpass', 'highpass', 'lowpass']);
    const far = s.loud();
    expect(far).toBeGreaterThan(0);
    s.sound.hear(1);
    expect(s.loud()).toBeGreaterThan(3 * far);
  });

  it('keeps quiet when you turned the sound off', () => {
    muted.on = true;
    const off = setup('hall');
    off.sound.start();
    expect(off.make).not.toHaveBeenCalled();
    muted.on = false;
    off.sound.start();
    muted.on = true;
    off.sound.hear(1);
    expect(off.loud()).toBe(0);
  });

  it('lets you walk on where a browser has no sound', () => {
    const sound = new RoomSound('pit', () => {
      throw new Error('no sound');
    });
    expect(() => {
      sound.start();
      sound.dispose();
    }).not.toThrow();
  });

  it('ships the hymn, light enough for a phone, with the notices of its voices and instruments', () => {
    const at = join(process.cwd(), 'public/sounds/insides');
    expect(statSync(join(at, 'hymn.mp3')).size).toBeLessThan(1_000_000);
    expect(existsSync(join(process.cwd(), 'public', HYMN.file))).toBe(true);
    expect(readFileSync(join(at, 'hymn-voices-licence.txt'), 'utf8')).toContain('Shmyrev');
    expect(readFileSync(join(at, 'hymn-instruments-licence.txt'), 'utf8')).toContain('Collins');
  });
});
