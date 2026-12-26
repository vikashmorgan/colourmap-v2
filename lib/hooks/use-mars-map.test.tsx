import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FOUND_KEY, loadFound } from '@/lib/art/mars-places';
import { useMarsMap } from './use-mars-map';

const OASIS = { x: 2400, z: 2400, yaw: 0 };

afterEach(() => {
  vi.restoreAllMocks();
  window.localStorage.clear();
});

describe('useMarsMap', () => {
  it('finds a place once and keeps it on this device', () => {
    const { result } = renderHook(() => useMarsMap());
    expect(result.current.look(OASIS).map((p) => p.id)).toEqual(['oasis']);
    expect(result.current.look(OASIS)).toEqual([]);
    expect(loadFound(window.localStorage)).toEqual(['oasis']);
    const again = renderHook(() => useMarsMap());
    expect(again.result.current.look(OASIS)).toEqual([]);
  });

  it('opens on where you are with what you found, and closes', () => {
    const { result } = renderHook(() => useMarsMap());
    expect(result.current.map).toBeNull();
    act(() => result.current.show(OASIS));
    expect(result.current.map).toEqual({ you: OASIS, found: ['oasis'] });
    act(() => result.current.hide());
    expect(result.current.map).toBeNull();
    act(() => result.current.show(null));
    expect(result.current.map).toEqual({ you: null, found: ['oasis'] });
  });

  it('keeps what the other game found meanwhile', () => {
    const { result } = renderHook(() => useMarsMap());
    result.current.look(OASIS);
    window.localStorage.setItem(FOUND_KEY, '["oasis","mine"]');
    result.current.look({ x: 3500, z: 1990 });
    expect(loadFound(window.localStorage).sort()).toEqual(['clay', 'mine', 'oasis']);
  });

  it('still works for this visit when storage is blocked', () => {
    vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new Error('blocked');
    });
    const { result } = renderHook(() => useMarsMap());
    expect(result.current.look(OASIS)).toHaveLength(1);
    expect(result.current.look(OASIS)).toEqual([]);
  });
});
