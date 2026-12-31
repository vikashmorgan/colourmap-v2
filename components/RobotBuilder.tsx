'use client';

/**
 * Build your own robot (docs/specs/drive-robot-builder.md). Asked 2026-12-27: "a robot builder, where I
 * can build my robot, choose the colors of the paint, and there's a cool background to it, like Mars
 * behind it … and you can spin him around". The place and the robot are components/robot-builder;
 * here is the panel: a card on the right, or a sheet along the bottom of a phone.
 */

import Link from 'next/link';
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { picture, Sheet, Wheel } from '@/components/robot-builder/Drawing';
import type { BuilderScene, Focus } from '@/components/robot-builder/scene';
import {
  Box,
  Choices,
  MixPot,
  type Part,
  Pot,
  Workshop,
} from '@/components/robot-builder/Workshop';
import {
  addTo,
  type Favourites,
  findSaved,
  keyOf,
  NO_FAVOURITES,
  robotName,
  robotOnly,
  type SavedRobot,
  type SavedShip,
  shipOnly,
  shipTitle,
  takeOut,
} from '@/lib/art/favourites';
import {
  ALIEN_KINDS,
  ALIEN_SHADES,
  ALIEN_SKINS,
  ALIEN_STARTS,
  ARMS,
  BUBBLES,
  BUILDS,
  CAPE_CHOICES,
  CHESTS,
  COATS,
  CUFFS,
  colourOf,
  cutsFor,
  DEFAULT_BUILD,
  DYES,
  EARS,
  EYES,
  FINISHES,
  FOREARMS,
  fitsGlass,
  HAT_TILTS,
  HEADS,
  hasSleeves,
  isAlien,
  isArmy,
  isBiker,
  isCape,
  isGroovy,
  isHat,
  isHelmet,
  isLamp,
  LIGHTS,
  MOUTHS,
  machineOf,
  onTop,
  PACK_CHOICES,
  PADS,
  PAINTS,
  PLACES,
  type RobotBuild,
  SIGNS,
  SIZES,
  STARS,
  STARTS,
  shuffled,
  shuffledInPaint,
  TRIMS,
  TROUSER_CLOTHS,
  takesMouth,
  turnedInto,
  wornOver,
} from '@/lib/art/robot-build';
import {
  BACK_TO,
  goesWith,
  NEON_FIRE,
  robotLikeShip,
  shipLikeRobot,
  wearsPaintOf,
} from '@/lib/art/robot-ship';
import { parseSpaceDesign, SPACE_CATEGORIES, type SpaceDesign } from '@/lib/art/space-design';
import { isOpenShip, SHIP_NEONS, shipColour, shipLook } from '@/lib/art/space-paint';
import { keepFavourites, loadFavourites, meetFavourites } from '@/lib/my-favourites';
import { keepRobot, loadRobot, meetRobot } from '@/lib/my-robot';
import { loadShipParts, loadSpaceDesign, saveSpaceDesign } from '@/lib/my-ship';

/** The areas of the row on top, and what the camera goes to in each. */
const TABS = [
  { id: 'start', name: 'Start', focus: 'whole' },
  { id: 'clothes', name: 'Clothes', focus: 'whole' },
  { id: 'saved', name: 'Saved', focus: 'whole' },
  { id: 'head', name: 'Head', focus: 'head' },
  { id: 'body', name: 'Body', focus: 'whole' },
  { id: 'back', name: 'Back', focus: 'back' },
  { id: 'paint', name: 'Paint', focus: 'whole' },
  { id: 'ship', name: 'Ship', focus: 'whole' },
  { id: 'place', name: 'Place', focus: 'whole' },
] as const satisfies readonly { id: string; name: string; focus: Focus }[];
type Tab = (typeof TABS)[number]['id'];
/** What can be chosen of your ship, each under its name in the space design. */
const SHIP_PARTS = [
  { key: 'ship', name: 'Ship' },
  { key: 'colour', name: 'Metal' },
  { key: 'wear', name: 'Finish' },
  { key: 'engine', name: 'Reactors' },
  { key: 'neon', name: 'Neon' },
  { key: 'lines', name: 'Neon lines' },
  { key: 'glass', name: 'Windows' },
  { key: 'screen', name: 'Front window' },
] as const satisfies readonly { key: keyof SpaceDesign; name: string }[];
/** How far it is turned to show its reactors (radians). */
const [FRONT, REACTORS] = [0.42, Math.PI - 0.45];

