import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { layoutOf } from '@/components/robots/machine';
import { Box, Choices, INSET, MACHINE, onPaint, Pot, Workshop } from './Workshop';

// The menu is drawn with WebGL.
vi.mock('@/components/robots/menu-parts', () => ({ drawMenu: () => ({ title: 'data:,' }) }));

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
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('puts the machine away, and gives the scene the whole screen', async () => {
    const menu = (away: boolean) => (
      <Workshop
        title="Hover bikes"
        paint="#ab7426"
        label="Your bike"
        loading="Rolling it out…"
        areas={areas}
        area="bikes"
        parts={[{ name: 'All', choices: null }]}
        part="All"
        onOpen={vi.fn()}
        open={async () => () => scene}
        away={away}
      />
    );
    const { rerender } = render(menu(false));
    await waitFor(() => expect(screen.queryByRole('status')).toBeNull());
    const machine = screen.getByLabelText('Choose the parts');
    Object.defineProperty(machine, 'offsetTop', { value: -300 });
    fireEvent(window, new Event('resize'));
    const under = (bottom: number) =>
      expect(scene.resize).toHaveBeenLastCalledWith(
        expect.anything(),
        expect.anything(),
        expect.objectContaining({ bottom }),
      );
    under(300);
    rerender(menu(true));
    expect(machine.hasAttribute('inert')).toBe(true);
    under(0);
    rerender(menu(false));
    expect(machine.hasAttribute('inert')).toBe(false);
    under(300);
  });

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
        <button type="button" data-over="foot">
          Ride it
        </button>
      </Workshop>,
    );
    expect(screen.getByRole('status').textContent).toBe('Rolling it out…');
    await waitFor(() => expect(screen.queryByRole('status')).toBeNull());
    expect(scene.resize).toHaveBeenCalled();
    // What stands along the foot covers the stage: the scene keeps above it.
    const foot = screen.getByRole('button', { name: 'Ride it' });
    Object.defineProperty(foot, 'offsetTop', { value: -120 });
    fireEvent(window, new Event('resize'));
    expect(scene.resize).toHaveBeenLastCalledWith(
      expect.anything(),
      expect.anything(),
      expect.objectContaining({ bottom: 120 }),
    );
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

  it('writes the names of the areas in cream on a dark paint, in ink on a light one', () => {
    for (const dark of ['#1d1a18', '#7a1f1c', '#2f4258'])
      expect(onPaint(dark)).toBe('var(--cream)');
    for (const light of ['#ab7426', '#d8cdb4', '#d9682b'])
      expect(onPaint(light)).toBe('var(--ink)');
  });

  it('has its screen and its row where the machine has them', () => {
    const [w, h] = [412, 480];
    const { screen: s, head } = layoutOf({ w, h, ...MACHINE });
    expect(INSET.screen).toEqual({ side: s.x, top: s.y });
    expect(INSET.head).toEqual({ side: head.x, top: head.y, high: head.h });
  });

  const hold = (more: object = {}, handed = true) => {
    render(
      <Workshop
        title="Hover bikes"
        paint="#ab7426"
        label="Your bike"
        loading="Rolling it out…"
        areas={areas}
        area="bikes"
        parts={[{ name: 'All', choices: null }]}
        part="All"
        onOpen={() => {}}
        open={async () => () => ({ ...scene, ...more })}
        handed={handed}
        behind={<p>A drawing</p>}
      />,
    );
    return () => screen.getByRole('complementary', { hidden: true }).getAttribute('data-held');
  };

  it('is there from the start when nobody is to hand it to you', async () => {
    const pickUp = vi.fn();
    const held = hold({ pickUp }, false);
    expect(held()).toBe('yes');
    await waitFor(() => expect(screen.queryByRole('status')).toBeNull());
    expect(pickUp).not.toHaveBeenCalled();
  });

  it('is there with the stage when nobody on it can pick it up', async () => {
    const held = hold();
    expect(held()).toBe('no');
    await waitFor(() => expect(held()).toBe('yes'));
    expect(screen.getByText('A drawing')).toBeTruthy();
  });

  it('comes out of the hand that picks it up', async () => {
    let show = (_: { x: number; y: number }) => {};
    const held = hold({
      pickUp: () =>
        new Promise((done) => {
          show = done;
        }),
    });
    await waitFor(() => expect(screen.queryByRole('status')).toBeNull());
    expect(held()).toBe('no');
    show({ x: 120, y: 80 });
    await waitFor(() => expect(held()).toBe('now'));
    const panel = screen.getByRole('complementary');
    expect(panel.style.getPropertyValue('--from')).toBe('120px 80px');
    // What React listens to where there are no animations, as here.
    fireEvent(panel, new Event('webkitAnimationEnd', { bubbles: true }));
    expect(held()).toBe('yes');
  });

  it('does not wait for a hand that never comes', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      const held = hold({ pickUp: () => new Promise(() => {}) });
      await waitFor(() => expect(screen.queryByRole('status')).toBeNull());
      act(() => vi.advanceTimersByTime(4100));
      expect(held()).toBe('now');
    } finally {
      vi.useRealTimers();
    }
  });
});
