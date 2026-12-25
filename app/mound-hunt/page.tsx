import type { Metadata } from 'next';

import BladeDuel from '@/components/BladeDuel';

/** The aliens' mounds, to go into with a light blade (docs/specs/drive-mounds.md). */
export const metadata: Metadata = {
  title: 'Mound Hunt',
  description: 'Fight your way into the mounds the aliens build on Mars, down to their queen.',
};

export default function MoundHuntPage() {
  return <BladeDuel hunt />;
}
