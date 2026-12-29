import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { ROOM_IDS } from './communist-insides';
import { communeHref, doorFrom, MENU_HREF, PLACES, ROAM_HREF, STORY_HREF } from './space-robots';

const root = join(__dirname, '../..');
/** A page of its own, or one of a page's rooms: `[room]`. */
const hasPage = (href: string) => {
  const path = href.split('?')[0];
  const room = ROOM_IDS.find((id) => path === communeHref(id));
  const folder = room ? path.replace(new RegExp(`${room}$`), '[room]') : path;
  return ['app', 'app/(app)'].some((d) => existsSync(join(root, d, folder, 'page.tsx')));
};

describe('the main menu', () => {
  it.each([MENU_HREF, ROAM_HREF, STORY_HREF])('%s is a page', (href) => {
    expect(hasPage(href)).toBe(true);
  });

  it.each(PLACES)('$name has its own page and picture', (p) => {
    expect(hasPage(p.href)).toBe(true);
    expect(existsSync(join(root, 'public', p.picture))).toBe(true);
  });
});

describe('the arrow keys', () => {
  it('go along a row and from row to row', () => {
    expect(doorFrom(0, 'ArrowRight', 8, 4)).toBe(1);
    expect(doorFrom(1, 'ArrowDown', 8, 4)).toBe(5);
    expect(doorFrom(5, 'ArrowUp', 8, 4)).toBe(1);
    expect(doorFrom(5, 'ArrowLeft', 8, 4)).toBe(4);
  });

  it('stay at the edges, and begin at the first door', () => {
    expect(doorFrom(0, 'ArrowLeft', 8, 4)).toBe(0);
    expect(doorFrom(6, 'ArrowDown', 8, 4)).toBe(6);
    expect(doorFrom(-1, 'ArrowDown', 8, 4)).toBe(0);
  });

  it('leave every other key alone', () => {
    expect(doorFrom(0, 'Enter', 8, 4)).toBeNull();
  });
});
