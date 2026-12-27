/** The colours of each group (docs/specs/drive-robot-heads.md), so nobody takes a rebel for a pirate. */

import type { Tone } from './kit';

const rebel: Tone = {
  plate: '#a98a62',
  second: '#5e332a',
  dark: '#33271f',
  trim: '#a9743f',
  pad: '#5a3a26',
  light: '#ff5a12',
  painted: true,
};

export const TONES = {
  /** Sand paint and burgundy, a dark visor, warm orange. */
  rebel,
  rebelIron: { ...rebel, plate: '#7d7268', second: '#3b322c', trim: '#a9743f', painted: false },
  rebelBurgundy: { ...rebel, plate: '#5c3a33', second: '#9a7a54' },
  /** The rebels' old paints (2026-12-27: "yellow paint or like ochre paint … White can be part of it"). */
  ochre: { ...rebel, plate: '#ab7426', second: '#4a3a2c' },
  yellow: { ...rebel, plate: '#c79a2e', second: '#cdbf9f' },
  white: { ...rebel, plate: '#cfc4ac', second: '#ab7426' },
  whiteRed: { ...rebel, plate: '#cfc4ac', second: '#5e332a' },
  green: { ...rebel, plate: '#5d7a68', second: '#8a5a34' },
  greenYellow: { ...rebel, plate: '#5d7a68', second: '#c79a2e' },
  /** Copper and brass, black glass with no light in it. */
  pirate: {
    plate: '#a9693a',
    second: '#3a2a1e',
    dark: '#2c2019',
    trim: '#c08f52',
    pad: '#3a241a',
    light: null,
    painted: false,
  },
  pirateIron: {
    plate: '#6f6963',
    second: '#2c2725',
    dark: '#1f1a17',
    trim: '#a87c48',
    pad: '#2f211a',
    light: null,
    painted: false,
  },
  /** Copper gone green by the sea it never saw. */
  pirateGreen: {
    plate: '#5d7a68',
    second: '#8a5a34',
    dark: '#2a2019',
    trim: '#b98a52',
    pad: '#3a241a',
    light: null,
    painted: true,
  },
  /** Cream paint over iron, red light, dark red cloth. */
  mafia: {
    plate: '#d3c4a5',
    second: '#4c201b',
    dark: '#262120',
    trim: '#77706a',
    pad: '#3d1613',
    light: '#ff1c0a',
    painted: true,
  },
  mafiaDark: {
    plate: '#3a3533',
    second: '#cbbb9c',
    dark: '#1e1a19',
    trim: '#8a827a',
    pad: '#4a1814',
    light: '#ff1c0a',
    painted: true,
  },
  /** Gold is for bosses. */
  boss: {
    plate: '#c79a3c',
    second: '#231c1a',
    dark: '#1b1514',
    trim: '#dcb458',
    pad: '#4a1512',
    light: '#ff1c0a',
    painted: false,
  },
  /** Dark bronze and worn steel. */
  detective: {
    plate: '#8c6a48',
    second: '#3a3430',
    dark: '#231c18',
    trim: '#a39382',
    pad: '#4a2d1c',
    light: '#ff5a18',
    painted: false,
  },
} satisfies Record<string, Tone>;
export type ToneKind = keyof typeof TONES;
