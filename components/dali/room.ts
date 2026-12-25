/**
 * The throne room (docs/specs/drive-dali.md): a hall in the mothership where things have stopped
 * obeying. Columns drip instead of standing, doors hang open in the air on other hours of the day,
 * stairs go up to nothing, and the floor is chequered under a finger of still water at y 0.
 */

import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { bakeStill } from '@/components/space/bake';
import { neon } from './neon';
import { Hose, letGo, type P3, smooth, uneven, V } from './solids';

const NOISE = `
  float hash(vec2 p) {
    p = fract(p * vec2(0.1031, 0.1030));
    p += dot(p, p.yx + 33.33);
    return fract((p.x + p.y) * p.x);
  }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
      mix(hash(i + vec2(0, 1)), hash(i + vec2(1)), f.x), f.y);
  }
  float clouds(vec2 p) {
    float a = 0.5, s = 0.0;
    for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + 7.1; a *= 0.5; }
    return s;
  }`;
const FINISH = `
    #include <tonemapping_fragment>
    #include <colorspace_fragment>`;

/** Beyond everything a dusk sky, coral low down and deep violet above, with slow clouds. */
const SKY = `${NOISE}
  uniform float uTime; varying vec3 vWay;
  void main() {
    vec3 n = normalize(vWay);
    float h = n.y;
    vec3 c = mix(vec3(0.90, 0.36, 0.22), vec3(0.52, 0.12, 0.27), smoothstep(-0.01, 0.08, h));
    c = mix(c, vec3(0.16, 0.05, 0.22), smoothstep(0.04, 0.2, h));
    c = mix(c, vec3(0.035, 0.02, 0.10), smoothstep(0.35, 0.9, h));
    vec2 p = n.xz / (abs(h) + 0.16);
    float m = smoothstep(0.5, 0.78, clouds(p * 0.7 + vec2(uTime * 0.01, 0.0)));
    m *= smoothstep(0.02, 0.2, h);
    vec3 lit = mix(vec3(0.95, 0.48, 0.32), vec3(0.36, 0.12, 0.32), smoothstep(0.08, 0.5, h));
    c = mix(c, lit, m * 0.7);
    c += vec3(1.0, 0.55, 0.25) * pow(max(dot(n, normalize(vec3(0.0, 0.1, -1.0))), 0.0), 30.0) * 0.12;
    gl_FragColor = vec4(pow(c, vec3(2.2)), 1.0);${FINISH}
  }`;

