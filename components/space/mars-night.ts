/**
 * The light that falls on Mars at each hour (docs/specs/drive-space.md, "Round 48: night on Mars").
 * The hour itself is kept with the air (mars-air.ts, AIR.uNight, uSunset and uGreen); this turns it into
 * the scene's sun and sky, for every place that has a pair of them.
 */

import * as THREE from 'three';
import { AIR } from './mars-air';
import { MARS_SUNLIGHT } from './mars-props';

const look = (
  sun: string,
  power: number,
  sky: string,
  sand: string,
  fill: number,
  round: number,
) => ({
  sun: new THREE.Color(sun),
  power,
  sky: new THREE.Color(sky),
  sand: new THREE.Color(sand),
  fill,
  /** How much of the scene's own surroundings (scene.environment, painted for the day) is left. */
  round,
});
const L = MARS_SUNLIGHT;
const DAY = look(L.sun, L.power, L.sky, L.sand, L.fill, 1);
/** The last of the sun, red and low. */
const DUSK = look('#ff8a52', 1.0, '#6a4458', '#33201c', 0.9, 0.42);
/** Moonlight: thin, cold, and enough to fly by. */
const NIGHT = look('#a9c0ee', 1.15, '#3c4c78', '#1b1a2a', 0.95, 0.07);

/** The green moment, by day and at night: it falls from the whole sky, so it fills every shade. */
const JADE = look('#d2e2a0', 2.6, '#7da67c', '#3c4a2c', 1.3, 0.6);
const GLOW = look('#8fdcb4', 1.0, '#4a9c74', '#16302a', 1.45, 0.08);

const mixed = look('#fff', 0, '#fff', '#fff', 0, 0);
const blend = (to: typeof DAY, k: number) => {
  for (const part of ['sun', 'sky', 'sand'] as const) mixed[part].lerp(to[part], k);
  for (const part of ['power', 'fill', 'round'] as const)
    mixed[part] += (to[part] - mixed[part]) * k;
};
const green = look('#fff', 0, '#fff', '#fff', 0, 0);

/** Sets a scene's sun (or moon) and its sky's own light to the hour. */
export function lightMars(
  scene: THREE.Scene | null,
  sun: THREE.DirectionalLight,
  fill: THREE.HemisphereLight,
) {
  const night = AIR.uNight.value;
  blend(DAY, 1);
  blend(NIGHT, night);
  blend(DUSK, AIR.uSunset.value);
  for (const part of ['sun', 'sky', 'sand'] as const)
    green[part].lerpColors(JADE[part], GLOW[part], night);
  for (const part of ['power', 'fill', 'round'] as const)
    green[part] = THREE.MathUtils.lerp(JADE[part], GLOW[part], night);
  blend(green, AIR.uGreen.value);
  sun.color.copy(mixed.sun);
  sun.intensity = mixed.power;
  fill.color.copy(mixed.sky);
  fill.groundColor.copy(mixed.sand);
  fill.intensity = mixed.fill;
  if (scene) scene.environmentIntensity = mixed.round;
}
