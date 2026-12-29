import type { Metadata, Viewport } from 'next';

import SpaceFlight from '@/components/SpaceFlight';
import { SpaceOffline } from '@/components/space/SpaceOffline';
import WaitFor from '@/components/WaitFor';

/**
 * The space game on its own, full screen, playable offline once opened (docs/specs/drive-space.md,
 * "Offline"): its own home-screen manifest, and a service worker that keeps the page and its files.
 */
export const metadata: Metadata = {
  title: 'Space',
  description:
    'A fleet battle in a night sky: fly your ship with your squadron against the pirates. Plays offline once opened.',
  manifest: '/space.webmanifest',
  appleWebApp: { capable: true, title: 'Space', statusBarStyle: 'black-translucent' },
};

export const viewport: Viewport = {
  themeColor: '#0b0907',
};

export default function SpacePlayPage() {
  return (
    <>
      <SpaceOffline />
      <WaitFor line="Warming up the engines">
        <SpaceFlight />
      </WaitFor>
    </>
  );
}
