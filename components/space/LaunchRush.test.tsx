import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import LaunchRush, { beginRush, endRush, rushing } from './LaunchRush';

afterEach(() => {
  cleanup();
  endRush();
  vi.restoreAllMocks();
});

const firstDelay = () => {
  const svg = screen.getByTestId('launch-rush').querySelector('svg') as SVGElement;
  return Number.parseFloat(svg.style.animationDelay);
};

describe('the light at the end of the launch tunnel', () => {
  it('is under way from the launch until space shows, and never for a page opened much later', () => {
    const now = vi.spyOn(performance, 'now').mockReturnValue(1000);
    expect(rushing()).toBe(false);
    beginRush();
    expect(rushing()).toBe(true);
    endRush();
    expect(rushing()).toBe(false);
    beginRush();
    now.mockReturnValue(120_000);
    expect(rushing()).toBe(false);
  });

  it('fades in on the way out, and is there at once on arriving', () => {
    const { rerender } = render(<LaunchRush on={false} />);
    const light = screen.getByTestId('launch-rush');
    expect(light.className).not.toContain('launch-rush-on');
    rerender(<LaunchRush on />);
    expect(light.className).toContain('launch-rush-on');
    expect(light.className).not.toContain('launch-rush-full');
    rerender(<LaunchRush on arriving />);
    expect(light.className).toContain('launch-rush-full');
  });

  it('runs on in the next screen from where the last one left it', () => {
    const now = vi.spyOn(performance, 'now').mockReturnValue(1000);
    beginRush();
    now.mockReturnValue(3500);
    render(<LaunchRush on arriving />);
    expect(firstDelay()).toBeCloseTo(-2.5);
  });
});
