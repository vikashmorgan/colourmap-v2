import type { Metadata } from 'next';

import CampRace from '@/components/rebel-race/CampRace';

/** The race round the Rebel camp (docs/specs/drive-camp-race.md). */
export const metadata: Metadata = {
  title: 'Round the Camp',
  description:
    'Race the bikers twice round the Rebel camp on Mars: up a green river, through glowing mushrooms and over magnetic sand.',
};

export default function CampRacePage() {
  return <CampRace />;
}
