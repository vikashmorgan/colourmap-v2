/**
 * What the Mars buildings are clad in (docs/specs/drive-space.md, "Mars: the air, the land and the
 * lights"): one material that draws plates, seams, rust streaks, dust gathered at the foot and on
 * the roofs, and rows of lit windows, all worked out from where a wall stands. No pictures to load
 * and no extra pieces to draw. Far off, the fine lines melt into their average so nothing crawls.
 */

import * as THREE from 'three';
import { MARS_GROUND } from '@/lib/art/space';
import { inAir } from './mars-air';

export interface SkinLook {
  /** The program's name: one per different look. */
  key: string;
  /** How many of its windows are lit, 0 (no windows) to 1. */
  windows?: number;
  /** How much bigger than a real floor its windows are drawn (for the far city). */
  size?: number;
  /** Corrugated walls, like the works. */
  ribbed?: boolean;
}

const num = (v: number) => v.toFixed(3);

export function skin(colour: number, look: SkinLook): THREE.MeshLambertMaterial {
  const { windows = 0, size = 1, ribbed = false } = look;
  const mat = new THREE.MeshLambertMaterial({ color: colour, flatShading: true });
  mat.userData.windows = windows;
  return inAir(mat, {
    ownSand: true,
    key: `skin-${look.key}`,
    pars: 'vec3 wallN; vec2 wallP; float wallUp; float wallSide;',
    colour: `
      wallN = normalize(cross(dFdx(vAirP), dFdy(vAirP)));
      wallUp = vAirP.y - (${num(MARS_GROUND)});
      // Along the wall, whichever way it faces, and up it.
      // (The odd factor keeps walls that stand at exactly 45 degrees from flickering.)
      bool alongZ = abs(wallN.x) * 1.013 > abs(wallN.z);
      wallP = vec2(alongZ ? vAirP.z : vAirP.x, wallUp);
      wallSide = sign(alongZ ? wallN.x : wallN.z) + (alongZ ? 3.0 : 0.0);
      float wall = 1.0 - smoothstep(0.5, 0.8, abs(wallN.y));
      vec2 pl = wallP / vec2(13.0, 9.0);
      pl.x += 0.5 * mod(floor(pl.y), 2.0);
      vec2 pw = fwidth(pl);
      float near = 1.0 - smoothstep(0.12, 0.45, max(pw.x, pw.y));
      vec2 pe = min(fract(pl), 1.0 - fract(pl)) * vec2(13.0, 9.0);
      float seam = 1.0 - smoothstep(0.10, 0.42, min(pe.x, pe.y));
      float tone = airHash(floor(pl) + 3.0);
      diffuseColor.rgb *= mix(1.0, (0.86 + 0.26 * tone) * (1.0 - 0.4 * seam), near * wall);
      ${ribbed ? 'float rib = wallP.x / 3.2; diffuseColor.rgb *= 1.0 + 0.24 * sin(rib * 6.283) * wall * (1.0 - smoothstep(0.15, 0.5, fwidth(rib)));' : ''}
      // Rust and soot run down the walls; dust banks at the foot and lies on every roof.
      float run = airNoise(vec2(wallP.x * 0.16, wallUp * 0.012)) * 0.65 + airNoise(vec2(wallP.x * 0.5, wallUp * 0.03)) * 0.35;
      diffuseColor.rgb *= 1.0 - 0.5 * smoothstep(0.5, 0.82, run) * wall;
      vec3 dust = vec3(0.46, 0.225, 0.105);
      float bank = exp(-max(wallUp, 0.0) / 20.0) * (0.55 + 0.45 * airNoise(vAirP.xz * 0.08));
      diffuseColor.rgb = mix(diffuseColor.rgb, dust, clamp(0.75 * bank + 0.55 * smoothstep(0.6, 0.95, wallN.y), 0.0, 0.85));`,
    emissive:
      windows > 0
        ? `
      vec2 wg = wallP / vec2(${num(4.2 * size)}, ${num(5.2 * size)});
      vec2 wi = floor(wg); vec2 wf = fract(wg);
      vec2 ww = fwidth(wg);
      float close = 1.0 - smoothstep(0.22, 0.62, max(ww.x, ww.y));
      // Whole floors and bays wake and sleep together, so the light clumps as in a real city.
      float busy = airNoise(vec2(wi.x * 0.16, wi.y * 0.31) + floor((vAirP.xz - wallN.xz * 2.0) / 157.3 + 0.137) * 7.0);
      float share = ${num(windows)} * smoothstep(0.18, 0.75, busy) * (1.5 + 0.9 * uNight);
      float r = airHash(wi + wallSide * 17.0);
      float on = step(r, share);
      float pane = smoothstep(0.16, 0.22, wf.x) * smoothstep(0.84, 0.78, wf.x) * smoothstep(0.26, 0.32, wf.y) * smoothstep(0.80, 0.74, wf.y);
      float slow = 0.85 + 0.15 * sin(uAirT * (0.3 + r * 2.0) + r * 40.0);
      vec3 lamp = mix(vec3(1.0, 0.18, 0.015), vec3(1.0, 0.37, 0.07), airHash(wi + 11.0));
      float light = mix(share * 0.22, on * pane * slow, close);
      float walls = (1.0 - smoothstep(0.35, 0.6, abs(wallN.y))) * smoothstep(3.0, 9.0, wallUp);
      totalEmissiveRadiance += lamp * light * walls * 0.95 * cityBreath(vAirP.xz);`
        : '',
  });
}
