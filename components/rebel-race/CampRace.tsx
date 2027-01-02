'use client';

/**
 * The race round the Rebel camp as a page of its own (docs/specs/drive-camp-race.md): you ride it with the
 * same buttons as the bikers' race, see what place you made, and may go again.
 */

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { pill, Stage } from '@/components/story/hud';
import StoryRace, { type MakeRace } from '@/components/story/StoryRace';
import { PLACES } from '@/lib/art/gang-race';

const campRace = async (): Promise<MakeRace> => {
  const { CampRaceScene } = await import('./race-scene');
  return (canvas, world) => new CampRaceScene(canvas, { world });
};

export default function CampRace() {
  const router = useRouter();
  const [round, setRound] = useState(0);
  const [place, setPlace] = useState<number | null>(null);
  const leave = () => router.push('/space-robots');
  if (place === null)
    return (
      <StoryRace
        key={round}
        race={campRace}
        line="Round the camp, over the green river"
        tune="steady"
        onEnd={setPlace}
        onLeave={leave}
      />
    );
  return (
    <Stage>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'grid',
          placeContent: 'center',
          justifyItems: 'center',
          gap: 24,
          textAlign: 'center',
        }}
      >
        <p style={{ margin: 0, fontSize: 48, lineHeight: 1.2 }}>
          {place === 1 ? 'First home' : `${PLACES[place]} home`}
        </p>
        <div style={{ display: 'flex', gap: 16 }}>
          <button
            type="button"
            style={pill}
            onClick={() => {
              setPlace(null);
              setRound((n) => n + 1);
            }}
          >
            Race again
          </button>
          <button type="button" style={pill} onClick={leave}>
            Leave
          </button>
        </div>
      </div>
    </Stage>
  );
}
