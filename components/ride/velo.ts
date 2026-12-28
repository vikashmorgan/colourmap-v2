/**
 * Le petit vélo (docs/specs/drive-velo.md): a child's bicycle in copper and chrome, far too small
 * for the one who rides it, with two bottle rockets on the rack. Metres; +z is forward and the
 * wheels stand on y 0.
 */

import * as THREE from 'three';
import { glowSprite } from '@/components/drive/vehicles';
import type { Dressed } from '@/components/mothership/cowboy';
import { sitOn, TALL } from './bike-kit';
import { buildCyclist, type CyclistView } from './cyclist';
import { type P, v3, Weld } from './parts';

export const WHEEL = 0.36;
const FRONT = 0.6;
const BACK = -0.52;
const CRANK = 0.15;
const PEDALS: P = [0, 0.36, -0.02];
const GRIP: P = [0.31, 1.09, 0.17];
export const BELL_AT: P = [0.135, 1.085, 0.365];
const SEAT = 0.95;

export interface VeloPose {
  t: number;
  /** How far round the pedals are, and how far the wheels have rolled (m). */
  pedals: number;
  rolled: number;
  /** 0 feet on the pedals, 1 both legs stuck out. */
  whee: number;
  /** The rockets' flame, 0 to 1. */
  flame: number;
  /** Seconds since he rang the bell. */
  rang: number;
  /** 1 as something nips him, down to 0. */
  wobble: number;
  /** How hard he works (0 to 1), and into which turn he leans. */
  work: number;
  bank: number;
  look: [number, number];
  /** 0 to 1: his right hand up, waving. */
  wave: number;
}
export const REST: VeloPose = {
  t: 0,
  pedals: 0,
  rolled: 0,
  whee: 0,
  flame: 0,
  rang: 9,
  wobble: 0,
  work: 0,
  bank: 0,
  look: [0, 0],
  wave: 0,
};

export interface VeloView {
  group: THREE.Group;
  /** The cyclist; null when your robot rides. */
  him: CyclistView | null;
  update(p: VeloPose): void;
  dispose(): void;
}

