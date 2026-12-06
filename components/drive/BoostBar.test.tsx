import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { BoostBar } from './BoostBar';

describe('the boost bar', () => {
  afterEach(cleanup);

  it('shows how full it is', () => {
    render(<BoostBar level={0.42} dry={false} />);
    expect(screen.getByRole('meter', { name: 'Boost' }).getAttribute('value')).toBe('42');
    expect(screen.getByTestId('drive-boost-fill').style.width).toBe('42%');
  });

  it('dims and stripes while an empty bar refills', () => {
    render(<BoostBar level={0.05} dry />);
    expect(screen.getByTestId('drive-boost-fill').style.background).toContain('repeating');
  });
});
