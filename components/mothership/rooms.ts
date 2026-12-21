/**
 * The rooms inside the motherships (docs/specs/drive-mothership.md). Built to the rules' sizes in
 * lib/art/mothership.ts.
 *
 * The look, from his pictures (asked 2026-12-19): "super modern … with those hublots", "don't make
 * it blue … keep it dark with light effects … orange … an orange field that blocks on the whole
 * circular thing … or just orange neons around the circle windows or doors and those stairs with
 * the lining", "a bit more dark"; doors as tall pills with orange neon edges and "symmetric flags
 * on both sides of the doors"; "that room with the big halo above, the big circular red, pink
 * thing"; a temple with "a figure and holy light"; and the pirates' ball room, dark until the
 * lights come on "with that reddish glow".
 */

import * as THREE from 'three';
import { glowSprite } from '@/components/drive/vehicles';
import { AMBER, amberField, ringLight, spaceWindow } from '@/components/space/amber';
import { neonEmblem, rebelEmblem } from '@/components/space/capital-ships';
import { marsGate } from '@/components/space/mars-props';
import {
  BALLROOM,
  COMMAND,
  HANGAR,
  SACRED,
  STAIR,
  TEMPLE,
  TRIANGLE_GATE,
  TUBE,
  WALKWAY,
} from '@/lib/art/mothership';
import { holoProjection, lightShaft, motes } from './atmos';

export const ORANGE = '#ff8a3a';
const ORANGE_HOT = new THREE.Color(ORANGE).multiplyScalar(1.8);

export interface RoomView {
  group: THREE.Group;
  update(t: number): void;
}

export function kit() {
  return {
    // The darker of the two floor tones he saw, everywhere (2026-12-21: "darker floor on the
    // ships runway … darker one better"): less sheen, so lamps don't lift it to grey.
    floor: new THREE.MeshStandardMaterial({ color: 0x0a0908, metalness: 0.4, roughness: 0.6 }),
    wall: new THREE.MeshStandardMaterial({ color: 0x24211e, metalness: 0.4, roughness: 0.7 }),
    rib: new THREE.MeshStandardMaterial({ color: 0x2e2a26, metalness: 0.7, roughness: 0.45 }),
    neon: new THREE.MeshBasicMaterial({ color: ORANGE_HOT, toneMapped: false }),
    field: new THREE.MeshBasicMaterial({
      color: new THREE.Color(AMBER.body).multiplyScalar(1.15),
      toneMapped: false,
    }),
    gold: new THREE.MeshStandardMaterial({
      color: 0xd8a850,
      metalness: 1,
      roughness: 0.25,
      emissive: 0x6a4410,
      emissiveIntensity: 0.6,
    }),
  };
}

export type Kit = ReturnType<typeof kit>;

/** A round window: a dark frame, filled with an orange field or ringed with orange neon. */
export function porthole(k: Kit, r: number, filled: boolean): THREE.Group {
  const g = new THREE.Group();
  const frame = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.12, 8, 32), k.rib);
  g.add(frame);
  if (filled) {
    // His amber: deep in the middle, yellower at the edge (asked 2026-12-21).
    const fill = new THREE.Mesh(new THREE.CircleGeometry(r * 0.94, 32), amberField(r * 0.94));
    fill.position.z = -0.05;
    g.add(fill);
  } else {
    const dark = new THREE.Mesh(
      new THREE.CircleGeometry(r * 0.94, 32),
      new THREE.MeshBasicMaterial({ color: 0x0b0907 }),
    );
    dark.position.z = -0.05;
    g.add(dark);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(r * 1.02, r * 0.025, 6, 48), k.neon);
    g.add(rim);
  }
  const glow = glowSprite(AMBER.body, r * 3.2, filled ? 0.35 : 0.22);
  glow.position.z = 0.4;
  g.add(glow);
  return g;
}

/** A big round window onto space: a heavy dark frame, an amber rim, stars and night behind. */
export function spacePorthole(k: Kit, r: number, seed: number): THREE.Group {
  const g = new THREE.Group();
  const frame = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.1, 10, 48), k.rib);
  g.add(frame);
  const glass = spaceWindow(r * 0.95, seed);
  const pane = new THREE.Mesh(new THREE.CircleGeometry(r * 0.95, 48), glass);
  pane.position.z = -0.05;
  g.add(pane);
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(r * 1.05, r * 0.02, 6, 64),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(AMBER.edge).multiplyScalar(1.5),
      toneMapped: false,
    }),
  );
  g.add(rim);
  g.userData.spaceWindow = true;
  g.userData.glass = glass;
  return g;
}

/** A row of steps along -z (down), each with a lit front edge. */
export function steps(k: Kit, n: number, width: number, rise: number, run: number): THREE.Group {
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(width, rise, run), k.floor);
    s.position.set(0, -i * rise - rise / 2, -i * run - run / 2);
    g.add(s);
    const edge = new THREE.Mesh(new THREE.BoxGeometry(width, 0.05, 0.05), k.neon);
    edge.position.set(0, -i * rise, -i * run);
    edge.userData.edge = i;
    g.add(edge);
  }
  return g;
}

/**
 * A tall pill doorway with an orange neon edge, two sliding leaves and a banner with the Rebel
 * emblem on each side. The opening faces along z; `setOpen` slides the leaves apart.
 */
