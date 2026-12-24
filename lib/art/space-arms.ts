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
export type WeaponId = 'lasers' | 'rays' | 'stasis';

/** The choice inside each school. */
export type ModId =
  | 'rapid'
  | 'twin'
  | 'spread'
  | 'echo'
  | 'lance'
  | 'nova'
  | 'freeze'
  | 'shock'
  | 'chain';

export const MODS: Record<WeaponId, { id: ModId; name: string }[]> = {
  lasers: [
    { id: 'rapid', name: 'Rapid' },
    { id: 'twin', name: 'Twin' },
    { id: 'spread', name: 'Spread' },
  ],
  rays: [
    { id: 'echo', name: 'Echo' },
    { id: 'lance', name: 'Lance' },
    { id: 'nova', name: 'Nova' },
  ],
  stasis: [
    { id: 'freeze', name: 'Freeze' },
    { id: 'shock', name: 'Shock' },
    { id: 'chain', name: 'Chain' },
  ],
};

export const DEFAULT_MODS: Record<WeaponId, ModId> = {
  lasers: 'rapid',
  rays: 'echo',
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
  | 'echo'
  | 'lance'
  | 'nova'
  | 'stasis'
  /** The pirates': a gunship's green ray, a Sputnik's red one, a Sputnik's electric bolt. */
  | 'green'
  | 'red'
  | 'shock';

/* ── Numbers ───────────────────────────────────────────────── */

/** Twin lasers: two heavier bolts, a little slower to fire. */
export const TWIN_DMG = 1.5;
export const TWIN_COOL = 0.24;
/* The rays (round 23, in place of the missiles he never liked the look of). Each goes to whatever
 * your lock holds, as far as the lock reaches; with no lock it goes straight ahead. */

/** How fast the light of a ray runs out, and how far. */
export const RAY_SPEED = 1800;
export const RAY_REACH = 950;
/** Echo: a liquid ray that keeps flowing while you hold Fire; it hurts this much each beat. */
export const ECHO_DMG = 4.5;
export const ECHO_COOL = 0.1;
/** Lance: one long strike of gold light that goes on through everything in its line. */
export const LANCE_DMG = 60;
export const LANCE_COOL = 1.4;
/** Nova: a ball of light that flies to your lock and bursts over a whole pack. */
export const NOVA_SHELL_SPEED = 240;
export const NOVA_SHELL_LIFE = 4;
export const NOVA_SHELL_TURN = 2.4;
export const NOVA_SHELL_DMG = 90;
export const NOVA_SHELL_BLAST = 60;
export const NOVA_SHELL_COOL = 2;
/** Stasis: a slow pulse that hits lightly and stops the target. */
export const STASIS_SPEED = 320;
export const STASIS_DMG = 6;
export const STASIS_COOL = 0.9;
export const STASIS_LIFE = 3;
/** A Freeze or Chain pulse curves to your lock this fast (radians a second). */
export const STASIS_TURN = 2.4;
export const FREEZE_TIME = 3;
export const SHOCK_TIME = 2;
/** A shocked craft burns this much hull a second. */
export const SHOCK_DPS = 8;
/** Chain: the shock jumps on to this many more pirates within this range. */
export const CHAIN_RANGE = 160;
export const CHAIN_HOPS = 2;

/** Shock (asked 2026-12-21: "an electricity ray that can echo rebound to multiple enemies and
 * stuns them"): an instant ray to the pirate nearest your nose, which then echoes on, one jump at a
 * time, to pirates near the last one, each jump a beat later and a little weaker. It reaches as far
 * as the lock does (900 m), so a pirate in your red diamond is always struck (2026-12-24: "it feels
 * like I'm shooting into the unknown"). */
export const SHOCK_RAY_REACH = 900;
/** With no pirate to strike, the ray only sputters this far off your nose. */
export const SHOCK_SPUTTER = 40;
export const SHOCK_RAY_CONE = (16 * Math.PI) / 180;
export const SHOCK_RAY_DMG = 14;
export const SHOCK_RAY_COOL = 1.1;
export const SHOCK_ECHOES = 4;
export const SHOCK_ECHO_RANGE = 220;
export const SHOCK_ECHO_DELAY = 0.14;
/** Each echo carries this share of the jump before it. */
export const SHOCK_ECHO_FADE = 0.8;

/** The Shockwave, your special attack (asked 2026-12-24: "when you shoot a few pirates, then you have
 * a special attack … you go in the middle of pirates and do like an explosion … it shocks all the
 * people around, or it destroys all the ships around … you have to get close to them"): this many
 * pirates down fills it; it destroys fighters this near you and shocks those out to the reach. */
export const WAVE_KILLS = 4;
export const WAVE_NEAR = 110;
export const WAVE_DMG = 200;
export const WAVE_REACH = 240;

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
