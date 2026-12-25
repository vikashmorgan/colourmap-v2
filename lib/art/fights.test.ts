import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { FIGHTS } from './fights';

const root = join(__dirname, '../..');

describe('the fights', () => {
  it('are space combat, the arena sword fights and the mound hunt', () => {
    expect(FIGHTS.map((f) => f.name)).toEqual(['Space Combat', 'Arena Sword Fights', 'Mound Hunt']);
  });

  it.each(FIGHTS)('$name has its own page and picture', (f) => {
    expect(existsSync(join(root, 'app', f.href, 'page.tsx'))).toBe(true);
    expect(existsSync(join(root, 'public', f.picture))).toBe(true);
  });
});
