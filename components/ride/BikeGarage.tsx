'use client';

/**
 * The garage: choose your hover bike and its paint (docs/specs/drive-bike.md, "The garage"). Asked
 * 2026-12-27: "a cool dynamic menu, just like a robot creator for the bike selector, where we can choose
 * the color". It is the robot builder's own menu, with a bike on the plate.
 */

import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { picture } from '@/components/robot-builder/Drawing';
import { Box, Choices, MixPot, Pot, Workshop } from '@/components/robot-builder/Workshop';
import {
  BIKE_FINISHES,
  BIKE_LAMPS,
  BIKE_LIGHTS,
  BIKE_NOSES,
  BIKE_TANKS,
  BIKES,
  type BikeCoat,
  type BikeFeel,
  type BikeId,
  bikeOf,
  keepBike,
  keepCoat,
  loadCoat,
  swaps,
} from '@/lib/art/bikes';
import { PAINTS, PLACES, type RobotBuild } from '@/lib/art/robot-build';
import { loadRobot, meetRobot } from '@/lib/my-robot';
import type { GarageScene } from './garage-scene';

const AREAS = [
  { id: 'bike', name: 'Bikes', lamp: '#e3b45a' },
  { id: 'paint', name: 'Paint', lamp: 'var(--paint)' },
  { id: 'parts', name: 'Parts', lamp: '#c8743a' },
  { id: 'lights', name: 'Lights', lamp: '#ff8a3a' },
  { id: 'place', name: 'Place', lamp: '#8fb0b0' },
] as const;
type Area = (typeof AREAS)[number]['id'];

/** What you can compare them by, each against the best of the nine. */
const GAUGES: { name: string; of: (f: BikeFeel) => number }[] = [
  { name: 'Speed', of: (f) => f.cruise },
  { name: 'Pull', of: (f) => f.pickUp },
  { name: 'Boost', of: (f) => f.boost.speed * f.boost.time },
  { name: 'Turning', of: (f) => f.turn },
  { name: 'Leap', of: (f) => f.leap },
];
const share = (of: (f: BikeFeel) => number, f: BikeFeel) =>
  Math.round((of(f) / Math.max(...BIKES.map((b) => of(b.feel)))) * 100);

