import type { Metadata } from 'next';

import BladeDuel from '@/components/BladeDuel';

/** The old radio tower on its mountain, to take back from the robots (docs/specs/drive-radio-tower.md). */
export const metadata: Metadata = {
  title: 'The Radio Tower',
  description:
    'Climb the mountain, take the old radio tower back from the robots, and see all of Mars.',
};

export default function RadioTowerPage() {
  return <BladeDuel tower />;
}