const FLOOR_VERTEX = `
  uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vAt;
  void main() {
    vUv = textureMatrix * vec4(position, 1.0);
    vec4 w = modelMatrix * vec4(position, 1.0);
    vAt = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;
/** What stands over the water shows in it, in rings that spread from under the throne; the squares
 * under it go wavy farther off, as a floor does that has started to melt. */
const FLOOR = `${NOISE}
  uniform sampler2D tDiffuse; uniform float uTime; varying vec4 vUv; varying vec3 vAt;
  void main() {
    float away = length(cameraPosition - vAt);
    vec3 v = normalize(cameraPosition - vAt);
    float r = length(vAt.xz);
    vec2 ring = vec2(cos(r * 9.0 - uTime * 2.0), 0.0) * exp(-r * 0.55) * 0.01;
    vec2 w = vec2(noise(vAt.xz * 2.3 + uTime * 0.2), noise(vAt.xz * 2.1 - uTime * 0.17 + 9.0)) - 0.5;
    vec3 over = texture2D(tDiffuse, vUv.xy / vUv.w + (w * 0.012 + ring) / (1.0 + 0.05 * away)).rgb;
    vec2 q = vAt.xz / 1.6 + 0.5 + w * 0.03;
    q.x += 0.9 * smoothstep(6.0, 40.0, -vAt.z) * sin(vAt.z * 0.22);
    vec2 e = abs(fract(q) - 0.5);
    float light = mod(floor(q.x) + floor(q.y), 2.0);
    light = mix(light, 0.5, smoothstep(0.02, 0.35, away * 0.0044));
    vec3 tile = mix(vec3(0.012, 0.006, 0.014), vec3(0.52, 0.36, 0.27), light);
    tile *= 0.55 + 0.65 * exp(-r * 0.12);
    tile = mix(tile, vec3(0.02, 0.008, 0.012), smoothstep(0.482, 0.497, max(e.x, e.y)) * 0.8);
    float shine = 0.16 + 0.84 * pow(1.0 - max(v.y, 0.0), 2.6);
    vec3 c = tile * (1.0 - shine) + over * shine;
    c = mix(c, vec3(0.36, 0.045, 0.03), 0.75 * smoothstep(18.0, 95.0, away));
    gl_FragColor = vec4(c, 1.0);${FINISH}
  }`;

/** Another hour of the day over a sea: noon, or night with a moon. */
const HOUR = `${NOISE}
  uniform float uTime; uniform float uNight; varying vec3 vAt; varying vec2 vUv;
  void main() {
    vec3 d = normalize(vAt - cameraPosition);
    vec2 p = vec2(vUv.x - 0.5, vUv.y * 2.0 - 1.0);
    float h = p.y + 0.25;
    vec3 day = mix(vec3(0.62, 0.93, 0.95), vec3(0.05, 0.38, 0.72), smoothstep(0.0, 1.1, h));
    vec3 night = mix(vec3(0.10, 0.16, 0.42), vec3(0.01, 0.015, 0.08), smoothstep(0.0, 1.0, h));
    float cloud = smoothstep(0.45, 0.75, clouds(vec2(p.x * 2.0 + d.x * 3.0 + uTime * 0.02, h * 4.0)));
    day = mix(day, vec3(1.0, 0.97, 0.92), 0.9 * cloud * smoothstep(0.0, 0.3, h));
    float moon = length(p - vec2(0.1 + d.x * 0.3, 0.5));
    night += vec3(0.95, 0.9, 0.75) * smoothstep(0.15, 0.143, moon) + vec3(0.3, 0.35, 0.5) * exp(-moon * 5.0);
    if (h < 0.0) {
      float s = noise(vec2(p.x * 8.0 / (0.05 - h), 1.2 / (0.02 - h) - uTime));
      day = mix(vec3(0.02, 0.33, 0.45), vec3(0.65, 0.95, 0.92), s * s * s);
      night = day * vec3(0.2, 0.25, 0.5);
    }
    gl_FragColor = vec4(pow(mix(day, night, uNight), vec3(2.2)) * 0.85, 1.0);${FINISH}
  }`;

const NEON = ['#ff2f8e', '#ff8a2a', '#25d8ff'];

export interface RoomView {
  group: THREE.Group;
  /** The water, which draws the whole room once more, upside down. */
  floor: THREE.Mesh;
  update(t: number): void;
  dispose(): void;
}

export function buildRoom(env: THREE.Texture | null, fine = true): RoomView {
  const group = new THREE.Group();
  const uTime = { value: 0 };
  const some = (n: number) => (fine ? n : Math.ceil(n / 2));

  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(120, 32, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: { uTime },
      vertexShader: `varying vec3 vWay;
        void main() {
          vWay = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: SKY,
    }),
  );
  const size = fine ? 1024 : 384;
  const floor = new Reflector(new THREE.PlaneGeometry(200, 200), {
    textureWidth: size,
    textureHeight: size,
    clipBias: 0.003,
    multisample: fine ? 4 : 0,
  });
  floor.name = 'water';
  floor.rotation.x = -Math.PI / 2;
  const water = floor.material as THREE.ShaderMaterial;
  water.uniforms.uTime = uTime;
  water.vertexShader = FLOOR_VERTEX;
  water.fragmentShader = FLOOR;

  const mat = (color: string, metalness: number, roughness: number, envMapIntensity = 1.2) =>
    new THREE.MeshStandardMaterial({ color, metalness, roughness, envMap: env, envMapIntensity });
  const gold = mat('#d99a38', 1, 0.22, 1.4);
  const stone = mat('#f0d9bd', 0, 0.6);
  const dark = mat('#241420', 0.5, 0.35);
  const leafWood = mat('#5a1430', 0.1, 0.5);
  const panel = mat('#7a1d40', 0.1, 0.45);
  const shell = mat('#f2e2c8', 0, 0.3);
  const still = new THREE.Group();
  const add = (
    g: THREE.BufferGeometry,
    m: THREE.Material,
    p: P3 = [0, 0, 0],
    to: THREE.Object3D = still,
  ) => {
    const o = new THREE.Mesh(g, m);
    o.position.set(...p);
    to.add(o);
    return o;
  };

  // The ship's own ribs: pointed arches going away behind him, each edged with neon.
  const arch = (w: number, h: number, z: number) =>
    Array.from({ length: 25 }, (_, i) => {
      const a = (i / 24) * Math.PI;
      return V(Math.cos(a) * w, Math.sin(a) ** 0.8 * h, z);
    });
  for (let i = 0; i < 6; i++) {
    const [w, z] = [8.6 + i * 0.25, 3 - i * 6.2];
    const rib = new THREE.Group();
    rib.position.x = 0.14 * i * Math.sin(i * 2.1);
    rib.rotation.z = 0.012 * i * Math.sin(i * 1.7);
    still.add(rib);
    const thick = (u: number, a: number) =>
      (0.4 + 0.25 * Math.abs(Math.cos(u * Math.PI))) * (1 + 0.12 * Math.cos(a * 4));
    const bone = new Hose(some(80), some(14), thick).lay(arch(w, 12.5, z), V(0, 0, 1));
    add(bone.geo, dark, [0, 0, 0], rib);
    const tube = { colour: NEON[i % 3], r: 0.035, bright: 1.9 };
    rib.add(neon(arch(w - 0.62, 11.95, z + 0.32), tube, fine));
  }

  // Columns that never reach the floor: they stop, go soft, and drip.
  for (let i = 0; i < 8; i++) {
    const s = i % 2 ? 1 : -1;
    const [x, z] = [s * 5.7, -Math.floor(i / 2) * 6.2];
    const y0 = 1.5 + 1.5 * uneven(i, 3);
    const sway = 0.5 * Math.sin(i * 1.3);
    const thick = (u: number, a: number) =>
      (0.06 +
        0.42 * smooth(0, 0.1, u) +
        0.06 * Math.exp(-(((u - 0.16) / 0.02) ** 2)) +
        0.2 * smooth(0.9, 1, u)) *
      (1 + 0.11 * Math.abs(Math.sin(a * 9)) * smooth(0.1, 0.2, u));
    const line = [
      V(x + sway * 0.5, y0, z),
      V(x + sway * 0.2, y0 + 0.6, z),
      V(x, y0 + 2, z),
      V(x, 7, z),
      V(s * 5.9, 12.2, z),
    ];
    add(new Hose(some(80), fine ? 72 : 36, thick).lay(line, V(0, 0, 1)).geo, stone);
    for (let k = 0; k < 3; k++) {
      const drop = new THREE.SphereGeometry(0.1 - 0.025 * k, 16, 12).scale(1, 1.35, 1);
      add(drop, stone, [x + sway * 0.55, y0 - 0.35 - k * 0.42 - 0.25 * uneven(i, k), z]);
    }
    const band = new THREE.TorusGeometry(0.5, 0.06, 8, some(48)).rotateX(Math.PI / 2);
    add(band, gold, [x + sway * 0.1, y0 + 2.1, z]);
  }

  // Doors standing open in the air, each on another hour of the day.
  const hours = [0, 1].map(
    (night) =>
      new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        uniforms: { uTime, uNight: { value: night } },
        vertexShader: `varying vec3 vAt; varying vec2 vUv;
          void main() {
            vUv = uv;
            vec4 q = modelMatrix * vec4(position, 1.0);
            vAt = q.xyz;
            gl_Position = projectionMatrix * viewMatrix * q;
          }`,
        fragmentShader: HOUR,
      }),
  );
  const door = (at: P3, turn: number, tilt: number, size: number, night: number) => {
    const o = new THREE.Group();
    o.position.set(...at);
    o.rotation.set(0, turn, tilt);
    o.scale.setScalar(size);
    still.add(o);
    // Its own mesh, so its place in the room reaches the shader.
    add(new THREE.PlaneGeometry(1, 2.1), hours[night], [0, 0, 0], o).userData.moving = true;
    for (const [x, y, w, h] of [
      [-0.55, 0, 0.1, 2.3],
      [0.55, 0, 0.1, 2.3],
      [0, 1.1, 1.2, 0.1],
      [0, -1.1, 1.2, 0.1],
    ])
      add(new THREE.BoxGeometry(w, h, 0.14), gold, [x, y, 0], o);
    const leaf = new THREE.Group();
    leaf.position.set(-0.5, 0, 0.06);
    leaf.rotation.y = -1.9;
    o.add(leaf);
    add(new THREE.BoxGeometry(1, 2.1, 0.05), leafWood, [0.5, 0, 0], leaf);
    for (const y of [-0.52, 0.52])
      add(new THREE.BoxGeometry(0.66, 0.74, 0.07), panel, [0.5, y, 0], leaf);
    add(new THREE.SphereGeometry(0.035, 12, 8), gold, [0.92, 0, 0.06], leaf);
  };
  door([-3.75, 5.6, -5.4], 0.35, 0.1, 1.35, 0);
  door([4.0, 7.2, -9.5], -0.4, -0.12, 1.5, 1);
  door([-2.6, 8.9, -17], 0.2, -0.2, 1.5, 1);
  door([3.3, 3.1, -20], -0.2, 0.06, 1.6, 0);

  // Stairs that go up to nothing.
  for (let i = 0; i < 15; i++) {
    const at: P3 = [3.5 + 1.5 * Math.sin(-0.5 + i * 0.17), 0.35 + i * 0.36, 1.6 - i * 0.62];
    add(new THREE.BoxGeometry(1.25, 0.13, 0.46), i % 2 ? stone : dark, at).rotation.y =
      -0.35 - i * 0.03;
  }
  bakeStill(still);

  // Eggs, of gold and of shell, that float and turn.
  const oval = new THREE.LatheGeometry(
    Array.from({ length: 25 }, (_, j) => {
      const a = (j / 24) * Math.PI;
      const wide = Math.sin(a) * 0.74 * (1 + 0.13 * Math.cos(a));
      return new THREE.Vector2(Math.max(0.0001, wide), -Math.cos(a));
    }),
    some(40),
  );
  const eggs = [
    [-2.9, 2.0, 1.6, 0.34],
    [-1.75, 1.25, 2.6, 0.2],
    [-4.3, 3.2, -2.2, 0.5],
    [-2.2, 6.6, -3.4, 0.22],
    [4.6, 1.35, 2.2, 0.3],
    [1.6, 8.0, -7, 0.4],
  ].map(([x, y, z, size], i) => {
    const o = add(oval, i % 2 ? shell : gold, [x, y, z], group);
    o.scale.setScalar(size);
    o.rotation.set(0.3 * i, 0, 0.25 * Math.sin(i * 3));
    return { o, y };
  });
  group.add(sky, floor, still);

  return {
    group,
    floor,
    update(t) {
      uTime.value = t;
      eggs.forEach(({ o, y }, i) => {
        o.position.y = y + 0.08 * Math.sin(t * 0.6 + i * 1.7);
        o.rotation.y = t * 0.1 + i;
      });
    },
    dispose() {
      floor.dispose();
      letGo(group);
    },
  };
}
