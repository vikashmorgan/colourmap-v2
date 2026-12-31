import { execFileSync } from 'node:child_process';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FakeAudioContext } from './fake-audio-context';
import { loadMuted, onMuted, saveMuted, speaker, toggleMuted } from './sound-switch';

const open = () => {
  const fake = new FakeAudioContext();
  return { fake, out: speaker(fake as unknown as AudioContext) };
};

afterEach(() => {
  vi.restoreAllMocks();
  saveMuted(false);
  localStorage.clear();
});

describe('the sound switch of the games', () => {
  it('is on until you turn it off, and is kept on this device', () => {
    expect(loadMuted()).toBe(false);
    toggleMuted();
    expect(loadMuted()).toBe(true);
    expect(localStorage.getItem('space.sound')).toBe('off');
    toggleMuted();
    expect(loadMuted()).toBe(false);
  });

  it('silences everything that plays, at once, and brings it all back', () => {
    const [a, b] = [open(), open()];
    expect([a.out.gain.value, b.out.gain.value]).toEqual([1, 1]);
    saveMuted(true);
    expect([a.out.gain.value, b.out.gain.value]).toEqual([0, 0]);
    saveMuted(false);
    expect([a.out.gain.value, b.out.gain.value]).toEqual([1, 1]);
  });

  it('is one way out for each game, silent from the start while the sound is off', () => {
    saveMuted(true);
    const { fake, out } = open();
    expect(out.gain.value).toBe(0);
    expect(speaker(fake as unknown as AudioContext)).toBe(out);
    expect((out as unknown as { outs: unknown[] }).outs).toEqual([fake.destination]);
  });

  it('lets go of a game that has closed', () => {
    const { fake, out } = open();
    void fake.close();
    saveMuted(true);
    expect(out.gain.value).toBe(1);
  });

  it('tells who listens, until they stop', () => {
    const tell = vi.fn();
    const stop = onMuted(tell);
    toggleMuted();
    stop();
    toggleMuted();
    expect(tell).toHaveBeenCalledOnce();
  });

  it('still works for the visit where the store is blocked', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const { out } = open();
    saveMuted(true);
    expect(loadMuted()).toBe(true);
    expect(out.gain.value).toBe(0);
  });

  it('has no game that goes round it', () => {
    const GAMES =
      'components/arena components/biker-bar components/blade components/combat components/cover components/drive components/insides components/jazz components/lake components/restaurant components/ride components/space components/story components/town components/tower';
    let found = '';
    try {
      found = execFileSync(
        'git',
        ['grep', '-nE', '\\.destination\\b', '--', ...GAMES.split(' '), ':!*.test.ts*'],
        { encoding: 'utf8' },
      );
    } catch {
      // git grep ends with 1 when it finds nothing.
    }
    expect(found).toBe('');
  });
});
