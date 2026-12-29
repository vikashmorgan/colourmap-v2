/**
 * Saturn as a hologram, over its projector (docs/specs/drive-communist-insides.md). Asked 2026-12-29, of the
 * smith's fire in the launch station: "I want Saturn as a hologram instead of the fire. So it's more high
 * tech." The planet in the green of the old screens, its rings in gold, three moons on their ways.
 */

import * as THREE from 'three';
import { inAt, lathe } from '@/components/jazz/furniture';
import { hoop, place, type Stuff, TAU, tube } from '@/components/lake/kit';
import { NOISE } from '@/components/space/hull-skin';
import { PAINT, type Room } from './room';

export const SATURN = { r: 1.3, y: 3.25, tilt: [0.36, 0, -0.3], foot: 1.35 } as const;

const { iron, brass, steel } = PAINT;
const GLOW: Stuff = { colour: '#62ffc4', metal: 0, rough: 1, glow: 2.4, wood: -1 };

const light = (clock: THREE.IUniform<number>, look: string, side: THREE.Side = THREE.FrontSide) =>
  new THREE.ShaderMaterial({
    uniforms: {
      uT: clock,
      uC: { value: new THREE.Vector3(0, SATURN.y, 0) },
      uR: { value: SATURN.r },
    },
    vertexShader:
      'varying vec3 vP; varying vec3 vW; varying vec3 vN; void main(){ vP = position; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 vP; varying vec3 vW; varying vec3 vN; uniform float uT; uniform vec3 uC; uniform float uR; ${NOISE}
      void main(){ vec3 see = normalize(vW - cameraPosition); vec3 c = vec3(0.0);
        // The lines it is written in, and now and then a tremble.
        float scan = 0.72 + 0.28 * sin(vW.y * 130.0 - uT * 3.0); float beat = 0.94 + 0.06 * sin(uT * 23.0) * sin(uT * 3.7);
        ${look}
        gl_FragColor = vec4(c * scan * beat, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side,
  });

const BALL = `vec3 q = vP / uR; float lat = q.y; float turn = atan(q.x, q.z) + uT * 0.12;
  float face = max(0.0, -dot(see, vN)); float rim = pow(1.0 - face, 2.2);
  float wave = cFbm(vec3(cos(turn) * 1.4, lat * 3.0, sin(turn) * 1.4)); float bands = 0.5 + 0.5 * sin(lat * 19.0 + wave * 2.6); float broad = 0.5 + 0.5 * sin(lat * 7.0 + 1.0);
  float la = abs(fract(asin(clamp(lat, -1.0, 1.0)) / 3.14159 * 12.0) - 0.5); float lo = abs(fract(turn / 6.28318 * 24.0) - 0.5);
  float net = smoothstep(0.47, 0.495, la) + smoothstep(0.485, 0.497, lo) * smoothstep(1.0, 0.8, abs(lat));
  // The shadow of the rings lies over it.
  float belt = smoothstep(0.03, 0.05, abs(lat + 0.13));
  c = mix(vec3(0.02, 0.2, 0.15), vec3(0.16, 0.85, 0.58), bands * (0.35 + 0.65 * broad)) * (0.35 + 0.6 * face) * mix(0.3, 1.0, belt) * 0.5;
  c += vec3(0.16, 0.8, 0.5) * (rim * 0.42 + net * 0.1);`;

const RINGS = `float d = length(vP.xz) / uR; float t = (d - 1.28) / 1.02;
  float grain = cNoise(vec3(d * 60.0, 1.0, 1.0)) * 0.6 + cNoise(vec3(d * 170.0, 5.0, 1.0)) * 0.4;
  float k = smoothstep(0.0, 0.05, t) * smoothstep(1.0, 0.97, t) * (1.0 - smoothstep(0.62, 0.64, t) * smoothstep(0.71, 0.69, t));
  float a = atan(vP.x, vP.z) + uT * 0.1 / d; float dust = step(0.86, cHash(vec3(floor(vec2(d * 90.0, a * 140.0)), 3.0)));
  c = mix(vec3(0.9, 0.5, 0.16), vec3(1.0, 0.82, 0.5), grain) * k * (0.1 + 0.42 * grain * grain + 0.35 * dust);
  // What lies behind the ball is dimmed by it.
  vec3 to = uC - cameraPosition; float along = dot(to, see); float off = length(to - see * along);
  if (off < uR && length(vW - cameraPosition) > along) c *= 0.1;`;

/** All of it: the machine goes into the room's kit, the light into its group. */
export function saturn(o: Room) {
  const a = inAt(o.kit, place(0, 0, 0));
  const { r, y, foot } = SATURN;
  a.add(
    lathe(
      [
        [foot + 0.35, 0],
        [foot + 0.35, 0.1],
        [foot + 0.1, 0.16],
        [foot, 0.42],
        [foot + 0.06, 0.5],
        [foot + 0.06, 0.6],
        [foot - 0.18, 0.64],
        [foot - 0.3, 0.56],
        [0, 0.5],
      ],
      72,
    ),
    { ...iron, colour: '#4c4037' },
  );
  for (const [d, h, t] of [
    [foot + 0.35, 0.1, 0.02],
    [foot + 0.06, 0.6, 0.025],
    [foot - 0.18, 0.645, 0.018],
  ])
    a.add(hoop(d, t, 72), brass, 0, h);
  a.add(hoop(foot - 0.26, 0.022, 72), GLOW, 0, 0.6);
  a.add(hoop(0.42, 0.016, 48), GLOW, 0, 0.53);
  a.add(
    lathe(
      [
        [0.36, 0.5],
        [0.34, 0.6],
        [0.2, 0.68],
        [0, 0.7],
      ],
      40,
    ),
    { colour: '#0d2a22', metal: 0.1, rough: 0.04, glow: 0.7, wood: -1 },
  );
  for (let i = 0; i < 12; i++) {
    const t = (i / 12) * TAU;
    const at = (d: number, h: number) => place(Math.sin(t) * d, h, Math.cos(t) * d, t);
    a.put(tube(0.05, 0.07, 0.16, 16).rotateX(-0.5), steel, at(0.82, 0.6));
    a.put(tube(0.034, 0.034, 0.02, 16).rotateX(-0.5), GLOW, at(0.78, 0.685));
    // Small lamps and plates round its foot.
    a.put(
      tube(0.035, 0.035, 0.03, 14).rotateX(Math.PI / 2),
      i % 3 ? brass : GLOW,
      at(foot + 0.03, 0.3),
    );
  }

  const air = (g: THREE.BufferGeometry, m: THREE.Material, tilted = true) => {
    const it = new THREE.Mesh(g, m);
    it.position.set(0, tilted ? y : 0, 0);
    if (tilted) it.rotation.set(...SATURN.tilt);
    it.userData.air = true;
    o.group.add(it);
    return it;
  };
  air(new THREE.SphereGeometry(r, 72, 48), light(o.clock, BALL));
  air(
    new THREE.RingGeometry(r * 1.27, r * 2.31, 160, 4).rotateX(-Math.PI / 2),
    light(o.clock, RINGS, THREE.DoubleSide),
  );
  // The ways of its moons, and the moons.
  for (const [i, d] of [2.62, 2.9].entries()) {
    air(
      new THREE.TorusGeometry(r * d, 0.0045, 6, 160).rotateX(Math.PI / 2),
      light(o.clock, 'c = vec3(0.3, 1.0, 0.72) * 0.55;'),
    );
    const moon = air(
      new THREE.SphereGeometry(0.075 - i * 0.02, 20, 14),
      light(o.clock, 'c = vec3(0.5, 1.0, 0.8) * 1.1;'),
    );
    const turn = new THREE.Euler(...SATURN.tilt);
    o.onTick((t) => {
      const s = t * (0.16 - i * 0.05) + i * 2.6 + 0.8;
      moon.position
        .set(Math.sin(s) * r * d, 0, Math.cos(s) * r * d)
        .applyEuler(turn)
        .add(new THREE.Vector3(0, y, 0));
    });
  }
  // The light it is thrown up on.
  const cone = new THREE.CylinderGeometry(r * 1.5, 0.4, y - 0.7, 64, 1, true).translate(
    0,
    (y + 0.7) / 2,
    0,
  );
  air(
    cone,
    light(
      o.clock,
      `float h = (vW.y - 0.7) / ${(y - 0.7).toFixed(2)}; float edge = pow(abs(dot(see, vN)), 1.5); float ray = 0.6 + 0.6 * cNoise(vec3(atan(vP.x, vP.z) * 9.0, uT * 0.3, 1.0));
       c = vec3(0.24, 1.0, 0.68) * 0.09 * pow(max(0.0, 1.0 - h), 1.3) * edge * ray;`,
      THREE.DoubleSide,
    ),
    false,
  );
  const lamp = o.point('#66ffc6', 17, 0, y - 0.4, 0, 11);
  o.point('#ffc070', 12, 0, y + 0.9, 0, 8);
  o.onTick((t) => {
    lamp.intensity = 17 + 1 * Math.sin(t * 23) * Math.sin(t * 3.7);
  });
}