export function pillDoor(
  k: Kit,
  width: number,
  height: number,
): {
  group: THREE.Group;
  setOpen(u: number): void;
} {
  const g = new THREE.Group();
  const r = width / 2;
  const outline = new THREE.Shape();
  outline.moveTo(-r - 1.2, 0);
  outline.lineTo(r + 1.2, 0);
  outline.lineTo(r + 1.2, height + 1.2);
  outline.lineTo(-r - 1.2, height + 1.2);
  outline.lineTo(-r - 1.2, 0);
  const hole = new THREE.Path();
  hole.moveTo(-r, 0);
  hole.lineTo(r, 0);
  hole.lineTo(r, height - r);
  hole.absarc(0, height - r, r, 0, Math.PI, false);
  hole.lineTo(-r, 0);
  outline.holes.push(hole);
  const frame = new THREE.Mesh(
    new THREE.ExtrudeGeometry(outline, { depth: 1, bevelEnabled: false }),
    k.rib,
  );
  frame.position.z = -0.5;
  g.add(frame);
  // The neon edge round the pill.
  const pts: THREE.Vector3[] = [new THREE.Vector3(-r, 0, 0), new THREE.Vector3(-r, height - r, 0)];
  for (let i = 0; i <= 24; i++) {
    const a = Math.PI - (i / 24) * Math.PI;
    pts.push(new THREE.Vector3(Math.cos(a) * r, height - r + Math.sin(a) * r, 0));
  }
  pts.push(new THREE.Vector3(r, 0, 0));
  const edge = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0), 64, 0.09, 6),
    k.neon,
  );
  edge.position.z = 0.55;
  g.add(edge);
  // The two leaves, a pill cut down the middle.
  const leaves: THREE.Mesh[] = [];
  for (const sx of [-1, 1]) {
    const half = new THREE.Shape();
    half.moveTo(0, 0);
    half.lineTo(sx * r, 0);
    half.lineTo(sx * r, height - r);
    half.absarc(0, height - r, r, sx > 0 ? 0 : Math.PI, Math.PI / 2, sx < 0);
    half.lineTo(0, 0);
    const leaf = new THREE.Mesh(
      new THREE.ExtrudeGeometry(half, { depth: 0.3, bevelEnabled: false }),
      k.wall,
    );
    leaf.position.z = -0.15;
    g.add(leaf);
    leaves.push(leaf);
    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.05, height * 0.8, 0.05), k.neon);
    seam.position.set(sx * 0.06, height * 0.42, 0.2);
    leaf.add(seam);
  }
  // Banners either side, each with the Rebel emblem.
  for (const sx of [-1, 1]) {
    const banner = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 7),
      new THREE.MeshStandardMaterial({ color: 0x4a1e14, roughness: 0.9, side: THREE.DoubleSide }),
    );
    banner.position.set(sx * (r + 3.2), height * 0.55, 0.6);
    g.add(banner);
    const emblem = rebelEmblem(1.8);
    emblem.rotation.x = Math.PI / 2;
    emblem.position.set(sx * (r + 3.2), height * 0.62, 0.65);
    g.add(emblem);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.8, 6), k.gold);
    rod.rotation.z = Math.PI / 2;
    rod.position.set(sx * (r + 3.2), height * 0.55 + 3.6, 0.6);
    g.add(rod);
  }
  return {
    group: g,
    setOpen(u) {
      leaves[0].position.x = -u * (r + 0.2);
      leaves[1].position.x = u * (r + 0.2);
    },
  };
}

/** A round room's wall: a ring of panels with windows round it, open where doors are. */
function roundWall(
  k: Kit,
  r: number,
  height: number,
  gaps: number[],
  windows: number,
  filled: boolean,
): THREE.Group {
  const g = new THREE.Group();
  const segs = 40;
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    if (gaps.some((ga) => Math.abs(Math.atan2(Math.sin(a - ga), Math.cos(a - ga))) < 0.16))
      continue;
    const panel = new THREE.Mesh(
      new THREE.BoxGeometry(((2 * Math.PI * r) / segs) * 1.02, height, 0.8),
      k.wall,
    );
    panel.position.set(Math.sin(a) * r, height / 2, Math.cos(a) * r);
    panel.rotation.y = a;
    g.add(panel);
  }
  for (let i = 0; i < windows; i++) {
    const a = ((i + 0.5) / windows) * Math.PI * 2;
    if (gaps.some((ga) => Math.abs(Math.atan2(Math.sin(a - ga), Math.cos(a - ga))) < 0.35))
      continue;
    const w = porthole(k, Math.min(3.2, height * 0.2), filled);
    w.position.set(Math.sin(a) * (r - 0.5), height * 0.5, Math.cos(a) * (r - 0.5));
    w.rotation.y = a + Math.PI;
    g.add(w);
  }
  const floor = new THREE.Mesh(new THREE.CircleGeometry(r, 48), k.floor);
  floor.rotation.x = -Math.PI / 2;
  g.add(floor);
  const ceiling = new THREE.Mesh(new THREE.CircleGeometry(r, 48), k.wall);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = height;
  g.add(ceiling);
  // A lit line round the foot of the wall.
  const base = new THREE.Mesh(new THREE.TorusGeometry(r - 0.6, 0.05, 4, 96), k.neon);
  base.rotation.x = Math.PI / 2;
  base.position.y = 0.1;
  g.add(base);
  return g;
}

/* ── The Rebel mothership ──────────────────────────────────── */

/**
 * The main hangar: a long dark hall, ribs overhead, round orange windows down both walls, a runway
 * of lights to the triangle energy gate at the prow end, stars beyond it. The scene parks the ships
 * and your ship.
 */
