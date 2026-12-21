/**
 * The supernova of the space battle (docs/specs/drive-space.md, "The supernova").
 *
 * Asked 2026-12-19: "a supernova that can be in the battlefield, and like everyone gravitates to
 * like conquer the supernova … maybe the gravity and the rules will be different when you're
 * around the supernova area. And the commander says, be careful, this is a dangerous area, you can
 * only be there for so long", "like that fire Saturn thing … a small supernova fire thing, ring".
 *
 * A burning core in a ring of fire, up above the field. Inside its zone it pulls you toward it and
 * heat builds; stay too long and it burns your hull, touch the core and it burns fast. Hold the zone
 * long enough and it is yours: its fire overcharges your guns for a while. Pirates are drawn to it
 * too. Pure rules: no three.js.
 */

import {
  add,
  type Battle,
  type BattleEvent,
  type CrewId,
  dist,
  norm,
  playerOf,
  scale,
  sub,
  type Vec3,
  WORLD,
} from './space';

export const NOVA_AT: Vec3 = [-900 * WORLD, 520 * WORLD, 700 * WORLD];
/** The zone round it, its burning core and its ring of fire. */
export const NOVA_ZONE = 280;
export const NOVA_CORE = 38;
export const NOVA_RING = 120;
/** How hard it pulls you at the zone's edge, and near the core (metres a second). */
export const NOVA_PULL = 14;
export const NOVA_PULL_CORE = 55;
/** Heat: seconds in the zone before it burns you, how fast it cools outside, the burn. */
export const NOVA_HEAT = 12;
export const NOVA_COOL = 2;
export const NOVA_BURN = 12;
export const NOVA_CORE_BURN = 45;
/** Seconds inside the zone (in total) to claim it, and how long its overcharge lasts. */
export const NOVA_HOLD = 6;
export const NOVA_POWER = 25;
/** Heat at this share: the Commander tells you to get out. */
export const NOVA_HOT = 0.7;
/** Pirates idle within this range drift toward it. */
export const NOVA_DRAW = 900;

export interface Nova {
  /** Your heat, seconds held toward a claim, whether you are in the zone now. */
  heat: number;
  held: number;
  inside: boolean;
  /** Seconds before each warning can be said again. */
  quiet: Record<'enter' | 'hot', number>;
}

export const newNova = (): Nova => ({
  heat: 0,
  held: 0,
  inside: false,
  quiet: { enter: 0, hot: 0 },
});

const say = (b: Battle, who: CrewId, text: string) =>
  b.events.push({ type: 'radio', who, text } satisfies BattleEvent);

/** The pull toward the core at a point (metres a second), zero outside the zone. */
export function novaPull(p: Vec3): Vec3 {
  const d = dist(p, NOVA_AT);
  if (d > NOVA_ZONE || d < 1) return [0, 0, 0];
  const k = 1 - d / NOVA_ZONE;
  return scale(norm(sub(NOVA_AT, p)), NOVA_PULL + (NOVA_PULL_CORE - NOVA_PULL) * k * k);
}

/** One step of the supernova, after the battle's own step. */
export function stepNova(b: Battle, nova: Nova, dt: number) {
  nova.quiet.enter = Math.max(0, nova.quiet.enter - dt);
  nova.quiet.hot = Math.max(0, nova.quiet.hot - dt);
  const you = playerOf(b);
  if (b.phase !== 'fight' || !you.alive) {
    nova.inside = false;
    return;
  }
  // Pirates with nothing better to do are drawn to it ("everyone gravitates").
  for (const c of b.crafts) {
    if (!c.alive || c.player || c.side !== 'raider' || c.target !== null) continue;
    if (dist(c.pos, NOVA_AT) < NOVA_DRAW)
      c.pos = add(c.pos, scale(norm(sub(NOVA_AT, c.pos)), NOVA_PULL * 0.4 * dt));
  }
  const d = dist(you.pos, NOVA_AT);
  const inside = d < NOVA_ZONE;
  if (inside && !nova.inside && nova.quiet.enter === 0) {
    say(
      b,
      'commander',
      'Careful, pilot: that is the supernova. Its pull is strong and the heat builds fast. Do not stay long.',
    );
    nova.quiet.enter = 30;
  }
  nova.inside = inside;
  if (!inside) {
    nova.heat = Math.max(0, nova.heat - NOVA_COOL * dt);
    return;
  }
  you.pos = add(you.pos, scale(novaPull(you.pos), dt));
  nova.heat = Math.min(NOVA_HEAT, nova.heat + dt);
  if (nova.heat >= NOVA_HEAT) you.hp -= NOVA_BURN * dt;
  if (d < NOVA_CORE) you.hp -= NOVA_CORE_BURN * dt;
  if (you.hp <= 0) {
    you.hp = 0;
    you.alive = false;
    b.phase = 'down';
    b.events.push({ type: 'boom', pos: [...you.pos], big: false, kind: you.kind });
    return;
  }
  if (nova.heat / NOVA_HEAT > NOVA_HOT && nova.quiet.hot === 0) {
    say(b, 'commander', 'Heat critical! Get out of the supernova now!');
    nova.quiet.hot = 15;
  }
  if (b.overcharge > 0) return;
  nova.held += dt;
  if (nova.held >= NOVA_HOLD) {
    nova.held = 0;
    b.overcharge = NOVA_POWER;
    b.events.push({ type: 'nova' });
    say(b, 'base', 'The supernova is ours! Its fire is in your guns now. Make it count.');
  }
}
