import { act, cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { arcPath, IntelReticle } from './IntelReticle';

afterEach(cleanup);

describe('the ship intelligence reticle', () => {
  it('draws an arc from the top, clockwise', () => {
    expect(arcPath(10, 0, 90)).toBe('M 0.00 -10.00 A 10 10 0 0 1 10.00 0.00');
    expect(arcPath(10, 0, 270)).toContain(' 0 1 1 ');
  });

  it('flies its layers in from wide, and builds again for a new target', async () => {
    vi.useFakeTimers();
    const { getByTestId, rerender } = render(
      <IntelReticle size={120} color="#f5ecdc" lockKey={1} />,
    );
    const layers = () => [...getByTestId('intel-reticle').querySelectorAll('[data-layer]')];
    expect(layers().length).toBe(5);
    expect((layers()[0] as SVGGElement).style.opacity).toBe('0');
    await act(async () => {
      vi.advanceTimersByTime(100);
    });
    expect((layers()[0] as SVGGElement).style.opacity).toBe('1');
    expect((layers()[4] as SVGGElement).style.transition).toContain('360ms');
    rerender(<IntelReticle size={120} color="#f5ecdc" lockKey={2} />);
    expect((layers()[0] as SVGGElement).style.opacity).toBe('0');
    await act(async () => {
      vi.advanceTimersByTime(100);
    });
    expect((layers()[0] as SVGGElement).style.opacity).toBe('1');
    vi.useRealTimers();
  });
});