/** In Start, after who you are: what you wear. It leads to Clothes. */
const THEN = 'Then clothes';

/** `focus` where the area's own does not show it. */
interface RobotPart extends Part {
  focus?: Focus;
}

/** Before a fight there is no ship to paint, and what you saved shows only when there is some. */
const areasFor = (fight: boolean, saved: boolean) =>
  fight ? TABS.filter((t) => t.id !== 'ship' && (saved || t.id !== 'saved')) : TABS;

/** Choosing who you are before a fight: the same menu, and what comes after it. */
export interface BeforeFight {
  /** What the one button that goes on says. */
  label: string;
  onDone(build: RobotBuild): void;
  /** Who you were the last time; your own robot when left out. */
  build?: RobotBuild;
  /** Where "Leave" goes. */
  leave: string;
}

/** The same robot, wherever it stands. */
const same = (a: RobotBuild, b: Omit<RobotBuild, 'place'>) =>
  (Object.keys(b) as (keyof typeof b)[]).every((k) => k === ('place' as string) || a[k] === b[k]);

/**
 * With `fight` it is the "choose your robot" menu (asked 2026-12-27: "should be like the same menu as when
 * you design your robot … And you can also randomize it. You can take some pre-made characters"). There
 * the robot you built is safe: only "Make it mine" replaces it.
 */