/** A rocket's flame: soft at its edge, white at the heart, thinning to nothing. */
function flame(time: { value: number }, power: { value: number }): THREE.Group {
  const g = new THREE.Group();
  for (const [r, long, k] of [
    [0.055, 0.95, 0.6],
    [0.036, 0.6, 1],
  ]) {
    const geo = new THREE.CylinderGeometry(1, 1, 1, 24, 24, true);
    geo.translate(0, 0.5, 0);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.ShaderMaterial({
      uniforms: { uT: time, uPower: power, uSize: { value: v3(r, long, k) } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
      vertexShader: `uniform vec3 uSize; uniform float uT; uniform float uPower; varying float vD; varying vec3 vN; varying vec3 vE;
        void main(){ vD = -position.z;
          float w = uSize.x * (0.6 + 0.4 * uPower) * sin(min(1.0, vD * 3.0 + 0.5) * 1.57) * (1.0 - vD * vD) * (1.0 + 0.14 * sin(vD * 22.0 - uT * 40.0) * vD);
          vec4 p = modelViewMatrix * vec4(position.xy * w, -vD * uSize.y * (0.25 + 1.1 * uPower), 1.0);
          vN = normalize(normalMatrix * vec3(position.xy, 0.0)); vE = normalize(-p.xyz); gl_Position = projectionMatrix * p; }`,
      fragmentShader: `uniform vec3 uSize; uniform float uPower; varying float vD; varying vec3 vN; varying vec3 vE;
        void main(){ float f = pow(abs(dot(normalize(vN), normalize(vE))), 1.6);
          vec3 c = mix(vec3(1.0, 0.8, 0.5), vec3(1.0, 0.3, 0.06), smoothstep(0.0, 0.7, vD));
          gl_FragColor = vec4(c * f * uSize.z * pow(max(0.0, 1.0 - vD), 1.3) * uPower, 1.0); }`,
    });
    const m = new THREE.Mesh(geo, mat);
    m.frustumCulled = false;
    g.add(m);
  }
  return g;
}

/** A mudguard: a thin curved band over a wheel, from one angle to another. */
function guard(z: number, a0: number, a1: number): THREE.BufferGeometry {
  const [n, m] = [36, 8];
  const pos: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= n; i++)
    for (let j = 0; j <= m; j++) {
      const a = a0 + ((a1 - a0) * i) / n;
      const b = (j / m - 0.5) * 2;
      const r = WHEEL + 0.045 - 0.028 * b * b;
      pos.push(b * 0.066, WHEEL + Math.cos(a) * r, z + Math.sin(a) * r);
      if (i === n || j === m) continue;
      const k = i * (m + 1) + j;
      index.push(k, k + 1, k + m + 1, k + 1, k + m + 2, k + m + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

function saddle(): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(1, 36, 24);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const wide = 0.13 * (1 - 0.72 * Math.max(0, (z + 1) / 2) ** 1.3);
    p.setXYZ(i, x * wide, Math.max(y, -0.35) * 0.045 + 0.02 * z * z, z * 0.165);
  }
  g.computeVertexNormals();
  return g;
}

const mix = (a: THREE.Vector3, b: THREE.Vector3, k: number) => a.clone().lerp(b, k);

/** `robot` rides it in the cyclist's place (docs/specs/drive-free-roam.md). */
export function buildVelo(env: THREE.Texture | null, robot?: Dressed): VeloView {
  const group = new THREE.Group();
  const metal = (color: string, roughness: number, power: number) =>
    new THREE.MeshStandardMaterial({
      color,
      metalness: 0.94,
      roughness,
      envMap: env,
      envMapIntensity: power,
      side: THREE.DoubleSide,
    });
  const chrome = metal('#b9b3ab', 0.16, 1.25);
  const copper = metal('#b9683a', 0.26, 1.3);
  const brass = metal('#e0a95c', 0.18, 1.4);
  const rubber = new THREE.MeshStandardMaterial({ color: '#1a1614', roughness: 0.7 });
  const leather = new THREE.MeshStandardMaterial({ color: '#5a2f18', roughness: 0.5, envMap: env });
  const light = new THREE.MeshBasicMaterial({ color: '#ffa050', toneMapped: false });

  const w = new Weld();
  const wheels = [FRONT, BACK].map((z) => {
    const ring = (r: number, thick: number) => {
      const g = new THREE.TorusGeometry(r, thick, thick > 0.02 ? 10 : 6, 48);
      g.rotateY(Math.PI / 2);
      return g;
    };
    // A fat little tyre, and a thin line of light on each side of it.
    w.add(rubber, ring(WHEEL - 0.045, 0.045), [0, WHEEL, z]);
    for (const s of [-1, 1]) w.add(light, ring(WHEEL - 0.078, 0.0075), [s * 0.036, WHEEL, z]);
    const spin = new Weld().add(chrome, ring(WHEEL - 0.1, 0.024));
    spin.rod(brass, [-0.065, 0, 0], [0.065, 0, 0], 0.035);
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      const b = a + (i % 4 < 2 ? 0.5 : -0.5);
      const r = WHEEL - 0.105;
      spin.rod(
        chrome,
        [i % 2 ? 0.045 : -0.045, Math.cos(b) * 0.03, Math.sin(b) * 0.03],
        [0, Math.cos(a) * r, Math.sin(a) * r],
        0.0036,
      );
    }
    const g = spin.group();
    g.position.set(0, WHEEL, z);
    group.add(g);
    return g;
  });
  // The frame: a swan's curve, low in the middle.
  w.tube(copper, [[0, 0.83, 0.39], [0, 0.6, 0.31], [0, 0.42, 0.14], PEDALS], 0.031);
  w.tube(
    copper,
    [
      [0, 0.76, 0.41],
      [0, 0.6, 0.24],
      [0, 0.55, 0.02],
      [0, 0.6, -0.17],
    ],
    0.02,
  );
  w.rod(copper, PEDALS, [0, 0.72, -0.21], 0.026);
  w.rod(chrome, [0, 0.7, -0.205], [0, 0.8, -0.24], 0.018);
  w.rod(chrome, [0, 0.68, 0.44], [0, 0.93, 0.37], 0.034);
  for (const y of [0.69, 0.9])
    w.add(
      brass,
      new THREE.TorusGeometry(0.036, 0.009, 10, 30),
      [0, y, 0.44 - (y - 0.68) * 0.28],
      [Math.PI / 2 - 0.27, 0, 0],
    );
  for (const s of [-1, 1]) {
    w.tube(
      chrome,
      [
        [s * 0.02, 0.69, 0.44],
        [s * 0.065, 0.62, 0.465],
        [s * 0.068, 0.48, 0.52],
        [s * 0.066, WHEEL, FRONT],
      ],
      0.015,
    );
    w.rod(copper, [s * 0.03, PEDALS[1], -0.05], [s * 0.066, WHEEL, BACK], 0.012);
    w.rod(copper, [s * 0.02, 0.68, -0.2], [s * 0.066, WHEEL, BACK], 0.011);
    for (const z of [FRONT, BACK]) w.ball(brass, [s * 0.078, WHEEL, z], 0.024);
    // The saddle's springs, and the rack.
    w.tube(
      chrome,
      Array.from(
        { length: 40 },
        (_, i): P => [
          s * 0.06 + Math.cos(i * 0.9) * 0.016,
          0.79 + i * 0.0014,
          -0.32 + Math.sin(i * 0.9) * 0.016,
        ],
      ),
      0.004,
      false,
      90,
    );
    w.tube(
      chrome,
      [
        [s * 0.05, 0.71, -0.2],
        [s * 0.075, 0.8, -0.42],
        [s * 0.075, 0.8, -0.76],
      ],
      0.008,
    );
    w.rod(chrome, [s * 0.075, 0.8, -0.66], [s * 0.07, WHEEL, BACK], 0.007);
    // Two chrome bottles that burn.
    w.add(
      chrome,
      new THREE.CapsuleGeometry(0.062, 0.22, 8, 24),
      [s * 0.07, 0.872, -0.6],
      [Math.PI / 2, 0, 0],
    );
    for (const z of [-0.52, -0.68])
      w.add(brass, new THREE.TorusGeometry(0.063, 0.007, 10, 32), [s * 0.07, 0.872, z]);
    w.add(
      copper,
      new THREE.CylinderGeometry(0.055, 0.03, 0.08, 24, 1, true),
      [s * 0.07, 0.872, -0.81],
      [-Math.PI / 2, 0, 0],
    );
    // High handlebars, swept back, with leather grips.
    w.tube(
      chrome,
      [
        [0, 1.02, 0.35],
        [s * 0.1, 1.03, 0.37],
        [s * 0.22, 1.09, 0.33],
        [s * 0.29, 1.1, 0.24],
        [s * 0.315, 1.085, 0.1],
      ],
      0.0135,
    );
    w.rod(leather, [s * 0.298, 1.099, 0.21], [s * 0.317, 1.083, 0.08], 0.022);
    w.ball(brass, [s * 0.318, 1.082, 0.07], 0.024);
  }
  w.add(copper, guard(FRONT, -1.25, 0.75)).add(copper, guard(BACK, -1.9, 0.75));
  w.add(leather, saddle(), [0, 0.855, -0.24]);
  w.rod(chrome, [0, 0.9, 0.38], [0, 1.02, 0.35], 0.017);
  // The bell, and the lamp.
  const [bx, by, bz] = BELL_AT;
  w.add(brass, new THREE.SphereGeometry(0.052, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), BELL_AT);
  w.add(brass, new THREE.TorusGeometry(0.052, 0.006, 10, 36), BELL_AT, [Math.PI / 2, 0, 0]);
  w.ball(chrome, [bx, by + 0.054, bz], 0.011);
  w.rod(chrome, [bx, by - 0.04, bz], BELL_AT, 0.012);
  const shell = [
    [0, -0.1],
    [0.03, -0.095],
    [0.06, -0.06],
    [0.074, -0.01],
    [0.078, 0.02],
    [0.07, 0.025],
  ];
  w.add(
    chrome,
    new THREE.LatheGeometry(
      shell.map(([a, b]) => new THREE.Vector2(a, b)),
      32,
    ),
    [0, 0.86, 0.5],
    [Math.PI / 2, 0, 0],
  );
  const lens = new THREE.SphereGeometry(0.07, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2);
  lens.scale(1, 0.3, 1);
  w.add(light, lens, [0, 0.86, 0.52], [Math.PI / 2, 0, 0]);
  w.rod(chrome, [0, 0.86, 0.47], [0, 0.86, 0.37], 0.012);
  const lamp = glowSprite('#ff9a50', 0.62, 0.55);
  lamp.position.set(0, 0.86, 0.6);
  group.add(lamp);
  // The chain.
  const hub = PEDALS[1];
  w.tube(
    rubber,
    [
      [-0.062, hub + 0.088, 0],
      [-0.062, WHEEL + 0.035, BACK],
      [-0.062, WHEEL, BACK - 0.035],
      [-0.062, WHEEL - 0.035, BACK],
      [-0.062, hub - 0.088, 0],
      [-0.062, hub, 0.075],
    ],
    0.0065,
    true,
    96,
  );
  group.add(w.group());

  const turning = new Weld().rod(brass, [-0.1, 0, 0], [0.1, 0, 0], 0.02);
  const cog = new THREE.TorusGeometry(0.085, 0.009, 10, 40);
  cog.rotateY(Math.PI / 2);
  turning.add(brass, cog, [-0.062, 0, 0]);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    turning.rod(brass, [-0.062, 0, 0], [-0.062, Math.cos(a) * 0.084, Math.sin(a) * 0.084], 0.007);
  }
  for (const s of [-1, 1]) turning.rod(chrome, [s * 0.095, 0, 0], [s * 0.1, s * CRANK, 0], 0.013);
  const cranks = turning.group();
  cranks.position.set(...PEDALS);
  group.add(cranks);
  const pedals = [1, -1].map(() => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.028, 0.085), rubber);
    group.add(p);
    return p;
  });

  const time = { value: 0 };
  const power = { value: 0 };
  const fires = [1, -1].map((s) => {
    const f = flame(time, power);
    f.position.set(s * 0.07, 0.872, -0.83);
    const heat = glowSprite('#ff8a3a', 0.7, 0.7);
    heat.position.z = -0.1;
    f.add(heat);
    group.add(f);
    return f;
  });

  const him = robot ? null : buildCyclist(env);
  if (him) group.add(him.group);
  if (robot) {
    robot.root.scale.multiplyScalar(TALL);
    group.add(robot.root);
  }

  return {
    group,
    him,
    update(p) {
      cranks.rotation.x = p.pedals;
      for (const x of wheels) x.rotation.x = p.rolled / WHEEL;
      time.value = p.t;
      power.value = p.flame;
      for (const f of fires) f.visible = p.flame > 0.02;
      const shake = p.wobble * Math.sin(p.t * 23);
      const kick = Math.sin(p.t * 11);
      const feet = [1, -1].map((s, i) => {
        const at = v3(0, s * CRANK, 0).applyAxisAngle(v3(1, 0, 0), p.pedals);
        at.add(v3(s * 0.165, PEDALS[1], PEDALS[2]));
        pedals[i].position.copy(at);
        // Off the pedals his legs go straight out to the sides, kicking for joy.
        const free = v3(s * 0.78, 0.72 + 0.09 * s * kick, 0.5 - 0.06 * s * kick);
        return mix(at.clone().add(v3(s * 0.012, 0.005, -0.05)), free, p.whee);
      }) as [THREE.Vector3, THREE.Vector3];
      const sway = Math.sin(p.pedals) * 0.06 * p.work;
      const bob = Math.sin(p.pedals * 2) * 0.012 * p.work + 0.05 * p.whee;
      // His left thumb jumps to the bell and back.
      const ring = Math.max(0, 1 - Math.abs(p.rang - 0.12) / 0.22);
      const left = mix(
        v3(GRIP[0], GRIP[1] + 0.03, GRIP[2] - 0.02),
        v3(bx + 0.06, by + 0.06, bz - 0.03),
        ring,
      );
      const right = mix(
        v3(-GRIP[0], GRIP[1] + 0.03, GRIP[2] - 0.02),
        v3(-0.5 - 0.1 * Math.sin(p.t * 9), 1.95, 0.1),
        p.wave,
      );
      if (robot)
        sitOn(robot, group, {
          seat: v3(shake * 0.03, SEAT + 0.1 + bob, -0.3),
          hands: [left, right],
          feet,
          t: p.t,
          low: 0.18 + 0.2 * p.work - 0.2 * p.whee,
          out: p.bank * 0.4 - sway - shake * 0.2,
          look: p.look[0],
          roll: 0,
        });
      him?.pose({
        seat: v3(shake * 0.03, SEAT + bob, -0.26),
        hands: [left, right],
        feet,
        toes: [
          0.12 + 0.15 * Math.sin(p.pedals) - 0.7 * p.whee,
          0.12 - 0.15 * Math.sin(p.pedals) - 0.7 * p.whee,
        ],
        lean: 0.2 + 0.14 * p.work - 0.24 * p.whee,
        bank: sway + p.bank * 0.4 + shake * 0.2,
        look: [p.look[0], p.look[1] - 0.08 * p.whee],
        out: 0.75 + 0.4 * p.whee,
      });
    },
    dispose() {
      group.traverse((o) => {
        if (!(o instanceof THREE.Mesh || o instanceof THREE.Sprite)) return;
        o.geometry.dispose();
        const m = o.material as THREE.MeshStandardMaterial;
        if (o instanceof THREE.Mesh) m.map?.dispose();
        m.dispose();
      });
    },
  };
}
