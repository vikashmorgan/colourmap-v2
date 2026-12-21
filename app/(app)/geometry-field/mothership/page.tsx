import type { Metadata } from 'next';

import Mothership from '@/components/Mothership';

export const metadata: Metadata = {
  title: 'Mothership',
  description:
    'Walk inside the Rebel mothership: the takeoff hall with its ships and triangle gate, the command room, the sacred room and the temple below, or the pirates’ ball room.',
};

export default function MothershipPage() {
  return <Mothership />;
}