export default function RobotBuilder({ fight }: { fight?: BeforeFight }) {
  const sceneRef = useRef<BuilderScene | null>(null);
  const buildRef = useRef<RobotBuild>(DEFAULT_BUILD);
  const [build, setBuild] = useState<RobotBuild>(DEFAULT_BUILD);
  const [tab, setTab] = useState<Tab>('start');
  const [kept, setKept] = useState(true);
  const [walking, setWalking] = useState(false);
  /** The robot you built, which a fight never changes by itself. */
  const [mine, setMine] = useState<RobotBuild>(DEFAULT_BUILD);
  const fightRef = useRef(fight);
  const [favourites, setFavourites] = useState<Favourites>(NO_FAVOURITES);
  /** Your ship, and whether it hangs over your robot. */
  /** Pictures of what you saved, by their key. */
  const [stamps, setStamps] = useState<Record<string, string>>({});
  const [ship, setShip] = useState<SpaceDesign>(() => parseSpaceDesign(null));
  const [paired, setPaired] = useState(false);
  /** Where you came from to design the two together. */
  const [from, setFrom] = useState<keyof typeof BACK_TO | null>(null);

  useEffect(() => {
    const own = loadRobot();
    setMine(own);
    const first = fightRef.current?.build ?? own;
    buildRef.current = first;
    setBuild(first);
    setShip(loadSpaceDesign());
    const came = new URLSearchParams(window.location.search).get('from');
    if (!fightRef.current && (came === 'menu' || came === 'space' || came === 'hangar'))
      setFrom(came);
    if (!fightRef.current && (came === 'space' || came === 'hangar')) {
      setTab('ship');
      setPaired(true);
    }
    let gone = false;
    setFavourites(loadFavourites());
    void meetFavourites().then((all) => {
      if (!gone) setFavourites(all);
    });
    // A newer one may be in your account, from another device.
    void meetRobot().then((newest) => {
      if (gone) return;
      if (fightRef.current) setMine(newest);
      if (fightRef.current?.build || buildRef.current !== first) return;
      if (JSON.stringify(newest) === JSON.stringify(first)) return;
      buildRef.current = newest;
      setBuild(newest);
      sceneRef.current?.setRobot(newest);
    });
    return () => {
      gone = true;
      sceneRef.current = null;
    };
  }, []);

  /** three.js is loaded only here, in the browser. */
  const stage = async () => {
    const { BuilderScene } = await import('@/components/robot-builder/scene');
    return (canvas: HTMLCanvasElement) => {
      sceneRef.current = new BuilderScene(canvas, buildRef.current);
      setStaged(true);
      return sceneRef.current;
    };
  };

  /** The ship hangs there as soon as there is a stage for it. */
  const [staged, setStaged] = useState(false);
  useEffect(() => {
    if (!staged) return;
    sceneRef.current
      ?.setShip(paired ? ship : null, loadShipParts())
      .catch((error) => console.error('Your ship could not be shown', error));
  }, [staged, paired, ship]);

  /** The head of your own robot, for its place on the shelf. */
  const [face, setFace] = useState<string>();
  useEffect(() => {
    if (!fightRef.current) return;
    let gone = false;
    import('@/components/robot-builder/portrait')
      .then(({ headOf, photograph }) => {
        if (!gone) setFace(photograph([(env) => headOf(mine, env, false)])[0]);
      })
      .catch((error) => console.error('Your robot could not be photographed', error));
    return () => {
      gone = true;
    };
  }, [mine]);

  // They are taken when you open the shelf, the missing ones only.
  useEffect(() => {
    if (tab !== 'saved') return;
    const wanted = favourites.saved
      .flatMap(({ id, robot, ship: s }) => [
        { key: keyOf(robot), robot },
        ...(s
          ? [
              { key: keyOf(s), ship: s },
              { key: id, robot, ship: s },
            ]
          : []),
      ])
      .filter(({ key }, i, all) => !stamps[key] && all.findIndex((o) => o.key === key) === i);
    if (!wanted.length) return;
    let gone = false;
    Promise.all([
      import('@/components/robot-builder/portrait'),
      import('@/components/robot-builder/ship'),
    ])
      .then(([{ photograph }, { savedSubject }]) => {
        if (gone) return;
        const parts = loadShipParts();
        const urls = photograph(wanted.map((w) => (env) => savedSubject(w, env, parts)));
        setStamps((had) => ({
          ...had,
          ...Object.fromEntries(wanted.map(({ key }, i) => [key, urls[i]])),
        }));
      })
      .catch((error) => console.error('Your favourites could not be photographed', error));
    return () => {
      gone = true;
    };
  }, [tab, favourites, stamps]);

  /** The part you had open in each area. */
  const [folders, setFolders] = useState<Partial<Record<Tab, string>>>({});
  /** What the camera goes to, unless it is a cape. */
  const focusRef = useRef<Focus>('whole');
  /** Close by, or far enough to see all of it. */
  const [near, setNear] = useState(false);
  /** The camera goes to what this tab is about. */
  const look = useCallback(() => {
    const focus = focusRef.current;
    // A cape is seen whole.
    const cape = focus === 'back' && isCape(buildRef.current.back);
    sceneRef.current?.setFocus(cape ? 'behind' : focus);
  }, []);

  const change = useCallback(
    (next: Partial<RobotBuild>) => {
      const b = { ...buildRef.current, ...next };
      buildRef.current = b;
      setBuild(b);
      if (!fightRef.current) setKept(keepRobot(b));
      sceneRef.current?.setRobot(b);
      // He turns to show the side the star was painted on; a whole new robot is seen whole.
      if (next.star && !next.head) {
        focusRef.current = next.star === 'back' ? 'back' : 'chest';
        setNear(true);
      }
      look();
    },
    [look],
  );

  const boxes = <K extends keyof RobotBuild>(
    key: K,
    list: readonly { id: RobotBuild[K]; name: string; hex?: string | null }[],
  ) => (
    <Choices>
      {list.map((o) => (
        <Box
          key={o.id}
          on={build[key] === o.id}
          // A dye is a can of it; whatever else there is stands there itself.
          pic={
            key === 'dye' || key === 'capeDye' || key === 'skin' ? undefined : picture(key, o.id)
          }
          hex={o.hex}
          // The suit comes in the colour of the picture it was made from.
          onPick={() =>
            change({ [key]: o.id, ...(o.id === 'rider' && key === 'coat' && { dye: 'ochre' }) })
          }
        >
          {o.name}
        </Box>
      ))}
    </Choices>
  );

  const changeShip = (next: Partial<SpaceDesign>) => {
    const s = { ...ship, ...next };
    setShip(s);
    setKept(saveSpaceDesign(s));
  };
  /** Your robot in the paints of your ship, with the ship there to see it. */
  const matchShip = () => {
    setPaired(true);
    change(robotLikeShip(build, ship));
  };

  const hung = paired ? shipOnly(ship) : undefined;
  const isSaved = findSaved(favourites, robotOnly(build), hung);
  const keepAll = (next: Favourites) => {
    setFavourites(next);
    setKept(keepFavourites(next));
  };
  /** Saves what you see, or takes it out again. */
  const toggleSaved = () =>
    keepAll(
      isSaved
        ? takeOut(favourites, isSaved.id)
        : addTo(favourites, crypto.randomUUID(), robotOnly(build), hung),
    );
  /** What you saved, in three rows: robot and ship together, the robots, the ships. */
  const savedParts = (): RobotPart[] => {
    const once = <D extends SavedRobot | SavedShip>(list: D[]) =>
      list.filter((d, i) => list.findIndex((o) => keyOf(o) === keyOf(d)) === i);
    const pairs = favourites.saved.filter((f) => f.ship);
    const robots = once(favourites.saved.map((f) => f.robot));
    const ships = once(favourites.saved.flatMap((f) => f.ship ?? []));
    const shelf = (name: string, boxes: ReactNode[]) => ({
      name,
      choices: boxes.length ? (
        <Choices>{boxes}</Choices>
      ) : (
        <p className="rb-note">
          Nothing here yet. Press Save to keep the robot you see
          {name === 'Robots' ? '' : ', with its ship over it'}.
        </p>
      ),
    });
    const wear = (robot: SavedRobot) => change({ ...robot, place: build.place });
    const all = [
      shelf(
        'Robots',
        robots.map((r) => (
          <Box key={keyOf(r)} on={same(build, r)} pic={stamps[keyOf(r)]} onPick={() => wear(r)}>
            {robotName(r)}
          </Box>
        )),
      ),
      shelf(
        'Together',
        pairs.map((f) => (
          <Box
            key={f.id}
            on={
              paired && same(build, f.robot) && !!f.ship && keyOf(shipOnly(ship)) === keyOf(f.ship)
            }
            pic={stamps[f.id]}
            onPick={() => {
              setPaired(true);
              changeShip(f.ship ?? {});
              wear(f.robot);
            }}
          >
            {robotName(f.robot)}
          </Box>
        )),
      ),
      shelf(
        'Ships',
        ships.map((s) => (
          <Box
            key={keyOf(s)}
            on={keyOf(shipOnly(ship)) === keyOf(s)}
            pic={stamps[keyOf(s)]}
            onPick={() => {
              setPaired(true);
              changeShip(s);
            }}
          >
            {shipTitle(s)}
          </Box>
        )),
      ),
    ];
    return fight ? all.slice(0, 1) : all;
  };

  /** Either in the paint of the other, then what the ship has to choose from. */
  const shipParts = (): RobotPart[] => [
    {
      name: 'Match',
      choices: (
        <Choices>
          <Box
            on={goesWith(build, ship)}
            hex={shipColour(ship.colour).hex}
            onPick={() => change(robotLikeShip(build, ship))}
          >
            Robot like ship
          </Box>
          <Box
            on={wearsPaintOf(ship, build)}
            hex={colourOf(build)}
            onPick={() => changeShip(shipLikeRobot(shipLook(ship), build))}
          >
            Ship like robot
          </Box>
        </Choices>
      ),
    },
    ...SHIP_PARTS.filter((p) => p.key !== 'screen' || isOpenShip(ship)).map(({ key, name }) => ({
      name,
      choices: (
        <Choices>
          {SPACE_CATEGORIES.find((c) => c.id === key)?.options.map((o) => (
            <Box
              key={o.id}
              on={ship[key] === o.id}
              pic={key === 'neon' ? undefined : picture(key, o.id)}
              hex={
                key === 'neon'
                  ? (SHIP_NEONS.find((n) => n.id === o.id)?.hex ?? NEON_FIRE)
                  : undefined
              }
              onPick={() =>
                changeShip({
                  [key]: o.id,
                  // A colour lights the ship again if its neon was off.
                  ...(key === 'neon' && ship.lines === 'none' && { lines: 'edges' }),
                })
              }
            >
              {o.name.replace(/ \(.*/, '')}
            </Box>
          ))}
        </Choices>
      ),
    })),
  ];

  const pots = (name: string, key: 'main' | 'second') => {
    const mixed = !PAINTS.some((p) => p.hex === build[key]);
    return (
      <Choices pots>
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
          name={name}
          value={build[key]}
          mixed={mixed}
          onMix={(hex) => change({ [key]: hex })}
        />
      </Choices>
    );
  };

  const ready = (list: typeof STARTS) =>
    list.map((s) => (
      <Box
        key={s.id}
        on={same(build, s.build)}
        pic={picture('start', s.id)}
        onPick={() => change({ ...s.build, place: build.place })}
      >
        {s.name}
      </Box>
    ));

  const partsOf = (id: Tab): RobotPart[] => {
    const alien = isAlien(build);
    switch (id) {
      case 'start':
        return [
          {
            name: 'Robots',
            choices: (
              <Choices>
                {fight && (
                  <Box
                    on={same(build, mine)}
                    pic={face}
                    onPick={() => change({ ...mine, place: build.place })}
                  >
                    Your robot
                  </Box>
                )}
                {ready(STARTS)}
              </Choices>
            ),
          },
          { name: 'Aliens', choices: <Choices>{ready(ALIEN_STARTS)}</Choices> },
          { name: THEN, choices: null },
        ];
      case 'saved':
        return savedParts();
      case 'head':
        if (alien)
          return [
            {
              name: 'Face',
              choices: (
                <Choices>
                  {ALIEN_KINDS.map((k) => (
                    <Box
                      key={k.id}
                      on={build.kind === k.id}
                      pic={picture('kind', k.id)}
                      onPick={() => change(turnedInto(build, k.id))}
                    >
                      {k.name}
                    </Box>
                  ))}
                </Choices>
              ),
            },
            { name: 'Glasses', choices: boxes('shades', ALIEN_SHADES) },
            ...(fitsGlass(build.kind)
              ? [
                  {
                    name: 'Glass bubble',
                    choices: boxes(
                      'bubble',
                      BUBBLES.filter((o) => o.id === 'none' || o.id === 'glass'),
                    ),
                  },
                ]
              : []),
          ];
        // Under a helmet nothing of the head shows.
        if (isHelmet(build.bubble)) return [{ name: 'Hats', choices: boxes('bubble', BUBBLES) }];
        return [
          { name: 'Shape', choices: boxes('head', HEADS) },
          { name: 'Hats', choices: boxes('bubble', wornOver(build.head)) },
          ...(isHat(build.bubble) ? [{ name: 'Hat tilt', choices: boxes('tilt', HAT_TILTS) }] : []),
          // A lamp is all there is to a head.
          ...(isLamp(build.head) ? [] : [{ name: 'Eyes', choices: boxes('eyes', EYES) }]),
          ...(takesMouth(build) ? [{ name: 'Mouth', choices: boxes('mouth', MOUTHS) }] : []),
          ...(isLamp(build.head)
            ? []
            : [
                { name: 'Ears', choices: boxes('ears', EARS) },
                ...(isHat(build.bubble)
                  ? []
                  : [{ name: 'On top', choices: boxes('top', onTop(build.bubble)) }]),
                { name: 'Size', choices: boxes('size', SIZES) },
              ]),
        ];
      case 'body':
        // The rider's suit covers the rest, and an alien is flesh there.
        if (alien || build.coat === 'rider')
          return [{ name: 'Build', choices: boxes('build', BUILDS) }];
        return [
          { name: 'Chest', focus: 'chest', choices: boxes('chest', CHESTS) },
          { name: 'Arms', focus: 'chest', choices: boxes('arms', ARMS) },
          { name: 'Forearms', choices: boxes('forearms', FOREARMS) },
          { name: 'Build', choices: boxes('build', BUILDS) },
        ];
      case 'back':
        return [
          { name: 'Gear', choices: boxes('back', PACK_CHOICES) },
          { name: 'Capes', choices: boxes('back', CAPE_CHOICES) },
          ...(isCape(build.back) ? [{ name: 'Cape colour', choices: boxes('capeDye', DYES) }] : []),
        ];
      case 'clothes': {
        const legs = [
          { name: 'Legs', choices: boxes('cut', cutsFor(build)) },
          ...(build.cut === 'thin'
            ? []
            : [{ name: 'Cloth', choices: boxes('cloth', TROUSER_CLOTHS) }]),
          ...(alien ? [] : [{ name: 'Knees', choices: boxes('pads', PADS) }]),
        ];
        const { coat } = build;
        const sleeves = hasSleeves(coat)
          ? [{ name: 'Sleeves', choices: boxes('cuffs', CUFFS) }]
          : [];
        const jacket = isBiker(coat)
          ? [
              ...sleeves,
              { name: 'Gang sign', focus: 'back' as const, choices: boxes('sign', SIGNS) },
            ]
          : isArmy(coat)
            ? sleeves
            : isGroovy(coat)
              ? []
              : [{ name: 'Jacket colour', choices: boxes('dye', DYES) }];
        return [
          { name: 'Jacket', choices: boxes('coat', COATS) },
          ...(coat === 'none' ? [] : jacket),
          // The rider's suit has its own legs.
          ...(build.coat === 'rider' ? [] : legs),
        ];
      }
      case 'paint':
        if (alien)
          return [
            { name: 'Skin', choices: boxes('skin', ALIEN_SKINS) },
            // What it carries is painted.
            ...(build.back === 'none' || isCape(build.back)
              ? []
              : [
                  { name: 'Gear', choices: pots('Paint of the gear', 'main') },
                  { name: 'Second', choices: pots('Second paint', 'second') },
                ]),
          ];
        return [
          { name: 'Main', choices: pots('Main paint', 'main') },
          { name: 'Second', choices: pots('Second paint', 'second') },
          { name: 'Finish', choices: boxes('finish', FINISHES) },
          { name: 'Metal', choices: boxes('trim', TRIMS) },
          { name: 'Lights', choices: boxes('light', LIGHTS) },
          {
            name: 'Painted star',
            focus: build.star === 'back' ? ('back' as const) : ('chest' as const),
            choices: boxes('star', STARS),
          },
        ];
      case 'ship':
        return shipParts();
      case 'place':
        return [{ name: 'Behind him', choices: boxes('place', PLACES) }];
    }
  };
  const parts = partsOf(tab);
  const part = parts.find((p) => p.name === folders[tab]) ?? parts[0];

  /** Opens an area where you left it, or one of its parts. */
  const open = (id: Tab, name = folders[id]): void => {
    if (id === 'start' && name === THEN) {
      open('clothes');
      return;
    }
    const all = partsOf(id);
    const on = all.find((p) => p.name === name) ?? all[0];
    setTab(id);
    setFolders({ ...folders, [id]: on.name });
    focusRef.current = focusOf(id, on);
    setNear(focusRef.current !== 'whole');
    look();
    if (id === 'ship') setPaired(true);
    // The reactors are at its back.
    const back = id === 'ship' && on.name === 'Reactors';
    if (back || (tab === 'ship' && part.name === 'Reactors' && focusRef.current === 'whole'))
      sceneRef.current?.face(back ? REACTORS : FRONT);
  };
  const focusOf = (id: Tab, p: RobotPart): Focus =>
    p.focus ?? TABS.find((t) => t.id === id)?.focus ?? 'whole';
  /** In to what you are choosing, or to the head; and back out to the whole body. */
  const zoom = () => {
    const close = focusOf(tab, part);
    focusRef.current = near
      ? 'whole'
      : tab === 'ship'
        ? 'ship'
        : close === 'whole'
          ? 'head'
          : close;
    setNear(!near);
    look();
  };

  return (
    <Workshop
      title={fight ? 'Choose your robot' : 'Robot Creator'}
      paint={colourOf(build)}
      tone={machineOf(build)}
      label="Your robot. Drag to spin it, or use the arrow keys."
      loading="Landing on Mars…"
      handed
      behind={
        build.place === 'drawing' &&
        (fight ? <Wheel /> : <Sheet build={build} near={near || paired} />)
      }
      areas={areasFor(!!fight, favourites.saved.length > 0)}
      area={tab}
      parts={parts}
      part={part.name}
      onOpen={open}
      open={stage}
      actions={
        <>
          <button type="button" className="rb-pill" onClick={() => change(shuffled(build))}>
            Surprise me
          </button>
          <Link
            href={fight?.leave ?? (from ? BACK_TO[from].href : '/rebel-town')}
            className="rb-pill"
          >
            {fight ? 'Leave' : from ? BACK_TO[from].name : 'Rebel town'}
          </Link>
        </>
      }
      note={
        (tab === 'start' || tab === 'saved' || tab === 'ship') &&
        !kept && (
          <p role="status" className="rb-note">
            This browser does not keep what you make. It is gone when you leave the page.
          </p>
        )
      }
    >
      <div className="rb-walk">
        <button type="button" className="rb-pill" onClick={zoom}>
          {near ? 'Zoom out' : 'Zoom in'}
        </button>
        <button
          type="button"
          className="rb-pill"
          aria-pressed={walking}
          onClick={() => {
            setWalking(!walking);
            sceneRef.current?.setWalk(!walking);
          }}
        >
          Walk
        </button>
        {!fight && (
          <button
            type="button"
            className="rb-pill"
            aria-pressed={paired}
            onClick={() => setPaired(!paired)}
          >
            With ship
          </button>
        )}
        {!fight && (
          <Link href="/small-robots" className="rb-pill">
            Small robots
          </Link>
        )}
      </div>
      {!fight && (
        <div className="rb-next">
          <button type="button" className="rb-pill" onClick={matchShip}>
            Match ship
          </button>
          <button type="button" className="rb-pill" onClick={() => change(shuffledInPaint(build))}>
            Shuffle, <br />
            same paints
          </button>
          <button type="button" className="rb-pill" aria-pressed={!!isSaved} onClick={toggleSaved}>
            {isSaved ? 'Saved' : 'Save'}
          </button>
        </div>
      )}
      {fight && (
        <div className="rb-next">
          {!same(build, mine) && (
            <button
              type="button"
              className="rb-pill"
              onClick={() => {
                setMine(build);
                setKept(keepRobot(build));
              }}
            >
              Make it mine
            </button>
          )}
          <button type="button" className="rb-pill rb-main" onClick={() => fight.onDone(build)}>
            {fight.label}
          </button>
        </div>
      )}
    </Workshop>
  );
}
