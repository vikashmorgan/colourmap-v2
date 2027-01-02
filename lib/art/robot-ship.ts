/**
 * Your robot and your ship in one look (docs/specs/drive-robot-builder.md, "With your ship"). Asked
 * 2026-12-31: "ability to design your robot to go with you ship". Either takes the paint, the finish and
 * the light of the other; the shape of both stays as it was chosen. Pure.
 */

import type { BikeCoat, BikeLight } from './bikes';
import { nearest, seen } from './nearest';
import { ALIEN_SKINS, colourOf, DYES, isAlien, type RobotBuild } from './robot-build';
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

const secondOf = (look: ShipLook, hex: string) =>
  look.colour === 'trio' ? shipColour('copper').hex : seen(hex)[0] > 0.52 ? SOOT : CREAM;

/** Your robot in the paint of your ship: its colours, finish, metal, light, and the dye of its clothes. */
export function robotLikeShip(build: RobotBuild, look: ShipLook): RobotBuild {
  const { hex } = shipColour(look.colour);
  const metal = METALS.includes(look.colour);
  const dye = nearest(DYES, hex).id;
  return {
    ...build,
    main: hex,
    second: secondOf(look, hex),
    finish: !metal ? 'old' : look.wear === 'clean' ? 'chrome' : 'bare',
    trim: TRIM[look.colour] ?? 'copper',
    light: look.lines === 'none' ? 'off' : LIGHT_OF[look.neon],
    dye,
    capeDye: dye,
    // Skin has only its own colours: the nearest of them.
    ...(isAlien(build) && { skin: nearest(ALIEN_SKINS, hex).id }),
  };
}

/** A bike has three neons: the nearest of them. */
const BIKE_LIGHT_OF: Record<ShipNeon, BikeLight> = {
  fire: 'amber',
  amber: 'amber',
  gold: 'warm',
  cream: 'warm',
  ice: 'warm',
  red: 'red',
  rose: 'red',
};

/** A hover bike in the paint of your ship, as the robot on it; its parts stay. */
export function bikeLikeShip(coat: BikeCoat, look: ShipLook): BikeCoat {
  const metal = METALS.includes(look.colour);
  const { hex } = shipColour(look.colour);
  return {
    ...coat,
    main: hex,
    second: secondOf(look, hex),
    finish: metal ? 'chrome' : look.wear === 'clean' ? 'clean' : 'worn',
    light: BIKE_LIGHT_OF[look.neon],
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
  const metal = build.finish !== 'old' && !isAlien(build);
  const colour = nearest(
    SHIP_COLOURS.filter((c) => c.id !== 'trio' && METALS.includes(c.id) === metal),
    colourOf(build),
    // Bare metal is as light as what it mirrors: only its colour tells it from the others.
    metal ? 0.1 : 0.5,
  ).id;
  const { light } = build;
  const lines: ShipLines = light === 'off' ? 'none' : look.lines === 'none' ? 'edges' : look.lines;
  return {
    ...look,
    colour,
    wear: metal && build.finish === 'chrome' ? 'clean' : 'worn',
    neon: light === 'off' ? look.neon : NEON_OF[light],
    lines,
  };
}
