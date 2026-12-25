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
import { TUNNEL_TIME, type TunnelView } from './mars-props';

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

/** The passage's own view: like the warp tunnel's (mars-props.ts), but it knows where it goes. */
export interface PassageView extends TunnelView {
  /** Set as you go in: the side you will come out on. */
  toward: keyof typeof MOUTHS;
}

/**
 * The hyperspeed passage under Mars: threads of light drawn out past you, ring gates flying by, and
 * the colours of the side you left turning, half way, into those of the side you are going to, whose
 * light opens ahead. Held in front of the camera, drawn over everything while it shows.
 */
export function hyperPassage(): PassageView {
  const group = new THREE.Group();
  const L = 900;
  const colours = (k: keyof typeof MOUTHS) => MOUTHS[k].map((c) => new THREE.Color(c));
  const now = colours('jungle').map((value) => ({ value }));
  const wall = new THREE.ShaderMaterial({
    uniforms: {
      uT: { value: 0 },
      uFade: { value: 0 },
      uRide: { value: 0 },
      uDeep: now[0],
      uBody: now[1],
      uHot: now[2],
    },
    vertexShader:
      'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uT; uniform float uFade; uniform float uRide; uniform vec3 uDeep; uniform vec3 uBody; uniform vec3 uHot; varying vec2 vU;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float noise(vec2 p){ vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f); vec2 w = vec2(24.0, 1e6);
        return mix(mix(hash(mod(i, w)), hash(mod(i + vec2(1.0, 0.0), w)), f.x), mix(hash(mod(i + vec2(0.0, 1.0), w)), hash(mod(i + 1.0, w)), f.x), f.y); }
      // Threads of light round the wall, each at its own pace.
      float threads(float a, float z, float n, float pace){
        float k = floor(a * n); float h = hash(vec2(k, n)); float o = abs(fract(a * n) - 0.5);
        float run = fract(z * (0.10 + 0.12 * h) + uT * pace * (0.6 + 0.8 * h) + h * 9.0);
        return smoothstep(0.0, 0.7, run) * smoothstep(1.0, 0.94, run) * smoothstep(0.5, 0.1, o) * step(0.45, h);
      }
      void main(){
        float d = 1.0 - vU.y; float a = fract(vU.x + 0.10 * log(1.0 + d * 20.0) + uT * 0.02); float z = log(1.0 + d * 70.0) * 2.2;
        float cloud = noise(vec2(a * 24.0, z * 1.3 + uT * 2.6)) * 0.6 + noise(vec2(a * 24.0 * 2.0, z * 3.1 + uT * 4.4)) * 0.4;
        vec3 c = mix(uDeep, uBody, 0.10 + 0.75 * cloud * cloud);
        c += uHot * (0.85 * threads(a, z, 60.0, 1.5) + 0.55 * threads(a + 0.37, z, 140.0, 2.3));
        // The gates you pass through: a carved band, dark, with a lit edge.
        float g = fract(z * 0.42 + uT * 1.05); float band = smoothstep(0.0, 0.02, g) * smoothstep(0.13, 0.11, g); float key = step(0.5, fract(a * 36.0)) * step(0.35, fract(g * 15.0));
        c = mix(c, uDeep * 1.2 + uBody * 0.22 * key, band * 0.88); c += uHot * 0.9 * (smoothstep(0.02, 0.0, abs(g - 0.13)) + 0.6 * smoothstep(0.014, 0.0, abs(g - 0.005)));
        c = mix(c, uHot * 1.5, smoothstep(0.45, 1.0, d) * (0.35 + 0.65 * uRide));
        gl_FragColor = vec4(c, uFade);
      }`,
    side: THREE.BackSide,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  });
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(40, 9, L, 64, 1, true), wall);
  tube.rotation.x = Math.PI / 2;
  tube.position.z = -L / 2 + 20;
  tube.renderOrder = 1000;
  // The far side's light, a pin-prick that opens until it takes you in.
  const out = new THREE.Mesh(
    new THREE.CircleGeometry(1, 64),
    new THREE.ShaderMaterial({
      uniforms: { uFade: wall.uniforms.uFade, uHot: now[2] },
      vertexShader:
        'varying vec2 vU; void main(){ vU = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader:
        'uniform float uFade; uniform vec3 uHot; varying vec2 vU; void main(){ float r = length(vU); float a = smoothstep(1.0, 0.25, r); gl_FragColor = vec4(mix(uHot, vec3(1.0, 0.95, 0.80), smoothstep(0.7, 0.0, r)) * 1.3, a * uFade); }',
      transparent: true,
      depthTest: false,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    }),
  );
  out.position.z = -L + 30;
  out.renderOrder = 1001;
  group.add(tube, out);
  group.visible = false;
  group.userData.tunnel = true;
  let since = -1;
  const view: PassageView = {
    group,
    toward: 'jungle',
    update(t, fade) {
      group.visible = fade > 0.001;
      if (!group.visible) {
        since = -1;
        return;
      }
      if (since < 0) since = t;
      const ride = Math.min(1, (t - since) / TUNNEL_TIME);
      const turn = THREE.MathUtils.smoothstep(ride, 0.3, 0.75);
      const [from, to] = [view.toward === 'jungle' ? 'desert' : 'jungle', view.toward].map((k) =>
        colours(k as keyof typeof MOUTHS),
      );
      now.forEach((c, i) => {
        c.value.copy(from[i]).lerp(to[i], turn);
      });
      wall.uniforms.uT.value = t;
      wall.uniforms.uFade.value = fade;
      wall.uniforms.uRide.value = ride;
      out.scale.setScalar(13 + 260 * Math.max(0, ride - 0.35) ** 2.6);
    },
  };
  return view;
}
