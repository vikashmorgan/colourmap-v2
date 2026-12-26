import type { Metadata } from 'next';

import TownWalk from '@/components/TownWalk';

/** The Rebel town on Mars, to walk through (docs/specs/drive-towns.md). */
export const metadata: Metadata = {
  title: 'Rebel Town',
  description:
    'Walk down the street of the Rebel town on Mars, to the market under the crashed ship.',
};

export default function RebelTownPage() {
  return <TownWalk side="rebel" />;
}
