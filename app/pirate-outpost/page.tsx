import type { Metadata } from 'next';

import TownWalk from '@/components/TownWalk';

/** The pirates' outpost hidden in the rocks, to walk through (docs/specs/drive-towns.md). */
export const metadata: Metadata = {
  title: 'The Hidden Outpost',
  description: 'Find the gap in the rocks, and the pirates who live under a fallen supply pod.',
};

export default function PirateOutpostPage() {
  return <TownWalk side="outpost" />;
}
