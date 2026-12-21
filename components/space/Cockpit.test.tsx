import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Cockpit, Dial } from './Cockpit';

afterEach(cleanup);

describe('the cockpit', () => {
  it('shows the speed and hull dials with their values', () => {
    render(<Cockpit speed={0.75} hull={0.2} jammed={false} />);
    expect(screen.getByTestId('cockpit')).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Speed 75%' }).textContent).toContain('75');
    expect(screen.getByRole('img', { name: 'Hull 20%' })).toBeTruthy();
  });

  it('draws an empty dial without its arc and clamps the value', () => {
    const { container } = render(<Dial value={0} label="Speed" colour="#fff" />);
    expect(container.querySelectorAll('path')).toHaveLength(1);
    cleanup();
    render(<Dial value={2} label="Hull" colour="#fff" />);
    expect(screen.getByRole('img', { name: 'Hull 100%' })).toBeTruthy();
  });
});
