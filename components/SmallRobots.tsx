'use client';

/**
 * Put a small robot together (docs/specs/drive-small-robots.md). Asked 2026-12-28: "Collection of
 * smaller robots that can also be crafted and designed". It is the robot builder's own menu, with a
 * small one on the plate; what you make is the one that follows you once a mine is cleared.
 */

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { picture } from '@/components/robot-builder/Drawing';
import type { Focus } from '@/components/robot-builder/scene';
import {
  Box,
  Choices,
  MixPot,
  type Part,
  Pot,
  Workshop,
} from '@/components/robot-builder/Workshop';
import type { Benched, BenchScene } from '@/components/small-robots/bench-scene';
import { PAINTS } from '@/lib/art/robot-build';
import {
  DEFAULT_SMALL,
  keepHelper,
  loadHelper,
  SMALL_ARMS,
  SMALL_BODIES,
  SMALL_FEET,
  SMALL_HATS,
  SMALL_HEADS,
  SMALL_LEGS,
  SMALL_LIGHTS,
  SMALL_PACKS,
  SMALL_PLACES,
  SMALL_ROBOTS,
  SMALL_WALKS,
  SMALL_WEAR,
  type SmallBuild,
  shuffledSmall,
} from '@/lib/art/small-robots';

const AREAS = [
  { id: 'start', name: 'Found' },
  { id: 'head', name: 'Head' },
  { id: 'body', name: 'Body' },
  { id: 'pack', name: 'Back' },
  { id: 'walk', name: 'Walk' },
  { id: 'paint', name: 'Paint' },
  { id: 'place', name: 'Place' },
] as const;
type Area = (typeof AREAS)[number]['id'];
const LOOKS: Partial<Record<Area, Focus>> = { head: 'head', pack: 'back' };

/** The pit where they were left; winning there clears it. */
export const PIT_HREF = '/sword-fights?place=mine';

const CSS = `
  .small-card { position: absolute; left: 16px; bottom: 16px; display: grid; gap: 12px; max-width: min(340px, calc(100vw - 472px)) }
  .small-name { display: grid; gap: 4px; pointer-events: none; text-shadow: 0 1px 8px rgba(11,9,7,.9) }
  .small-card h2 { margin: 0; font-size: 24px; line-height: 1.2 }
  .small-card p { margin: 0; font-size: 14px; line-height: 1.5 }
  .small-do { display: flex; flex-wrap: wrap; gap: 4px }
  @media (max-width: 760px), (max-aspect-ratio: 5/6) {
    .small-card { position: static }
    .small-name { position: absolute; left: 12px; right: 12px; top: calc(64px + env(safe-area-inset-top)) }
    .small-card h2 { font-size: 20px }
    .small-do { position: absolute; left: 8px; bottom: calc(clamp(340px, 55%, 560px) + 4px) }
  }
`;

const shelf = (key: string, id: string) =>
  key === 'place' ? picture(key, id) : `/small-robots/${key}-${id}.webp`;
const same = (a: SmallBuild, b: SmallBuild) =>
  (Object.keys(b) as (keyof SmallBuild)[]).every((k) => a[k] === b[k]);

