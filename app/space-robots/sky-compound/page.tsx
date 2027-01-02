import type { Metadata } from 'next';

import SkyCompound from '@/components/SkyCompound';

/** The company behind Sky Maps as a place (docs/specs/drive-sky-compound.md). */
export const metadata: Metadata = {
  title: 'Sky Maps compound · Space Robots',
  description: 'Six domes where the aliens think about Sky Maps: one for each part of the work.',
};

export default function SkyCompoundPage() {
  return <SkyCompound />;
}
