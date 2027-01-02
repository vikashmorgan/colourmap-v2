/**
 * A dome of magnetic liquid with the wheel of colours in it (docs/specs/drive-music-room.md): the music
 * room as you see it from above in the compound, and the same dome as you stand before it on the sand.
 * What is heard breaks out at its top in spikes and runs down to its foot.
 */

import * as THREE from 'three';
import { LOOK } from './look';

const TAU = Math.PI * 2;
/** How many moments of the sound it shows at once, and how long each is (s). */
const HEARD = 32;
const MOMENT = 1 / 16;
const f = (n: number) => n.toFixed(3);

export interface Shell {
  /** How wide (from its middle) and how high it is. */
  wide: number;
  rise: number;
  /** How high its highest spikes stand, and how many lie between its top and its foot. */
  spike: number;
  rows: number;
  /** Where the sun is. */
  sun: THREE.Vector3;
  /** An open arch towards +z: half its width, and how high it is. The liquid stays clear of it. */
  door?: { half: number; high: number };
}

/** The shape of the liquid: `onGlass` is where a direction from its middle lies now. */
const liquid = ({ wide, rise, spike, rows, door }: Shell) => {
  const as = `vec3(${f(wide)}, ${f(rise)}, ${f(wide)})`;
  return `uniform float uT; uniform vec3 uHeard[${HEARD}]; uniform float uSince;
  // What is heard takes a second and a half from the top to the foot.
  vec3 heardAt(float r){ float k = clamp(r * ${f(1.5 / MOMENT)} + 1.0 - uSince, 0.0, ${HEARD - 2}.0); int i = int(floor(k)); vec3 a = vec3(0.0); vec3 b = vec3(0.0);
    for (int j = 0; j < ${HEARD}; j++) { if (j == i) a = uHeard[j]; if (j == i + 1) b = uHeard[j]; } return mix(a, b, fract(k)); }
  // Over 1 in the open arch, 1 at its edge.
  float atDoor(vec3 at){ ${door ? `if (at.z < 0.0) return 0.0; vec2 q = at.xy / vec2(${f(door.half)}, ${f(door.high)}); return 1.0 / max(length(vec2(q.x, max(q.y, 0.0))), 0.01);` : 'return 0.0;'} }
  float pulled(vec3 p, float r){ vec3 h = heardAt(r); h *= 0.45 + 0.55 * h; return clamp((0.08 + 0.62 * h.x + 0.5 * h.y + 0.2 * h.z) * (1.0 - 0.25 * r), 0.0, 1.0) * smoothstep(1.0, 0.86, r) * smoothstep(0.95, 0.55, atDoor(p * ${as})); }
  // Spikes six ways round, as magnetic liquid stands; never quite still.
  float spike(vec3 p, float r){ vec2 q = (p.xz / max(length(p.xz), 0.0001)) * r * ${f(rows)}; float k = (cos(6.2832 * q.x) + cos(3.1416 * q.x + 5.4414 * q.y) + cos(3.1416 * q.x - 5.4414 * q.y)) / 3.0;
    float u = clamp((k + 0.34) / 1.34, 0.0, 1.0); return u * u * (0.85 + 0.15 * sin(uT * 2.3 + q.x * 2.1 + q.y * 1.3)); }
  vec3 onGlass(vec3 p){ float r = acos(clamp(p.y, 0.0, 1.0)) / 1.5708; float a = pulled(p, r);
    float h = ${f(spike)} * (a * (0.4 + 0.6 * a) * spike(p, r) + 0.042 * sin(r * 9.0 - uT * 1.3) * smoothstep(1.0, 0.8, r));
    return p * ${as} + normalize(p / ${as}) * h; }`;
};

export class Glass {
  readonly mesh: THREE.Mesh;
  /** The newest first: deep, middle and high tones. */
  private heard = Array.from({ length: HEARD }, () => new THREE.Vector3());
  private uSince = { value: 0 };
  private top = new THREE.Vector3();
  private t = 0;

