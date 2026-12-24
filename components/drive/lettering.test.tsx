import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { GameName, GLOW, lit, unlit } from './lettering';

afterEach(cleanup);

describe('the Sky Maps lettering in the game', () => {
  it('names the game Space Race, in glowing letters', () => {
    render(<GameName fontSize={40} />);
    const name = screen.getByText('Space Race');
    expect(name.style.fontFamily).toContain('--font-glow');
    expect(name.style.textShadow).toContain('rgba(255,176,96');
  });

  it('lights the current title and turns the others down', () => {
    expect(lit(20).color).toBe(GLOW);
    expect(lit(20).textShadow).not.toBe('none');
    expect(unlit(20).textShadow).toBe('none');
    expect(unlit(20).fontFamily).toBe(lit(20).fontFamily);
  });

  it('adds a dark edge for letters over the live game', () => {
    expect(String(lit(20, true).textShadow)).toContain('rgba(0,0,0');
    expect(String(lit(20).textShadow)).not.toContain('rgba(0,0,0');
  });
});
