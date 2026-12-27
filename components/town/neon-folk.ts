/**
 * The robots with one bar of light for eyes, who fill the Pirate town and the hidden outpost
 * (docs/specs/drive-towns.md, "People"). Asked 2026-12-27, of the simple figures that stood there:
 * "clean robots as we have now, but with their own heads, like as it is now, but well made … the
 * jackets have to be opened with un col haut. A bit 1800 Napoleon armies."
 */

import type { RobotChoice } from '@/components/mothership/rebel-robot';
import type { Wear } from '@/components/mothership/tailor';
import type { Tone } from '@/components/robots/kit';
import type { SkullKind } from '@/components/robots/skulls';
import type { TorsoKind } from '@/components/robots/torsos';
import type { Folk } from './folk';

/** Asked 2026-12-27: "they need to have a more orange-red line, neon line for eyes". */
const LIGHT = '#ff4218';

const paint = (plate: string, second: string, trim = '#a9743f'): Tone => ({
  plate,
  second,
  dark: '#1d1714',
  trim,
  pad: '#3a2a20',
  light: LIGHT,
  painted: true,
});
const IRON = paint('#57504a', '#26201d', '#8d6a45');
const BRONZE = paint('#7a5638', '#33251c');
const SAND = paint('#a88d66', '#4a3428');
const CREAM = paint('#c4b698', '#4e2620');

const dyed = (base: string, worn: string, deep: string): Wear => ({ base, worn, deep });
const CLOTH = {
  black: dyed('#2b2523', '#6d5a4c', '#100c0b'),
  oxblood: dyed('#57211f', '#a05c4a', '#210b0b'),
  brown: dyed('#4d3524', '#957050', '#1d120b'),
  ochre: dyed('#8d6231', '#cd9f63', '#3a240f'),
  sand: dyed('#a58a63', '#d8c096', '#4d3b26'),
  red: dyed('#7a2a22', '#bd6e55', '#2e0e0c'),
};
type Cloth = keyof typeof CLOTH;

const officer = (
  name: string,
  skull: SkullKind,
  torso: TorsoKind,
  tone: Tone,
  [leather, lining]: [Cloth, Cloth],
  long: number,
  manner: Folk['manner'],
): Folk => ({
  name,
  kind: 'robot-tall',
  choice: {
    head: { skull, face: 'neonBar', neck: 'bellows', tone },
    torso,
    coat: { kind: 'officer', leather: CLOTH[leather], lining: CLOTH[lining] },
    long,
    legs: 'thin',
    pads: 'paint',
  } satisfies RobotChoice,
  manner,
});

export const NEON_FOLK: Record<'pirate' | 'outpost', readonly Folk[]> = {
  /** Black iron and dark red. */
  pirate: [
    officer('black coat', 'helm', 'wedge', IRON, ['black', 'red'], 0.84, {
      sway: 1,
      arms: 0.8,
      late: 2.2,
    }),
    officer('oxblood coat', 'rails', 'coin', IRON, ['oxblood', 'black'], 0.7, {
      sway: 1.2,
      arms: 1,
      late: 5.6,
    }),
    officer('dark brown coat', 'beamed', 'drum', BRONZE, ['brown', 'red'], 0.84, {
      sway: 0.9,
      arms: 1.1,
      late: 9.9,
    }),
    officer('red facings', 'helm', 'pebble', CREAM, ['black', 'ochre'], 0.62, {
      sway: 1.3,
      arms: 0.9,
      late: 13.4,
    }),
  ],
  /** Desert cloth, dyed in the sand. */
  outpost: [
    officer('long red coat', 'helm', 'wedge', BRONZE, ['oxblood', 'ochre'], 0.84, {
      sway: 1,
      arms: 0.9,
      late: 3.7,
    }),
    officer('ochre coat', 'rails', 'drum', CREAM, ['ochre', 'oxblood'], 0.7, {
      sway: 1.2,
      arms: 1,
      late: 7.1,
    }),
    officer('sand coat', 'beamed', 'coin', SAND, ['brown', 'sand'], 0.84, {
      sway: 0.95,
      arms: 1.1,
      late: 11.8,
    }),
    officer('pale coat', 'helm', 'pebble', BRONZE, ['sand', 'red'], 0.62, {
      sway: 1.3,
      arms: 0.8,
      late: 16.3,
    }),
  ],
};
