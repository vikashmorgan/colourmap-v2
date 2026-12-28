import type { Metadata } from 'next';

import FreeRide from '@/components/FreeRide';
import { ROAM_RIDES, ROAM_SPOTS } from '@/lib/art/free-roam';

/** Free roam, once you chose your ride and where you start (docs/specs/drive-free-roam.md). */
export const metadata: Metadata = {
  title: 'Free roam · Space Robots',
  description: 'Ride anything, anywhere on Mars.',
};

export default async function FreeRidePage({
  searchParams,
}: {
  searchParams: Promise<{ on?: string; from?: string }>;
}) {
  const { on, from } = await searchParams;
  const ride = ROAM_RIDES.find((r) => r.id === on) ?? ROAM_RIDES[0];
  const spot = ROAM_SPOTS.find((s) => s.id === from) ?? ROAM_SPOTS[0];
  return <FreeRide on={ride.id} from={spot.id} />;
}
