'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

import { isPageZoomed, isPlayPath } from '@/lib/page-zoom';

/** Renders nothing: flags on <html> that a game is open, and whether it is zoomed (lib/page-zoom.ts). */
export default function ZoomGuard() {
  const playing = isPlayPath(usePathname());

  useEffect(() => {
    if (!playing) return;
    const root = document.documentElement;
    const view = window.visualViewport;
    const update = () => {
      const zoomed = view ? isPageZoomed(view.width, root.clientWidth) : false;
      root.toggleAttribute('data-page-zoomed', zoomed);
    };
    root.toggleAttribute('data-play', true);
    update();
    view?.addEventListener('resize', update);
    return () => {
      view?.removeEventListener('resize', update);
      root.removeAttribute('data-play');
      root.removeAttribute('data-page-zoomed');
    };
  }, [playing]);

  return null;
}
