import type { Metadata } from 'next';

import SpaceFlight from '@/components/SpaceFlight';

/** The ship battle on its own, straight into the fight (docs/specs/drive-fights.md). */
export const metadata: Metadata = {
  title: 'Space Combat',
  description: 'Fly your ship with your squadron against the pirates, straight into the battle.',
};

export default function SpaceCombatPage() {
  return <SpaceFlight fights />;
}