export function hangar(): RoomView {
  const k = kit();
  const g = new THREE.Group();
  const { x: hx, z0, z1, height } = HANGAR;
  const windows: THREE.Group[] = [];
  const len = z1 - z0;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(hx * 2, len), k.floor);
  floor.rotation.x = -Math.PI / 2;
  floor.position.z = (z0 + z1) / 2;
  g.add(floor);
  for (const sx of [-1, 1]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(1, height, len), k.wall);
    wall.position.set(sx * (hx + 0.5), height / 2, (z0 + z1) / 2);
    g.add(wall);
    // Big round windows onto space down both walls (asked 2026-12-21: "make them bigger and have
    // like be a window to space"), each rimmed in amber.
    for (let z = z0 + 20; z < z1 - 14; z += 24) {
      const w = spacePorthole(k, 7.5, z + sx);
      w.position.set(sx * (hx - 0.05), height * 0.52, z);
      w.rotation.y = -sx * (Math.PI / 2);
      g.add(w);
      windows.push(w);
    }
  }
  // Ribs overhead: arches across the hall.
  for (let z = z0 + 6; z < z1; z += 12) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(hx, 0.6, 6, 24, Math.PI), k.rib);
    rib.position.set(0, height - hx * 0.35, z);
    rib.scale.y = 0.35;
    g.add(rib);
  }
  const roof = new THREE.Mesh(new THREE.PlaneGeometry(hx * 2, len), k.wall);
  roof.rotation.x = Math.PI / 2;
  roof.position.set(0, height, (z0 + z1) / 2);
  g.add(roof);
  // The back wall, with a doorway to the corridor (the door itself stands in the corridor).
  const dw = 5;
  const dh = 12;
  for (const sx of [-1, 1]) {
    const side = new THREE.Mesh(new THREE.BoxGeometry(hx - dw, height, 1), k.wall);
    side.position.set(sx * ((hx + dw) / 2), height / 2, z0 - 0.5);
    g.add(side);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(dw * 2, height - dh, 1), k.wall);
  lintel.position.set(0, dh + (height - dh) / 2, z0 - 0.5);
  g.add(lintel);
  // The runway: two lines of lamps down the middle toward the gate.
  for (let z = z0 + 30; z < z1 - 6; z += 5) {
    for (const sx of [-1, 1]) {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.08, 1.4), k.neon);
      lamp.position.set(sx * 7, 0.05, z);
      lamp.userData.lamp = z;
      g.add(lamp);
    }
  }
  // The prow wall with the triangle energy gate, stars beyond it.
  const gz = TRIANGLE_GATE[1];
  const triH = height * 0.8;
  const prow = new THREE.Shape();
  prow.moveTo(-hx - 1, 0);
  prow.lineTo(hx + 1, 0);
  prow.lineTo(hx + 1, height);
  prow.lineTo(-hx - 1, height);
  prow.lineTo(-hx - 1, 0);
  const tri = new THREE.Path();
  tri.moveTo(-triH * 0.62, 0.5);
  tri.lineTo(triH * 0.62, 0.5);
  tri.lineTo(0, triH);
  tri.lineTo(-triH * 0.62, 0.5);
  prow.holes.push(tri);
  const prowWall = new THREE.Mesh(
    new THREE.ExtrudeGeometry(prow, { depth: 1, bevelEnabled: false }),
    k.wall,
  );
  prowWall.position.z = gz;
  g.add(prowWall);
  // The gate, from his runway pictures: nested neon triangles stepping inward, red at the rim,
  // orange, then white-hot, with a hot core of light inside and its glow on the glossy floor.
  const triangle = (s: number, y0: number) => [
    new THREE.Vector3(-triH * 0.62 * s, y0, 0),
    new THREE.Vector3(triH * 0.62 * s, y0, 0),
    new THREE.Vector3(0, y0 + (triH - 0.5) * s, 0),
  ];
  // In his amber (asked 2026-12-21): yellow at the outer edge, deepening inward.
  const rings: [number, string, number, number][] = [
    [1, AMBER.edge, 0.45, 0],
    [0.8, '#e8902c', 0.32, 6],
    [0.6, AMBER.body, 0.26, 12],
    [0.42, AMBER.deep, 0.2, 18],
  ];
  const gateRings: THREE.Group[] = [];
  for (const [s, col, thick, depth] of rings) {
    const ring = new THREE.Group();
    ring.userData.gateRing = s;
    const pts = triangle(s, 0.5 + (1 - s) * triH * 0.18);
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(col).multiplyScalar(1.6),
      toneMapped: false,
    });
    for (let i = 0; i < 3; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % 3];
      const bar = new THREE.Mesh(new THREE.BoxGeometry(thick, a.distanceTo(b), thick), mat);
      bar.position.copy(a).add(b).multiplyScalar(0.5);
      bar.rotation.z = Math.atan2(b.y - a.y, b.x - a.x) - Math.PI / 2;
      ring.add(bar);
    }
    ring.position.z = gz - 0.2 + depth;
    g.add(ring);
    gateRings.push(ring);
  }
  // The core: a soft white-hot light sheet in the smallest triangle.
  const core = triangle(0.42, 0.5 + 0.58 * triH * 0.18);
  const fieldShape = new THREE.Shape();
  fieldShape.moveTo(core[0].x, core[0].y);
  fieldShape.lineTo(core[1].x, core[1].y);
  fieldShape.lineTo(core[2].x, core[2].y);
  fieldShape.lineTo(core[0].x, core[0].y);
  const fieldMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uTop: { value: core[2].y }, uBase: { value: core[0].y } },
    vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform float uTime; uniform float uTop; uniform float uBase; varying vec3 vP;
      void main(){
        float h = clamp((vP.y - uBase) / (uTop - uBase), 0.0, 1.0);
        float pulse = 0.85 + 0.15 * sin(uTime * 2.0);
        vec3 col = mix(vec3(0.85, 0.45, 0.12), vec3(0.95, 0.67, 0.23), h);
        gl_FragColor = vec4(col * pulse, (0.55 - 0.3 * h) * pulse);
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const field = new THREE.Mesh(new THREE.ShapeGeometry(fieldShape), fieldMat);
  field.position.z = gz + 18.5;
  g.add(field);
  const gateGlow = glowSprite(AMBER.body, triH * 1.8, 0.45);
  gateGlow.position.set(0, triH * 0.4, gz - 2);
  g.add(gateGlow);
  const coreGlow = glowSprite(AMBER.edge, triH * 0.9, 0.4);
  coreGlow.position.set(0, triH * 0.25, gz + 16);
  g.add(coreGlow);
  // The gate's glow on the glossy floor: a long warm streak toward you.
  const shine = new THREE.Mesh(
    new THREE.PlaneGeometry(triH * 1.1, 90),
    new THREE.ShaderMaterial({
      vertexShader: `varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `varying vec2 vU;
        void main(){
          float across = 1.0 - abs(vU.x - 0.5) * 2.0;
          float a = pow(across, 2.0) * pow(vU.y, 2.2) * 0.4;
          gl_FragColor = vec4(vec3(1.0, 0.55, 0.25) * a, a);
        }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  shine.userData.floorShine = true;
  shine.rotation.x = -Math.PI / 2;
  shine.position.set(0, 0.06, gz - 45);
  g.add(shine);
  // White lights along the floor edges, as in his runway pictures.
  const edgeMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#f5ecdc').multiplyScalar(1.4),
    toneMapped: false,
  });
  for (let z = z0 + 8; z < z1 - 4; z += 4) {
    for (const sx of [-1, 1]) {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 1.6), edgeMat);
      lamp.position.set(sx * (hx - 1.5), 0.05, z);
      lamp.userData.edgeLamp = true;
      g.add(lamp);
    }
  }
  // Stars beyond.
  const starGeo = new THREE.BufferGeometry();
  const pos: number[] = [];
  for (let i = 0; i < 400; i++) {
    const a = (i * 2.399) % (Math.PI * 2);
    const rr = 40 + ((i * 37) % 160);
    pos.push(Math.cos(a) * rr, Math.sin(a) * rr * 0.6 + 20, gz + 200 + ((i * 13) % 100));
  }
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.add(
    new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ color: 0xf0e4d0, size: 1.2, sizeAttenuation: true }),
    ),
  );
  const light = new THREE.PointLight(ORANGE, 400, 120, 1.6);
  light.position.set(0, triH * 0.5, gz - 20);
  g.add(light);
  for (const z of [30, 90, 140]) {
    const l = new THREE.PointLight('#ffb070', 140, 70, 1.6);
    l.position.set(0, height - 6, z);
    g.add(l);
  }
  // A line of lamps down the ceiling to the gate, each shooting light down, lit one after another
  // toward the triangle (asked 2026-12-21: "a line of them … bam, bam, bam … towards that
  // triangle in the distance").
  const lampLine: { shaft: THREE.Mesh; head: THREE.Mesh; u: number }[] = [];
  const headMat = (u: number) =>
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(AMBER.edge).multiplyScalar(1.4 + u),
      toneMapped: false,
    });
  for (let z = z0 + 16; z < z1 - 4; z += 8) {
    const u = (z - z0) / len;
    const head = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.4, 1.2), headMat(0));
    head.position.set(0, height - 1.2, z);
    head.userData.ceilingLamp = u;
    g.add(head);
    const shaft = lightShaft(AMBER.edge, 0.6, 3.2, height - 1.6, 0.06);
    shaft.position.set(0, (height - 1.6) / 2, z);
    g.add(shaft);
    lampLine.push({ shaft, head, u });
  }
  // Red-orange ring light (asked 2026-12-21, with the dark crescent ship's glowing half ring: "I
  // want that kind of red light inside the mothership"): three great half rings arch over the hall
  // behind dark slats, and on the back wall over the door a whole ring frames the Rebel emblem in
  // neon.
  const ringLights: { update(t: number): void }[] = [];
  for (const z of [48, 96, 144]) {
    const arch = ringLight(hx - 2, { arc: 0.5, facing: Math.PI / 2, slats: 30, width: 1.1 });
    arch.mesh.scale.y = 0.72;
    arch.mesh.position.set(0, height * 0.28, z);
    arch.mesh.userData.ringArch = true;
    g.add(arch.mesh);
    ringLights.push(arch);
    const l = new THREE.PointLight('#ff4a14', 120, 60, 1.6);
    l.position.set(0, height - 5, z);
    g.add(l);
  }
  const backRing = ringLight(11, { slats: 22, width: 1.2 });
  backRing.mesh.position.set(0, dh + 11.5, z0 + 0.1);
  g.add(backRing.mesh);
  ringLights.push(backRing);
  const sign = neonEmblem(12);
  sign.position.set(0, dh + 11.5, z0 + 0.3);
  g.add(sign);
  const dust = motes(700, [hx * 2 - 4, height - 4, len - 20], '#ffc890', 0.08, 7);
  dust.points.position.z = (z0 + z1) / 2;
  g.add(dust.points);
  return {
    group: g,
    update(t) {
      dust.update(t);
      for (const r of ringLights) r.update(t);
      for (const w of windows) (w.userData.glass as THREE.ShaderMaterial).uniforms.uTime.value = t;
      // A pulse runs down the lamp line to the gate, again and again.
      const head = (t * 0.45) % 1.4;
      for (const l of lampLine) {
        const k = Math.exp(-(((l.u - head) * 9) ** 2));
        (l.shaft.material as THREE.MeshBasicMaterial).opacity = 0.04 + 0.14 * k;
        (l.head.material as THREE.MeshBasicMaterial).color
          .set(AMBER.edge)
          .multiplyScalar(0.9 + 1.4 * k);
      }
      fieldMat.uniforms.uTime.value = t;
      // The rings breathe one after another, a slow pull into the gate.
      gateRings.forEach((r, i) => {
        r.scale.setScalar(1 + 0.015 * Math.sin(t * 2 - i * 0.8));
      });
    },
  };
}