  /** `fine`: how closely it is made, 1 for a large screen. */
  constructor(uT: THREE.IUniform<number>, shell: Shell, fine = 1) {
    const shape = liquid(shell);
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uT,
        uSun: { value: shell.sun },
        uHeard: { value: this.heard },
        uSince: this.uSince,
      },
      vertexShader: `varying vec3 vP; varying vec3 vW; ${shape}
        void main(){ vP = position; vec4 w = modelMatrix * vec4(onGlass(normalize(position)), 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform vec3 uSun; varying vec3 vP; varying vec3 vW; ${LOOK} ${shape}
        void main(){ vec3 p = normalize(vP); float door = atDoor(onGlass(p)); if (door > 1.0) discard; float r = acos(clamp(p.y, 0.0, 1.0)) / 1.5708; float a = atan(p.x, p.z) / 6.2832;
          vec3 side = normalize(cross(p, abs(p.y) > 0.9 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0))); vec3 down = cross(p, side);
          vec3 here = onGlass(p); vec3 n = normalize(cross(onGlass(normalize(p + side * 0.006)) - here, onGlass(normalize(p + down * 0.006)) - here)); if (dot(n, p) < 0.0) n = -n;
          vec3 eye = normalize(cameraPosition - vW); vec3 back = reflect(-eye, n); float up = pulled(p, r); float peak = up * spike(p, r);
          float gap = smoothstep(0.02, 0.07, abs(fract(a * 8.0 + 0.5) - 0.5)); gap = mix(gap, 1.0, smoothstep(0.1, 0.5, up));
          float ring = smoothstep(0.2, 0.3, r + 0.15 * up) * smoothstep(1.02, 0.86, r) * gap;
          vec3 hue = hueAt(a + uT * 0.006 + 0.12 * peak); hue = pow(hue, vec3(2.3)) * 1.15;
          // Light comes up through the thin liquid between the spikes; they stand darker, lit at their tips.
          vec3 c = vec3(0.02, 0.014, 0.02) + hue * (ring * (0.55 + 0.5 * up) * (1.0 - 0.9 * smoothstep(0.02, 0.28, peak)) + 0.9 * smoothstep(0.3, 0.9, peak) + 0.06 * up);
          // Its edge round the door glows, so that you find it.
          c += mix(hue, vec3(1.0, 0.86, 0.66), 0.5) * smoothstep(0.82, 1.0, door);
          float edge = pow(1.0 - clamp(dot(n, eye), 0.0, 1.0), 3.0);
          // The sand below and the dusty sky above, in its skin; and the sun.
          vec3 round = mix(vec3(0.5, 0.25, 0.12), vec3(0.95, 0.66, 0.42), smoothstep(-0.1, 0.5, back.y));
          c = mix(c, round, 0.035 + 0.4 * edge);
          float sun = max(dot(back, uSun), 0.0); c += vec3(1.0, 0.9, 0.75) * (0.8 * smoothstep(0.975, 0.997, sun) + 0.25 * pow(sun, 14.0));
          gl_FragColor = vec4(grained(c, 0.05), 1.0); }`,
    });
    // Rings that are as far apart at the foot as at the top, close enough for every spike.
    this.mesh = new THREE.Mesh(
      new THREE.SphereGeometry(
        1,
        Math.round(192 * fine),
        Math.round(64 * fine),
        0,
        TAU,
        0,
        Math.PI / 2,
      ),
      mat,
    );
    this.mesh.geometry.boundingSphere = new THREE.Sphere(
      new THREE.Vector3(),
      shell.wide + shell.rise,
    );
  }

  hear(moves: readonly number[] | null, dt: number) {
    this.t += dt;
    // Before there is music it breathes.
    const calm = 0.16 + 0.1 * Math.sin(this.t * 0.9);
    const [a, b, c] = moves ?? [calm, calm * 0.6, 0];
    this.top.set(Math.max(this.top.x, a), Math.max(this.top.y, b), Math.max(this.top.z, c));
    this.uSince.value += dt / MOMENT;
    while (this.uSince.value >= 1) {
      this.uSince.value -= 1;
      for (let i = HEARD - 1; i > 0; i--) this.heard[i].copy(this.heard[i - 1]);
      this.heard[0].copy(this.top);
      this.top.set(a, b, c);
    }
  }
}
