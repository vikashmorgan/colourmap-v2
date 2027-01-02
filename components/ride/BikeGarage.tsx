'use client';

/**
 * The garage: choose your hover bike and its paint (docs/specs/drive-bike.md, "The garage"). Asked
 * 2026-12-27: "a cool dynamic menu, just like a robot creator for the bike selector, where we can choose
 * the color". One big bike at a time (2026-12-28: "One bike at a time large view"); its paint and parts
 * are in the robot builder's own menu, which you take out for it.
 */

import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { picture } from '@/components/robot-builder/Drawing';
import { Box, Choices, MixPot, Pot, Workshop } from '@/components/robot-builder/Workshop';
import {
  BIKE_CORES,
  BIKE_FINISHES,
  BIKE_FORKS,
  BIKE_LAMPS,
  BIKE_LIGHTS,
  BIKE_NOSES,
  BIKE_PIPES,
  BIKE_PROWS,
  BIKE_REARS,
  BIKE_TAILS,
  BIKE_TANKS,
  BIKES,
  type BikeCoat,
  type BikeFeel,
  type BikeId,
  bikeOf,
  hasForks,
  hasProw,
  isRoadBike,
  keepBike,
  keepCoat,
  loadCoat,
  OWN_COAT,
} from '@/lib/art/bikes';
import { type RacerId, racerOf } from '@/lib/art/racers';
import { PAINTS, PLACES, type RobotBuild } from '@/lib/art/robot-build';
import { loadRobot, meetRobot } from '@/lib/my-robot';
import type { GarageScene } from './garage-scene';

const AREAS = [
  { id: 'paint', name: 'Paint', lamp: 'var(--paint)' },
  { id: 'parts', name: 'Parts', lamp: '#c8743a' },
  { id: 'lights', name: 'Lights', lamp: '#ff8a3a' },
  { id: 'place', name: 'Place', lamp: '#8fb0b0' },
] as const;
type Area = (typeof AREAS)[number]['id'];

/** What you can compare them by, each against the best of the nine. */
const GAUGES: { name: string; of: (f: BikeFeel) => number }[] = [
  { name: 'Speed', of: (f) => f.cruise },
  { name: 'Start', of: (f) => f.pickUp },
  { name: 'Boost', of: (f) => f.boost.speed * f.boost.time },
  { name: 'Turning', of: (f) => f.turn },
  { name: 'Leap', of: (f) => f.leap },
];
const share = (of: (f: BikeFeel) => number, f: BikeFeel) =>
  Math.round((of(f) / Math.max(...BIKES.map((b) => of(b.feel)))) * 100);

