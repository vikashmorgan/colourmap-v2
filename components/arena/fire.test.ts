import { describe, expect, it } from 'vitest';

import { Fire } from './fire';

describe('Fire', () => {
  it('lets flames go, and they burn out', () => {
    const f = new Fire(200, 50);
    expect(f.live).toBe(0);
    f.emit(0, 1, 0, 30, { size: 0.4, spread: 0.2, rise: 1, life: 0.5 });
    expect(f.live).toBe(30);
    f.update(0.1);
    expect(f.live).toBe(30);
    for (let i = 0; i < 20; i++) f.update(0.1);
    expect(f.live).toBe(0);
    f.dispose();
  });

  it('streams at a steady rate, carrying the fractions between frames', () => {
    const f = new Fire(500, 50);
    for (let i = 0; i < 30; i++)
      f.stream('a', 0, 0, 0, 60, 1 / 60, { size: 0.3, spread: 0, rise: 1, life: 5 });
    expect(f.live).toBeGreaterThanOrEqual(29);
    expect(f.live).toBeLessThanOrEqual(31);
    f.dispose();
  });

  it('reuses the oldest flames when full', () => {
    const f = new Fire(10, 5);
    f.emit(0, 0, 0, 25, { size: 0.3, spread: 0, rise: 1, life: 5 });
    expect(f.live).toBe(10);
    f.dispose();
  });

  it('makes flames rise as they burn', () => {
    const f = new Fire(1, 1);
    f.emit(0, 1, 0, 1, { size: 0.3, spread: 0, rise: 1, life: 5 });
    const pos = (
      f.group.children[1] as unknown as {
        geometry: { attributes: { position: { getY(i: number): number } } };
      }
    ).geometry.attributes.position;
    const y0 = pos.getY(0);
    for (let i = 0; i < 10; i++) f.update(0.05);
    expect(pos.getY(0)).toBeGreaterThan(y0 + 0.3);
    f.setView(800, 42);
    f.dispose();
  });
});
