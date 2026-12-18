/**
 * Upgrades between waves (docs/specs/drive-arena.md): after each cleared wave you pick one of three,
 * each up to three times, and they last the whole run.
 */

import type { Fighter } from './melee';

export type UpgradeId = 'edge' | 'combo' | 'mend' | 'plating' | 'fire' | 'nimble';

export interface Upgrade {
  id: UpgradeId;
  name: string;
  /** What it does, in a few words, for the card. */
  text: string;
}

export const UPGRADES: Upgrade[] = [
  { id: 'edge', name: 'Sharper edge', text: 'Your hits do 15% more' },
  { id: 'combo', name: 'Combo flow', text: 'Cuts 3 to 5 of a combo do 25% more' },
  { id: 'mend', name: 'Quick mend', text: '+2 health a second' },
  { id: 'plating', name: 'Thick plating', text: '+30 full health' },
  { id: 'fire', name: 'Fire edge', text: 'Hits set them on fire' },
  { id: 'nimble', name: 'Fleet wheel', text: 'Move 10% faster, dodge sooner' },
];

export const MAX_STACK = 3;
/** Fire edge: burn damage a second for each time taken. */
export const BURN_DPS = 4;

export const upgradeById = (id: UpgradeId) => UPGRADES.find((u) => u.id === id) ?? UPGRADES[0];

/** How many times each upgrade has been taken. */
export function stacks(have: readonly UpgradeId[]): Partial<Record<UpgradeId, number>> {
  const out: Partial<Record<UpgradeId, number>> = {};
  for (const id of have) out[id] = (out[id] ?? 0) + 1;
  return out;
}

/** Three different upgrades to choose from (fewer if most are maxed), none already maxed. */
export function offerUpgrades(
  have: readonly UpgradeId[],
  rnd: () => number = Math.random,
): UpgradeId[] {
  const n = stacks(have);
  const pool = UPGRADES.map((u) => u.id).filter((id) => (n[id] ?? 0) < MAX_STACK);
  const out: UpgradeId[] = [];
  while (out.length < 3 && pool.length)
    out.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
  return out;
}

/** Puts an upgrade on a fighter. */
export function applyUpgrade(f: Fighter, id: UpgradeId) {
  if (id === 'edge') f.power += 0.15;
  else if (id === 'combo') f.comboBoost += 0.25;
  else if (id === 'mend') f.regen += 2;
  else if (id === 'plating') {
    f.maxHp += 30;
    f.hp = Math.min(f.maxHp, f.hp + 30);
  } else if (id === 'fire') f.burn += BURN_DPS;
  else if (id === 'nimble') {
    f.speed *= 1.1;
    f.nimble *= 0.75;
  }
}
