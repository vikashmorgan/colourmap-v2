'use client';

/**
 * Choose your racer (docs/specs/drive-bike-racers.md, "Choose your racer"). Asked 2026-12-29: "And choose
 * ur racer option". One big racer at a time on their own bike, as in the garage; from here straight to
 * the race, or to the garage for another bike.
 */

import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { Workshop } from '@/components/robot-builder/Workshop';
import { type BikeCoat, type BikeId, keepCoat, loadCoat } from '@/lib/art/bikes';
import {
  bikeFor,
  keepRacer,
  RACER_IDS,
  type RacerId,
  racerOf,
  randomRacer,
  rideName,
  rideOf,
} from '@/lib/art/racers';
import type { RobotBuild } from '@/lib/art/robot-build';
import { bikeLikeShip, goesWith, robotLikeShip } from '@/lib/art/robot-ship';
import { keepRobot, loadRobot, meetRobot } from '@/lib/my-robot';
import { loadSpaceDesign } from '@/lib/my-ship';
import { GARAGE_CSS, Step } from './BikeGarage';
import type { GarageScene, Parked } from './garage-scene';

const CSS = `
  .garage.garage-racer:not(.garage-fitting) { width: min(560px, calc(100% - 32px)); grid-template-columns: 1fr 1fr; gap: 12px }
  .garage.garage-racer:not(.garage-fitting) .garage-name { grid-column: 1 / -1 }
  .garage-extra { grid-column: 1 / -1 }
  .garage-extra[aria-pressed='true'] { border-color: #f2ac3a; background: #F5ECDC; color: #5C3018 }
  @media (max-width: 760px), (max-aspect-ratio: 5/6) { .garage.garage-racer:not(.garage-fitting) { width: calc(100% - 16px) } }
  @media (max-height: 520px) {
    .garage.garage-racer:not(.garage-fitting) { width: min(640px, calc(100% - 32px)); grid-template-columns: 1.4fr 1fr 1fr 1fr }
    .garage.garage-racer:not(.garage-fitting) .garage-name, .garage-extra { grid-column: auto }
  }
`;
const AREAS = [{ id: 'racer', name: 'Racer', lamp: 'var(--paint)' }] as const;
const PARTS = [{ name: 'Racer', choices: null }];

const parked = (rider: RacerId): Parked => {
  return { bike: rideOf(rider), coat: loadCoat(bikeFor(rider)), place: 'mars', rider };
};

const sameCoat = (a: BikeCoat, b: BikeCoat) => JSON.stringify(a) === JSON.stringify(b);
/** Whether your robot and the bike under it wear the paint of your ship. */
function wearsShip() {
  const look = loadSpaceDesign();
  const coat = loadCoat(bikeFor('you'));
  return goesWith(loadRobot(), look) && sameCoat(bikeLikeShip(coat, look), coat);
}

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
  const show = useCallback((id: RacerId) => {
    now.current = id;
    setRacer(id);
    scene.current?.setRobot(parked(id));
  }, []);
  const step = useCallback(
    (by: number) => {
      const n = RACER_IDS.length;
      show(RACER_IDS[(RACER_IDS.indexOf(now.current) + by + n) % n]);
    },
    [show],
  );

  // Your robot in the colours of your ship, and back to its own as long as you are here.
  const [matched, setMatched] = useState(false);
  const [before, setBefore] = useState<{
    robot: RobotBuild;
    bike: BikeId;
    coat: BikeCoat;
  } | null>(null);
  useEffect(() => setMatched(wearsShip()), []);
  const match = () => {
    if (matched) {
      if (!before) return;
      keepRobot(before.robot);
      keepCoat(before.bike, before.coat);
      setBefore(null);
    } else {
      const look = loadSpaceDesign();
      const [robot, bike] = [loadRobot(), bikeFor('you')];
      const coat = loadCoat(bike);
      setBefore({ robot, bike, coat });
      keepRobot(robotLikeShip(robot, look));
      keepCoat(bike, bikeLikeShip(coat, look));
    }
    setMatched(!matched);
    show('you');
  };

  // three.js is loaded only here, in the browser.
  const open = useCallback(async () => {
    const [{ GarageScene }] = await Promise.all([import('./garage-scene'), meetRobot()]);
    return (canvas: HTMLCanvasElement) => {
      // Your account may have brought a newer robot.
      setMatched(wearsShip());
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
        {racer === 'you' ? (
          <button
            type="button"
            className="garage-extra"
            aria-pressed={matched}
            disabled={matched && !before}
            onClick={match}
          >
            In your ship’s colours
          </button>
        ) : (
          <button
            type="button"
            className="garage-extra"
            onClick={() => show(randomRacer(now.current))}
          >
            Random racer
          </button>
        )}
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