/** Steps up to a lift pad, each with a neon edge (asked 2026-12-21: "3 stairs w neons"). */
export const PAD_STEPS = 3;

/**
 * A lift pad under a ship: a dais of three round steps in the dark floor tone, each rimmed in
 * orange neon, the ship standing on the top one.
 */
export function liftPad(): THREE.Group {
  const k = kit();
  const g = new THREE.Group();
  const rise = 0.35;
  for (let i = 0; i < PAD_STEPS; i++) {
    const r = 9.6 + (PAD_STEPS - 1 - i) * 1.6;
    const step = new THREE.Mesh(new THREE.CylinderGeometry(r, r, rise, 48), k.floor);
    step.position.y = rise * (i + 0.5);
    step.userData.padStep = i;
    g.add(step);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.06, 4, 64), k.neon);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = rise * (i + 1);
    g.add(ring);
  }
  return g;
}

/**
 * The command room: a round hall, a ring of round orange windows, consoles round a holo-table that
 * shows the battle, a dais with lit stair edges, and the great red-pink halo above.
 */
export function commandRoom(): RoomView {
  const k = kit();
  const g = new THREE.Group();
  const H = 18;
  const wall = roundWall(k, COMMAND.r, H, [0, Math.PI], 12, true);
  g.add(wall);
  // The halo: a great ring of red-pink light under the ceiling.
  const haloMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#ff4a6a').multiplyScalar(1.7),
    toneMapped: false,
  });
  const halo = new THREE.Mesh(new THREE.TorusGeometry(COMMAND.r * 0.55, 0.5, 8, 96), haloMat);
  halo.rotation.x = Math.PI / 2;
  halo.position.y = H - 2;
  g.add(halo);
  const haloFill = new THREE.Mesh(
    new THREE.CircleGeometry(COMMAND.r * 0.55, 64),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#ff5a70').multiplyScalar(0.7),
      transparent: true,
      opacity: 0.55,
      toneMapped: false,
      side: THREE.DoubleSide,
    }),
  );
  haloFill.rotation.x = Math.PI / 2;
  haloFill.position.y = H - 1.6;
  g.add(haloFill);
  const haloLight = new THREE.PointLight('#ff5a70', 260, 50, 1.5);
  haloLight.position.y = H - 4;
  g.add(haloLight);
  // The dais: three round steps with lit edges, the holo-table on top.
  for (let i = 0; i < 3; i++) {
    const r = 10 - i * 2.2;
    const step = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.4, 48), k.floor);
    step.position.y = 0.2 + i * 0.4;
    g.add(step);
    const edge = new THREE.Mesh(new THREE.TorusGeometry(r, 0.04, 4, 96), k.neon);
    edge.rotation.x = Math.PI / 2;
    edge.position.y = 0.4 + i * 0.4;
    g.add(edge);
  }
  const table = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 2.6, 1.1, 32), k.rib);
  table.position.y = 1.2 + 0.55;
  g.add(table);
  // The holo: a small supernova and two motherships turning over the table.
  const holo = new THREE.Group();
  holo.position.y = 3.4;
  const holoMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(ORANGE).multiplyScalar(1.4),
    transparent: true,
    opacity: 0.7,
    wireframe: true,
    toneMapped: false,
  });
  const nova = new THREE.Mesh(new THREE.IcosahedronGeometry(0.4, 1), holoMat);
  nova.position.set(-1.2, 0.4, 1);
  holo.add(nova);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.02, 4, 32), holoMat);
  ring.position.copy(nova.position);
  ring.rotation.x = 1.1;
  holo.add(ring);
  for (const [x, z] of [
    [1.2, -1],
    [0.6, 1.4],
  ] as const) {
    const ship = new THREE.Mesh(new THREE.ConeGeometry(0.25, 1.4, 4), holoMat);
    ship.rotation.x = Math.PI / 2;
    ship.position.set(x, 0, z);
    holo.add(ship);
  }
  g.add(holo);
  const tableGlow = glowSprite(ORANGE, 8, 0.35);
  tableGlow.position.set(0, 3.4, 0);
  g.add(tableGlow);
  // Consoles in a ring, each with a warm screen.
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const c = new THREE.Group();
    const desk = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.1, 1.4), k.rib);
    desk.position.y = 0.55;
    c.add(desk);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.2), k.field);
    screen.position.set(0, 1.7, -0.3);
    screen.rotation.x = -0.35;
    c.add(screen);
    c.position.set(Math.sin(a) * 18, 0, Math.cos(a) * 18);
    c.rotation.y = a + Math.PI;
    g.add(c);
  }
  // The holo projection: a fan of light up from the table, a grid of light and scanning rings,
  // with the room's dust caught in it.
  const proj = holoProjection('#ffa860', 5, 9);
  proj.group.position.y = 2.6;
  g.add(proj.group);
  // The Rebel emblem in neon on the wall between two windows, to the side of the holo-table.
  const sign = neonEmblem(7);
  sign.position.set(COMMAND.r - 1, H * 0.55, 0);
  sign.rotation.y = -Math.PI / 2;
  g.add(sign);
  const air = motes(260, [COMMAND.r * 1.4, 12, COMMAND.r * 1.4], '#ffb880', 0.1, 3);
  g.add(air.points);
  g.position.set(COMMAND.c[0], 0, COMMAND.c[1]);
  return {
    group: g,
    update(t) {
      proj.update(t);
      air.update(t);
      holo.rotation.y = t * 0.3;
      haloMat.color.setRGB(1.7, 0.5 + 0.08 * Math.sin(t * 0.8), 0.72);
    },
  };
}

