import { describe, expect, it } from 'vitest';
import { dist, newBattle, playerOf } from './space';
import {
  NOVA_AT,
  NOVA_CORE,
  NOVA_HEAT,
  NOVA_HOLD,
  NOVA_POWER,
  NOVA_ZONE,
  newNova,
  novaPull,
  stepNova,
} from './space-supernova';

const quiet = () => {
  const b = newBattle();
  for (const c of b.crafts) if (!c.player) c.pos = [9000 + c.id * 50, 0, 9000];
  return b;
};
const radio = (b: ReturnType<typeof newBattle>) =>
  b.events.filter((e) => e.type === 'radio') as { who: string; text: string }[];

describe('the supernova', () => {
  it('pulls toward its core inside the zone, harder near it, and not at all outside', () => {
    expect(novaPull([NOVA_AT[0] + NOVA_ZONE + 10, NOVA_AT[1], NOVA_AT[2]])).toEqual([0, 0, 0]);
    const far = novaPull([NOVA_AT[0] + NOVA_ZONE - 10, NOVA_AT[1], NOVA_AT[2]]);
    const near = novaPull([NOVA_AT[0] + NOVA_CORE * 2, NOVA_AT[1], NOVA_AT[2]]);
    expect(far[0]).toBeLessThan(0);
    expect(Math.abs(near[0])).toBeGreaterThan(Math.abs(far[0]));
  });

  it('warns you as you fly in, pulls you and builds heat', () => {
    const b = quiet();
    const n = newNova();
    playerOf(b).pos = [NOVA_AT[0] + NOVA_ZONE - 20, NOVA_AT[1], NOVA_AT[2]];
    const before = dist(playerOf(b).pos, NOVA_AT);
    stepNova(b, n, 0.5);
    expect(radio(b)[0].text).toMatch(/supernova/);
    expect(dist(playerOf(b).pos, NOVA_AT)).toBeLessThan(before);
    expect(n.heat).toBeGreaterThan(0);
  });

  it('overcharges your guns once you hold it long enough', () => {
    const b = quiet();
    const n = newNova();
    playerOf(b).hp = 1e6;
    for (let t = 0; t <= NOVA_HOLD + 0.1; t += 0.1) {
      playerOf(b).pos = [NOVA_AT[0] + NOVA_ZONE - 20, NOVA_AT[1], NOVA_AT[2]];
      stepNova(b, n, 0.1);
    }
    expect(b.overcharge).toBe(NOVA_POWER);
    expect(b.events.some((e) => e.type === 'nova')).toBe(true);
  });

  it('burns you at full heat and calls heat critical; the core kills', () => {
    const b = quiet();
    const n = newNova();
    n.heat = NOVA_HEAT;
    playerOf(b).pos = [NOVA_AT[0] + 100, NOVA_AT[1], NOVA_AT[2]];
    const hp = playerOf(b).hp;
    stepNova(b, n, 0.1);
    expect(playerOf(b).hp).toBeLessThan(hp);
    expect(radio(b).some((r) => /Heat critical/.test(r.text))).toBe(true);
    playerOf(b).pos = [...NOVA_AT];
    for (let i = 0; i < 100 && b.phase === 'fight'; i++) stepNova(b, n, 0.1);
    expect(b.phase).toBe('down');
  });

  it('cools you off outside', () => {
    const b = quiet();
    const n = newNova();
    n.heat = 5;
    playerOf(b).pos = [0, 0, 0];
    stepNova(b, n, 1);
    expect(n.heat).toBeLessThan(5);
    expect(n.inside).toBe(false);
  });
});
