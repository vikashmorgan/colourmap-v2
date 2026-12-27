/**
 * Fire that feels the fight: bowls of it round an arena's ring. A flame leans with the air a fighter
 * drags past it and flares at a blow, the harder the nearer. Asked 2026-12-26: "fire is always cool and
 * always useful … from like the arenas, the feeling of fire as you move". Metres and seconds. Pure.
 */

type V2 = [number, number];

export interface Flame {
  at: V2;
  /** How far its tip is blown over (m), and how fast that changes. */
  lean: V2;
  push: V2;
  /** 0 at rest to 1: how high it flares. */
  flare: number;
}
export interface Mover {
  at: V2;
  /** Which way and how fast (m/s). */
  vel: V2;
  /** How far off the ground, and how tall (m): 0 when it throws no shadow. */
  up?: number;
  tall?: number;
}

/** How far off a fighter's wind and a blow are still felt; the furthest a tip leans. */
export const FIRE = { wind: 5, blow: 11, most: 1.1, spring: 26, drag: 5, dies: 1.6 };

export const flame = (at: V2): Flame => ({ at, lean: [0, 0], push: [0, 0], flare: 0 });

const near = (a: V2, b: V2, reach: number) => {
  const q = Math.hypot(a[0] - b[0], a[1] - b[1]) / reach;
  return q >= 1 ? 0 : (1 - q * q) ** 2;
};

/** One step of one flame: who moves near it, and the blows that just fell (`power` 0 to 1). */
export function stepFlame(
  f: Flame,
  movers: Mover[],
  blows: { at: V2; power: number }[],
  dt: number,
) {
  const wind: V2 = [0, 0];
  let fed = 0;
  for (const { at, vel } of movers) {
    const k = near(f.at, at, FIRE.wind);
    wind[0] += vel[0] * k;
    wind[1] += vel[1] * k;
    fed = Math.max(fed, k * Math.min(1, Math.hypot(...vel) / 9));
  }
  for (const { at, power } of blows) {
    const k = near(f.at, at, FIRE.blow) * power;
    const d = Math.hypot(f.at[0] - at[0], f.at[1] - at[1]) || 1;
    for (const i of [0, 1]) f.push[i] += ((f.at[i] - at[i]) / d) * k * 6;
    fed = Math.max(fed, k);
  }
  // Small even steps, so a slow phone's long frames cannot shake it loose.
  const n = Math.max(1, Math.ceil(dt / 0.02));
  for (let s = 0; s < n; s++)
    for (const i of [0, 1]) {
      f.push[i] += (wind[i] * 7 - f.lean[i] * FIRE.spring - f.push[i] * FIRE.drag) * (dt / n);
      f.lean[i] += f.push[i] * (dt / n);
    }
  const far = Math.hypot(...f.lean);
  if (far > FIRE.most) for (const i of [0, 1]) f.lean[i] *= FIRE.most / far;
  f.flare = Math.max(f.flare * Math.exp(-dt * FIRE.dies), Math.min(1, fed));
}
