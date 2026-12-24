import type { Metadata } from 'next';

import BladeDuel from '@/components/BladeDuel';

export const metadata: Metadata = {
  title: 'Light blade',
  description:
    'Fight with a light blade in the pirates’ ball room: crabs, then the pirate guards, then Eclipse. Flip, cut, and push the light your cuts leave hanging.',
};

export default function BladePage() {
  return <BladeDuel />;
}
