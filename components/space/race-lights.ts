/**
 * The three lights over the start of a race on Mars (docs/specs/drive-race-start.md, "The three lights and
 * the little ones"). Asked 2026-12-29: "just 3 lights on top horizontal, like boom, boom, boom", "each
 * with a fire in front". Big round lamps in a row; on 3, 2 and 1 one more of them bangs on, with fire
 * out of the ground before it, and at the go all three blaze up from red to gold.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { RaceTrack } from '@/lib/art/race-track';
import { MARS_GROUND } from '@/lib/art/space';
import { BLAZE, lampsAt } from '@/lib/art/space-race-launch';
import type { Rally } from '@/lib/art/space-rally';
import { inAir } from './mars-air';
import { blasts, MOUTH } from './rally-fire';

interface Row {
  /** From one to the next, how high their middles are, and how big (m). */
  apart: number;
  up: number;
  round: number;
  /** How high up they hang from: the frame of the word in the canyon, the great arch in the Rally. */
  from: number;
  /** On a phone, held upright, you see little to the sides: closer together, and nearer to before you
   * (metres to the left of the middle; you wait on the right). */
  phone: { apart: number; left: number; round: number };
}
export const ROWS: Record<RaceTrack['id'], Row> = {
  canyon: {
    apart: 14,
    up: 13.8,
    round: 4.2,
    from: 20,
    phone: { apart: 9.4, left: -13, round: 3.5 },
  },
  rally: { apart: 16, up: 21, round: 5, from: 68, phone: { apart: 11, left: -17, round: 4.1 } },
};
/** Metres before the line: the lamps, and the fires, which come up nearer to the riders. */
export const BEFORE = { lamps: 5.5, fires: 9 };
const STRONG = { count: 0.33, go: 0.46 };

export interface LightsView {
  group: THREE.Group;
  /** `n` was just called: 3, 2, 1, or 0 for the go. */
  call(n: number, t: number): void;
  update(rally: Rally | null, t: number): void;
}

const LAMP_GLSL = `uniform vec3 uSince; uniform float uGo; attribute float aWho; varying vec2 vP; varying float vOn; varying float vBang; varying float vGold;
  void lamp(){
    float s = aWho < 0.5 ? uSince.x : aWho < 1.5 ? uSince.y : uSince.z;
    // At the end of the blaze they go out together.
    vOn = step(0.0, s) * smoothstep(0.0, 0.05, s) * (uGo < 0.0 ? 1.0 : 1.0 - smoothstep(${(BLAZE - 1).toFixed(1)}, ${BLAZE.toFixed(1)}, uGo));
    vBang = step(0.0, s) * exp(-3.5 * s) + (uGo < 0.0 ? 0.0 : exp(-2.2 * uGo));
    vGold = uGo < 0.0 ? 0.0 : smoothstep(0.0, 0.12, uGo);
  }`;

