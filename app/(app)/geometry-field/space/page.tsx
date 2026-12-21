import type { Metadata } from 'next';

import SpaceFlight from '@/components/SpaceFlight';

export const metadata: Metadata = {
  title: 'Space',
  description:
    'A fleet battle in a night sky: fly your chrome ship with your squadron against pirate gunships and Sputnik drones, between two motherships and an asteroid field.',
};

export default function SpacePage() {
  return <SpaceFlight />;
}
