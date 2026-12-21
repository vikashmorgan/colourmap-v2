import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const keep = vi.fn();
vi.mock('./offline', () => ({ keepOffline: () => keep() }));

import { SpaceOffline } from './SpaceOffline';

describe('SpaceOffline', () => {
  it('registers the offline worker once, drawing nothing', () => {
    const { container } = render(<SpaceOffline />);
    expect(keep).toHaveBeenCalledTimes(1);
    expect(container.innerHTML).toBe('');
  });
});
