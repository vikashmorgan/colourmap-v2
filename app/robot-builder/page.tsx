import type { Metadata } from 'next';

import RobotBuilder from '@/components/RobotBuilder';

/** Build your own robot on Mars (docs/specs/drive-robot-builder.md). */
export const metadata: Metadata = {
  title: 'Robot Builder',
  description:
    'Build your own robot on Mars: choose its head, body, clothes, jetpack and paint, and spin it round.',
};

export default function RobotBuilderPage() {
  return <RobotBuilder />;
}
