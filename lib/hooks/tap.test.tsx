import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { tap } from './tap';

afterEach(cleanup);

describe('tap', () => {
  const button = () => {
    const act = vi.fn();
    render(
      <button type="button" {...tap(act)}>
        Go
      </button>,
    );
    return { act, el: screen.getByText('Go') };
  };

  it('works as the finger comes down, with no click to follow', () => {
    const { act, el } = button();
    fireEvent.pointerDown(el, { button: 0 });
    expect(act).toHaveBeenCalledTimes(1);
  });

  it('counts a finger alone, which also clicks, once', () => {
    const { act, el } = button();
    fireEvent.pointerDown(el, { button: 0 });
    fireEvent.click(el, { detail: 1 });
    expect(act).toHaveBeenCalledTimes(1);
  });

  it('works from the keyboard, and not with the right mouse button', () => {
    const { act, el } = button();
    fireEvent.pointerDown(el, { button: 2 });
    expect(act).not.toHaveBeenCalled();
    fireEvent.click(el, { detail: 0 });
    expect(act).toHaveBeenCalledTimes(1);
  });
});
