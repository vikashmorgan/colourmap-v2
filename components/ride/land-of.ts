/** The land under a ride, loaded only in the browser: the dunes, or all of Mars for free roam. */

import { isPhone } from '@/lib/art/space-quality';
import type { RideWorld } from './world';

export async function landOf(roam: boolean): Promise<() => RideWorld> {
  if (!roam) return (await import('./world')).rideWorld;
  const { roamWorld } = await import('./roam-world');
  const phone = isPhone(window.matchMedia?.('(pointer: coarse)').matches ?? false);
  return () => roamWorld(phone);
}
