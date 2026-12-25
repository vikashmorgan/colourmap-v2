/**
 * The door between the two sides of Mars, and the hyperspeed passage behind it
 * (docs/specs/drive-space.md, "The jungle side"). Asked 2026-12-24: "the other side of Mars will be
 * connected by a hyperspeed passage … and a door". One stands in the desert and one in the jungle;
 * each one's mouth glows with the colours of the side it leads to.
 */

import * as THREE from 'three';
import { DOOR_UP } from '@/lib/art/jungle-land';
import { Forge, type Spill } from './copper';
import { MIST, MIST_GLSL } from './jungle-air';
import { redGlass } from './jungle-red';
import { carved, STAND, stoneRing, type Yard } from './jungle-stone';

const TAU = Math.PI * 2;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Stone and copper, into the yard, at the door's own place (its front along +z). */
export function doorStone(y: Yard) {
  const [s, c] = [y.stone, y.copper];
  [
    [230, 7, 96],
    [204, 7, 76],
    [176, 7, 56],
  ].forEach(([w, h, d], i) => {
    s.box([w, h, d], [0, i * 7 - 3, 0], i % 2 ? 'copper' : 'sand', { taper: 0.97, plate: 8 });
    carved(s, [w * 0.985, 2.6, d * 0.985], [0, i * 7 + 0.6, 0], 'burnt');
  });
  y.at(0, DOOR_UP, 0, STAND, () => {
    stoneRing(s, 84, 19, 26, 40);
    stoneRing(s, 97, 7, 16, 40, 'burnt');
    c.turned(
      [
        [66, -9],
        [74, -11],
        [74, -11],
        [74, 11],
        [74, 11],
        [66, 9],
        [66, 9],
        [66, -9],
      ],
      [0, 0, 0],
      'copper',
      { seg: 90 },
    );
    c.gilded(() => {
      c.hoop(66, 1.3, 9.5, 'copper', 0, TAU, 90);
      c.hoop(66, 1.3, -9.5, 'copper', 0, TAU, 90);
    });
    // Leaves of an iris, drawn back into the wall.
    c.round(14, () => {
      const leaf = new THREE.ExtrudeGeometry(
        new THREE.Shape([
          new THREE.Vector2(68, -15),
          new THREE.Vector2(68, 15),
          new THREE.Vector2(51, 13),
        ]),
        { depth: 2, bevelEnabled: false },
      );
      leaf.rotateX(-Math.PI / 2);
      c.add(leaf, 'sand');
      c.bar(V(75, 12, 0), V(90, 14, 0), 1.7, 'copper');
      c.lamp(92, 16, 0, 26, 1, 10);
      c.at(92, 13.4, 0, 0, () => c.pane(2.4, 0.4));
    });
  });
  // Shoulders of stone either side, and a gold cap on each.
  for (const e of [-1, 1]) {
    s.box([32, 92, 46], [e * 100, 10, 0], 'sand', { taper: 0.72, plate: 8 });
    s.box([12, 104, 52], [e * 100, 10, 0], 'burnt', { taper: 0.66, plate: 7 });
    carved(s, [27, 6, 40], [e * 100, 72, 0]);
    y.at(e * 100, 114, 0, 0, () => {
      c.gilded(() =>
        c.turned(Forge.curve(9, 1.2, 0, Math.PI / 2), [0, 0, 0], 'copper', { seg: 28 }),
      );
      c.lamp(0, 2, 14, 40, 1.2, 16);
    });
  }
  for (let i = 0; i < 7; i++)
    s.box([70, 16 - i * 2.3, 6], [0, -1, 50 + i * 6], i % 2 ? 'sand' : 'copper');
}

/** What each side's mouth glows with: the deep, the body and the hot of the far side's light. */
export const MOUTHS = {
  jungle: ['#16210f', '#8d8a3c', '#f0d27a'],
  desert: ['#2c1208', '#b8612a', '#f6c06a'],
} as const;

/** The glowing way through, the red going round it, and rings that turn. Faces +z, middle at 0. */
export function doorMouth(to: keyof typeof MOUTHS): {
  group: THREE.Group;
  spills: Spill[];
  update(t: number): void;
} {
  const group = new THREE.Group();
  const [deep, body, hot] = MOUTHS[to].map((c) => ({ value: new THREE.Color(c) }));
  const time = { value: 0 };
  const mouth = new THREE.Mesh(
    new THREE.CircleGeometry(66, 72),
    new THREE.ShaderMaterial({
      uniforms: { ...MIST, uDeep: deep, uBody: body, uHot: hot, uT: time },
      vertexShader: `varying vec2 vU; varying vec3 vP; varying vec3 vEye; void main(){ vU = position.xy / 66.0; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz;
        vEye = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz - position; gl_Position = projectionMatrix * viewMatrix * w; }`,
      // You look down a tunnel behind the glass: the wall is where your line of sight meets it.
      fragmentShader: `uniform vec3 uDeep; uniform vec3 uBody; uniform vec3 uHot; uniform float uT; varying vec2 vU; varying vec3 vP; varying vec3 vEye; ${MIST_GLSL}
        void main(){
          vec3 d = normalize(-vEye); d.z = abs(d.z) + 0.02; float b = dot(vU, d.xy); float a = max(dot(d.xy, d.xy), 1e-4);
          float s = (-b + sqrt(max(b * b - a * (dot(vU, vU) - 1.02), 0.0))) / a; vec2 q = vU + d.xy * s; float z = s * d.z;
          float an = atan(q.y, q.x) / 6.28318; float k = floor((an + 0.5) * 110.0); float h = airHash(vec2(k, 3.0)); float h2 = airHash(vec2(k, 8.0));
          float dash = fract(z * (0.05 + 0.05 * h) + uT * (0.5 + 0.9 * h2) + h * 7.0);
          float streak = smoothstep(0.0, 0.55, dash) * smoothstep(1.0, 0.85, dash) * smoothstep(0.45, 0.95, h2); streak *= smoothstep(0.5, 0.2, abs(fract((an + 0.5) * 110.0) - 0.5));
          float ring = pow(0.5 + 0.5 * sin(z * 1.6 + uT * 5.0), 14.0); float far = 1.0 - exp(-z * 0.10);
          vec3 c = mix(uDeep, uBody, 0.35 + 0.5 * airNoise(vec2(an * 40.0, z * 0.6 + uT * 2.0)));
          c += uHot * (streak * 1.1 + ring * 0.35); c = mix(c, uHot * 1.35, far * far);
          float r = length(vU); c += uHot * 0.7 * smoothstep(0.80, 1.0, r);
          gl_FragColor = vec4(mix(c, jungleSky(normalize(vP - cameraPosition)), 0.5 * mistOver(vP)), 1.0); }`,
      side: THREE.DoubleSide,
      toneMapped: false,
      fog: false,
    }),
  );
  mouth.userData.mouth = true;
  group.add(mouth);
  const ring = new THREE.TorusGeometry(77, 2.7, 14, 130);
  const uv = ring.attributes.uv;
  const run = new Float32Array(uv.count * 2);
  for (let i = 0; i < uv.count; i++) run.set([uv.getX(i) * 420, uv.getY(i)], i * 2);
  ring.setAttribute('aRun', new THREE.BufferAttribute(run, 2));
  const red = redGlass();
  for (const z of [-14, 14]) {
    const m = new THREE.Mesh(ring, red);
    m.position.z = z;
    group.add(m);
  }
  return {
    group,
    spills: [{ at: V(0, 0, 8), reach: 130, power: 2.4, halo: 120, blink: 0 }],
    update(t) {
      time.value = t;
    },
  };
}
