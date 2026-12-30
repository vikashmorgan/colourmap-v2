import type { Metadata } from 'next';

import TownWalk from '@/components/TownWalk';

/** The Rebel town on Mars, to walk through (docs/specs/drive-towns.md). */
export const metadata: Metadata = {
  title: 'Rebel Town',
  description:
    'Walk down the street of the Rebel town on Mars, to the market under the crashed ship.',
};

export default async function RebelTownPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string }>;
}) {
  // From the trail the town opens out of blown sand (docs/specs/drive-trails.md).
  const { from } = await searchParams;
  return <TownWalk side="rebel" fromTrail={from === 'trail'} fromBar={from === 'bar'} />;
}
