'use client';

/**
 * Jack's morning yoga on the roof over his lake (docs/specs/drive-jack-yoga.md): you look on, go round
 * them and come closer, while the coach shouts and the band plays. Nothing to win, nothing is saved.
 */

import { useState } from 'react';
import MorningView, { Dusk, small } from '@/components/lake/MorningView';
import type { YogaStatus } from '@/components/lake/yoga-scene';
import { Said } from '@/components/story/hud';
import WaitLink from '@/components/WaitLink';
import { ROAM_HREF } from '@/lib/art/space-robots';

export default function JackYoga() {
  const [status, setStatus] = useState<YogaStatus | null>(null);
  const said = status?.said;
  return (
    <MorningView
      name="yoga"
      line="Up to the roof"
      open={status !== null}
      make={async (canvas, gone) => {
        // three.js is loaded only here, in the browser.
        const { YogaScene } = await import('@/components/lake/yoga-scene');
        if (gone()) return null;
        const scene = new YogaScene(canvas);
        scene.onStatus = setStatus;
        return scene;
      }}
      leave={
        <WaitLink href={ROAM_HREF} line="All places" style={small}>
          All places
        </WaitLink>
      }
    >
      {said && (
        <>
          <Dusk />
          <Said who={said.who} text={said.text} film />
        </>
      )}
    </MorningView>
  );
}
