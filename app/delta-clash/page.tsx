import type { Metadata } from 'next';

import Arena from '@/components/Arena';

/** Delta Clash on its own, full screen, no app around it and no login (lib/drive-site.ts). */
export const metadata: Metadata = {
  title: 'Delta Clash',
  description:
    'A sand-ring fighting game: you are Rusty, a robot with a sword and shield, against waves of goblins, lizardmen, cactus boxers and robots, and the Delta Heroes one by one.',
};

export default function DeltaClashPage() {
  return <Arena site />;
}
