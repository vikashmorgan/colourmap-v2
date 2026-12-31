'use client';

/**
 * Choose your racer (docs/specs/drive-bike-racers.md, "Choose your racer"). Asked 2026-12-29: "And choose
 * ur racer option". One big racer at a time on their own bike, as in the garage; from here straight to
 * the race, or to the garage for another bike.
 */

import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { Workshop } from '@/components/robot-builder/Workshop';
import { loadCoat } from '@/lib/art/bikes';
import {
  bikeFor,
  keepRacer,
  RACER_IDS,
  type RacerId,
  racerOf,
  rideName,
  rideOf,
} from '@/lib/art/racers';
import { loadRobot, meetRobot } from '@/lib/my-robot';
import { GARAGE_CSS, Step } from './BikeGarage';
import type { GarageScene, Parked } from './garage-scene';

const CSS = `
  .garage.garage-racer:not(.garage-fitting) { width: min(560px, calc(100% - 32px)); grid-template-columns: 1fr 1fr; gap: 12px }
  .garage.garage-racer:not(.garage-fitting) .garage-name { grid-column: 1 / -1 }
  @media (max-width: 760px), (max-aspect-ratio: 5/6) { .garage.garage-racer:not(.garage-fitting) { width: calc(100% - 16px) } }
  @media (max-height: 520px) {
    .garage.garage-racer:not(.garage-fitting) { width: min(640px, calc(100% - 32px)); grid-template-columns: 1fr 1fr 1fr }
    .garage.garage-racer:not(.garage-fitting) .garage-name { grid-column: auto }
  }
`;
const AREAS = [{ id: 'racer', name: 'Racer', lamp: 'var(--paint)' }] as const;
const PARTS = [{ name: 'Racer', choices: null }];

const parked = (rider: RacerId): Parked => {
  return { bike: rideOf(rider), coat: loadCoat(bikeFor(rider)), place: 'mars', rider };
};

export default function RacerChoice({
  racer: first,
  onRace,
  onBike,
  leave,
}: {
  /** The one you had. */
  racer: RacerId;
  /** Off to the grid on the bike they stand on. */
  onRace: (racer: RacerId) => void;
  /** To the garage with them. */
  onBike: (racer: RacerId) => void;
  /** The way back, for the header. */
  leave: ReactNode;
}) {
  const [racer, setRacer] = useState(first);
  const scene = useRef<GarageScene | null>(null);
  const now = useRef(first);
  const step = useCallback((by: number) => {
    const n = RACER_IDS.length;
    now.current = RACER_IDS[(RACER_IDS.indexOf(now.current) + by + n) % n];
    setRacer(now.current);
    scene.current?.setRobot(parked(now.current));
  }, []);

  // three.js is loaded only here, in the browser.
  const open = useCallback(async () => {
    const [{ GarageScene }] = await Promise.all([import('./garage-scene'), meetRobot()]);
    return (canvas: HTMLCanvasElement) => {
      scene.current = new GarageScene(canvas, parked(now.current));
      return scene.current;
    };
  }, []);

  // While you choose, no key reaches the game behind; the arrows bring the one before or after.
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      e.stopPropagation();
      if (e.defaultPrevented) return;
      if (e.key === 'ArrowLeft') step(-1);
      if (e.key === 'ArrowRight') step(1);
    };
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, [step]);

  const { name, line, own } = racerOf(racer);
  const take = (go: (racer: RacerId) => void) => () => {
    keepRacer(racer);
    go(racer);
  };
  return (
    <Workshop
      title="Choose your racer"
      away
      label={`${name} on ${rideName(racer)}. Drag to turn them.`}
      loading="Calling your racer"
      paint={own?.coat.main ?? loadRobot().main}
      areas={AREAS}
      area="racer"
      parts={PARTS}
      part="Racer"
      onOpen={() => {}}
      open={open}
      actions={leave}
    >
      <style>{GARAGE_CSS + CSS}</style>
      <section className="garage garage-racer" aria-label={name} data-over="foot">
        <div className="garage-name">
          <Step to="Previous" what="racer" onStep={() => step(-1)} />
          <div aria-live="polite">
            <h2>{name}</h2>
            <p>{line}</p>
          </div>
          <Step to="Next" what="racer" onStep={() => step(1)} />
        </div>
        <button type="button" className="garage-fit" onClick={take(onBike)}>
          Change bike
        </button>
        <button type="button" className="garage-go" onClick={take(onRace)}>
          Race
        </button>
      </section>
    </Workshop>
  );
}
