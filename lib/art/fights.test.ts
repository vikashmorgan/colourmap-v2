import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { FIGHTS } from './fights';

const root = join(__dirname, '../..');

describe('the fights', () => {
  it('are space combat, sword fights, the mound hunt, the radio tower and the lizard rider', () => {
    expect(FIGHTS.map((f) => f.name)).toEqual([
      'Space Combat',
      'Arena Sword Fights',
      'Mound Hunt',
      'Radio Tower',
      'Lizard Rider',
    ]);
  });

  it.each(FIGHTS)('$name has its own page and picture', (f) => {
    expect(existsSync(join(root, 'app', f.href, 'page.tsx'))).toBe(true);
    expect(existsSync(join(root, 'public', f.picture))).toBe(true);
  });
});
