import type { Metadata } from 'next';

import JackLake from '@/components/JackLake';

/** Crocodile Jack at home, on his lake on Mars (docs/specs/drive-jack-lake.md). */
export const metadata: Metadata = {
  title: 'Jack’s Lake',
  description: 'Walk over the jetty to the house on the green water, and meet Crocodile Jack.',
};

export default function JacksLakePage() {
  return <JackLake />;
}
