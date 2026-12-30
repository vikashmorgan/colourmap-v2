import type { Metadata } from 'next';

import JackFloat from '@/components/JackFloat';

/** Crocodile Jack on a wooden platform on his lake (docs/specs/drive-jack-float.md). */
export const metadata: Metadata = {
  title: 'Jack’s Yoga on the Water',
  description:
    'Crocodile Jack on one leg on a wooden platform on his lake, women who stretch round him, and his men on guard.',
};

export default function JackFloatPage() {
  return <JackFloat />;
}
