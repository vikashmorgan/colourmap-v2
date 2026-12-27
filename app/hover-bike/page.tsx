import type { Metadata } from 'next';

import BikeRide from '@/components/BikeRide';

/** The hover bike over the dunes of Mars (docs/specs/drive-bike.md). */
export const metadata: Metadata = {
  title: 'Hover Bike',
  description: 'Choose one of nine hover bikes, paint it, and ride it over the dunes of Mars.',
};

export default function HoverBikePage() {
  return <BikeRide />;
}
