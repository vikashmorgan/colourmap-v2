import type { MouseEvent, PointerEvent } from 'react';

/**
 * A button that works at once, also while the other thumb is on the stick: a phone makes a click only
 * of a finger that is alone on the glass. A click still counts when it comes from the keyboard
 * (`detail` 0), so nothing happens twice.
 */
export const tap = (act: () => unknown) => ({
  onPointerDown: (e: PointerEvent<HTMLElement>) => {
    if (e.button === 0) act();
  },
  onClick: (e: MouseEvent<HTMLElement>) => {
    if (e.detail === 0) act();
  },
});
