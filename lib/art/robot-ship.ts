/**
 * Your robot and your ship in one look (docs/specs/drive-robot-builder.md, "With your ship"). Asked
 * 2026-12-31: "ability to design your robot to go with you ship". Either takes the paint, the finish and
 * the light of the other; the shape of both stays as it was chosen. Pure.
 */

import { DYES, type RobotBuild } from './robot-build';
import {
  SHIP_COLOURS,
  type ShipColour,
  type ShipLines,
  type ShipLook,
  type ShipNeon,
  shipColour,
} from './space-paint';

type Light = RobotBuild['light'];

/** The colours that are bare metal on a ship, and so on a robot. */
const METALS: readonly ShipColour[] = ['chrome', 'oldChrome', 'gold', 'bronze', 'pyrite'];
const [SOOT, CREAM] = ['#2b2522', '#cfc4ac'];
const TRIM: Partial<Record<ShipColour, RobotBuild['trim']>> = {
  chrome: 'steel',
  oldChrome: 'brass',
  gold: 'brass',
  pyrite: 'brass',
  sky: 'steel',
  gunmetal: 'steel',
  night: 'steel',
  trio: 'steel',
};
const LIGHT_OF: Record<ShipNeon, Light> = {
  fire: 'orange',
  amber: 'orange',
  gold: 'gold',
  cream: 'gold',
  red: 'red',
  rose: 'red',
  ice: 'blue',
};
const NEON_OF: Record<Exclude<Light, 'off'>, ShipNeon> = {
  orange: 'amber',
  gold: 'gold',
  red: 'red',
  blue: 'ice',
};

/** A colour as the eye tells it from others (Oklab): how light, then how green or red, blue or yellow. */
function seen(hex: string): [number, number, number] {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

/** The one of the list nearest to `hex`. How light it is counts for half as much as the colour itself. */
function nearest<T extends { hex: string }>(list: readonly T[], hex: string, light = 0.5): T {
  const a = seen(hex);
  const far = (o: T) => {
    const b = seen(o.hex);
    return Math.hypot((a[0] - b[0]) * light, a[1] - b[1], a[2] - b[2]);
  };
  return list.reduce((best, o) => (far(o) < far(best) ? o : best));
}

/** Your robot in the paint of your ship: its colours, finish, metal, light, and the dye of its clothes. */
export function robotLikeShip(build: RobotBuild, look: ShipLook): RobotBuild {
  const { hex } = shipColour(look.colour);
  const metal = METALS.includes(look.colour);
  const dye = nearest(DYES, hex).id;
  return {
    ...build,
    main: hex,
    second: look.colour === 'trio' ? shipColour('copper').hex : seen(hex)[0] > 0.52 ? SOOT : CREAM,
    finish: !metal ? 'old' : look.wear === 'clean' ? 'chrome' : 'bare',
    trim: TRIM[look.colour] ?? 'copper',
    light: look.lines === 'none' ? 'off' : LIGHT_OF[look.neon],
    dye,
    capeDye: dye,
  };
}

/** Where you came from to design the two together, and where you go back to. */
export const BACK_TO = {
  menu: { name: 'Main menu', href: '/space-robots' },
  space: { name: 'Your ship', href: '/space-play' },
  hangar: { name: 'Hangar', href: '/geometry-field/mothership' },
} as const;
/** The robot creator: open on your ship, unless you come from the main menu. */
export const robotWithShip = (from: keyof typeof BACK_TO) => `/robot-builder?from=${from}`;

/** Whether your robot already wears all of that. */
export function goesWith(build: RobotBuild, look: ShipLook): boolean {
  const like = robotLikeShip(build, look);
  return (Object.keys(like) as (keyof RobotBuild)[]).every((k) => like[k] === build[k]);
}

/** The fire's own neon as a colour on the shelf. */
export const NEON_FIRE = '#ff9a3c';

/** Whether your ship already wears the paint of your robot. */
export function wearsPaintOf(look: ShipLook, build: RobotBuild): boolean {
  const like = shipLikeRobot(look, build);
  return (Object.keys(like) as (keyof ShipLook)[]).every((k) => like[k] === look[k]);
}

/** Your ship in the paint of your robot; reactors and windows stay. */
export function shipLikeRobot(look: ShipLook, build: RobotBuild): ShipLook {
  // A pair stays a pair, also where two ship metals look alike on a robot.
  if (goesWith(build, look)) return look;
  const metal = build.finish !== 'old';
  const colour = nearest(
    SHIP_COLOURS.filter((c) => c.id !== 'trio' && METALS.includes(c.id) === metal),
    build.main,
    // Bare metal is as light as what it mirrors: only its colour tells it from the others.
    metal ? 0.1 : 0.5,
  ).id;
  const { light } = build;
  const lines: ShipLines = light === 'off' ? 'none' : look.lines === 'none' ? 'edges' : look.lines;
  return {
    ...look,
    colour,
    wear: build.finish === 'chrome' ? 'clean' : 'worn',
    neon: light === 'off' ? look.neon : NEON_OF[light],
    lines,
  };
}