/** Also the look of RacerChoice. */
export const GARAGE_CSS = `
  .rb-area { flex: 1 1 0; width: auto; min-width: 0 }
  .rb-box > span { font-size: 14px }
  .rb-choices { box-sizing: border-box; padding-bottom: 16px }
  .garage { position: absolute; left: 0; right: 0; bottom: calc(16px + env(safe-area-inset-bottom)); z-index: 1; box-sizing: border-box; display: grid; grid-template-columns: 1fr 1fr; gap: 12px; width: min(560px, calc(100% - 32px)); margin: 0 auto; padding: 16px; border: 1px solid rgba(245,236,220,.35); border-radius: 16px; background: rgba(28,18,12,.82) }
  .garage-name { grid-column: 1 / -1; text-align: center }
  .garage h2 { margin: 0; font-size: 32px; font-weight: 700; line-height: 1.2; white-space: nowrap }
  .garage p { margin: 0; font-size: 20px; line-height: 1.2; color: #ffc27a }
  .garage dl { grid-column: 1 / -1; display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; margin: 0; font-size: 14px; line-height: 1.2; text-align: center }
  .garage dl > div { display: grid; gap: 4px }
  .garage dd { margin: 0; height: 8px; border-radius: 4px; background: rgba(245,236,220,.2) }
  .garage dd i { display: block; height: 100%; border-radius: 4px; background: #f2ac3a; transition: width .5s cubic-bezier(.2,.8,.2,1) }
  .garage button { min-height: 56px; padding: 0; border: 1px solid rgba(245,236,220,.35); border-radius: 8px; background: #35291f; color: #F5ECDC; font: inherit; font-size: 16px; cursor: pointer }
  .garage .garage-go { border-color: #150e09; background: #f2ac3a; color: #3d1e0d; font-size: 24px; font-weight: 700; line-height: 1.2; box-shadow: 0 4px 0 #150e09 }
  .garage button:active { transform: translateY(2px); box-shadow: none }
  .garage .garage-step { position: fixed; top: 40%; z-index: 1; display: grid; place-items: center; width: 72px; height: 96px; border-radius: 16px; background: rgba(28,18,12,.82) }
  .garage-previous { left: 16px }
  .garage-next { right: 16px }
  .garage-fitting { right: 424px; width: auto; margin: 0 16px; grid-template-columns: 1fr 160px; align-items: center }
  .garage-fitting .garage-name { grid-column: auto; text-align: left }
  .garage-fitting h2 { font-size: 24px }
  .garage-fitting p { font-size: 16px }
  .garage-tools { position: sticky; top: 0; z-index: 1; display: grid; grid-template-columns: 1fr 1fr; gap: 4px; padding: 4px 8px; background: #1a120d }
  @media (max-width: 760px), (max-aspect-ratio: 5/6) {
    .rb-panel { height: 58%; max-height: none }
    .garage { bottom: calc(8px + env(safe-area-inset-bottom)); width: calc(100% - 16px); padding: 12px }
    .garage dl { gap: 4px; font-size: 13px }
    .garage:not(.garage-fitting) .garage-name { display: grid; grid-template-columns: 64px 1fr 64px; align-items: center }
    .garage .garage-step { position: static; width: 64px; height: 64px; background: #35291f }
    .garage h2 { font-size: 24px }
    .garage p { font-size: 16px }
    .garage-fitting { right: 0; bottom: calc(max(340px, 58%) + 4px); width: auto; margin: 0 8px; padding: 8px; grid-template-columns: 1fr 104px }
    .garage-fitting h2 { font-size: 20px }
    .garage-fitting p { font-size: 14px }
  }
  @media (max-width: 380px) { .rb-box > span { font-size: 13px } }
  @media (max-height: 700px) { .garage-tools { position: static } }
  @media (min-width: 961px) and (min-aspect-ratio: 5/6) {
    .garage:not(.garage-fitting) { width: min(1120px, calc(100% - 32px)); grid-template-columns: auto 1fr 168px 200px; gap: 24px; align-items: center }
    .garage:not(.garage-fitting) .garage-name, .garage dl { grid-column: auto }
    .garage h2 { font-size: 24px }
    .garage p { font-size: 16px }
    .garage-name { min-width: 192px }
  }
  @media (max-height: 520px) {
    .garage dl { display: none }
    .garage { bottom: 8px; padding: 8px }
    .garage:not(.garage-fitting) { width: min(640px, calc(100% - 32px)); grid-template-columns: 1fr 1fr 1fr; align-items: center }
    .garage:not(.garage-fitting) .garage-name { grid-column: auto }
    .garage h2 { font-size: 20px }
    .garage p { font-size: 14px }
  }
  @media (prefers-reduced-motion: reduce) { .garage dd i { transition: none } }
`;

/** Its picture on the shelf, cut out: `cruiser`, `rocket-missile`, `lamp-ring` … */
const shelf = (name: string) => `/space-robots/bikes/shelf/${name}.webp`;

/** A box for each, the one you have lit. `kind`: what its pictures are called, when it has them. */
const list = <Id extends string>(
  all: readonly { id: Id; name: string; hex?: string }[],
  now: Id,
  pick: (id: Id) => void,
  kind?: string,
) => (
  <Choices>
    {all.map(({ id, name, hex }) => (
      <Box
        key={id}
        hex={hex}
        pic={kind && shelf(`${kind}-${id}`)}
        on={id === now}
        onPick={() => pick(id)}
      >
        {name}
      </Box>
    ))}
  </Choices>
);

/** The bike (or `what`) before or after this one. */
export function Step({
  to,
  what = 'bike',
  onStep,
}: {
  to: 'Previous' | 'Next';
  what?: string;
  onStep: () => void;
}) {
  return (
    <button
      type="button"
      className={`garage-step garage-${to.toLowerCase()}`}
      aria-label={`${to} ${what}`}
      onClick={onStep}
    >
      <svg aria-hidden="true" width="32" height="32" viewBox="0 0 20 20">
        <path
          d={to === 'Next' ? 'M5 2 L17 10 L5 18 Z' : 'M15 2 L3 10 L15 18 Z'}
          fill="currentColor"
        />
      </svg>
    </button>
  );
}

/** How it turns to show each part you swap (radians; 0 looks at you). */
const SEEN: Record<string, number> = {
  'Rear reactor': 2.75,
  'Reactor light': 2.95,
  Exhausts: 2.05,
  'Front rocket': 0.85,
  Nose: 0.45,
  'Front bars': 1.35,
  Tank: 1.2,
  Tail: 2.3,
};

