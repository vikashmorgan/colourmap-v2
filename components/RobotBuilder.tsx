'use client';

/**
 * Build your own robot (docs/specs/drive-robot-builder.md). Asked 2026-12-27: "a robot builder, where I
 * can build my robot, choose the colors of the paint, and there's a cool background to it, like Mars
 * behind it … and you can spin him around". The place and the robot are components/robot-builder;
 * here is the panel: a card on the right, or a sheet along the bottom of a phone.
 */

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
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
  ARMS,
  BUBBLES,
  BUILDS,
  CAPE_CHOICES,
  CHESTS,
  COATS,
  CUFFS,
  DEFAULT_BUILD,
  DYES,
  EARS,
  EYES,
  FINISHES,
  FOREARMS,
  HAT_TILTS,
  HEADS,
  hasSleeves,
  isArmy,
  isBiker,
  isCape,
  isGroovy,
  isHat,
  isHelmet,
  isLamp,
  LIGHTS,
  MOUTHS,
  onTop,
  PACK_CHOICES,
  PADS,
  PAINTS,
  PLACES,
  paintsOf,
  type RobotBuild,
  SIGNS,
  SIZES,
  STARS,
  STARTS,
  shuffled,
  TRIMS,
  TROUSER_CLOTHS,
  TROUSER_CUTS,
  takesMouth,
  wornOver,
} from '@/lib/art/robot-build';
import { keepRobot, loadRobot, meetRobot } from '@/lib/my-robot';

/** The areas of the row on top, and what the camera goes to in each. */
const TABS = [
  { id: 'start', name: 'Start', focus: 'whole' },
  { id: 'head', name: 'Head', focus: 'head' },
  { id: 'body', name: 'Body', focus: 'whole' },
  { id: 'back', name: 'Back', focus: 'back' },
  { id: 'clothes', name: 'Clothes', focus: 'whole' },
  { id: 'paint', name: 'Paint', focus: 'whole' },
  { id: 'place', name: 'Place', focus: 'whole' },
] as const satisfies readonly { id: string; name: string; focus: Focus }[];
type Tab = (typeof TABS)[number]['id'];
/** `focus` where the area's own does not show it. */
interface RobotPart extends Part {
  focus?: Focus;
}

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

  useEffect(() => {
    const own = loadRobot();
    setMine(own);
    const first = fightRef.current?.build ?? own;
    buildRef.current = first;
    setBuild(first);
    let gone = false;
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
      return sceneRef.current;
    };
  };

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
          pic={key === 'dye' || key === 'capeDye' ? undefined : picture(key, o.id)}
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

  const partsOf = (id: Tab): RobotPart[] => {
    switch (id) {
      case 'start':
        return [
          {
            name: 'Ready-made',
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
                {STARTS.map((s) => (
                  <Box
                    key={s.id}
                    on={same(build, s.build)}
                    pic={picture('start', s.id)}
                    onPick={() => change({ ...s.build, place: build.place })}
                  >
                    {s.name}
                  </Box>
                ))}
              </Choices>
            ),
          },
        ];
      case 'head':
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
        // The rider's suit covers the rest.
        if (build.coat === 'rider') return [{ name: 'Build', choices: boxes('build', BUILDS) }];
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
          { name: 'Legs', choices: boxes('cut', TROUSER_CUTS) },
          ...(build.cut === 'thin'
            ? []
            : [{ name: 'Cloth', choices: boxes('cloth', TROUSER_CLOTHS) }]),
          { name: 'Knees', choices: boxes('pads', PADS) },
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
      case 'place':
        return [{ name: 'Behind him', choices: boxes('place', PLACES) }];
    }
  };
  const parts = partsOf(tab);
  const part = parts.find((p) => p.name === folders[tab]) ?? parts[0];

  /** Opens an area where you left it, or one of its parts. */
  const open = (id: Tab, name = folders[id]) => {
    const all = partsOf(id);
    const on = all.find((p) => p.name === name) ?? all[0];
    setTab(id);
    setFolders({ ...folders, [id]: on.name });
    focusRef.current = focusOf(id, on);
    setNear(focusRef.current !== 'whole');
    look();
  };
  const focusOf = (id: Tab, p: RobotPart): Focus =>
    p.focus ?? TABS.find((t) => t.id === id)?.focus ?? 'whole';
  /** In to what you are choosing, or to the head; and back out to the whole body. */
  const zoom = () => {
    const close = focusOf(tab, part);
    focusRef.current = near ? 'whole' : close === 'whole' ? 'head' : close;
    setNear(!near);
    look();
  };

  return (
    <Workshop
      title={fight ? 'Choose your robot' : 'Robot Builder'}
      paint={build.main}
      tone={paintsOf(build)}
      label="Your robot. Drag to spin it, or use the arrow keys."
      loading="Landing on Mars…"
      handed
      behind={
        build.place === 'drawing' && (fight ? <Wheel /> : <Sheet build={build} near={near} />)
      }
      areas={TABS}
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
          <Link href={fight?.leave ?? '/rebel-town'} className="rb-pill">
            {fight ? 'Leave' : 'Rebel town'}
          </Link>
        </>
      }
      note={
        tab === 'start' &&
        !kept && (
          <p role="status" className="rb-note">
            This browser does not keep your robot. It is gone when you leave the page.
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
          <Link href="/small-robots" className="rb-pill">
            Small robots
          </Link>
        )}
      </div>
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
