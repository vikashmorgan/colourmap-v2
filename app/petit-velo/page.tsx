import type { Metadata } from 'next';

import VeloRide from '@/components/VeloRide';

/** The little bicycle over the dunes of Mars (docs/specs/drive-velo.md). */
export const metadata: Metadata = {
  title: 'Petit Vélo',
  description: 'Pedal a tiny bicycle with two rockets over the dunes of Mars, and ring your bell.',
};

export default function PetitVeloPage() {
  return <VeloRide />;
}
