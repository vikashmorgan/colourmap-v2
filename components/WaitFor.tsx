'use client';

/**
 * The atom over a game that builds itself in one go (docs/specs/drive-waiting.md): it is on the screen
 * before the building starts, and goes once the game's picture runs smoothly.
 */

import { createContext, type ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import AtomWait from '@/components/AtomWait';
import { painted } from '@/components/space/first-picture';
import { rushing } from '@/components/space/LaunchRush';

/** So many frames in a row, none longer than this (ms), and it runs. */
const FRAMES = 3;
const LONG = 120;
/** A slow device is not kept waiting for ever (ms). */
const MOST = 6000;

const Here = createContext(() => {});
/** For the game inside: call it when it has something to show before its own picture runs, as a choice
 * to make or an atom of its own. */
export const useHere = () => useContext(Here);

export default function WaitFor({ line, children }: { line: string; children: ReactNode }) {
  // Flying out of the mothership, the light of the launch covers it already.
  const [at, setAt] = useState<'atom' | 'building' | 'running'>(() =>
    rushing() ? 'running' : 'atom',
  );

  const here = useCallback(() => setAt('running'), []);

  useEffect(() => {
    if (at !== 'atom') return;
    let gone = false;
    void painted().then(() => {
      if (!gone) setAt('building');
    });
    return () => {
      gone = true;
    };
  }, [at]);

  useEffect(() => {
    if (at !== 'building') return;
    let raf = 0;
    let good = 0;
    const from = performance.now();
    let last = from;
    const look = () => {
      const now = performance.now();
      good = now - last < LONG ? good + 1 : 0;
      last = now;
      if (good > FRAMES || now - from > MOST) setAt('running');
      else raf = requestAnimationFrame(look);
    };
    raf = requestAnimationFrame(look);
    return () => cancelAnimationFrame(raf);
  }, [at]);

  return (
    <>
      <Here.Provider value={here}>{at !== 'atom' && children}</Here.Provider>
      <AtomWait screen line={line} done={at === 'running'} />
    </>
  );
}
