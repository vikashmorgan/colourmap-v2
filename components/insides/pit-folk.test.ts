import { describe, expect, it } from 'vitest';
import { CHESS, DESK } from '@/lib/art/communist-insides';
import { OPERATORS, PLAYERS, SCIENTISTS } from './crew';
import { COSMONAUTS, pitMen } from './pit-folk';

describe('who lives under the rocket', () => {
  const men = pitMen();
  const of = (list: object[]) => men.filter((m) => list.includes(m.choice) && !m.empty);

  it('has one radio operator seated at each desk below the radars', () => {
    const row = of(OPERATORS);
    expect(row).toHaveLength(DESK.a.length);
    for (const m of row) expect(m.pose?.seat).toBeGreaterThan(0);
  });

  it('has two old cosmonauts on either side of one chess board, facing each other', () => {
    const [a, b] = of(PLAYERS);
    expect((a.at[0] + b.at[0]) / 2).toBeCloseTo(CHESS.x);
    expect((a.at[2] + b.at[2]) / 2).toBeCloseTo(CHESS.z);
    expect(Math.abs((a.yaw ?? 0) - (b.yaw ?? 0))).toBeCloseTo(Math.PI);
  });

  it('has a scientist who points and one who writes, both with something in hand', () => {
    const two = of(SCIENTISTS);
    expect(two).toHaveLength(2);
    for (const m of two) expect(m.held).toBeDefined();
  });

  it('keeps one of the cosmonauts under his glass dome, and one suit that nobody came back for', () => {
    expect(of(COSMONAUTS).some((m) => (m.choice as { dome?: boolean }).dome)).toBe(true);
    expect(men.filter((m) => m.empty)).toHaveLength(1);
  });
});
