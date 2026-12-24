/**
 * The sand's own look (docs/specs/drive-space.md, "Round 30: one world"), in one place, for the
 * desert floor and for whatever lays sand on itself: its colour, and the slopes of its dunes and
 * ripples. The shapes come from one small repeating picture (lib/art/mars-sand.ts), which costs a
 * phone far less than working them out at every point, and goes smooth by itself far away.
 */

import * as THREE from 'three';
import { MARS_WIND } from '@/lib/art/mars-light';
import { DUNE_TILE, RIPPLE_TILE, SAND_SIZE, sandTile } from '@/lib/art/mars-sand';

let tile: THREE.DataTexture | null = null;

/** The dunes' picture: painted the first time it is wanted, then shared. */
function dunePicture(): THREE.DataTexture {
  if (tile) return tile;
  tile = new THREE.DataTexture(sandTile(), SAND_SIZE, SAND_SIZE, THREE.RGBAFormat);
  tile.wrapS = THREE.RepeatWrapping;
  tile.wrapT = THREE.RepeatWrapping;
  tile.magFilter = THREE.LinearFilter;
  tile.minFilter = THREE.LinearMipmapLinearFilter;
  tile.generateMipmaps = true;
  // Enough to keep the ripples from smearing, and light on a phone.
  tile.anisotropy = 2;
  tile.needsUpdate = true;
  return tile;
}

/** The uniform every sandy material needs. */
export const SAND = {
  get uDunes(): THREE.IUniform {
    return { value: dunePicture() };
  },
};

/** Goes after AIR_GLSL: `marsSand` is the sand's colour, `marsDunes` which way it faces. */
export const SAND_GLSL = `
  uniform sampler2D uDunes;
  const vec2 SAND_WIND = vec2(${MARS_WIND[0]}, ${MARS_WIND[1]});
  // Into the wind, and across it.
  vec2 windward(vec2 p){ return vec2(-dot(p, SAND_WIND), dot(p, vec2(SAND_WIND.y, -SAND_WIND.x))); }
  vec3 marsSand(vec2 gp, float far){
    float big = airNoise(gp * 0.0013) * 0.62 + airNoise(gp * 0.0047 + 9.0) * 0.38;
    vec4 dune = texture2D(uDunes, windward(gp) / ${DUNE_TILE.toFixed(1)});
    vec3 rust = vec3(0.34, 0.130, 0.055);
    vec3 pale = vec3(0.52, 0.262, 0.122);
    vec3 dark = vec3(0.17, 0.066, 0.036);
    vec3 ground = mix(rust, pale, smoothstep(0.30, 0.72, big));
    // Heavy dark grains gather in the hollows, light ones on the crests.
    ground = mix(ground, dark, 0.42 * smoothstep(0.30, 0.02, dune.b) * smoothstep(0.75, 0.4, big));
    ground = mix(ground, pale * 1.16, 0.5 * smoothstep(0.55, 0.95, dune.b));
    float grain = texture2D(uDunes, gp / 19.0).a - 0.5;
    ground *= 1.0 + 0.22 * grain * smoothstep(220.0, 20.0, far);
    // Sand streaming over the floor on the wind, in long low snakes.
    vec2 w = windward(gp);
    float run = airNoise(vec2(w.x * 0.006 + uAirT * 0.55, w.y * 0.035 + big * 6.0));
    return mix(ground, pale * 1.22, smoothstep(0.62, 0.9, run) * (0.16 + 0.55 * stormHere()));
  }
  // The way the sand faces, in the world. level: 1 where things stand, 0 in the open dunes.
  vec3 marsDunes(vec2 gp, float level){
    vec2 d = texture2D(uDunes, windward(gp) / ${DUNE_TILE.toFixed(1)}).rg - 0.502;
    vec2 e = texture2D(uDunes, windward(gp) * 1.9 / ${DUNE_TILE.toFixed(1)} + 0.37).rg - 0.502;
    vec2 r = texture2D(uDunes, windward(gp + 6.0 * sin(gp.yx * 0.013)) / ${RIPPLE_TILE.toFixed(1)}).rg - 0.502;
    vec2 s = (d * 4.4 + e * 1.3) * (1.0 - 0.85 * level) + r * 0.85;
    vec2 up = -SAND_WIND * s.x + vec2(SAND_WIND.y, -SAND_WIND.x) * s.y;
    return normalize(vec3(-up.x, 1.0, -up.y));
  }
`;
