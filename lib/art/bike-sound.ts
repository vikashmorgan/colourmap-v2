/** What the hover bike sounds like (docs/specs/drive-bike.md): its engine, and what happens to it. */

import type { Bike, BikeEvent } from './bike-ride';
import type { Cue, EngineTone } from './space-sound';

export function bikeCue(e: BikeEvent): Cue {
  const own = (kind: Cue['kind'], gain: number, pitch: number): Cue => ({
    kind,
    gain,
    pan: 0,
    pitch,
  });
  switch (e.type) {
    case 'boost':
      return own('sonic', 0.6, 1.15);
    case 'leap':
      return own('sonic', 0.2, 1.9);
    case 'trick':
      return own('sonic', 0.16, 2.3);
    case 'landing':
      return e.clean ? own('sonic', 0.35, 1.5) : own('bump', 0.5, 0.7);
    case 'touch':
      return own('bump', Math.min(1, 0.12 + 0.35 * e.hard), 1.2);
    case 'bump':
      return own('bump', Math.min(1, 0.3 + 0.5 * e.hard), 0.9);
  }
}

/** A deep purr standing, a howl at speed, fire under the boost. */
export function bikeTone(b: Pick<Bike, 'speed' | 'boost' | 'feel'>, gas: number): EngineTone {
  const u = Math.min(1, Math.abs(b.speed) / b.feel.boost.speed);
  return {
    freq: (46 + 52 * u + 6 * Math.max(0, gas)) * b.feel.voice,
    gain: 0.09 + 0.12 * Math.min(1, Math.abs(b.speed) / b.feel.cruise),
    rumble: b.boost > 0 ? 0.5 : 0.04 + 0.12 * u,
  };
}
