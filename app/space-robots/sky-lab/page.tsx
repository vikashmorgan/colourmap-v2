import type { Metadata } from 'next';

import SkyLab from '@/components/SkyLab';

/** Where the aliens work on Sky Maps (docs/specs/drive-sky-lab.md). */
export const metadata: Metadata = {
  title: 'Sky Maps lab · Space Robots',
  description: 'Six benches with screens that float in the air, where the aliens work on Sky Maps.',
};

export default function SkyLabPage() {
  return <SkyLab />;
}
