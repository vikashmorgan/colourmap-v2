import { describe, expect, it } from 'vitest';

import { makeFighter } from './melee';
import {
  applyUpgrade,
  BURN_DPS,
  MAX_STACK,
  offerUpgrades,
  stacks,
  UPGRADES,
  type UpgradeId,
  upgradeById,
} from './upgrades';

const rusty = () =>
  makeFighter({
    id: 'you',
    team: 'player',
    weapon: 'sword',
    hp: 160,
    speed: 5,
    radius: 0.5,
    x: 0,
    z: 0,
  });

describe('upgrades', () => {
  it('offers three different ones', () => {
    const o = offerUpgrades([]);
    expect(o).toHaveLength(3);
    expect(new Set(o).size).toBe(3);
  });

  it('never offers one already taken three times', () => {
    const have: UpgradeId[] = Array(MAX_STACK).fill('edge');
    for (let i = 0; i < 30; i++) expect(offerUpgrades(have)).not.toContain('edge');
  });

  it('offers fewer once most are maxed, and none once all are', () => {
    const all = UPGRADES.flatMap((u) => Array(MAX_STACK).fill(u.id)) as UpgradeId[];
    expect(offerUpgrades(all)).toEqual([]);
    const allButOne = all.filter((id) => id !== 'fire');
    expect(offerUpgrades(allButOne)).toEqual(['fire']);
  });

  it('counts stacks and finds names', () => {
    expect(stacks(['edge', 'edge', 'fire'])).toEqual({ edge: 2, fire: 1 });
    expect(upgradeById('nimble').name).toBe('Fleet wheel');
  });

  it('makes Rusty hit harder, burn, mend, last longer and move faster', () => {
    const f = rusty();
    const before = { ...f };
    for (const id of ['edge', 'combo', 'mend', 'fire', 'nimble'] as UpgradeId[])
      applyUpgrade(f, id);
    expect(f.power).toBeCloseTo(before.power + 0.15);
    expect(f.comboBoost).toBeCloseTo(before.comboBoost + 0.25);
    expect(f.regen).toBeCloseTo(before.regen + 2);
    expect(f.burn).toBe(before.burn + BURN_DPS);
    expect(f.speed).toBeCloseTo(before.speed * 1.1);
    expect(f.nimble).toBeCloseTo(before.nimble * 0.75);
    f.hp = f.maxHp - 10;
    applyUpgrade(f, 'plating');
    expect(f.maxHp).toBe(before.maxHp + 30);
    expect(f.hp).toBe(before.maxHp - 10 + 30);
  });
});
