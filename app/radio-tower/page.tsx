import type { Metadata } from 'next';

import CoverFight from '@/components/CoverFight';

/** The old radio tower on its mountain, to take back from the Robot Mafia (docs/specs/drive-tower-cover.md). */
export const metadata: Metadata = {
  title: 'The Radio Tower',
  description:
    'Climb the mountain, take the old radio tower back from the Robot Mafia, and see all of Mars.',
};

export default function RadioTowerPage() {
  return <CoverFight />;
}
