'use client';

import { useEffect } from 'react';
import { keepOffline } from './offline';

/** Registers the offline worker once the page is up. Draws nothing. */
export function SpaceOffline() {
  useEffect(() => {
    keepOffline();
  }, []);
  return null;
}
