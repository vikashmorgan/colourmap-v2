import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Bar, Said, Stage, ThumbStick } from './hud';

afterEach(cleanup);

describe('what lies over the picture', () => {
  it('says how much life is left', () => {
    render(<Bar label="Life" value={0.2} />);
    expect(screen.getByRole('meter', { name: 'Life' }).getAttribute('value')).toBe('0.2');
  });

  it('shows a line, and who says it when it is not you', () => {
    render(<Said text="Who are you?" who="The chief" film />);
    expect(screen.getByTestId('line').textContent).toBe('The chiefWho are you?');
    cleanup();
    render(<Said text="Quiet." film={false} />);
    expect(screen.getByTestId('line').textContent).toBe('Quiet.');
  });

  it('keeps a long press from opening a menu', () => {
    render(<Stage>x</Stage>);
    expect(fireEvent.contextMenu(screen.getByRole('main'))).toBe(false);
  });

  it('pushes the way the first thumb rolls, and stops when it lifts', () => {
    const push = vi.fn();
    render(<ThumbStick hint={false} onPush={push} />);
    const zone = screen.getByTestId('stick-zone');
    fireEvent.pointerDown(zone, { pointerId: 1, clientX: 100, clientY: 300 });
    fireEvent.pointerDown(zone, { pointerId: 2, clientX: 10, clientY: 10 });
    fireEvent.pointerMove(zone, { pointerId: 2, clientX: 0, clientY: 0 });
    expect(push).not.toHaveBeenCalled();
    fireEvent.pointerMove(zone, { pointerId: 1, clientX: 100, clientY: 220 });
    const [x, y] = push.mock.calls[0];
    expect(Math.abs(x)).toBeLessThan(0.01);
    expect(y).toBeGreaterThan(0.9);
    fireEvent.pointerUp(zone, { pointerId: 2 });
    fireEvent.pointerUp(zone, { pointerId: 1 });
    expect(push).toHaveBeenLastCalledWith(0, 0);
  });
});
