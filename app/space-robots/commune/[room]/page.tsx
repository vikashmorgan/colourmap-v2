import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import CommuneRoom from '@/components/CommuneRoom';
import { PLANS, ROOM_IDS, type RoomId } from '@/lib/art/communist-insides';

/** The rooms of the communists on Mars (docs/specs/drive-communist-insides.md). */
interface Props {
  params: Promise<{ room: string }>;
}
const LINES: Record<RoomId, string> = {
  hall: 'Two stuffed bears, a red carpet, and the general at its end with his cigar.',
  works: 'Robots build parts for racers and rockets under a great picture of happy workers.',
  pit: 'Under a rocket that never flew, old cosmonauts play chess beside a Saturn of light.',
};
const known = (room: string): room is RoomId => (ROOM_IDS as string[]).includes(room);

export const dynamicParams = false;
export const generateStaticParams = () => ROOM_IDS.map((room) => ({ room }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { room } = await params;
  if (!known(room)) return {};
  return { title: `${PLANS[room].name} · Space Robots`, description: LINES[room] };
}

export default async function CommuneRoomPage({ params }: Props) {
  const { room } = await params;
  if (!known(room)) notFound();
  return <CommuneRoom key={room} room={room} />;
}
