import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('next/font/google', () => ({
  Geist: () => ({ variable: 'geist-font' }),
  Playfair_Display: () => ({ variable: 'playfair-font' }),
  Courier_Prime: () => ({ variable: 'courier-font' }),
  Outfit: () => ({ variable: 'outfit-font' }),
  Righteous: () => ({ variable: 'righteous-font' }),
  Shrikhand: () => ({ variable: 'shrikhand-font' }),
  Stardos_Stencil: () => ({ variable: 'stardos-font' }),
  Alfa_Slab_One: () => ({ variable: 'patch-font' }),
  Almendra: () => ({ variable: 'carved-font' }),
  Audiowide: () => ({ variable: 'neon-font' }),
  Caveat_Brush: () => ({ variable: 'brush-font' }),
  Grenze_Gotisch: () => ({ variable: 'black-font' }),
  Kelly_Slab: () => ({ variable: 'factory-font' }),
  Londrina_Solid: () => ({ variable: 'scrap-font' }),
  Special_Elite: () => ({ variable: 'typewriter-font' }),
  Caveat: () => ({ variable: 'caveat-font' }),
  Kalam: () => ({ variable: 'kalam-font' }),
}));

vi.mock('@/lib/utils', () => ({
  cn: (...args: string[]) => args.filter(Boolean).join(' '),
}));

import RootLayout from './layout';

describe('RootLayout', () => {
  it('renders the shell classes and children', () => {
    const html = renderToStaticMarkup(
      RootLayout({
        children: <span>Child content</span>,
      }),
    );

    expect(html).toContain('geist-font');
    expect(html).toContain('shrikhand-font');
    expect(html).toContain('stardos-font');
    // What the teams of the games speak in.
    for (const letters of [
      'patch',
      'carved',
      'neon',
      'brush',
      'black',
      'factory',
      'scrap',
      'typewriter',
    ])
      expect(html).toContain(`${letters}-font`);
    expect(html).toContain('min-h-screen');
    expect(html).toContain('Child content');
  });
});
