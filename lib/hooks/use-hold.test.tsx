import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useHold } from './use-hold';

function Fire({ onHold }: { onHold: (on: boolean) => void }) {
  return (
    <button type="button" {...useHold(onHold)}>
      Fire
    </button>
  );
}

afterEach(cleanup);

function press() {
  const onHold = vi.fn();
  const view = render(<Fire onHold={onHold} />);
  fireEvent.pointerDown(screen.getByRole('button'), { pointerId: 1 });
  expect(onHold.mock.calls).toEqual([[true]]);
  return { onHold, view };
}

describe('useHold', () => {
  it('holds until the finger lifts, wherever it lifts', () => {
    const { onHold } = press();
    fireEvent.pointerUp(document.body, { pointerId: 1 });
    expect(onHold.mock.calls).toEqual([[true], [false]]);
  });

  it('is not let go by another finger, nor pressed twice', () => {
    const { onHold } = press();
    fireEvent.pointerDown(screen.getByRole('button'), { pointerId: 2 });
    fireEvent.pointerUp(document.body, { pointerId: 2 });
    expect(onHold).toHaveBeenCalledTimes(1);
  });

  it('stays held while the screen is drawn again', () => {
    const { onHold, view } = press();
    view.rerender(<Fire onHold={onHold} />);
    expect(onHold).toHaveBeenCalledTimes(1);
  });

  it('lets go when the button leaves the page under the finger', () => {
    const { onHold, view } = press();
    view.unmount();
    expect(onHold).toHaveBeenLastCalledWith(false);
    fireEvent.pointerUp(document.body, { pointerId: 1 });
    expect(onHold).toHaveBeenCalledTimes(2);
  });

  it('lets go when the touch is cancelled or the window is left', () => {
    const { onHold } = press();
    fireEvent.pointerCancel(document.body, { pointerId: 1 });
    expect(onHold).toHaveBeenLastCalledWith(false);
    fireEvent.pointerDown(screen.getByRole('button'), { pointerId: 5 });
    expect(onHold).toHaveBeenLastCalledWith(true);
    fireEvent.blur(window);
    expect(onHold).toHaveBeenLastCalledWith(false);
  });
});