export function lightsView(track: RaceTrack, phone = false): LightsView {
  const group = new THREE.Group();
  group.name = 'start lights';
  group.position.y = MARS_GROUND;
  const row = ROWS[track.id];
  const { apart, left: middle, round: R } = phone ? row.phone : { ...row, left: 0 };
  const lefts = [apart, 0, -apart].map((l) => middle + l);
  const place = (along: number, left: number) => {
    const c = track.at(track.gates[0].s + along);
    const [x, z] = [c.x + Math.cos(c.yaw) * left, c.z - Math.sin(c.yaw) * left];
    return { x, y: track.floor(x, z), z, yaw: c.yaw };
  };
  const clock = { value: 0 };
  // Out of the ground: nothing stands in the way.
  const fires = blasts(
    clock,
    phone,
    lefts.map((l) => {
      const p = place(-BEFORE.fires, l);
      return { ...p, y: p.y - MOUTH.lip + 1 };
    }),
    { pilot: false },
  );

  // All of it in one frame of its own: it looks back at whoever waits on the grid.
  const mid = place(-BEFORE.lamps, 0);
  const frame = new THREE.Group();
  frame.position.set(mid.x, mid.y, mid.z);
  frame.rotation.y = mid.yaw + Math.PI;
  const [iron, brass, glass, glow]: THREE.BufferGeometry[][] = [[], [], [], []];
  const seg = phone ? 28 : 44;
  lefts.forEach((left, i) => {
    // The frame is turned round: their left is its right.
    const x = -left;
    const put = (to: THREE.BufferGeometry[], g: THREE.BufferGeometry, z = 0) =>
      to.push(g.translate(x, row.up, z));
    const who = (g: THREE.BufferGeometry) =>
      g.setAttribute(
        'aWho',
        new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(i), 1),
      );
    // A deep pot of riveted iron, a brass ring, and a hood as on old railway lamps.
    put(
      iron,
      new THREE.CylinderGeometry(R * 1.14, R * 0.72, R * 0.8, seg).rotateX(Math.PI / 2),
      -R * 0.42,
    );
    put(
      iron,
      new THREE.CylinderGeometry(
        R * 1.3,
        R * 1.2,
        R * 0.75,
        seg,
        1,
        true,
        Math.PI * 0.42,
        Math.PI * 1.16,
      ).rotateX(Math.PI / 2),
      R * 0.36,
    );
    put(brass, new THREE.TorusGeometry(R * 1.1, R * 0.1, 10, seg));
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      put(
        brass,
        new THREE.SphereGeometry(R * 0.075, 8, 6).translate(
          Math.cos(a) * R * 1.1,
          Math.sin(a) * R * 1.1,
          R * 0.1,
        ),
      );
    }
    put(glass, who(new THREE.CircleGeometry(R * 1.02, seg)), 0.05);
    put(glow, who(new THREE.PlaneGeometry(R * 10, R * 10)), R * 0.5);
    for (const s of [-1, 1]) {
      const long = row.from - row.up - R;
      iron.push(
        new THREE.CylinderGeometry(0.17, 0.17, long, 7).translate(
          x + s * R * 0.55,
          row.up + R + long / 2 - 0.4,
          -R * 0.4,
        ),
      );
    }
  });
  // The beam that keeps them in a row.
  iron.push(
    new THREE.BoxGeometry(apart * 2 + R * 2.6, 0.7, 0.7).translate(
      -middle,
      row.up + R * 1.45,
      -R * 0.4,
    ),
  );
  const metal = (parts: THREE.BufferGeometry[], look: THREE.MeshStandardMaterialParameters) =>
    new THREE.Mesh(mergeGeometries(parts), inAir(new THREE.MeshStandardMaterial(look)));
  const u = { uSince: { value: new THREE.Vector3(-1, -1, -1) }, uGo: { value: -1 }, uT: clock };
  const lens = new THREE.Mesh(
    mergeGeometries(glass),
    new THREE.ShaderMaterial({
      uniforms: u,
      vertexShader: `${LAMP_GLSL} void main(){ lamp(); vP = (uv - 0.5) * 2.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `varying vec2 vP; varying float vOn; varying float vBang; varying float vGold; uniform float uT;
        void main(){
          float r = length(vP);
          // Ribs of pressed glass, and the hot wire behind them.
          float rib = 0.80 + 0.20 * cos(r * 40.0);
          float hot = exp(-3.0 * r * r);
          vec3 off = vec3(0.42, 0.06, 0.02) * (0.65 + 0.5 * vP.y) * rib + vec3(0.16, 0.08, 0.05) * smoothstep(0.30, 0.0, length(vP - vec2(-0.35, 0.45)));
          vec3 red = mix(vec3(1.6, 0.10, 0.015), vec3(2.0, 0.50, 0.14), hot);
          vec3 gold = mix(vec3(2.0, 0.95, 0.20), vec3(2.6, 2.2, 1.3), hot);
          vec3 lit = mix(red, gold, vGold) * rib * (0.96 + 0.04 * sin(uT * 37.0)) * (1.0 + 0.8 * vBang);
          gl_FragColor = vec4(mix(off, lit, vOn), 1.0);
        }`,
      toneMapped: false,
    }),
  );
  const halo = new THREE.Mesh(
    mergeGeometries(glow),
    new THREE.ShaderMaterial({
      uniforms: u,
      vertexShader: `${LAMP_GLSL} void main(){ lamp(); vP = (uv - 0.5) * 2.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `varying vec2 vP; varying float vOn; varying float vBang; varying float vGold;
        void main(){
          float d = max(0.0, 1.0 - length(vP));
          vec3 c = mix(vec3(1.0, 0.17, 0.03), vec3(1.0, 0.55, 0.14), vGold);
          gl_FragColor = vec4(c * d * d * (0.30 + 0.75 * d + 0.9 * vBang) * vOn, 1.0);
        }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    }),
  );
  halo.renderOrder = 7;
  frame.add(
    metal(iron, { color: '#4a2a1a', metalness: 0.5, roughness: 0.62, side: THREE.DoubleSide }),
    metal(brass, { color: '#b06a30', metalness: 0.7, roughness: 0.38 }),
    lens,
    halo,
  );
  group.add(frame, fires.mesh);

  return {
    group,
    call(n, t) {
      if (n > 3) return;
      if (n) fires.set(3 - n, t, STRONG.count);
      else for (const i of [0, 1, 2]) fires.set(i, t, STRONG.go);
    },
    update(rally, t) {
      clock.value = t;
      const { since, go } = lampsAt(rally);
      u.uSince.value.set(...since);
      u.uGo.value = go;
      halo.visible = since[0] >= 0;
      fires.mesh.visible = !!rally;
    },
  };
}
