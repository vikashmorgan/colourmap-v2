import type { Metadata } from 'next';

import MegalodonRide from '@/components/MegalodonRide';

export const metadata: Metadata = {
  title: 'Megalodon Ride',
  description: 'Ride a golden mechanical megalodon through open space, with lasers in its eyes.',
};

export default function MegalodonPage() {
  return <MegalodonRide />;
}