const CSS = `
  .garage { position: absolute; left: 16px; bottom: 16px; z-index: 1; display: grid; gap: 12px; width: min(360px, calc(100vw - 472px)); text-shadow: 0 1px 8px rgba(11,9,7,.9) }
  .garage h2 { margin: 0; font-size: 24px; font-weight: 700; line-height: 1.2 }
  .garage p { margin: 0; font-size: 14px; line-height: 1.5 }
  .garage dl { display: grid; grid-template-columns: auto 1fr; align-items: center; gap: 4px 12px; margin: 0; font-size: 14px; line-height: 1.2 }
  .garage dd { margin: 0; height: 8px; border-radius: 4px; background: rgba(28,19,14,.7) }
  .garage dd i { display: block; height: 100%; border-radius: 4px; background: #e3b45a; transition: width .5s cubic-bezier(.2,.8,.2,1) }
  .garage button { justify-self: start; min-height: 48px; padding: 12px 32px; border: 1px solid #150e09; border-radius: 8px; background: #F5ECDC; color: var(--light-pill-text, #5C3018); font: inherit; font-size: 20px; font-weight: 700; line-height: 1.2; cursor: pointer; text-shadow: none; box-shadow: 0 2px 0 #150e09, 0 4px 8px rgba(21,14,9,.5) }
  .garage button:active { transform: translateY(2px); box-shadow: none }
  .garage button:focus-visible { outline: 2px solid #F5ECDC; outline-offset: 2px }
  .garage-note { margin: 0; font-size: 14px; line-height: 1.5 }
  @media (max-width: 760px) {
    .garage { left: 12px; right: 12px; bottom: calc(clamp(340px, 55%, 560px) + 4px); width: auto; grid-template-columns: 1fr auto; align-items: end }
    .garage dl { display: none }
    .garage h2 { font-size: 20px }
  }
  @media (max-height: 520px) { .garage dl { display: none } }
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

const one = <T,>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];

export default function BikeGarage({
  bike: first,
  go,
  onGo,
  leave,
}: {
  /** The one you had. */
  bike: BikeId;
  /** The words on the button that takes you off on it, and what it does. */
  go: string;
  onGo: (id: BikeId) => void;
  /** The way back, for the header. */
  leave: ReactNode;
}) {
  const [bike, setBike] = useState(first);
  const [coat, setCoat] = useState<BikeCoat>(() => loadCoat(first));
  const [place, setPlace] = useState<RobotBuild['place']>('mars');
  const [area, setArea] = useState<Area>('bike');
  const [part, setPart] = useState('Main');
  const scene = useRef<GarageScene | null>(null);
  const now = useRef({ bike, coat, place });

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

  // three.js is loaded only here, in the browser.
  const open = useCallback(async () => {
    const [{ GarageScene }] = await Promise.all([import('./garage-scene'), meetRobot()]);
    return (canvas: HTMLCanvasElement) => {
      scene.current = new GarageScene(canvas, now.current);
      return scene.current;
    };
  }, []);

  // While you choose, no key reaches the game behind. React has heard it by then.
  useEffect(() => {
    const stop = (e: KeyboardEvent) => e.stopPropagation();
    document.addEventListener('keydown', stop);
    return () => document.removeEventListener('keydown', stop);
  }, []);

  const { name, line, feel } = bikeOf(bike);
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
  const can = swaps(bike);
  const parts = {
    bike: [
      {
        name: 'All nine',
        choices: (
          <Choices>
            {BIKES.map((b) => (
              <Box
                key={b.id}
                pic={shelf(b.id)}
                on={b.id === bike}
                onPick={() => show({ bike: b.id, coat: loadCoat(b.id) })}
              >
                {b.name}
              </Box>
            ))}
          </Choices>
        ),
      },
    ],
    paint: [
      { name: 'Main', choices: pots('main') },
      { name: 'Second', choices: pots('second') },
      {
        name: 'Finish',
        choices: list(BIKE_FINISHES, coat.finish, (finish) => paint({ finish })),
      },
    ],
    parts: [
      ...(can.nose
        ? [
            {
              name: 'Front rocket',
              choices: list(BIKE_NOSES, coat.nose, (nose) => paint({ nose }), 'rocket'),
            },
          ]
        : []),
      ...(can.tank
        ? [
            {
              name: 'Tank',
              choices: list(BIKE_TANKS, coat.tank, (tank) => paint({ tank }), 'tank'),
            },
          ]
        : []),
      ...(can.nose
        ? []
        : [
            {
              name: 'Later',
              choices: (
                <p className="garage-note">Only the road bikes have parts to swap so far.</p>
              ),
            },
          ]),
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

  return (
    <Workshop
      title="Bike garage"
      label={`${name}, your robot on it. Drag to turn it.`}
      loading="Rolling out your bike"
      paint={coat.main ?? own}
      areas={AREAS}
      area={area}
      parts={parts}
      part={(parts.find((p) => p.name === part) ?? parts[0]).name}
      onOpen={(id, name) => {
        setArea(id as Area);
        if (name) setPart(name);
      }}
      open={open}
      actions={
        <>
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
              })
            }
          >
            Surprise me
          </button>
          {leave}
        </>
      }
    >
      <style>{CSS}</style>
      <section className="garage" aria-label={name}>
        <div>
          <h2>{name}</h2>
          <p>{line}</p>
        </div>
        <dl>
          {GAUGES.map((g) => (
            <div key={g.name} style={{ display: 'contents' }}>
              <dt>{g.name}</dt>
              <dd role="img" aria-label={`${share(g.of, feel)} of 100`}>
                <i style={{ width: `${share(g.of, feel)}%` }} />
              </dd>
            </div>
          ))}
        </dl>
        <button
          type="button"
          onClick={() => {
            keepBike(bike);
            onGo(bike);
          }}
        >
          {go}
        </button>
      </section>
    </Workshop>
  );
}
