import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ALIEN_STARTS, DEFAULT_BUILD, STARTS } from '@/lib/art/robot-build';
import { partsOn, picture, Sheet, Wheel } from './Drawing';

afterEach(cleanup);

describe('the drawings behind the robot', () => {
  it('puts the parts of this robot round it', () => {
    render(<Sheet build={DEFAULT_BUILD} near={false} />);
    for (const { what, name } of partsOn(DEFAULT_BUILD)) {
      const part = screen.getByText(what).parentElement;
      expect(part?.textContent).toBe(what + name);
      expect(part?.querySelector('img')?.getAttribute('src')).toMatch(/^\/robot-builder\/parts\//);
    }
  });

  it('shows what it wears in place of what is under it', () => {
    const names = (b: typeof DEFAULT_BUILD) => partsOn(b).map((p) => p.what);
    expect(names(DEFAULT_BUILD)).toEqual(['Head', 'Chest', 'Arms', 'Legs']);
    expect(names({ ...DEFAULT_BUILD, bubble: 'teeth', coat: 'poncho', back: 'jets' })).toEqual([
      'Hat',
      'Jacket',
      'Back',
      'Legs',
    ]);
    for (const s of STARTS)
      for (const p of partsOn({ ...s.build, place: 'drawing' })) expect(p.name).not.toBe('');
  });

  it('shows who an alien is, and its glasses in place of a robot’s arms', () => {
    const b = { ...DEFAULT_BUILD, ...ALIEN_STARTS[0].build };
    expect(partsOn(b).map((p) => `${p.what}: ${p.name}`)).toEqual([
      'Alien: Quiff',
      'Jacket: Pilot jacket',
      'Glasses: Black sunglasses',
      'Legs: In boots, knee pads',
    ]);
    expect(partsOn({ ...b, back: 'jets' })[2].what).toBe('Back');
  });

  it('makes way when you look close by', () => {
    const { container, rerender } = render(<Sheet build={DEFAULT_BUILD} near={false} />);
    expect(container.querySelector('.rb-near')).toBeNull();
    rerender(<Sheet build={DEFAULT_BUILD} near />);
    expect(container.querySelector('.rb-near')).not.toBeNull();
  });

  it('is only decoration, and has no picture for an empty back', () => {
    render(<Wheel />);
    expect(screen.getByTestId('wheel').getAttribute('aria-hidden')).toBe('true');
    expect(picture('back', 'none')).toBeUndefined();
  });
});
