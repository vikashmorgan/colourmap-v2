'use client';

/**
 * Meeting Jack at his yoga on the water (docs/specs/drive-jack-float.md): you come over the jetty, he
 * holds his pose and speaks to you. The story mounts it with his words; alone it is its own page, to
 * look at.
 */

import { useEffect, useState } from 'react';
import MorningView, { Dusk, small } from '@/components/lake/MorningView';
import { pill, Said } from '@/components/story/hud';
import WaitLink from '@/components/WaitLink';
import { ROAM_HREF } from '@/lib/art/space-robots';
import { tap } from '@/lib/hooks/tap';

/** For a story that mounts it. */
export interface FloatMount {
  /** What is said, one after the other; you go on with a tap or Enter. */
  talk?: { who?: string; text: string }[];
  /** After the last of it. */
  onDone?: () => void;
  /** Leave, in place of the way back to all places. */
  onLeave?: () => void;
  /** The story plays its own music. */
  quiet?: boolean;
}

export default function JackFloat({ talk = [], onDone, onLeave, quiet }: FloatMount) {
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(0);
  const said = open ? talk[at] : undefined;
  const last = at >= talk.length - 1;
  const more = open && (said !== undefined || onDone !== undefined) && !(last && !onDone);
  const goOn = () => {
    if (last) onDone?.();
    else setAt(at + 1);
  };

  useEffect(() => {
    if (!more) return;
    const down = (e: KeyboardEvent) => {
      // A button that has the focus is pressed by Enter already.
      if (e.key === 'Enter' && !e.repeat && !(e.target instanceof HTMLButtonElement)) goOn();
    };
    window.addEventListener('keydown', down);
    return () => window.removeEventListener('keydown', down);
  });

  return (
    <MorningView
      name="float"
      line="Out on the water"
      open={open}
      quiet={quiet}
      make={async (canvas, gone) => {
        // three.js is loaded only here, in the browser.
        const { FloatScene } = await import('@/components/lake/float-scene');
        if (gone()) return null;
        const scene = new FloatScene(canvas);
        scene.onOpen = () => setOpen(true);
        return scene;
      }}
      leave={
        onLeave ? (
          <button type="button" {...tap(onLeave)} style={small}>
            Leave
          </button>
        ) : (
          <WaitLink href={ROAM_HREF} line="All places" style={small}>
            All places
          </WaitLink>
        )
      }
    >
      {said && (
        <>
          <Dusk />
          <Said {...said} film />
        </>
      )}
      {more && (
        <button
          type="button"
          {...tap(goOn)}
          style={{
            ...pill,
            position: 'absolute',
            right: 16,
            bottom: 'calc(24px + env(safe-area-inset-bottom))',
          }}
        >
          Go on
        </button>
      )}
    </MorningView>
  );
}
