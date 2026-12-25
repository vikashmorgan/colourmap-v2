import type { Metadata } from 'next';

import LizardRide from '@/components/LizardRide';

/** The lizard ride as a game of its own (docs/specs/drive-lizard.md, "Lizard Rider"). */
export const metadata: Metadata = {
  title: 'Lizard Rider',
  description:
    'Ride a fire-spitting robot lizard over the dunes of Mars, against space crabs and termites.',
};

export default async function LizardRiderPage({
  searchParams,
}: {
  searchParams: Promise<{ boss?: string }>;
}) {
  // ?boss=1 starts at the hunt for Emperor Tantrum (docs/specs/drive-tantrum.md).
  return <LizardRide game boss={(await searchParams).boss === '1'} />;
}
