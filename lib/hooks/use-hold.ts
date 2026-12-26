import { type PointerEvent, useCallback, useRef } from 'react';

/**
 * A button that works for as long as a finger holds it (Fire, Boost, Flame). It lets go when the
 * finger lifts, wherever that is, when the window is left, and when the button itself goes away
 * under the finger: a button taken off the page never hears the finger lift.
 */
export function useHold(onHold: (on: boolean) => void) {
  const latest = useRef(onHold);
  latest.current = onHold;
  const letGo = useRef<(() => void) | null>(null);

  const ref = useCallback((el: HTMLElement | null) => {
    if (!el) letGo.current?.();
  }, []);

  const onPointerDown = useCallback((e: PointerEvent<HTMLElement>) => {
    if (letGo.current) return;
    const id = e.pointerId;
    e.currentTarget.setPointerCapture?.(id);
    const end = () => {
      letGo.current = null;
      window.removeEventListener('pointerup', lift);
      window.removeEventListener('pointercancel', lift);
      window.removeEventListener('blur', end);
      latest.current(false);
    };
    const lift = (up: globalThis.PointerEvent) => {
      if (up.pointerId === id) end();
    };
    letGo.current = end;
    window.addEventListener('pointerup', lift);
    window.addEventListener('pointercancel', lift);
    window.addEventListener('blur', end);
    latest.current(true);
  }, []);

  return { ref, onPointerDown };
}
