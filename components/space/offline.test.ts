import { describe, expect, it, vi } from 'vitest';
import { keepOffline, SPACE_SCOPE, SPACE_SW } from './offline';

describe('playing the space game offline', () => {
  it('registers the offline worker for the space page only', () => {
    const register = vi.fn(async () => ({}));
    expect(keepOffline({ serviceWorker: { register } })).toBe(true);
    expect(register).toHaveBeenCalledWith(SPACE_SW, { scope: SPACE_SCOPE });
    expect(SPACE_SCOPE).toBe('/space-play');
  });

  it('does nothing where the browser has no service workers', () => {
    expect(keepOffline({})).toBe(false);
    expect(keepOffline(undefined)).toBe(false);
  });

  it('shrugs off a refused registration', async () => {
    const register = vi.fn(async () => {
      throw new Error('refused');
    });
    expect(keepOffline({ serviceWorker: { register } })).toBe(true);
    await Promise.resolve();
  });
});
