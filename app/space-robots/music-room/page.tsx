import type { Metadata } from 'next';

import MusicRoom from '@/components/MusicRoom';

/** The aliens' music room (docs/specs/drive-music-room.md). */
export const metadata: Metadata = {
  title: 'Music room · Space Robots',
  description:
    'Seven aliens play liquid horns round a pool of magnetic liquid, and you can join in.',
};

export default function MusicRoomPage() {
  return <MusicRoom />;
}
