/**
 * The giant hourglass of Dalí's land (docs/specs/drive-dali.md, "His land, where time melts"): it
 * stands on its own in the sand, and runs out once every hour. Its sand is the sand of Mars.
 */

import * as THREE from 'three';
import { Hose, V } from '@/components/dali/solids';
import { AIR, AIR_GLSL, inAir } from '@/components/space/mars-air';
import { eggGold } from '@/components/space/mars-eggs';
import { glassWide, HOURGLASS, handsAt, NECK, sandAt } from '@/lib/art/dali-land';

const ROUND = 72;

const glassSkin = () =>
  new THREE.ShaderMaterial({
    uniforms: { ...AIR },
    vertexShader: `varying vec3 vN; varying vec3 vW;
      void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `varying vec3 vN; varying vec3 vW; ${AIR_GLSL}
      void main(){
        vec3 n = normalize(gl_FrontFacing ? vN : -vN);
        vec3 d = normalize(vW - cameraPosition);
        float rim = pow(1.0 - abs(dot(n, d)), 2.6);
        vec3 r = reflect(d, n);
        vec3 c = marsSky(normalize(vec3(r.x, max(r.y, 0.02), r.z))) * 1.25 + vec3(0.12, 0.09, 0.05);
        float sun = pow(max(dot(r, uSun), 0.0), 40.0) * (1.0 - stormHere());
        c += vec3(1.0, 0.85, 0.6) * sun;
        gl_FragColor = vec4(marsAir(min(c, vec3(1.0, 0.95, 0.82)), vW), clamp(0.06 + 0.8 * rim + 0.7 * sun, 0.0, 1.0));
      }`,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false,
    toneMapped: false,
  });

/** Turns points (out, up), of a height of 1, round into a solid. */
const turned = (pts: [number, number][]) =>
  new THREE.LatheGeometry(
    pts.map(([x, y]) => new THREE.Vector2(Math.max(0.0001, x), y)),
    ROUND,
  );

/** The sand above, down to the neck, with the hollow it runs out through. */
export function sandAbove(top: number): [number, number][] {
  const n = 26;
  const side = Array.from({ length: n + 1 }, (_, i): [number, number] => {
    const y = NECK + 0.004 + ((top - NECK - 0.004) * i) / n;
    return [Math.max(0.002, glassWide(y) - 0.005), y];
  });
  const wide = side[n][0];
  // Its sides lie as steep as sand can lie, but never below the neck.
  const dip = Math.min(0.62 * wide, (top - NECK) * 0.8);
  return [...side, [wide * 0.5, top - dip * 0.42], [wide * 0.2, top - dip * 0.76], [0, top - dip]];
}

/** The heap below: a cone with a soft foot, out to the glass. */
export function sandBelow(heap: number): [number, number][] {
  const reach = Math.min(glassWide(0.03) - 0.006, heap * 1.7);
  const n = 16;
  return Array.from({ length: n + 1 }, (_, i): [number, number] => {
    const u = i / n;
    return [reach * u, 0.012 + (heap - 0.012) * (1 - u) ** 1.25];
  });
}

export interface HourglassView {
  group: THREE.Group;
  update(now: number): void;
}

export function giantHourglass(floor: (x: number, z: number) => number): HourglassView {
  const { x, z, high, lean, turn } = HOURGLASS;
  const group = new THREE.Group();
  // It has sunk in a little, and leans.
  group.position.set(x, floor(x, z) - 0.02 * high, z);
  group.rotation.set(0, turn, lean, 'YXZ');
  group.scale.setScalar(high);
  const gold = eggGold(false, false);
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material) => {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = !mat.transparent;
    group.add(m);
    return m;
  };

  const glass = add(
    turned(Array.from({ length: 91 }, (_, i) => [glassWide(i / 90), 0.012 + (i / 90) * 0.976])),
    glassSkin(),
  );
  glass.renderOrder = 4;
  const grain = inAir(
    new THREE.MeshStandardMaterial({ color: '#d08a4c', roughness: 0.96, side: THREE.DoubleSide }),
    { ownSand: true, key: 'hourglass' },
  );
  const [above, below] = [add(turned(sandAbove(0.8)), grain), add(turned(sandBelow(0.1)), grain)];
  above.userData.sand = 'above';
  below.userData.sand = 'below';

  // The falling thread of sand, always on its way.
  const thread = add(
    new THREE.CylinderGeometry(0.006, 0.0085, 1, 10, 1, true).translate(0, 0.5, 0),
    new THREE.ShaderMaterial({
      uniforms: { ...AIR },
      vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `varying vec3 vW; ${AIR_GLSL}
        void main(){ float n = airNoise(vec2(vW.x * 5.0 + vW.z * 5.0, vW.y * 1.1 + uAirT * 24.0));
          gl_FragColor = vec4(marsAir(mix(vec3(0.62, 0.33, 0.16), vec3(0.98, 0.70, 0.42), n), vW), 1.0); }`,
      fog: false,
      toneMapped: false,
    }),
  );

  // Golden plates, a collar round the neck, and three turned pillars.
  add(
    turned([
      [0, 1.03],
      [0.1, 1.03],
      [0.25, 1.018],
      [0.3, 1.01],
      [0.312, 0.998],
      [0.302, 0.985],
      [0.26, 0.978],
      [0.2, 0.98],
    ]),
    gold,
  );
  add(
    turned([
      [0.2, 0.02],
      [0.26, 0.022],
      [0.302, 0.015],
      [0.312, 0.002],
      [0.3, -0.03],
    ]),
    gold,
  );
  add(
    turned([
      [0.014, NECK - 0.02],
      [0.032, NECK - 0.015],
      [0.04, NECK],
      [0.032, NECK + 0.015],
      [0.014, NECK + 0.02],
    ]),
    gold,
  );
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.35;
    const beads = (u: number) =>
      0.0088 + 0.0052 * Math.sin(u * Math.PI * 7) ** 8 + 0.0026 * Math.sin(u * Math.PI * 7);
    const line = Array.from({ length: 9 }, (_, k) => {
      const r = 0.284 + 0.012 * Math.sin((k / 8) * Math.PI);
      return V(Math.sin(a) * r, 0.005 + (k / 8) * 0.985, Math.cos(a) * r);
    });
    add(new Hose(84, 10, beads).lay(line, V(0, 0.2, 1)).geo, gold);
  }

  let was = -1;
  return {
    group,
    update(now) {
      // The sand is laid again as it goes down: five hundred small steps to the hour.
      const hour = Math.floor(handsAt(now, new Date(now).getTimezoneOffset()).minute * 500) / 500;
      if (hour === was) return;
      was = hour;
      const s = sandAt(hour);
      above.geometry.dispose();
      above.geometry = turned(sandAbove(s.above));
      below.geometry.dispose();
      below.geometry = turned(sandBelow(s.heap));
      thread.position.y = s.heap - 0.01;
      thread.scale.y = NECK - s.heap + 0.02;
    },
  };
}
