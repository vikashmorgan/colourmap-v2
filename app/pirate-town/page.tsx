import type { Metadata } from 'next';

import TownWalk from '@/components/TownWalk';

/** The Pirate town on Mars, to walk through (docs/specs/drive-towns.md). */
export const metadata: Metadata = {
  title: 'Pirate Town',
  description:
    'Walk through the iron gate of the Pirate town on Mars, down to its shipyard on the lake.',
};

export default function PirateTownPage() {
  return <TownWalk side="pirate" />;
}