export default function SmallRobots() {
  const [build, setBuild] = useState<SmallBuild>(DEFAULT_SMALL);
  const [place, setPlace] = useState<Benched['place']>('mars');
  const [cleared, setCleared] = useState(false);
  const [along, setAlong] = useState(false);
  const [kept, setKept] = useState(true);
  const [walking, setWalking] = useState(false);
  const [area, setArea] = useState<Area>('start');
  const [part, setPart] = useState('');
  const scene = useRef<BenchScene | null>(null);
  const now = useRef<Benched>({ ...DEFAULT_SMALL, place: 'mars' });

  // Yours is read once the page is in a browser.
  useEffect(() => {
    const h = loadHelper();
    setBuild(h.build);
    setCleared(h.cleared);
    setAlong(h.along);
    now.current = { ...h.build, place: now.current.place };
    scene.current?.setRobot(now.current);
  }, []);

  const change = (next: Partial<SmallBuild>) => {
    const all = { ...build, ...next };
    setBuild(all);
    setKept(keepHelper({ build: all }));
    now.current = { ...all, place: now.current.place };
    scene.current?.setRobot(now.current);
  };
  const walk = (on: boolean) => {
    setWalking(on);
    scene.current?.setWalk(on);
  };

  // three.js is loaded only here, in the browser.
  const open = useCallback(async () => {
    const { BenchScene } = await import('@/components/small-robots/bench-scene');
    return (canvas: HTMLCanvasElement) => {
      scene.current = new BenchScene(canvas, now.current);
      return scene.current;
    };
  }, []);

  const list = (
    name: string,
    key: Exclude<keyof SmallBuild, 'main' | 'second'>,
    all: readonly { id: string; name: string }[],
  ): Part => ({
    name,
    choices: (
      <Choices>
        {all.map((o) => (
          <Box
            key={o.id}
            pic={o.id === 'none' ? undefined : shelf(key, o.id)}
            on={o.id === build[key]}
            onPick={() => {
              change({ [key]: o.id });
              // You choose a walk by looking at it.
              if (key === 'walk') walk(true);
            }}
          >
            {o.name}
          </Box>
        ))}
      </Choices>
    ),
  });
  const pots = (name: string, key: 'main' | 'second'): Part => ({
    name,
    choices: (
      <Choices>
        {PAINTS.map((p) => (
          <Pot
            key={p.hex}
            name={p.name}
            hex={p.hex}
            on={build[key] === p.hex}
            onPick={() => change({ [key]: p.hex })}
          />
        ))}
        <MixPot
          name={`${name} paint`}
          value={build[key]}
          mixed={!PAINTS.some((p) => p.hex === build[key])}
          onMix={(hex) => change({ [key]: hex })}
        />
      </Choices>
    ),
  });
  const partsOf: Record<Area, () => Part[]> = {
    start: () => [
      {
        name: 'The ten you find',
        choices: (
          <Choices>
            {SMALL_ROBOTS.map((r) => (
              <Box
                key={r.id}
                pic={shelf('start', r.id)}
                on={same(r.build, build)}
                onPick={() => change(r.build)}
              >
                {r.name}
              </Box>
            ))}
          </Choices>
        ),
      },
    ],
    head: () => [list('Head', 'head', SMALL_HEADS), list('Hat', 'hat', SMALL_HATS)],
    body: () => [
      list('Body', 'body', SMALL_BODIES),
      list('Arms', 'arms', SMALL_ARMS),
      list('Legs', 'legs', SMALL_LEGS),
      list('Feet', 'feet', SMALL_FEET),
    ],
    pack: () => [list('Backpack', 'pack', SMALL_PACKS)],
    walk: () => [list('How it walks', 'walk', SMALL_WALKS)],
    paint: () => [
      pots('Main', 'main'),
      pots('Second', 'second'),
      list('Rust', 'wear', SMALL_WEAR),
      list('Eyes', 'light', SMALL_LIGHTS),
    ],
    place: () => [
      {
        name: 'Behind it',
        choices: (
          <Choices>
            {SMALL_PLACES.map((p) => (
              <Box
                key={p.id}
                pic={shelf('place', p.id)}
                on={p.id === place}
                onPick={() => {
                  setPlace(p.id);
                  now.current = { ...now.current, place: p.id };
                  scene.current?.setRobot(now.current);
                }}
              >
                {p.name}
              </Box>
            ))}
          </Choices>
        ),
      },
    ],
  };
  const parts = partsOf[area]();
  const found = SMALL_ROBOTS.find((r) => same(r.build, build));
  const gait = SMALL_WALKS.find((g) => g.id === build.walk);
  const name = found?.name ?? 'Your own';

  return (
    <Workshop
      title="Small robots"
      label={`${name}, a small robot. Drag to turn it.`}
      loading="Waking it up"
      paint={build.main}
      areas={AREAS}
      area={area}
      parts={parts}
      part={(parts.find((p) => p.name === part) ?? parts[0]).name}
      onOpen={(id, name) => {
        setArea(id);
        setPart(name ?? '');
        scene.current?.setFocus(LOOKS[id] ?? 'whole');
      }}
      open={open}
      actions={
        <>
          <button type="button" className="rb-pill" onClick={() => change(shuffledSmall())}>
            Surprise me
          </button>
          <Link href="/robot-builder" className="rb-pill">
            Your robot
          </Link>
        </>
      }
      note={
        !kept && (
          <p role="status" className="rb-note">
            This browser does not keep your small robot. It is gone when you leave the page.
          </p>
        )
      }
    >
      <style>{CSS}</style>
      <section className="small-card" aria-label={name}>
        <div className="small-name">
          <h2>{name}</h2>
          <p>{area === 'walk' ? gait?.line : (found?.line ?? gait?.line)}</p>
          {!cleared && <p>Clear the old mine, and it comes with you.</p>}
        </div>
        <div className="small-do">
          <button
            type="button"
            className="rb-pill"
            aria-pressed={walking}
            onClick={() => walk(!walking)}
          >
            Walk
          </button>
          {cleared ? (
            <button
              type="button"
              className="rb-pill"
              aria-pressed={along}
              onClick={() => {
                setAlong(!along);
                setKept(keepHelper({ along: !along }));
              }}
            >
              Comes with you
            </button>
          ) : (
            <Link href={PIT_HREF} className="rb-pill">
              To the mine
            </Link>
          )}
        </div>
      </section>
    </Workshop>
  );
}
