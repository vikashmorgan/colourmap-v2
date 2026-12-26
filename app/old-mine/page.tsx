import type { Metadata } from 'next';

import OldMine from '@/components/OldMine';

/** The old mine by its own address (docs/specs/drive-space.md, "The old mine"). */
export const metadata: Metadata = {
  title: 'The Old Mine',
  description:
    'Walk into an old mine on Mars: carts on rails, tired timber and a lamp in the dust.',
};

export default function OldMinePage() {
  return <OldMine />;
}
