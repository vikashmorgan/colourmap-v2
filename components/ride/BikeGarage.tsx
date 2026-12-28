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
  type BikeKind,
  bikeOf,
  keepBike,
  keepCoat,
  loadCoat,
  OWN_COAT,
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
  { name: 'Start', of: (f) => f.pickUp },
  { name: 'Boost', of: (f) => f.boost.speed * f.boost.time },
  { name: 'Turning', of: (f) => f.turn },
  { name: 'Leap', of: (f) => f.leap },
];
const share = (of: (f: BikeFeel) => number, f: BikeFeel) =>
  Math.round((of(f) / Math.max(...BIKES.map((b) => of(b.feel)))) * 100);

const CSS = `
  .rb-area { flex: 1 1 0; width: auto; min-width: 0 }
  .rb-box > span { font-size: 14px }
  .rb-box { scroll-margin: 16px 0 }
  .rb-choices { box-sizing: border-box; padding-bottom: 16px }
  .garage { position: absolute; left: 16px; right: 440px; bottom: 16px; z-index: 1; box-sizing: border-box; display: grid; grid-template-columns: 1fr minmax(104px, 28%); gap: 12px; padding: 12px; border: 1px solid rgba(245,236,220,.35); border-radius: 16px; background: rgba(28,18,12,.82) }
  .garage p { margin: 0 }
  .garage-pick { display: grid; grid-template-columns: 48px 1fr 48px; align-items: center; gap: 4px; text-align: center }
  .garage h2 { margin: 0; font-size: 24px; font-weight: 700; line-height: 1.2; white-space: nowrap }
  .garage-best { font-size: 16px; line-height: 1.2; color: #ffc27a }
  .garage dl { grid-column: 1 / -1; display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; margin: 0; font-size: 14px; line-height: 1.2; text-align: center }
  .garage dl > div { display: grid; gap: 4px }
  .garage dd { margin: 0; height: 8px; border-radius: 4px; background: rgba(245,236,220,.2) }
  .garage dd i { display: block; height: 100%; border-radius: 4px; background: #f2ac3a; transition: width .5s cubic-bezier(.2,.8,.2,1) }
  .garage button { min-height: 48px; padding: 0; border: 1px solid rgba(245,236,220,.35); border-radius: 8px; background: #35291f; color: #F5ECDC; font: inherit; cursor: pointer }
  .garage button svg { display: block; margin: 0 auto }
  .garage .garage-go { min-height: 56px; border-color: #150e09; background: #f2ac3a; color: #3d1e0d; font-size: 24px; font-weight: 700; line-height: 1.2; box-shadow: 0 4px 0 #150e09 }
  .garage button:active { transform: translateY(2px); box-shadow: none }
  .garage-tools { position: sticky; top: 0; z-index: 1; display: grid; grid-template-columns: 1fr 1fr; gap: 4px; padding: 4px 8px; background: #1a120d }
  .garage-note { margin: 0; padding: 12px 16px; font-size: 14px; line-height: 1.5 }
  @media (max-width: 760px) {
    .rb-panel { height: 58%; max-height: none }
    .garage { left: 8px; right: 8px; bottom: calc(max(340px, 58%) + 4px); grid-template-columns: 1fr 104px; gap: 8px; padding: 8px }
    .garage h2 { font-size: 20px }
    .garage-best { font-size: 14px }
    .garage dl { font-size: 13px }
  }
  @media (max-width: 380px) { .garage { grid-template-columns: 1fr 88px } .garage-pick { grid-template-columns: 44px 1fr 44px } .garage h2 { font-size: 18px } .rb-box > span { font-size: 13px } }
  @media (max-height: 700px) { .garage dl { display: none } }
  @media (max-height: 700px) { .garage-tools { position: static } }
  @media (min-width: 761px) and (max-width: 960px) { .garage { padding: 8px; gap: 8px } .garage h2 { font-size: 18px } .garage-best { font-size: 14px } }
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

/** The bikes on their shelves; `The` is left off, so the names are big enough to read. */
const bikes = (some: readonly BikeKind[], now: BikeId, pick: (id: BikeId) => void) => (
  <Choices>
    {some.map((b) => (
      <Box key={b.id} pic={shelf(b.id)} on={b.id === now} onPick={() => pick(b.id)}>
        {b.name.replace('The ', '')}
      </Box>
    ))}
  </Choices>
);

/** The bike before or after this one. */
function Step({ to, onStep }: { to: 'Previous' | 'Next'; onStep: () => void }) {
  return (
    <button type="button" aria-label={`${to} bike`} onClick={onStep}>
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20">
        <path
          d={to === 'Next' ? 'M5 2 L17 10 L5 18 Z' : 'M15 2 L3 10 L15 18 Z'}
          fill="currentColor"
        />
      </svg>
    </button>
  );
}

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
  const [part, setPart] = useState('Colour 1');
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

  const mount = (id: BikeId) => show({ bike: id, coat: loadCoat(id) });
  const at = BIKES.findIndex((b) => b.id === bike);
  const step = (by: number) => mount(BIKES[(at + by + BIKES.length) % BIKES.length].id);

  // The one on the plate is always in sight on its shelf.
  // biome-ignore lint/correctness/useExhaustiveDependencies: when another bike is chosen.
  useEffect(() => {
    document
      .querySelector('#rb-tray [aria-pressed="true"]')
      ?.scrollIntoView?.({ block: 'nearest' });
  }, [bike]);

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
  const can = swaps(bike);
  const parts = {
    bike: [
      {
        name: 'All nine',
        choices: bikes(BIKES, bike, mount),
      },
    ],
    paint: [
      { name: 'Colour 1', choices: pots('main') },
      { name: 'Colour 2', choices: pots('second') },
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
              name: 'Bikes with parts',
              choices: (
                <>
                  <p className="garage-note">{name} has no parts to swap yet. These bikes do:</p>
                  {bikes(
                    BIKES.filter((b) => swaps(b.id).nose),
                    bike,
                    mount,
                  )}
                </>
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
      title="Choose your bike"
      label={`${name}, your robot on it. ${line} Drag to turn it.`}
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
      actions={leave}
      note={
        (area === 'paint' || area === 'lights' || (area === 'parts' && can.nose)) && (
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
      <style>{CSS}</style>
      <section className="garage" aria-label={name} data-over="foot">
        <div className="garage-pick">
          <Step to="Previous" onStep={() => step(-1)} />
          <div aria-live="polite">
            <h2>{name}</h2>
            <p className="garage-best">{best}</p>
          </div>
          <Step to="Next" onStep={() => step(1)} />
        </div>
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
      </section>
    </Workshop>
  );
}
