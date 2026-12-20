/**
 * The fight over Mars (docs/specs/drive-space.md, asked 2026-12-20: "a portal to Mars and another
 * space fight above Mars landscape … with those satellite fields on Mars"): the gate between the
 * two places, and the Mars below: the desert floor, mesas on the horizon, the radio-dish fields,
 * two Rebel carriers landed in the sand and the huge orange moon. The rules are lib/art/space.ts.
 */

import * as THREE from 'three';
import { dishGeometry, hulkMesh, moonMesh } from '@/components/drive/rebel-world-view';
import { glowSprite } from '@/components/drive/vehicles';
import { MARS_DISH, MARS_FIELDS, MARS_GROUND, marsDishSpots, type Place } from '@/lib/art/space';
import { portal } from './props';

/** The dusty Mars sky the fight there is fought under. */
export const MARS_SKY = '#9a5634';
export const MARS_FOG = 0.00034;

/**
 * The gate: a portal ring with the other place showing inside. From space you see the Mars desert
 * under its orange sky; from Mars you see the dark of space with a few stars.
 */
export function marsGate(to: Place): THREE.Group {
  const g = portal('ring');
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uMars: { value: to === 'mars' ? 1 : 0 } },
    vertexShader: `varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform float uTime; uniform float uMars; varying vec2 vU;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){
        vec2 p = vU - 0.5;
        float r = length(p) * 2.0;
        vec3 col;
        if (uMars > 0.5) {
          float horizon = -0.05 + 0.03 * sin(p.x * 9.0 + uTime * 0.3);
          vec3 sky = mix(vec3(1.0, 0.55, 0.28), vec3(0.6, 0.28, 0.16), clamp(p.y * 2.2, 0.0, 1.0));
          vec3 sand = mix(vec3(0.75, 0.33, 0.16), vec3(0.45, 0.18, 0.09), clamp(-p.y * 2.5, 0.0, 1.0));
          col = p.y > horizon ? sky : sand;
          float moon = smoothstep(0.17, 0.15, length(p - vec2(0.12, 0.16)));
          col = mix(col, vec3(1.0, 0.42, 0.12), moon);
        } else {
          col = vec3(0.04, 0.03, 0.03);
          float s = step(0.996, hash(floor(vU * 90.0)));
          col += vec3(0.95, 0.9, 0.8) * s;
        }
        float edge = smoothstep(1.0, 0.82, r);
        float shimmer = 0.92 + 0.08 * sin(r * 20.0 - uTime * 3.0);
        gl_FragColor = vec4(col * shimmer, edge * 0.92);
      }`,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false,
  });
  const view = new THREE.Mesh(new THREE.CircleGeometry(62, 48), mat);
  view.userData.window = to;
  g.add(view);
  const glow = glowSprite(to === 'mars' ? '#ff6a2a' : '#c8b8a8', 260, 0.35);
  g.add(glow);
  g.userData.gateTo = to;
  g.userData.tick = (t: number) => {
    mat.uniforms.uTime.value = t;
  };
  return g;
}

/** The desert floor: a wide plain that only dips (so nothing pokes above the flying floor), in
 * rust tones, with soft dune lines. */
function desert(): THREE.Mesh {
  const size = 14000;
  const seg = 140;
  const geo = new THREE.PlaneGeometry(size, size, seg, seg);
  geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  const cols: number[] = [];
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const z = p.getZ(i);
    const dune = Math.abs(Math.sin(x * 0.004 + Math.sin(z * 0.002) * 1.5));
    const swell = 0.5 + 0.5 * Math.sin(x * 0.0011 - z * 0.0017);
    const h = -(dune * 16 + swell * 26);
    p.setY(i, h);
    const k = 0.8 + 0.2 * dune - 0.12 * swell;
    c.setRGB(0.62 * k, 0.29 * k, 0.15 * k);
    cols.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  geo.computeVertexNormals();
  const ground = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }));
  ground.position.y = MARS_GROUND;
  ground.userData.desert = true;
  return ground;
}

/** Flat-topped mesas round the horizon, dark against the dust. */
function mesas(): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ color: 0x5a2c18, flatShading: true });
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2 + Math.sin(i * 7.3) * 0.12;
    const d = 4200 + ((i * 613) % 1400);
    const r = 220 + ((i * 197) % 360);
    const h = 180 + ((i * 131) % 320);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.8, r, h, 7), mat);
    m.position.set(Math.cos(a) * d, MARS_GROUND + h / 2 - 20, Math.sin(a) * d);
    m.rotation.y = i;
    g.add(m);
  }
  return g;
}

export interface MarsWorldView {
  group: THREE.Group;
  update(t: number): void;
}

/** Everything below and around the fight over Mars. */
export function marsWorld(): MarsWorldView {
  const group = new THREE.Group();
  group.add(desert());
  group.add(mesas());
  // The radio-dish fields, twice the racing map's size, each field turned its own way.
  const spots = marsDishSpots();
  const metal = new THREE.MeshLambertMaterial({
    color: 0x8a7a6a,
    flatShading: true,
    side: THREE.DoubleSide,
  });
  const dishes = new THREE.InstancedMesh(dishGeometry(), metal, spots.length);
  dishes.userData.dishes = spots.length;
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const k = MARS_DISH.scale;
  const lamps: THREE.Sprite[] = [];
  let n = 0;
  MARS_FIELDS.forEach((f, fi) => {
    for (let i = 0; i < f.rows * f.cols; i++) {
      const s = spots[n];
      q.setFromEuler(new THREE.Euler(0, fi * 1.3 + 0.08 * Math.sin(n * 3.1), 0));
      m.compose(new THREE.Vector3(...s), q, new THREE.Vector3(k, k, k));
      dishes.setMatrixAt(n, m);
      if (n % 3 === 0) {
        const l = glowSprite('#ff4a2a', 10, 0.8);
        l.position.set(s[0], s[1] + (MARS_DISH.hub + 2) * k, s[2]);
        l.userData.phase = n;
        group.add(l);
        lamps.push(l);
      }
      n++;
    }
  });
  group.add(dishes);
  // Two Rebel carriers landed in the sand, far out to the sides.
  for (const [x, z, h, model] of [
    [1300, 900, 2.2, 'wing'],
    [-1500, -700, 0.7, 'ark'],
  ] as const) {
    const hulk = hulkMesh({ x: 0, y: 0, h, model, roll: 0.1, sink: 6 });
    hulk.scale.multiplyScalar(2.5);
    hulk.position.set(x, MARS_GROUND - 14, z);
    group.add(hulk);
  }
  // The huge orange moon, low ahead of the fight.
  const moon = moonMesh();
  moon.position.set(-2600, 1300, 7600);
  group.add(moon);
  // Dust hanging over the plain.
  const dust = glowSprite('#c87a48', 9000, 0.22);
  dust.position.set(0, MARS_GROUND + 600, 3000);
  group.add(dust);
  return {
    group,
    update(t) {
      for (const l of lamps) l.visible = Math.sin(t * 2.4 + l.userData.phase) > 0.2;
    },
  };
}
