import type { Metadata } from 'next';

import JackYoga from '@/components/JackYoga';

/** Crocodile Jack's lesson on his roof, one morning (docs/specs/drive-jack-yoga.md). */
export const metadata: Metadata = {
  title: 'Jack’s Morning Yoga',
  description:
    'Crocodile Jack on one leg on the roof over his lake, and a banana who shouts at him.',
};

export default function JackYogaPage() {
  return <JackYoga />;
}