/**
 * The sacred room: dark, round, ringed with neon-rimmed windows, a great seal on the floor (the
 * Rebel emblem) that slides open onto stairs of light down to the temple.
 */
export function sacredRoom(): RoomView & { setOpen(u: number, stairs: number): void } {
  const k = kit();
  const g = new THREE.Group();
  const H = 16;
  g.add(roundWall(k, SACRED.r, H, [0], 10, false));
  // Columns.
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.9, H, 12), k.rib);
    col.position.set(Math.sin(a) * (SACRED.r - 4), H / 2, Math.cos(a) * (SACRED.r - 4));
    g.add(col);
  }
  // The seal: two halves of a disc over the stair hole, with the emblem.
  const sealZ = (STAIR.z0 + -144) / 2 - SACRED.c[1];
  const halves: THREE.Group[] = [];
  for (const sx of [-1, 1]) {
    const h = new THREE.Group();
    const half = new THREE.Mesh(
      new THREE.CircleGeometry(9, 40, sx > 0 ? -Math.PI / 2 : Math.PI / 2, Math.PI),
      k.rib,
    );
    half.rotation.x = -Math.PI / 2;
    half.position.y = 0.06;
    h.add(half);
    g.add(h);
    halves.push(h);
  }
  const emblem = rebelEmblem(8);
  emblem.position.set(0, 0.1, sealZ);
  g.add(emblem);
  for (const h of halves) h.position.z = sealZ;
  const sealRing = new THREE.Mesh(new THREE.TorusGeometry(9.1, 0.08, 4, 96), k.neon);
  sealRing.rotation.x = Math.PI / 2;
  sealRing.position.set(0, 0.1, sealZ);
  g.add(sealRing);
  // The stairs down (from the rules' stair: z0 at the top, falling toward -z).
  const n = 24;
  const run = (STAIR.z0 - STAIR.z1) / n;
  const stairs = steps(k, n, STAIR.x * 2, -TEMPLE.y / n, run);
  stairs.position.set(0, 0, STAIR.z0 - SACRED.c[1]);
  stairs.visible = false;
  g.add(stairs);
  const edges = stairs.children.filter((c) => c.userData.edge !== undefined);
  const light = new THREE.PointLight(ORANGE, 0, 30, 1.5);
  light.position.set(0, -4, sealZ);
  g.add(light);
  // Light falls from a ring in the roof onto the seal; when it opens, light rises from below.
  const fall = lightShaft('#ffd2a0', 2, 9, H, 0.05);
  fall.position.set(0, H / 2, sealZ);
  g.add(fall);
  const rise = lightShaft(ORANGE, 9, 3, 12, 0);
  rise.position.set(0, 6, sealZ);
  rise.rotation.x = Math.PI;
  g.add(rise);
  const riseMat = rise.material as THREE.MeshBasicMaterial;
  const air = motes(200, [SACRED.r * 1.6, H - 2, SACRED.r * 1.6], '#ffc890', 0.1, 5);
  g.add(air.points);
  g.position.set(SACRED.c[0], 0, SACRED.c[1]);
  return {
    group: g,
    update(t) {
      air.update(t);
    },
    setOpen(u, lit) {
      riseMat.opacity = 0.12 * lit;
      halves[0].position.x = -u * 18;
      halves[1].position.x = u * 18;
      emblem.visible = u < 0.05;
      stairs.visible = u > 0;
      light.intensity = 120 * lit;
      // The stair edges light one by one, top to bottom.
      edges.forEach((e, i) => {
        e.visible = i / edges.length < lit;
      });
    },
  };
}

