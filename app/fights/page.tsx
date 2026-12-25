import type { Metadata } from 'next';

import Fights from '@/components/Fights';

/** The two ways to fight, full screen, no login (docs/specs/drive-fights.md). */
export const metadata: Metadata = {
  title: 'Fights',
  description: 'Space combat with your squadron, or light blade fights in five arenas.',
};

export default function FightsPage() {
  return <Fights />;
}
