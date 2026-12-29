import type { Metadata } from 'next';

import MafiaRestaurant from '@/components/MafiaRestaurant';

/** Where the Robot Mafia eats (docs/specs/drive-mafia-restaurant.md). */
export const metadata: Metadata = {
  title: 'Mafia restaurant · Space Robots',
  description: 'An old Italian restaurant in the Mars city, in the light of an old photograph.',
};

export default function MafiaRestaurantPage() {
  return <MafiaRestaurant />;
}
