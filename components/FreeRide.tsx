'use client';

/** A free ride over Mars: what you chose, from where you chose (docs/specs/drive-free-roam.md). */

import dynamic from 'next/dynamic';
import { useMemo } from 'react';
import { type RoamRide, roamingOf } from '@/lib/art/free-roam';

const BikeRide = dynamic(() => import('@/components/BikeRide'));
const VeloRide = dynamic(() => import('@/components/VeloRide'));
const LizardRide = dynamic(() => import('@/components/LizardRide'));
const GlideRide = dynamic(() => import('@/components/GlideRide'));

export default function FreeRide({ on: ride, from }: { on: RoamRide; from: string }) {
  // The same object for as long as you are on this ride: a new one would begin it again.
  const { on, begin } = useMemo(() => roamingOf(ride, from), [ride, from]);
  const walk = useMemo(
    () => (on === 'lizard' || on === 'snail' || on === 'foot' ? { on, begin } : null),
    [on, begin],
  );
  const roam = useMemo(() => ({ begin }), [begin]);
  if (walk) return <LizardRide roam={walk} />;
  if (on === 'bike') return <BikeRide roam={roam} />;
  if (on === 'velo') return <VeloRide roam={roam} />;
  if (on === 'megalodon' || on === 'seahorse' || on === 'ship')
    return <GlideRide on={on} begin={begin} />;
  return null;
}
