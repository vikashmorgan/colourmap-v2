/**
 * What shiny things mirror in each place (docs/specs/drive-space.md, "Round 39: the light on
 * things"). In space chrome reflects one warm sun in the dark (props.ts spaceEnv). Over Mars and in
 * the jungle it reflects that place's own sky, sun and ground, so a chrome ship belongs where it
 * flies. Each picture is painted once on the graphics card and kept.
 */

import * as THREE from 'three';
import { JUNGLE_LIGHT } from '@/lib/art/jungle-land';
import { MARS_SUN } from '@/lib/art/mars-light';
import type { Place, Vec3 } from '@/lib/art/space';
import { spaceEnv } from './props';

/** The colours a place throws back, as you see them on screen: the sky low toward the sun and away
 * from it, high up, then the ground in the light and in the shade. */
export interface Mirror {
  sun: Vec3;
  low: string;
  away: string;
  top: string;
  lit: string;
  shade: string;
  /** How much brighter than the screen the sky is, so polished metal still gleams. */
  power: number;
}

export const MIRRORS: Record<Exclude<Place, 'space'>, Mirror> = {
  mars: {
    sun: MARS_SUN,
    low: '#ffb868',
    away: '#c48658',
    top: '#6e4a34',
    lit: '#c07a48',
    shade: '#6a3f28',
    power: 0.85,
  },
  jungle: {
    sun: JUNGLE_LIGHT,
    low: '#f4d088',
    away: '#b4b48e',
    top: '#5a6a58',
    lit: '#66603a',
    shade: '#232a1a',
    power: 0.8,
  },
};

const FRAGMENT = `
  varying vec3 vD;
  uniform vec3 uSunAt; uniform vec3 uLow; uniform vec3 uAway; uniform vec3 uTop; uniform vec3 uLit; uniform vec3 uShade; uniform float uPower;
  void main(){
    vec3 d = normalize(vD);
    float az = 0.5 + 0.5 * dot(normalize(d.xz + 1e-5), normalize(uSunAt.xz));
    float s = max(dot(d, uSunAt), 0.0);
    vec3 sky = mix(mix(uAway, uLow, az * az), uTop, smoothstep(0.02, 0.75, d.y));
    // Long bands of cloud, so a curved hull has something to bend.
    float band = sin(d.y * 34.0 + 2.2 * sin(atan(d.z, d.x) * 3.0));
    sky *= 1.0 + 0.38 * band * smoothstep(0.03, 0.2, d.y) * smoothstep(0.8, 0.3, d.y);
    sky += uLow * (0.7 * pow(s, 14.0) + 12.0 * smoothstep(0.985, 0.996, s));
    // The ground is brightest far off toward the sun, and dark right under you.
    vec3 land = mix(uShade, uLit, (0.3 + 0.7 * az) * smoothstep(-1.0, -0.05, d.y));
    // A dark line of far hills parts the two, as in all good chrome.
    land *= 1.0 - 0.55 * smoothstep(-0.1, -0.01, d.y);
    gl_FragColor = vec4(mix(land, sky, smoothstep(-0.012, 0.012, d.y)) * uPower, 1.0);
  }`;

function paint(renderer: THREE.WebGLRenderer, m: Mirror): THREE.Texture {
  const c = (hex: string) => ({ value: new THREE.Color(hex) });
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uSunAt: { value: new THREE.Vector3(...m.sun) },
      uLow: c(m.low),
      uAway: c(m.away),
      uTop: c(m.top),
      uLit: c(m.lit),
      uShade: c(m.shade),
      uPower: { value: m.power },
    },
    vertexShader:
      'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: FRAGMENT,
    side: THREE.BackSide,
    toneMapped: false,
  });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 24), mat);
  const scene = new THREE.Scene();
  scene.add(ball);
  const pm = new THREE.PMREMGenerator(renderer);
  const tex = pm.fromScene(scene, 0).texture;
  pm.dispose();
  ball.geometry.dispose();
  mat.dispose();
  return tex;
}

/** The reflections of every place, each made the first time you are there. */
export class Mirrors {
  private made: Partial<Record<Place, THREE.Texture>> = {};

  constructor(private renderer: THREE.WebGLRenderer) {}

  of(place: Place): THREE.Texture {
    let tex = this.made[place];
    if (!tex) {
      tex = place === 'space' ? spaceEnv(this.renderer) : paint(this.renderer, MIRRORS[place]);
      this.made[place] = tex;
    }
    return tex;
  }

  dispose() {
    for (const t of Object.values(this.made)) t.dispose();
    this.made = {};
  }
}
