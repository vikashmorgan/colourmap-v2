import type { Metadata } from 'next';

import SmallRobots from '@/components/SmallRobots';

/** Put a small robot together, and take it along (docs/specs/drive-small-robots.md). */
export const metadata: Metadata = {
  title: 'Small Robots',
  description:
    'Put a small robot together: its head, its backpack, its paint and the way it walks. Clear the mine and it comes with you.',
};

export default function SmallRobotsPage() {
  return <SmallRobots />;
}