/** How a bike stands when you choose it. */
const FRONT = 0.42;

const one = <T,>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];

export default function BikeGarage({
  bike: first,
  rider = 'you',
  go,
  onGo,
  leave,
}: {
  /** The one you had. */
  bike: BikeId;
  /** Who sits on it. */
  rider?: RacerId;
  /** The words on the button that takes you off on it, and what it does. */
  go: string;
  onGo: (id: BikeId) => void;
  /** The way back, for the header. */
  leave: ReactNode;
}) {
  const [bike, setBike] = useState(first);
  const [coat, setCoat] = useState<BikeCoat>(() => loadCoat(first));
  const [place, setPlace] = useState<RobotBuild['place']>('mars');
  const [area, setArea] = useState<Area>('paint');
  /** At work on its paint and parts, rather than choosing it. */
  const [fitting, setFitting] = useState(false);
  const [part, setPart] = useState('Colour 1');
  const scene = useRef<GarageScene | null>(null);
  const now = useRef({ bike, coat, place, rider });

  /** Shows it on the plate, and keeps the paint of this bike. */
  const show = (next: Partial<typeof now.current>) => {
    now.current = { ...now.current, ...next };
    setBike(now.current.bike);
    setCoat(now.current.coat);
    setPlace(now.current.place);
    scene.current?.setRobot(now.current);
  };
  const paint = (next: Partial<BikeCoat>) => {
    const all = { ...now.current.coat, ...next };
    keepCoat(bike, all);
    show({ coat: all });
  };

  /** Puts the machine away, and turns the bike to the front again. */
  const done = () => {
    setFitting(false);
    scene.current?.face(FRONT);
  };
  const mount = (id: BikeId) => show({ bike: id, coat: loadCoat(id) });
  const at = BIKES.findIndex((b) => b.id === bike);
  const step = (by: number) => mount(BIKES[(at + by + BIKES.length) % BIKES.length].id);

  // three.js is loaded only here, in the browser.
  const open = useCallback(async () => {
    const [{ GarageScene }] = await Promise.all([import('./garage-scene'), meetRobot()]);
    return (canvas: HTMLCanvasElement) => {
      scene.current = new GarageScene(canvas, now.current);
      return scene.current;
    };
  }, []);

  // While you choose, no key reaches the game behind. React has heard it by then: the arrow keys turn the
  // bike when you are on it, and else bring the one before or after.
  const flick = useRef(step);
  flick.current = fitting ? () => {} : step;
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      e.stopPropagation();
      if (e.defaultPrevented) return;
      if (e.key === 'ArrowLeft') flick.current(-1);
      if (e.key === 'ArrowRight') flick.current(1);
    };
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, []);

  const { name, best, line, feel } = bikeOf(bike);
  const own = bike === 'racer' ? loadRobot().main : bikeOf(bike).own;
  const pots = (key: 'main' | 'second') => (
    <Choices>
      <Box hex={bikeOf(bike).own} on={coat[key] === null} onPick={() => paint({ [key]: null })}>
        As it came
      </Box>
      {PAINTS.map((p) => (
        <Pot
          key={p.hex}
          name={p.name}
          hex={p.hex}
          on={coat[key] === p.hex}
          onPick={() => paint({ [key]: p.hex })}
        />
      ))}
      <MixPot
        name={key === 'main' ? 'Main paint' : 'Second paint'}
        value={coat[key] ?? own}
        mixed={coat[key] !== null && !PAINTS.some((p) => p.hex === coat[key])}
        onMix={(hex) => paint({ [key]: hex })}
      />
    </Choices>
  );
  const parts = {
    paint: [
      { name: 'Colour 1', choices: pots('main') },
      { name: 'Colour 2', choices: pots('second') },
      {
        name: 'Finish',
        choices: list(BIKE_FINISHES, coat.finish, (finish) => paint({ finish })),
      },
    ],
    parts: [
      {
        name: 'Rear reactor',
        choices: list(BIKE_REARS, coat.rear, (rear) => paint({ rear }), 'rear'),
      },
      {
        name: 'Reactor light',
        choices: list(BIKE_CORES, coat.core, (core) => paint({ core }), 'core'),
      },
      {
        name: 'Exhausts',
        choices: list(BIKE_PIPES, coat.pipes, (pipes) => paint({ pipes }), 'pipes'),
      },
      hasProw(bike)
        ? {
            name: 'Nose',
            choices: list(BIKE_PROWS, coat.prow, (prow) => paint({ prow }), 'nose'),
          }
        : {
            name: 'Front rocket',
            choices: list(BIKE_NOSES, coat.nose, (nose) => paint({ nose }), 'rocket'),
          },
      ...(hasForks(bike)
        ? [
            {
              name: 'Front bars',
              choices: list(BIKE_FORKS, coat.fork, (fork) => paint({ fork }), 'fork'),
            },
          ]
        : []),
      ...(isRoadBike(bike)
        ? [
            {
              name: 'Tank',
              choices: list(BIKE_TANKS, coat.tank, (tank) => paint({ tank }), 'tank'),
            },
            {
              name: 'Tail',
              choices: list(BIKE_TAILS, coat.tail, (tail) => paint({ tail }), 'tail'),
            },
          ]
        : []),
    ],
    lights: [
      { name: 'Colour', choices: list(BIKE_LIGHTS, coat.light, (light) => paint({ light })) },
      { name: 'Shape', choices: list(BIKE_LAMPS, coat.lamp, (lamp) => paint({ lamp }), 'lamp') },
    ],
    place: [
      {
        name: 'Behind it',
        // The drawing is of a robot.
        choices: (
          <Choices>
            {PLACES.filter((p) => p.id !== 'drawing').map((p) => (
              <Box
                key={p.id}
                pic={picture('place', p.id)}
                on={p.id === place}
                onPick={() => show({ place: p.id })}
              >
                {p.name}
              </Box>
            ))}
          </Choices>
        ),
      },
    ],
  }[area];
  const shown = (parts.find((p) => p.name === part) ?? parts[0]).name;
  useEffect(() => {
    if (fitting && SEEN[shown] !== undefined) scene.current?.face(SEEN[shown]);
  }, [fitting, shown]);

  return (
    <Workshop
      title={fitting ? 'Paint and parts' : 'Choose your bike'}
      away={!fitting}
      label={`${name}, ${rider === 'you' ? 'your robot' : racerOf(rider).name} on it. ${line} Drag to turn it.`}
      loading="Rolling out your bike"
      paint={coat.main ?? own}
      areas={AREAS}
      area={area}
      parts={parts}
      part={shown}
      onOpen={(id, name) => {
        setArea(id as Area);
        if (name) setPart(name);
      }}
      open={open}
      actions={leave}
      note={
        area !== 'place' && (
          <div className="garage-tools">
            <button
              type="button"
              className="rb-pill"
              onClick={() =>
                paint({
                  main: one(PAINTS).hex,
                  second: one(PAINTS).hex,
                  finish: one(BIKE_FINISHES).id,
                  lamp: one(BIKE_LAMPS).id,
                  light: one(BIKE_LIGHTS).id,
                  tank: one(BIKE_TANKS).id,
                  nose: one(BIKE_NOSES).id,
                  pipes: one(BIKE_PIPES).id,
                  fork: one(BIKE_FORKS).id,
                  prow: one(BIKE_PROWS).id,
                  rear: one(BIKE_REARS).id,
                  core: one(BIKE_CORES).id,
                  tail: one(BIKE_TAILS).id,
                })
              }
            >
              Surprise me
            </button>
            <button type="button" className="rb-pill" onClick={() => paint(OWN_COAT)}>
              Reset bike
            </button>
          </div>
        )
      }
    >
      <style>{GARAGE_CSS}</style>
      <section
        className={fitting ? 'garage garage-fitting' : 'garage'}
        aria-label={name}
        data-over="foot"
      >
        <div className="garage-name">
          {!fitting && <Step to="Previous" onStep={() => step(-1)} />}
          <div aria-live="polite">
            <h2>{name}</h2>
            <p>{best}</p>
          </div>
          {!fitting && <Step to="Next" onStep={() => step(1)} />}
        </div>
        {fitting ? (
          <button type="button" className="garage-go" onClick={done}>
            Done
          </button>
        ) : (
          <>
            <dl>
              {GAUGES.map((g) => (
                <div key={g.name}>
                  <dt>{g.name}</dt>
                  <dd role="img" aria-label={`${share(g.of, feel)} of 100`}>
                    <i style={{ width: `${share(g.of, feel)}%` }} />
                  </dd>
                </div>
              ))}
            </dl>
            <button type="button" className="garage-fit" onClick={() => setFitting(true)}>
              Paint and parts
            </button>
            <button
              type="button"
              className="garage-go"
              onClick={() => {
                keepBike(bike);
                onGo(bike);
              }}
            >
              {go}
            </button>
          </>
        )}
      </section>
    </Workshop>
  );
}
