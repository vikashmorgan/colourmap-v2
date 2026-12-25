import type { Metadata } from 'next';

import LizardRide from '@/components/LizardRide';

export const metadata: Metadata = {
  title: 'Lizard Ride',
  description:
    'Ride a copper robot lizard over the dunes of Mars: one hand on the grip, one on the ray gun.',
};

export default function RidePage() {
  return <LizardRide />;
}
