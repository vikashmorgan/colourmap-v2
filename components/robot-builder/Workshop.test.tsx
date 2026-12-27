import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Box, Choices, Pot, Workshop } from './Workshop';

const scene = {
  resize: vi.fn(),
  hold: vi.fn(),
  drag: vi.fn(),
  release: vi.fn(),
  nudge: vi.fn(),
  zoomBy: vi.fn(),
  dispose: vi.fn(),
};
const areas = [
  { id: 'bikes', name: 'Bikes', lamp: '#e3b45a' },
  { id: 'paint', name: 'Paint', lamp: '#d9826a' },
] as const;

describe('a menu made like the robot builder', () => {
  afterEach(cleanup);

  it('shows any areas and choices round any scene, and says what was opened', async () => {
    const [onOpen, onPick, onPaint] = [vi.fn(), vi.fn(), vi.fn()];
    const { unmount } = render(
      <Workshop
        title="Hover bikes"
        paint="#ab7426"
        label="Your bike"
        loading="Rolling it out…"
        areas={areas}
        area="bikes"
        parts={[
          {
            name: 'All',
            choices: (
              <Choices>
                <Box on hex="#ab7426" onPick={onPick}>
                  Jet
                </Box>
                <Pot name="Ochre" hex="#ab7426" on={false} onPick={onPaint} />
              </Choices>
            ),
          },
          { name: 'Fast', choices: null },
        ]}
        part="All"
        onOpen={onOpen}
        open={async () => () => scene}
        actions={<button type="button">Leave</button>}
      >
        <button type="button">Ride it</button>
      </Workshop>,
    );
    expect(screen.getByRole('status').textContent).toBe('Rolling it out…');
    await waitFor(() => expect(screen.queryByRole('status')).toBeNull());
    expect(scene.resize).toHaveBeenCalled();
    for (const name of ['Leave', 'Ride it'])
      expect(screen.getByRole('button', { name })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Jet' }));
    fireEvent.click(screen.getByRole('button', { name: 'Ochre' }));
    expect([onPick.mock.calls.length, onPaint.mock.calls.length]).toEqual([1, 1]);
    fireEvent.click(screen.getByRole('tab', { name: 'Paint' }));
    expect(onOpen).toHaveBeenLastCalledWith('paint');
    fireEvent.click(screen.getByRole('tab', { name: 'Fast' }));
    expect(onOpen).toHaveBeenLastCalledWith('bikes', 'Fast');
    unmount();
    expect(scene.dispose).toHaveBeenCalledTimes(1);
  });
});
