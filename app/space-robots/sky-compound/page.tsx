import type { Metadata } from 'next';
import { Cormorant_Garamond } from 'next/font/google';

import SkyCompound from '@/components/SkyCompound';

/** The letters of the questions, as on the page that understands you. The bubbles in the scene find them
 * by this element's id (components/sky-lab/notes.ts). */
const ask = Cormorant_Garamond({
  subsets: ['latin'],
  weight: '600',
  style: 'italic',
  variable: '--font-ask',
});

/** The company behind Sky Maps as a place (docs/specs/drive-sky-compound.md). */
export const metadata: Metadata = {
  title: 'Sky Maps compound · Space Robots',
  description: 'Six domes where the aliens think about Sky Maps: one for each part of the work.',
};

export default function SkyCompoundPage() {
  return (
    <div id="letters" className={ask.variable}>
      <SkyCompound />
    </div>
  );
}
