/**
 * Each team speaks from its own box, in its own letters (docs/specs/drive-talk.md). Asked 2026-12-31:
 * "for each team, it has its own colors and design … it has to be readable." Pure: colours and names;
 * components/talk/boxes.ts paints them, components/talk/talk.module.css sets the letters.
 */

/** What a box is made of. */
export type Stuff =
  | 'newsprint'
  | 'enamel'
  | 'iron'
  | 'leather'
  | 'canvas'
  | 'neon'
  | 'rag'
  | 'scrap'
  | 'scales';

export interface TeamBox {
  stuff: Stuff;
  /** The box, and what runs round it. */
  paint: string;
  trim: string;
  /** What he says, and his name over it. */
  ink: string;
  name: string;
}

export const TEAM_BOXES = {
  /** The Robot Mafia, Crocodile Jack too: "it's like typewriter. It's for newspaper stuff." */
  mafia: { stuff: 'newsprint', paint: '#e3d3b1', trim: '#3a2a1e', ink: '#2a1a12', name: '#2a1a12' },
  /** The Russians: the red enamel sign of a factory. */
  russians: { stuff: 'enamel', paint: '#8f2219', trim: '#ecd9b0', ink: '#f8ecd2', name: '#f3cf7a' },
  /** The miners: brown iron with a copper band, stencilled. */
  miners: { stuff: 'iron', paint: '#4d3222', trim: '#c07a3e', ink: '#f5ecdc', name: '#eaa765' },
  /** The Dust Riders: the back of a leather jacket, stitched in cream. */
  riders: { stuff: 'leather', paint: '#33241c', trim: '#e2cfa6', ink: '#f3e6c8', name: '#f0a55c' },
  /** The Rebels: desert canvas, sewn by hand, under their sun. */
  rebels: { stuff: 'canvas', paint: '#d3ab68', trim: '#8f3a1f', ink: '#2e180d', name: '#752a12' },
  /** The blue aliens: "neon light and futuristic style". */
  aliens: { stuff: 'neon', paint: '#24103a', trim: '#c86bff', ink: '#fbeed6', name: '#ffd76a' },
  /** The Pirates: a torn black flag. */
  pirates: { stuff: 'rag', paint: '#221814', trim: '#b8341f', ink: '#f3e4cb', name: '#f07a5c' },
  /** The Scavengers: scrap in stolen paint, welded together. */
  scavengers: {
    stuff: 'scrap',
    paint: '#35504a',
    trim: '#7d4526',
    ink: '#f3ecd8',
    name: '#a9d3c4',
  },
  /** The lizard men: dark red scales, letters like cut in stone. */
  lizards: { stuff: 'scales', paint: '#5a1e18', trim: '#d2a566', ink: '#f6e3bd', name: '#e8b774' },
} as const satisfies Record<string, TeamBox>;

export type TalkTeam = keyof typeof TEAM_BOXES;

/** Its sign: one simple shape, a hole for a mask. */
export const signOf = (team: TalkTeam) => `/space-robots/teams/${team}.svg`;
