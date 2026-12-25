import { describe, expect, it } from 'vitest';
import type { RideEvent } from './lizard-ride';
import { rideCue } from './lizard-sound';

const ear = { pos: [0, 0, 0] as [number, number, number], yaw: 0 };
const cue = (e: RideEvent) => rideCue(e, ear);

describe('what the ride sounds like', () => {
  it('thuds harder on a harder landing', () => {
    const soft = cue({ type: 'touch', pos: [0, 0, 0], hard: 0.3 });
    const hard = cue({ type: 'touch', pos: [0, 0, 0], hard: 1.4 });
    expect(hard?.gain).toBeGreaterThan(soft?.gain ?? 9);
  });

  it('has its own sound for a leap and for getting on and off', () => {
    expect(cue({ type: 'leap' })?.kind).toBe('sonic');
    expect(cue({ type: 'mount' })).toEqual(cue({ type: 'dismount' }));
  });

  it('hears a crab dig near by louder than far off, and leaves the rest to the crabs', () => {
    const near = cue({ type: 'dig', pos: [0, 0, 10], kind: 'scuttler' });
    const far = cue({ type: 'dig', pos: [0, 0, 90], kind: 'scuttler' });
    expect(near?.gain).toBeGreaterThan(far?.gain ?? 9);
    expect(cue({ type: 'clear', wave: 1 })?.kind).toBe('chime');
  });
});
