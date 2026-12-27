/**
 * The mountain with the radio tower as it is seen from far off (docs/specs/drive-story.md): the chief
 * and the detective both point at it. The rock is the mountain's own, coarser; the tower only its
 * outline, leaning, with the one red light the machines hung in the dish.
 */

import * as THREE from 'three';
import { AIR, inAir } from '@/components/space/mars-air';
import { mountain } from '@/components/tower/mountain';
import { DISH, lean, PEAK, TOWER, towerWide } from '@/lib/art/radio-tower';
import { MARS_GROUND } from '@/lib/art/space';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);

/** Its four legs, by the angle they stand at. */
const CORNERS = [0, 1, 2, 3].map((k) => (k + 0.5) * (Math.PI / 2));

function outline(): THREE.BufferGeometry {
  const pos: number[] = [];
  const idx: number[] = [];
  const add = (g: THREE.BufferGeometry, m: THREE.Matrix4) => {
    const from = pos.length / 3;
    g.applyMatrix4(m);
    pos.push(...g.attributes.position.array);
    for (const i of (g.index as THREE.BufferAttribute).array) idx.push(from + i);
    g.dispose();
  };
  const bar = (a: THREE.Vector3, b: THREE.Vector3, r: number) => {
    const way = b.clone().sub(a);
    add(
      new THREE.CylinderGeometry(r, r, way.length(), 5),
      new THREE.Matrix4().compose(
        a.clone().add(b).multiplyScalar(0.5),
        new THREE.Quaternion().setFromUnitVectors(UP, way.normalize()),
        V(1, 1, 1),
      ),
    );
  };
  const at = (k: number, y: number) => {
    const wide = towerWide(Math.max(0, y));
    const [dx, dz] = lean(y);
    return V(Math.cos(CORNERS[k % 4]) * wide + dx, y, Math.sin(CORNERS[k % 4]) * wide + dz);
  };
  const floors = [-6, 14, ...TOWER.decks];
  for (let i = 1; i < floors.length; i++)
    for (let k = 0; k < 4; k++) {
      bar(at(k, floors[i - 1]), at(k, floors[i]), 1.1);
      bar(at(k, floors[i - 1]), at(k + 1, floors[i]), 0.5);
      bar(at(k, floors[i]), at(k + 1, floors[i]), 0.8);
    }
  const [dx, dy, dz] = DISH.at;
  bar(V(lean(TOWER.high)[0], TOWER.high, lean(TOWER.high)[1]), V(dx, dy, dz), 2);
  // The dish, a shallow bowl opening along its way.
  const bowl = new THREE.LatheGeometry(
    [0, 0.25, 0.5, 0.75, 1].map((u) => new THREE.Vector2(u * DISH.r, u * u * DISH.deep)),
    28,
  );
  const turn = new THREE.Quaternion().setFromUnitVectors(UP, V(...DISH.way).normalize());
  add(bowl, new THREE.Matrix4().compose(V(dx, dy, dz), turn, V(1, 1, 1)));
  bar(V(dx, dy, dz), V(dx, dy, dz).addScaledVector(V(...DISH.way).normalize(), 26), 0.7);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** The lamp: a red that is seen against the bright side of the sky too, and never smaller than a dot. */
function redLight(): THREE.Mesh {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.ShaderMaterial({
      uniforms: { uAirT: AIR.uAirT },
      vertexShader: `varying vec2 vU; void main(){ vU = uv * 2.0 - 1.0;
        vec4 v = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        v.xy += position.xy * max(90.0, -v.z * 0.03);
        gl_Position = projectionMatrix * v; }`,
      fragmentShader: `uniform float uAirT; varying vec2 vU;
        void main(){ float r = length(vU); float on = 0.78 + 0.22 * sin(uAirT * 1.6);
          float heart = smoothstep(0.17, 0.1, r);
          float glow = pow(max(0.0, 1.0 - r), 2.4) * 0.75 * on;
          vec3 c = mix(vec3(0.95, 0.03, 0.01), vec3(1.0, 0.5, 0.36), smoothstep(0.1, 0.0, r));
          gl_FragColor = vec4(c, max(heart, glow)); }`,
      transparent: true,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    }),
  );
  m.frustumCulled = false;
  return m;
}

export function farTower(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'far tower';
  const hill = mountain({ round: 150, rings: 64 });
  const iron = inAir(
    new THREE.MeshStandardMaterial({ color: '#3a2318', roughness: 0.8, side: THREE.DoubleSide }),
    { ownSand: true },
  );
  const tower = new THREE.Mesh(outline(), iron);
  tower.position.set(PEAK.x, MARS_GROUND + PEAK.high, PEAK.z);
  const [x, y, z] = DISH.at;
  const red = redLight();
  red.position.set(x, y, z).addScaledVector(V(...DISH.way).normalize(), 26);
  red.name = 'red light';
  tower.add(red);
  // Nothing this far off throws a shadow anybody sees.
  hill.castShadow = hill.receiveShadow = false;
  g.add(hill, tower);
  return g;
}
