import type { Metadata } from 'next';

import Arena from '@/components/Arena';

export const metadata: Metadata = {
  title: 'Arena',
  description:
    'A sand ring where you fight as Rusty with a sword and shield against robots, goblins and lizardmen, or watch the three teams fight each other.',
};

export default function ArenaPage() {
  return <Arena />;
}
