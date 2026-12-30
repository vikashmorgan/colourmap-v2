/** What the bikers of the story play and drink with (docs/specs/drive-story-rebels.md): the oil drum they wrestle on, and the glasses of what they call a drink. */

import * as THREE from 'three';
import { CHROME, IRON } from '@/components/biker-bar/games';
import { inAt, LOOKS, lathe } from '@/components/jazz/furniture';
import { hoop, type Kit, type Stuff, tube } from '@/components/lake/kit';
import type { Drink } from '@/lib/art/rebel-bar';
import { DRUM } from '@/lib/art/stance';

const RUST: Stuff = { colour: '#7a2c16', metal: 0.55, rough: 0.6 };
const WAX: Stuff = { colour: '#e0c48e', metal: 0, rough: 0.6, glow: 0.25 };
const FLAME: Stuff = { colour: '#ffb350', metal: 0, rough: 1, glow: 2.4 };

/** The drum: two hoops pressed into it, a rim you could cut yourself on, a cushion for each elbow, and a
 * candle on either side, where the back of the hand of whoever loses comes down. */
export function oilDrum(k: Kit, at: THREE.Matrix4) {
  const a = inAt(k, at);
  const { r, high } = DRUM;
  a.add(
    lathe(
      [
        [0, high - 0.012],
        [r - 0.014, high - 0.012],
        [r - 0.012, high],
        [r, high],
        [r, high - 0.02],
        [r - 0.012, high - 0.03],
        [r - 0.012, high * 0.68],
        [r + 0.008, high * 0.665],
        [r - 0.012, high * 0.65],
        [r - 0.012, high * 0.35],
        [r + 0.008, high * 0.335],
        [r - 0.012, high * 0.32],
        [r - 0.012, 0.03],
        [r, 0.02],
        [r, 0],
      ],
      44,
    ),
    RUST,
  );
  a.add(tube(r - 0.01, r - 0.01, 0.14, 44, true), { ...WAX, glow: 0, colour: '#b99c66' }, 0, 0.5);
  a.add(hoop(r - 0.006, 0.009, 44), IRON, 0, high - 0.002);
  for (const s of [-1, 1]) {
    a.add(tube(0.075, 0.082, 0.04, 26), LOOKS.oxblood, s * 0.08, high + 0.008, s * 0.19);
    a.add(tube(0.02, 0.024, 0.045, 12), WAX, s * 0.225, high + 0.01, -s * 0.03);
    a.add(new THREE.ConeGeometry(0.0085, 0.036, 8), FLAME, s * 0.225, high + 0.053, -s * 0.03);
  }
}

/** A thick short glass, full to the brim. `held`: made round the hand of whoever holds it. */
export function shotGlass(k: Kit, at: THREE.Matrix4, of: Drink | null) {
  const a = inAt(k, at);
  a.add(
    lathe(
      [
        [0, 0],
        [0.028, 0],
        [0.036, 0.075],
        [0.033, 0.076],
        [0.027, 0.018],
        [0, 0.018],
      ],
      18,
    ),
    { colour: '#cdbb9f', metal: 0.2, rough: 0.06, glow: 0.1, wood: -1 },
  );
  if (of)
    a.add(
      tube(0.032, 0.027, 0.05, 18),
      of === 'gasoline'
        ? { colour: '#ff9c22', metal: 0, rough: 0.05, glow: 0.9, wood: -1 }
        : { colour: '#1a0f0a', metal: 0.5, rough: 0.06, wood: -1 },
      0,
      0.044,
    );
}

/** The canister gasoline is poured from, and the can with the long nose for the oil. */
export function drinks(k: Kit, at: THREE.Matrix4) {
  const a = inAt(k, at);
  const red: Stuff = { colour: '#8f2a16', metal: 0.4, rough: 0.45 };
  a.add(new THREE.BoxGeometry(0.17, 0.23, 0.08), red, 0, 0.115);
  for (const s of [-1, 1])
    a.add(
      new THREE.BoxGeometry(0.012, 0.21, 0.012),
      { ...red, colour: '#5c1a0e' },
      s * 0.045,
      0.115,
      0.042,
    );
  a.add(new THREE.TorusGeometry(0.035, 0.009, 6, 16, Math.PI), IRON, 0.01, 0.23);
  a.add(tube(0.016, 0.02, 0.05, 12), CHROME, -0.065, 0.25);
  a.add(
    lathe(
      [
        [0, 0],
        [0.055, 0],
        [0.06, 0.02],
        [0.052, 0.1],
        [0.02, 0.13],
        [0.012, 0.14],
        [0.005, 0.27],
        [0, 0.27],
      ],
      20,
    ),
    CHROME,
    0.2,
  );
}