/**
 * The temple below: a round hall of tall orange-lit arches, a golden figure on a pedestal in the
 * middle, a shaft of holy light falling on it from above.
 */
export function temple(): RoomView & { setHoly(u: number): void } {
  const k = kit();
  const g = new THREE.Group();
  const H = 30;
  g.add(roundWall(k, TEMPLE.r, H, [Math.PI], 0, true));
  // A ring of tall arches, each glowing orange from within.
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    if (Math.abs(Math.atan2(Math.sin(a - Math.PI), Math.cos(a - Math.PI))) < 0.3) continue;
    const arch = new THREE.Group();
    const w = 6;
    const shape = new THREE.Shape();
    shape.moveTo(-w / 2, 0);
    shape.lineTo(w / 2, 0);
    shape.lineTo(w / 2, H * 0.55);
    shape.absarc(0, H * 0.55, w / 2, 0, Math.PI, false);
    shape.lineTo(-w / 2, 0);
    const glow = new THREE.Mesh(new THREE.ShapeGeometry(shape), k.field);
    arch.add(glow);
    const frame = new THREE.Mesh(new THREE.TorusGeometry(w / 2 + 0.3, 0.25, 6, 24, Math.PI), k.rib);
    frame.position.y = H * 0.55;
    arch.add(frame);
    arch.position.set(Math.sin(a) * (TEMPLE.r - 0.9), 0, Math.cos(a) * (TEMPLE.r - 0.9));
    arch.rotation.y = a + Math.PI;
    g.add(arch);
  }
  // The pedestal and the golden figure: robed, arms open, a halo disc behind its head.
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 4.2, 2, 32), k.rib);
  ped.position.y = 1;
  g.add(ped);
  const figure = new THREE.Group();
  const robe = new THREE.Mesh(new THREE.ConeGeometry(1.6, 5.4, 24), k.gold);
  robe.position.y = 2.7;
  figure.add(robe);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.62, 20, 14), k.gold);
  head.position.y = 6;
  figure.add(head);
  for (const sx of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 2.4, 4, 8), k.gold);
    arm.position.set(sx * 1.3, 4.4, 0.2);
    arm.rotation.z = sx * 1.0;
    figure.add(arm);
  }
  const disc = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.08, 6, 48), k.gold);
  disc.position.set(0, 6.2, -0.5);
  figure.add(disc);
  figure.position.y = 2;
  g.add(figure);
  const aura = glowSprite('#ffd890', 14, 0.5);
  aura.position.y = 7;
  g.add(aura);
  // The holy light: a soft cone of light from the ceiling onto the figure.
  const shaftMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#ffe0a8').multiplyScalar(1.2),
    transparent: true,
    opacity: 0.12,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 6, H, 32, 1, true), shaftMat);
  shaft.position.y = H / 2;
  g.add(shaft);
  const spot = new THREE.SpotLight('#ffe0a8', 900, 60, 0.35, 0.6, 1.4);
  spot.position.set(0, H, 0);
  spot.target = figure;
  g.add(spot);
  const fill = new THREE.PointLight(ORANGE, 160, 60, 1.6);
  fill.position.set(0, 10, 18);
  g.add(fill);
  // Golden dust turning slowly in the holy light.
  const gold = motes(320, [12, H - 2, 12], '#ffe0a8', 0.12, 11);
  g.add(gold.points);
  g.position.set(TEMPLE.c[0], TEMPLE.y, TEMPLE.c[1]);
  return {
    group: g,
    update(t) {
      gold.update(t);
      figure.rotation.y = Math.sin(t * 0.2) * 0.1;
    },
    setHoly(u) {
      shaftMat.opacity = 0.06 + 0.2 * u;
      spot.intensity = 400 + 1400 * u;
      aura.scale.setScalar(10 + 10 * u);
      (k.gold as THREE.MeshStandardMaterial).emissiveIntensity = 0.4 + 0.9 * u;
    },
  };
}

