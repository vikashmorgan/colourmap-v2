/** The colours of everything that floats in the Sky Maps lab (docs/specs/drive-sky-lab.md), shared by its shaders. */

import * as THREE from 'three';
import { THEMES } from '@/lib/art/sky-lab';

/** The theme chosen for the whole lab, as its shaders see it, and the clock. */
export interface LabLight {
  uT: THREE.IUniform<number>;
  /** The two colours of the theme. */
  uA: THREE.IUniform<THREE.Color>;
  uB: THREE.IUniform<THREE.Color>;
}
export const labLight = (): LabLight => ({
  uT: { value: 0 },
  uA: { value: new THREE.Color(THEMES[0].colours[0]) },
  uB: { value: new THREE.Color(THEMES[0].colours[1]) },
});
/** Lets the colours run over to another theme, a little each time. */
export function towardTheme(light: LabLight, theme: number, k: number) {
  const [a, b] = THEMES[theme].colours;
  light.uA.value.lerp(new THREE.Color(a), k);
  light.uB.value.lerp(new THREE.Color(b), k);
}

/** The themes as a list a shader reads: both colours of each, one after the other. */
export const themeColours = () =>
  THEMES.flatMap(({ colours }) => colours.map((c) => new THREE.Color(c)));

/** From far off and cool to full and warm: the heat of the Sky Maps cards. */
const stops = ['#91c7f7', '#2451c9', '#6157b8', '#f06340', '#f7993b', '#fad14a'].map((c) => {
  const { r, g, b } = new THREE.Color(c);
  return `vec3(${r.toFixed(4)}, ${g.toFixed(4)}, ${b.toFixed(4)})`;
});
export const HEAT = `vec3 heat(float x){ vec3 c = mix(${stops[0]}, ${stops[1]}, smoothstep(0.0, 0.24, x));
  c = mix(c, ${stops[2]}, smoothstep(0.26, 0.48, x)); c = mix(c, ${stops[3]}, smoothstep(0.48, 0.66, x));
  c = mix(c, ${stops[4]}, smoothstep(0.66, 0.82, x)); return mix(c, ${stops[5]}, smoothstep(0.82, 1.0, x)); }`;
export const GRAIN =
  'float grain(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x) - 0.5; }';
