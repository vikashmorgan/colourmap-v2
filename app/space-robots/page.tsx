import type { Metadata } from 'next';

import SpaceRobots from '@/components/SpaceRobots';

/** The main menu of the whole game, full screen, no login (docs/specs/drive-main-menu.md). */
export const metadata: Metadata = {
  title: 'Space Robots',
  description: 'A robot with a man’s memories, lost on Mars. Play the story, or roam free.',
};

export default function SpaceRobotsPage() {
  return <SpaceRobots />;
}
