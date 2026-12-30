import { describe, expect, it } from 'vitest';
import { COLONELS, GENERAL, SCIENTISTS, SOLDIERS } from './crew';
import { hallMen, SERVICE } from './hall-folk';

describe('who stands in the hall of the generals', () => {
  const men = hallMen();

  it('has one general, and he sits', () => {
    const generals = men.filter((m) => m.choice === GENERAL);
    expect(generals).toHaveLength(1);
    expect(generals[0].pose?.seat).toBeTypeOf('number');
  });

  it('has short rows: three soldiers on each side of the carpet', () => {
    const rows = men.filter((m) => SOLDIERS.includes(m.choice));
    expect(rows.filter((m) => m.at[0] < 0).length).toBe(3);
    expect(rows.filter((m) => m.at[0] > 0).length).toBe(3);
  });

  it('has colonels with medals, and those who know', () => {
    expect(men.filter((m) => COLONELS.includes(m.choice))).toHaveLength(3);
    expect(men.filter((m) => SCIENTISTS.includes(m.choice))).toHaveLength(2);
  });

  it('has two of the secret service, who stand in nobody’s place', () => {
    expect(SERVICE.map((s) => s.who).sort()).toEqual(['leather', 'ushanka']);
    for (const s of SERVICE)
      for (const m of men)
        expect(Math.hypot(s.at[0] - m.at[0], s.at[2] - m.at[2])).toBeGreaterThan(0.7);
  });
});
