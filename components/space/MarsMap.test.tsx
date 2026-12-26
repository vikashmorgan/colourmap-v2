import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MARS_PLACES } from '@/lib/art/mars-places';

const { drawMarsHolo } = vi.hoisted(() => ({ drawMarsHolo: vi.fn() }));
vi.mock('@/components/space/mars-holo', () => ({ drawMarsHolo }));

import MarsMap from './MarsMap';

const YOU = { x: 2400, z: 400, yaw: 0 };
const pen = () =>
  new Proxy({} as Record<string, unknown>, {
    get: (o, k: string) => o[k] ?? (() => ({ addColorStop: () => {} })),
    set: (o, k: string, v) => {
      o[k] = v;
      return true;
    },
  });

beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => pen() as never);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  drawMarsHolo.mockClear();
});

describe('MarsMap', () => {
  it('shows you, the places you found, and how many are left to find', () => {
    render(<MarsMap you={YOU} found={['oasis', 'dunes']} onClose={() => {}} />);
    expect(screen.getByTestId('you').textContent).toBe('you');
    expect(screen.getByRole('button', { name: 'Golden Oasis' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Deep Mine' })).toBeNull();
    expect(screen.getByText(`2 of ${MARS_PLACES.length} places found`)).toBeTruthy();
    const [, , found, you] = drawMarsHolo.mock.calls[0];
    expect(found.map((p: { id: string }) => p.id)).toEqual(['dunes', 'oasis']);
    expect(you).toBe(YOU);
  });

  it('tells what a place is and how far, and puts it away again', () => {
    render(<MarsMap you={YOU} found={['oasis']} onClose={() => {}} />);
    const oasis = screen.getByRole('button', { name: 'Golden Oasis' });
    fireEvent.click(oasis);
    expect(screen.getByTestId('about').textContent).toBe(
      'Golden Oasis, 2.0 km away. Blue water under golden domes.',
    );
    expect(oasis.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(oasis);
    expect(screen.getByTestId('about').textContent).toMatch(/Places light up/);
  });

  it('works without a place for you, and without a canvas', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    render(<MarsMap you={null} found={['oasis']} onClose={() => {}} />);
    expect(screen.queryByTestId('you')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Golden Oasis' }));
    expect(screen.getByTestId('about').textContent).toMatch(/^Golden Oasis\. Blue/);
    expect(drawMarsHolo).not.toHaveBeenCalled();
  });

  it('closes with its button, Escape or N, and takes the focus as it opens', () => {
    const onClose = vi.fn();
    render(<MarsMap you={YOU} found={[]} onClose={onClose} />);
    const close = screen.getByRole('button', { name: 'Close' });
    expect(document.activeElement).toBe(close);
    fireEvent.click(close);
    fireEvent.keyDown(window, { key: 'Escape' });
    fireEvent.keyDown(window, { key: 'n' });
    expect(onClose).toHaveBeenCalledTimes(3);
    fireEvent.keyDown(window, { key: 'n', repeat: true });
    fireEvent.keyDown(window, { key: 'g' });
    expect(onClose).toHaveBeenCalledTimes(3);
  });

  it('draws again when the phone is turned', () => {
    render(<MarsMap you={YOU} found={[]} onClose={() => {}} />);
    const before = drawMarsHolo.mock.calls.length;
    vi.spyOn(window, 'innerWidth', 'get').mockReturnValue(390);
    act(() => {
      window.dispatchEvent(new Event('resize'));
    });
    expect(drawMarsHolo.mock.calls.length).toBe(before + 1);
    expect(drawMarsHolo.mock.lastCall?.[1].w).toBe(390);
  });
});
