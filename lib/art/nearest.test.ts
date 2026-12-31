import { describe, expect, it } from 'vitest';
import { nearest, seen } from './nearest';

const LIST = [{ hex: '#c02020' }, { hex: '#2050c0' }, { hex: '#e8e0d0' }];

describe('the nearest colour', () => {
  it('goes by hue more than by how light it is', () => {
    expect(nearest(LIST, '#601010').hex).toBe('#c02020');
    expect(nearest(LIST, '#5a80e0').hex).toBe('#2050c0');
    expect(nearest(LIST, '#ffffff').hex).toBe('#e8e0d0');
  });

  it('knows black from white', () => {
    expect(seen('#000000')[0]).toBeCloseTo(0);
    expect(seen('#ffffff')[0]).toBeCloseTo(1);
  });
});
