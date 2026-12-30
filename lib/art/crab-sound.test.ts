import { describe, expect, it } from 'vitest';
import { crabCue } from './crab-sound';

const ear = { pos: [0, 0, 60] as [number, number, number], yaw: 0 };

describe('the sound of an invasion', () => {
  it('gives each gun its own voice', () => {
    const shot = { type: 'shot', from: [0, 2, 60], to: [0, 1, 90] } as const;
    expect(crabCue({ ...shot, from: [0, 2, 60], to: [0, 1, 90], gun: 'ray' }, ear)?.kind).toBe(
      'laser',
    );
    expect(crabCue({ ...shot, from: [0, 2, 60], to: [0, 1, 90], gun: 'machine' }, ear)?.kind).toBe(
      'laserAlly',
    );
  });

  it('gives the big ray a deeper voice, and a thump where it lands', () => {
    const plain = crabCue({ type: 'hit', pos: [0, 1, 70], gun: 'ray', id: 1 }, ear);
    const big = crabCue({ type: 'hit', pos: [0, 1, 70], gun: 'ray', id: 1, big: true }, ear);
    expect(big?.kind).toBe('boom');
    expect(big?.pitch).toBeLessThan(plain?.pitch ?? 0);
    const shot = crabCue(
      { type: 'shot', from: [0, 2, 60], to: [0, 1, 90], gun: 'ray', big: true },
      ear,
    );
    expect(shot?.kind).toBe('cannon');
  });

  it('bursts a brute deeper and louder, and a far one quieter', () => {
    const small = crabCue({ type: 'pop', pos: [0, 1, 70], kind: 'scuttler', id: 1 }, ear);
    const big = crabCue({ type: 'pop', pos: [0, 1, 70], kind: 'brute', id: 1 }, ear);
    const far = crabCue({ type: 'pop', pos: [0, 1, 150], kind: 'brute', id: 1 }, ear);
    expect(big?.pitch).toBeLessThan(small?.pitch ?? 0);
    expect(big?.gain).toBeGreaterThan(small?.gain ?? 1);
    expect(far?.gain).toBeLessThan(big?.gain ?? 0);
  });

  it('comes from the side it happens on', () => {
    const left = crabCue({ type: 'land', pos: [20, 0, 60], kind: 'scuttler' }, ear);
    expect(left?.pan).toBeLessThan(0);
    expect(crabCue({ type: 'hit', pos: [-20, 0, 60], gun: 'ray', id: 1 }, ear)?.pan).toBe(1);
  });

  it('sounds the wave, the snap and the all clear, and leaves a miss silent', () => {
    expect(crabCue({ type: 'wave', wave: 1, count: 3 }, ear)?.kind).toBe('jam');
    expect(crabCue({ type: 'nip', kind: 'brute' }, ear)?.kind).toBe('hitYou');
    expect(crabCue({ type: 'clear', wave: 1 }, ear)?.kind).toBe('chime');
    expect(crabCue({ type: 'wall', pos: [0, 0, 70], gun: 'ray' }, ear)).toBeNull();
  });
});
