import type { Metadata } from 'next';

import TownWalk from '@/components/TownWalk';
import { doorNamed } from '@/lib/art/neon-people';

/** The neon street of the main city on Mars, to walk through (docs/specs/drive-neon-street.md). */
export const metadata: Metadata = {
  title: 'Neon Street',
  description: 'Walk through the main city on Mars at night, under its signs of bent glass.',
};

export default async function NeonStreetPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string }>;
}) {
  return <TownWalk side="neon" outOf={doorNamed((await searchParams).from)} />;
}
