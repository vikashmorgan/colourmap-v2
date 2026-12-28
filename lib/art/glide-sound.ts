/** What flying low over Mars sounds like (docs/specs/drive-free-roam.md). */

import type { GlideEvent, Glider } from './glide';
import type { Cue, EngineTone } from './space-sound';

export const glideCue = (e: GlideEvent): Cue =>
  e.type === 'dash'
    ? { kind: 'sonic', gain: 0.5, pan: 0, pitch: 0.9 }
    : { kind: 'bump', gain: Math.min(1, 0.3 + 0.5 * e.hard), pan: 0, pitch: 0.8 };

/** Your ship's engine: a low hum standing, higher with its speed, fire in a dash. */
export function glideTone(g: Pick<Glider, 'speed' | 'dash' | 'feel'>): EngineTone {
  const u = Math.min(1, Math.abs(g.speed) / g.feel.dash);
  return { freq: 58 + 70 * u, gain: 0.07 + 0.12 * u, rumble: g.dash > 0 ? 0.5 : 0.05 + 0.15 * u };
}
