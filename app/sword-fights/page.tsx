import type { Metadata } from 'next';

import BladeDuel from '@/components/BladeDuel';

/** The light blade fights on their own (docs/specs/drive-fights.md). */
export const metadata: Metadata = {
  title: 'Arena Sword Fights',
  description:
    'Pick an arena and fight with a light blade: crabs, the pirate guards, then Eclipse.',
};

export default function SwordFightsPage() {
  return <BladeDuel fights />;
}
