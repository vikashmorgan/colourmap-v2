import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { bindsOf, saveBinds, useHintLine, useKeyName } from '@/components/keys/use-keys';
import { KEYS_STORE } from '@/lib/game-keys';

afterEach(() => {
  cleanup();
  act(() => saveBinds('velo', {}));
  Reflect.deleteProperty(navigator, 'keyboard');
});

it('keeps the choices on this device and tells everyone who shows them', () => {
  const { result } = renderHook(() => ({ line: useHintLine('velo'), name: useKeyName('velo') }));
  expect(result.current.name('bell')).toBe('Space');
  act(() => saveBinds('velo', { bell: 'KeyB' }));
  expect(result.current.line).toContain('B bell');
  expect(result.current.name('bell')).toBe('B');
  expect(result.current.name('dance')).toBe('');
  expect(JSON.parse(localStorage.getItem(KEYS_STORE) ?? '').velo).toEqual({ bell: 'KeyB' });
  expect(bindsOf('space')).toEqual({});
});

it('names the keys as this keyboard prints them', async () => {
  Object.defineProperty(navigator, 'keyboard', {
    configurable: true,
    value: { getLayoutMap: async () => new Map([['KeyW', 'z']]) },
  });
  const { result } = renderHook(() => useKeyName('velo'));
  await waitFor(() => expect(result.current('up')).toBe('Z'));
});