/* ── The pirate mothership ─────────────────────────────────── */

/**
 * The pirates' ball room: a dark grey round hall, a huge sphere floating over a broken ring
 * platform. Dark until you throw the switch; then red neon rings, the sphere's red glow and the
 * walls' windows all come up at once.
 */
export function ballroom(): RoomView & { setLights(u: number): void; switchAt: THREE.Group } {
  const k = kit();
  const g = new THREE.Group();
  const H = 60;
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x3a3836, roughness: 0.8 });
  const red = new THREE.MeshBasicMaterial({ color: new THREE.Color(0, 0, 0), toneMapped: false });
  const wall = roundWall({ ...k, wall: wallMat, neon: red }, BALLROOM.r, H, [Math.PI], 0, false);
  g.add(wall);
  // The broken ring platform: arcs of a ring with gaps.
  for (let i = 0; i < 5; i++) {
    const arc = new THREE.Mesh(new THREE.TorusGeometry(16, 1.6, 8, 24, Math.PI * 0.3), wallMat);
    arc.rotation.x = Math.PI / 2;
    arc.rotation.z = (i / 5) * Math.PI * 2;
    arc.position.y = 1.2;
    g.add(arc);
  }
  const ballMat = new THREE.MeshStandardMaterial({
    color: 0x6a6664,
    roughness: 0.4,
    metalness: 0.3,
    emissive: new THREE.Color('#ff2a1a'),
    emissiveIntensity: 0,
  });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(14, 48, 32), ballMat);
  ball.position.y = 26;
  g.add(ball);
  const rings: THREE.Mesh[] = [];
  for (const [y, r] of [
    [0.2, BALLROOM.r - 1],
    [H * 0.35, BALLROOM.r - 1],
    [H * 0.7, BALLROOM.r - 1],
    [2.6, 16],
  ] as const) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.18, 4, 128), red);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = y;
    g.add(ring);
    rings.push(ring);
  }
  const glow = glowSprite('#ff3a20', 70, 0);
  glow.position.y = 26;
  g.add(glow);
  const light = new THREE.PointLight('#ff3a20', 0, 140, 1.4);
  light.position.y = 26;
  g.add(light);
  const dim = new THREE.PointLight('#c8b8a8', 40, 80, 1.6);
  dim.position.set(0, 30, -30);
  g.add(dim);
  // The switch on a short post near where you come in.
  const switchAt = new THREE.Group();
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, 1.2, 10), k.rib);
  post.position.y = 0.6;
  switchAt.add(post);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 8), red);
  knob.position.y = 1.3;
  switchAt.add(knob);
  switchAt.position.set(0, 0, -30);
  g.add(switchAt);
  // The launch portal on the far wall (his picture, 2026-12-21: the gate "inside the pirate ships
  // for the launch pads … for going out from inside the ship into space"): the clockwork gate
  // with stars inside, standing on its own platform, facing you as you come in.
  const launch = marsGate('space');
  launch.scale.setScalar(0.2);
  launch.position.set(0, 18, BALLROOM.r - 3);
  launch.rotation.y = Math.PI;
  launch.userData.launchPortal = true;
  g.add(launch);
  const pad = new THREE.Mesh(new THREE.BoxGeometry(22, 2, 8), k.rib);
  pad.position.set(0, 1, BALLROOM.r - 5);
  g.add(pad);
  // Red haze: shafts falling from the ceiling round the sphere, embers drifting up. Both stay dark
  // until the lights come on.
  const shafts: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    const sh = lightShaft('#ff3a20', 1.5, 7, H, 0);
    sh.position.set(Math.sin(a) * 30, H / 2, Math.cos(a) * 30);
    g.add(sh);
    shafts.push(sh);
  }
  const embers = motes(600, [BALLROOM.r * 1.6, H - 4, BALLROOM.r * 1.6], '#ff5a30', 0.18, 9);
  const emberMat = embers.points.material as THREE.PointsMaterial;
  emberMat.opacity = 0;
  g.add(embers.points);
  const tick = launch.userData.tick as (t: number) => void;
  return {
    group: g,
    switchAt,
    update(t) {
      embers.update(t);
      ball.rotation.y = t * 0.05;
      tick(t);
    },
    setLights(u) {
      red.color.setRGB(2 * u + 0.25, 0.25 * u + 0.05, 0.15 * u + 0.03);
      ballMat.emissiveIntensity = 0.9 * u;
      (glow.material as THREE.SpriteMaterial).opacity = 0.5 * u;
      light.intensity = 900 * u;
      dim.intensity = 40 * (1 - u * 0.5);
      for (const sh of shafts) (sh.material as THREE.MeshBasicMaterial).opacity = 0.06 * u;
      emberMat.opacity = 0.6 * u;
    },
  };
}

