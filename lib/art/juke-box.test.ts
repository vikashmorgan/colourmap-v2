import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { labelOf, nextRecord, RECORDS } from './juke-box';

describe('the records', () => {
  it('are there, and go round in whole beats', () => {
    for (const r of RECORDS) {
      expect(existsSync(join(process.cwd(), 'public', r.file))).toBe(true);
      expect((r.loop / r.beat) % 1).toBeCloseTo(0);
    }
  });

  it('fall one after the other, and the first comes again', () => {
    let nr = 0;
    const heard = RECORDS.map(() => {
      nr = nextRecord(nr);
      return nr;
    });
    expect(new Set(heard).size).toBe(RECORDS.length);
    expect(nr).toBe(0);
  });

  it('have a name each, but for one', () => {
    expect(RECORDS.filter((r) => !r.name)).toHaveLength(1);
    expect(labelOf(0)).toBe(RECORDS[0].name);
    expect(labelOf(2)).toBe('A record with no name');
  });
});
