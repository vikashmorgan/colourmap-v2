import type { Metadata } from 'next';

import { Roam } from '@/components/SpaceRobots';

/** The places you can roam (docs/specs/drive-main-menu.md, "Free roam"). */
export const metadata: Metadata = {
  title: 'Free roam · Space Robots',
  description: 'Ride over the dunes of Mars, walk its towns, or fly your ship.',
};

export default function RoamPage() {
  return <Roam />;
}
