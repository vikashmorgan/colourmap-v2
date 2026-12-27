import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import Fights from './Fights';

afterEach(cleanup);

describe('the fights page', () => {
  it('opens each fight from its own door', () => {
    render(<Fights />);
    const [menu, ...doors] = screen.getAllByRole('link');
    expect(menu.getAttribute('href')).toBe('/space-robots');
    expect(doors.map((d) => d.getAttribute('href'))).toEqual([
      '/space-combat',
      '/sword-fights',
      '/mound-hunt',
      '/radio-tower',
      '/lizard-rider',
    ]);
    expect(screen.getByRole('link', { name: 'Space Combat' })).toBeDefined();
    expect(screen.getByRole('link', { name: 'Arena Sword Fights' })).toBeDefined();
    expect(screen.getByRole('link', { name: 'Mound Hunt' })).toBeDefined();
    expect(screen.getByRole('link', { name: 'Lizard Rider' })).toBeDefined();
  });
});
