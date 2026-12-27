import type { Metadata } from 'next';

import LizardRide from '@/components/LizardRide';

export const metadata: Metadata = {
  title: 'Lizard Ride',
  description:
    'Ride a copper robot lizard over the dunes of Mars: one hand on the grip, one on the ray gun.',
};

export default async function RidePage({
  searchParams,
}: {
  searchParams: Promise<{ trail?: string }>;
}) {
  // `?trail=1` starts on the road to the Rebel town (docs/specs/drive-trails.md).
  return <LizardRide trail={(await searchParams).trail === '1'} />;
}
