import type { Metadata } from 'next';

import BikerBar from '@/components/BikerBar';

/** The bikers' bar in the wreck of the Rebel town (docs/specs/drive-biker-bar.md). */
export const metadata: Metadata = {
  title: 'Bikers’ bar · Space Robots',
  description: 'In the torn engine room of a crashed ship: pool, cards and a jukebox you kick.',
};

export default function BikerBarPage() {
  return <BikerBar />;
}
