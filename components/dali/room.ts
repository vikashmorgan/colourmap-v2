/**
 * The throne room (docs/specs/drive-dali.md): a hall in the mothership where things have stopped
 * obeying. Stairs go up to nothing, golden eggs float, and the floor is chequered under a finger of
 * still water at y 0.
 */

import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { bakeStill } from '@/components/space/bake';
import { neon } from './neon';
import { Hose, letGo, type P3, V } from './solids';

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

const NEON = ['#ff2f8e', '#ff8a2a'];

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
    const tube = { colour: NEON[i % 2], r: 0.035, bright: 1.9 };
    rib.add(neon(arch(w - 0.62, 11.95, z + 0.32), tube, fine));
  }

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
