import type { Metadata } from 'next';

import JazzCellar from '@/components/JazzCellar';

/** The jazz bar under the Mars city (docs/specs/drive-jazz-bars.md). */
export const metadata: Metadata = {
  title: 'Jazz cellar · Space Robots',
  description: 'Under the streets of the Mars city, a band plays in the mouth of a great pipe.',
};

export default function JazzCellarPage() {
  return <JazzCellar />;
}