/**
 * The pirates' neon tube (asked 2026-12-21: "show me how there's the corridor inside the pirate
 * ships"; earlier: pirate bases are red and orange neon, "tubes … with neon circles"): a round dark
 * metal tube with a flat deck, red and orange neon circles every few metres, a lit line down each
 * side of the deck, and a black skull plate over the far mouth. Always lit, dimly red.
 */
/** Gap between the glowing chevrons on a walkway belt, in metres. */
export const CHEVRON_GAP = 2.5;

/**
 * The two moving belts down the tube (WALKWAY in lib/art/mothership.ts): dark rubber strips with
 * thin neon edges and amber chevrons that slide along at the belt's speed, pointing the way it
 * carries you (x < 0 in toward the ball room, x > 0 back out).
 */
export function walkwayBelts(z0: number, z1: number) {
  const g = new THREE.Group();
  const { inner, outer, speed } = WALKWAY;
  const width = outer - inner;
  const len = z1 - z0;
  const rubber = new THREE.MeshStandardMaterial({
    color: 0x0d0c0b,
    metalness: 0.2,
    roughness: 0.8,
  });
  const edge = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#ff5a2a').multiplyScalar(1.4),
    toneMapped: false,
  });
  const amber = new THREE.MeshBasicMaterial({
    color: new THREE.Color(AMBER.body).multiplyScalar(1.2),
    toneMapped: false,
    transparent: true,
    opacity: 0.85,
  });
  const arrow = new THREE.Shape();
  arrow.moveTo(-0.9, -0.35);
  arrow.lineTo(0, 0.35);
  arrow.lineTo(0.9, -0.35);
  arrow.lineTo(0.9, -0.05);
  arrow.lineTo(0, 0.65);
  arrow.lineTo(-0.9, -0.05);
  arrow.closePath();
  const arrowGeo = new THREE.ShapeGeometry(arrow);
  const chevrons: { mesh: THREE.Mesh; dir: number; base: number }[] = [];
  for (const dir of [1, -1]) {
    const cx = -dir * (inner + width / 2);
    const belt = new THREE.Mesh(new THREE.PlaneGeometry(width, len), rubber);
    belt.rotation.x = -Math.PI / 2;
    belt.position.set(cx, 0.04, (z0 + z1) / 2);
    belt.userData.belt = dir;
    g.add(belt);
    for (const sx of [-1, 1]) {
      const line = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, len), edge);
      line.position.set(cx + (sx * width) / 2, 0.06, (z0 + z1) / 2);
      g.add(line);
    }
    for (let z = z0 + 1; z < z1 - 1; z += CHEVRON_GAP) {
      const m = new THREE.Mesh(arrowGeo, amber);
      // Flat on the belt, its point down the way the belt runs (+z in, -z out).
      m.rotation.set(-Math.PI / 2, 0, dir > 0 ? Math.PI : 0);
      m.position.set(cx, 0.05, z);
      m.userData.chevron = dir;
      g.add(m);
      chevrons.push({ mesh: m, dir, base: z - z0 });
    }
  }
  const span = Math.floor((len - 2) / CHEVRON_GAP) * CHEVRON_GAP;
  return {
    group: g,
    update(t: number) {
      for (const c of chevrons) {
        const u = (((c.base + c.dir * speed * t) % span) + span) % span;
        c.mesh.position.z = z0 + 1 + u;
      }
    },
  };
}

export function pirateTube(): RoomView {
  const g = new THREE.Group();
  const { half, z0, z1, r } = TUBE;
  const len = z1 - z0 + 4;
  const mid = (z0 + z1) / 2 + 2;
  const shell = new THREE.Mesh(
    new THREE.CylinderGeometry(r, r, len, 32, 1, true),
    new THREE.MeshStandardMaterial({
      color: 0x2a2826,
      metalness: 0.7,
      roughness: 0.5,
      side: THREE.BackSide,
    }),
  );
  shell.rotation.x = Math.PI / 2;
  shell.position.set(0, r - 1.2, mid);
  g.add(shell);
  const deck = new THREE.Mesh(
    new THREE.PlaneGeometry(half * 2 + 1, len),
    new THREE.MeshStandardMaterial({ color: 0x1a1816, metalness: 0.6, roughness: 0.35 }),
  );
  deck.rotation.x = -Math.PI / 2;
  deck.position.set(0, 0.02, mid);
  g.add(deck);
  const neon = (c: string) =>
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(c).multiplyScalar(1.8),
      toneMapped: false,
    });
  const redN = neon('#ff3a20');
  const orangeN = neon('#ff8a3a');
  let n = 0;
  for (let z = z0 + 3; z < z1; z += 5) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(r - 0.25, 0.09, 6, 64),
      n % 3 === 2 ? orangeN : redN,
    );
    ring.position.set(0, r - 1.2, z);
    ring.userData.tubeRing = n;
    g.add(ring);
    n++;
  }
  for (const sx of [-1, 1]) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, len), redN);
    line.position.set(sx * half, 0.06, mid);
    g.add(line);
  }
  for (const z of [z0 + 12, (z0 + z1) / 2, z1 - 10]) {
    const l = new THREE.PointLight('#ff4a2a', 60, 26, 1.6);
    l.position.set(0, r, z);
    g.add(l);
  }
  const rings = g.children.filter((c) => c.userData.tubeRing !== undefined);
  const belts = walkwayBelts(z0, z1);
  g.add(belts.group);
  return {
    group: g,
    update(t) {
      // A slow pulse runs down the rings toward the ball room.
      for (const c of rings)
        c.scale.setScalar(1 + 0.02 * Math.sin(t * 3 - c.userData.tubeRing * 0.7));
      belts.update(t);
    },
  };
}
