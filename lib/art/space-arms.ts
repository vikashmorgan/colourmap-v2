/**
 * Space mode arms and wrecks (docs/specs/drive-space.md, "Round 8"): the three gun schools and the
 * choice inside each, the stasis effects (freeze, shock, chain), the pirates' electric bolts, the
 * sound barrier and the lines that show when you are wrecked. Plain numbers only; lib/art/space.ts
 * applies them.
 *
 * Asked 2026-12-21: "3 different types of lasers … different types of attacks for each, and you
 * can choose … the pirates have green rays or red rays, the rebels that orange yellow glow … they
 * freeze, they electrify the enemy ship … they stop moving or they just move on a straight line".
 */

/** Your three gun schools. */
export type WeaponId = 'lasers' | 'missiles' | 'stasis';

/** The choice inside each school. */
export type ModId =
  | 'rapid'
  | 'twin'
  | 'spread'
  | 'seeker'
  | 'cluster'
  | 'heavy'
  | 'freeze'
  | 'shock'
  | 'chain';

export const MODS: Record<WeaponId, { id: ModId; name: string }[]> = {
  lasers: [
    { id: 'rapid', name: 'Rapid' },
    { id: 'twin', name: 'Twin' },
    { id: 'spread', name: 'Spread' },
  ],
  missiles: [
    { id: 'seeker', name: 'Seeker' },
    { id: 'cluster', name: 'Cluster' },
    { id: 'heavy', name: 'Heavy' },
  ],
  stasis: [
    { id: 'freeze', name: 'Freeze' },
    { id: 'shock', name: 'Shock' },
    { id: 'chain', name: 'Chain' },
  ],
};

export const DEFAULT_MODS: Record<WeaponId, ModId> = {
  lasers: 'rapid',
  missiles: 'seeker',
  stasis: 'freeze',
};

/** The choice after this one in a school (wraps round). */
export function nextModOf(w: WeaponId, now: ModId): ModId {
  const list = MODS[w];
  const i = list.findIndex((m) => m.id === now);
  return list[(i + 1) % list.length].id;
}

export const modName = (id: ModId) =>
  Object.values(MODS)
    .flat()
    .find((m) => m.id === id)?.name ?? id;

/** Whether a stored set of choices is valid (each school's choice belongs to it). */
export function validMods(x: unknown): x is Record<WeaponId, ModId> {
  if (!x || typeof x !== 'object') return false;
  const o = x as Record<string, unknown>;
  return (Object.keys(MODS) as WeaponId[]).every((w) => MODS[w].some((m) => m.id === o[w]));
}

/** What a bolt looks like in flight (the view picks its colour by it). */
export type BoltLook =
  | 'lasers'
  | 'twin'
  | 'spread'
  | 'missiles'
  | 'heavy'
  | 'stasis'
  /** The pirates': a gunship's green ray, a Sputnik's red one, a Sputnik's electric bolt. */
  | 'green'
  | 'red'
  | 'shock';

/* ── Numbers ───────────────────────────────────────────────── */

/** Twin lasers: two heavier bolts, a little slower to fire. */
export const TWIN_DMG = 1.5;
export const TWIN_COOL = 0.24;
/** Cluster: three smaller seekers fanned out. */
export const CLUSTER_COUNT = 3;
export const CLUSTER_DMG = 20;
export const CLUSTER_FAN = 0.18;
/** Heavy: one slow torpedo that bursts over an area. */
export const HEAVY_SPEED = 140;
export const HEAVY_DMG = 90;
export const HEAVY_BLAST = 30;
export const HEAVY_COOL = 2;
/** Stasis: a slow pulse that hits lightly and stops the target. */
export const STASIS_SPEED = 320;
export const STASIS_DMG = 6;
export const STASIS_COOL = 0.9;
export const STASIS_LIFE = 2.2;
export const FREEZE_TIME = 3;
export const SHOCK_TIME = 2;
/** A shocked craft burns this much hull a second. */
export const SHOCK_DPS = 8;
/** Chain: the shock jumps on to this many more pirates within this range. */
export const CHAIN_RANGE = 160;
export const CHAIN_HOPS = 2;

/** Shock (asked 2026-12-21: "an electricity ray that can echo rebound to multiple enemies and
 * stuns them"): an instant ray to the pirate nearest your nose, which then echoes on, one jump at a
 * time, to pirates near the last one, each jump a beat later and a little weaker. */
export const SHOCK_RAY_REACH = 420;
export const SHOCK_RAY_CONE = (16 * Math.PI) / 180;
export const SHOCK_RAY_DMG = 14;
export const SHOCK_RAY_COOL = 1.1;
export const SHOCK_ECHOES = 4;
export const SHOCK_ECHO_RANGE = 220;
export const SHOCK_ECHO_DELAY = 0.14;
/** Each echo carries this share of the jump before it. */
export const SHOCK_ECHO_FADE = 0.8;

/** Your shield (asked 2026-12-21: "an additional layer of shield that stops enemy to fire. And has
 * its own health bar"): pirate fire drains it before your hull; it fills again once you are left
 * alone a while. Rocks, mines and scrapes go straight to the hull. */
export const SHIELD_MAX = 90;
export const SHIELD_WAIT = 4;
export const SHIELD_REGEN = 12;

/** One Sputnik shot in this many is an electric bolt; a hit jams your guns this long. */
export const SHOCK_EVERY = 3;
export const JAM_TIME = 0.9;

/** The sound barrier: crossing this share of top boost speed, once a boost. Re-armed under the
 * second share of cruise. */
export const SONIC_AT = 0.95;
export const SONIC_REARM = 1.1;

/** A downed fighter spins this long, trailing fire, before it explodes. */
export const WRECK_TIME = 1.6;
/** How fast a wreck spins (2.5 turns over its fall). */
export const WRECK_SPIN = (2.5 * 2 * Math.PI) / WRECK_TIME;
/** A wreck's speed fades to this share as it falls. */
export const WRECK_SLOW = 0.55;

/** What shows when you are down (asked: "it says you f***ed up. You got wrecked. Different
 * sentences for that"). */
export const WRECK_LINES = [
  'WRECKED',
  'TORN APART',
  'SCRAP METAL',
  'SPUN OUT',
  'THAT ONE HURT',
  'GROUNDED FOR GOOD',
];

/** The line for your n-th time down (a different one each time, in turn). */
export const wreckLine = (n: number) =>
  WRECK_LINES[((Math.floor(n) % WRECK_LINES.length) + WRECK_LINES.length) % WRECK_LINES.length];
