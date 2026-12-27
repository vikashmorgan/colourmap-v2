import { describe, expect, it } from 'vitest';
import { fighter } from '@/lib/art/blade-duel';
import { SIZE, TOWER_FIGHT, towerFloor } from '@/lib/art/tower-fight';
import { towerBeast } from './beast';

describe('a robot of the tower in the fight', () => {
  it('stands on its own ground, however high yours is', () => {
    const p = TOWER_FIGHT.start(1);
    const b = towerBeast('climber', null, () => towerFloor(p) - 2);
    b.update(0, fighter(1, 'climber', p, 0.5), 0.016);
    expect(b.group.position.y).toBeCloseTo(2 / SIZE);
    expect(b.group.rotation.y).toBe(0.5);
    b.dispose();
  });

  it('flares where it is hurt and lives again as the next one', () => {
    const b = towerBeast('lookout', null, () => 0);
    b.update(0, { ...fighter(1, 'lookout', [0, 0], 0), hurt: 1 }, 0.016);
    expect(b.heart.value).toBeGreaterThan(3);
    b.heart.value = 0;
    b.update(0, fighter(2, 'lookout', [0, 0], 0), 0.016);
    expect(b.heart.value).toBe(1);
  });

  it('knows no others', () => {
    expect(() => towerBeast('mason', null, () => 0)).toThrow();
  });
});
