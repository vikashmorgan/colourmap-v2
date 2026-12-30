/**
 * The space crabs (docs/specs/drive-mothership.md, "Space crabs"): Delta Clash's crabs grown up in
 * space. They keep Krabir's speckled red shell, claws and eyes on stalks, and gain a glass bubble
 * over the eyes, a chrome jet pack, and hot amber light in the seams of the shell.
 *
 * - The Scuttler: a real crab, low and wide on eight jointed legs, one claw bigger than the other.
 *   Two in three have bigger eyes, held up on long antennas (`EYES`).
 * - The Brute: Krabir's own upright kind, twice your height, with the same bubble and jets.
 *
 * +z is the way they face.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { buildCrab, claw, shellTexture } from '@/components/drive/crab';
import { cone, disposeAll, REST_POSE, segment, sphere, tube } from '@/components/drive/delta-rig';
import { glowSprite } from '@/components/drive/vehicles';
import { buildGoldenCrab, GOLDEN_SIZE } from '@/components/mothership/golden-crab';
import { AMBER } from '@/components/space/amber';
import { type BrutePose, blowOf, brutePose } from '@/lib/art/crab-moves';
import { type Crab, type CrabKind, POP_TIME, SNAP_AT, SNAP_TIME } from '@/lib/art/space-crabs';

/** Crab colours: cooked orange-red, warm orange, red. */
export const SHELLS = ['#e0592a', '#ee8436', '#c43c2c'];
/**
 * How a Scuttler sees, by look: small eyes in one bubble, or bigger ones up on long antennas, each
 * in a bubble of its own (asked 2026-12-25: "give some of them even bigger eyes, a little bit
 * higher as well, so it's to have space … longer antennas"). `r` is the eyeball, `long` the antenna.
 */
export const EYES: ({ r: number; long: number } | null)[] = [
  null,
  { r: 0.2, long: 0.72 },
  { r: 0.28, long: 0.98 },
];
export const BRUTE_SHELL = '#d24a28';
/** Krabir's build is 2.4 tall; a brute stands well over you. */
const BRUTE_SCALE = 1.75;

export interface SpaceCrabView {
  group: THREE.Group;
  kind: CrabKind;
  update(t: number, c: Crab): void;
  dispose(): void;
}

function mats(env: THREE.Texture | null, colour: string) {
  const map = shellTexture(colour);
  return {
    shell: new THREE.MeshStandardMaterial({
      color: map ? '#ffffff' : colour,
      map,
      roughness: 0.36,
      metalness: 0.15,
      envMap: env,
      envMapIntensity: 1.1,
      emissive: '#ff7a24',
      emissiveIntensity: 0,
    }),
    joint: new THREE.MeshStandardMaterial({ color: '#d08a5a', roughness: 0.6 }),
    tip: new THREE.MeshStandardMaterial({ color: '#1c120e', roughness: 0.3, envMap: env }),
    chrome: new THREE.MeshStandardMaterial({
      color: '#a8a29a',
      metalness: 0.9,
      roughness: 0.28,
      envMap: env,
    }),
    seam: new THREE.MeshBasicMaterial({
      color: new THREE.Color(AMBER.edge).multiplyScalar(1.6),
      toneMapped: false,
    }),
    glass: new THREE.MeshPhysicalMaterial({
      color: '#ffe2bc',
      roughness: 0.04,
      clearcoat: 1,
      transparent: true,
      opacity: 0.16,
      envMap: env,
      envMapIntensity: 2.6,
      depthWrite: false,
    }),
  };
}
type Mats = ReturnType<typeof mats>;

/** Joins every mesh under a group into one per material, so a crab is few draws on a phone. */
export function weld(g: THREE.Object3D): THREE.Group {
  g.updateMatrixWorld(true);
  const inv = g.matrixWorld.clone().invert();
  const by = new Map<THREE.Material, THREE.BufferGeometry[]>();
  g.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const geo = (o.geometry as THREE.BufferGeometry).clone();
    geo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    by.set(o.material, [...(by.get(o.material) ?? []), geo]);
    o.geometry.dispose();
  });
  const out = new THREE.Group();
  for (const [m, list] of by) {
    out.add(new THREE.Mesh(mergeGeometries(list), m));
    for (const geo of list) geo.dispose();
  }
  return out;
}

/** The glass bubble with its chrome collar, and the eyes on stalks inside. */
function helmet(m: Mats, r: number, eyes: boolean): THREE.Group {
  const g = new THREE.Group();
  const collar = new THREE.Mesh(new THREE.TorusGeometry(r * 0.82, r * 0.1, 8, 28), m.chrome);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = -r * 0.55;
  const solid = new THREE.Group();
  solid.add(collar);
  if (eyes) {
    for (const sx of [1, -1]) {
      const stalk = segment(r * 0.09, r * 0.07, r * 0.75, m.joint, 8);
      stalk.rotation.set(Math.PI, 0, 0);
      stalk.position.set(sx * r * 0.32, -r * 0.55, r * 0.1);
      const eye = sphere(r * 0.23, m.seam, 14);
      eye.position.set(sx * r * 0.32, r * 0.25, r * 0.12);
      const pupil = sphere(r * 0.12, m.tip, 10);
      pupil.position.set(sx * r * 0.3, r * 0.25, r * 0.28);
      solid.add(stalk, eye, pupil);
    }
  }
  g.add(weld(solid));
  const dome = sphere(r, m.glass, 24);
  dome.renderOrder = 2;
  g.add(dome);
  return g;
}

/** One big eye on its antenna, rooted at the shell: it leans out, so the two have space. Its root
 * is its own skin, not chrome: one draw fewer an eye. Nothing sits under the eye (asked 2026-12-26). */
function antenna(m: Mats, side: number, r: number, long: number): THREE.Group {
  const g = new THREE.Group();
  const solid = new THREE.Group();
  const out = side * long * 0.38;
  const at = new THREE.Vector3(out, long, 0.06);
  solid.add(
    tube(
      [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(out * 0.25, long * 0.45, -0.05),
        new THREE.Vector3(out, long - r * 0.8, 0.04),
      ],
      0.06,
      0.045,
      m.joint,
      8,
    ),
  );
  const root = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.035, 8, 18), m.joint);
  root.rotation.x = Math.PI / 2;
  root.position.y = 0.03;
  const eye = sphere(r, m.seam, 20);
  eye.position.copy(at);
  // It looks ahead and a touch inward, at you.
  const pupil = sphere(r * 0.62, m.tip, 16);
  pupil.position.set(at.x - side * r * 0.12, at.y, at.z + r * 0.5);
  solid.add(root, eye, pupil);
  const bubble = sphere(r * 1.28, m.glass, 20);
  bubble.position.copy(at);
  bubble.renderOrder = 2;
  g.add(weld(solid), bubble);
  return g;
}

/** Twin chrome tanks with a nozzle under each; the jet burns while the crab drops in. */
function jets(m: Mats, k: number) {
  const g = new THREE.Group();
  const solid = new THREE.Group();
  const fires: THREE.Sprite[] = [];
  for (const sx of [1, -1]) {
    const tank = new THREE.Mesh(new THREE.CapsuleGeometry(0.15 * k, 0.42 * k, 4, 12), m.chrome);
    tank.position.x = sx * 0.21 * k;
    const nozzle = cone(0.15 * k, 0.2 * k, m.tip, 12);
    nozzle.position.set(sx * 0.21 * k, -0.42 * k, 0);
    solid.add(tank, nozzle);
    const f = glowSprite('#ff9a40', 1.6 * k, 0);
    f.position.set(sx * 0.21 * k, -0.7 * k, 0);
    fires.push(f);
  }
  g.add(weld(solid), ...fires);
  return { g, fires };
}

/** How far through a snap the claws are: 0 at rest, up to 1 as they rear, back to 0 once shut. */
export function snapPose(c: Pick<Crab, 'state' | 'since'>): number {
  if (c.state !== 'snap') return 0;
  const u = c.since / SNAP_TIME;
  return u < SNAP_AT ? Math.sin((u / SNAP_AT) * (Math.PI / 2)) : Math.max(0, 1 - (u - SNAP_AT) * 8);
}

/** The shell's flare: a quick flash when hit, and white-hot as it is about to burst. */
export const flareOf = (c: Pick<Crab, 'state' | 'since' | 'hurt'>) =>
  c.state === 'pop' ? 1 + 3 * Math.min(1, c.since / POP_TIME) : c.hurt * 0.45;

const swell = (c: Crab) => (c.state === 'pop' ? 1 + 0.3 * Math.min(1, c.since / POP_TIME) : 1);

function scuttler(env: THREE.Texture | null, look: number): SpaceCrabView {
  const m = mats(env, SHELLS[look % SHELLS.length]);
  const group = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 0.95;
  group.add(body);

  // The shell: a wide dome over a flatter belly, a spiked front edge, three raised back plates.
  const solid = new THREE.Group();
  const top = sphere(0.8, m.shell, 36);
  top.scale.set(1.5, 0.62, 1.05);
  const belly = sphere(0.72, m.joint, 24);
  belly.scale.set(1.45, 0.42, 1);
  belly.position.y = -0.14;
  solid.add(top, belly);
  for (let i = 0; i < 11; i++) {
    const a = -Math.PI * 0.62 + (i / 10) * Math.PI * 1.24;
    if (Math.abs(a) < 0.3) continue;
    const spike = cone(0.085, 0.3, m.shell, 8);
    spike.position.set(Math.sin(a) * 1.2, 0, Math.cos(a) * 0.84);
    spike.rotation.set(Math.PI / 2, a, 0, 'YXZ');
    solid.add(spike);
  }
  for (const [x, z, r] of [
    [0, -0.42, 0.32],
    [0.55, -0.12, 0.27],
    [-0.55, -0.12, 0.27],
  ]) {
    const bump = sphere(r, m.shell, 18);
    bump.scale.y = 0.55;
    bump.position.set(x, 0.4 - Math.abs(x) * 0.12, z);
    solid.add(bump);
    // Hot amber light in the seam round each plate.
    const seam = new THREE.Mesh(new THREE.TorusGeometry(r * 1.02, 0.022, 6, 28), m.seam);
    seam.rotation.set(Math.PI / 2, x * 0.55, 0);
    seam.position.set(x, x === 0 ? 0.45 : 0.4, z);
    solid.add(seam);
  }
  // And one long seam all round the shell's edge, so it reads in the dark of the hall.
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.03, 6, 56), m.seam);
  rim.rotation.x = Math.PI / 2;
  rim.scale.set(1.2, 0.845, 1);
  rim.position.y = -0.03;
  solid.add(rim);
  body.add(weld(solid));

  const eyes = EYES[look % EYES.length];
  const antennas: THREE.Group[] = [];
  if (eyes) {
    for (const side of [1, -1]) {
      const a = antenna(m, side, eyes.r, eyes.long);
      a.position.set(side * 0.2, 0.42, 0.4);
      body.add(a);
      antennas.push(a);
    }
  } else {
    const dome = helmet(m, 0.42, true);
    dome.position.set(0, 0.62, 0.42);
    body.add(dome);
  }
  const pack = jets(m, 0.9);
  pack.g.position.set(0, 0.42, -0.86);
  pack.g.rotation.x = 0.5;
  body.add(pack.g);

  // Eight legs: up and out to a high knee, then down to a dark point.
  const legs: { hip: THREE.Group; side: number; i: number }[] = [];
  for (const side of [1, -1])
    for (let i = 0; i < 4; i++) {
      const hip = new THREE.Group();
      hip.position.set(side * (0.85 - Math.abs(i - 1.5) * 0.08), -0.08, 0.38 - i * 0.3);
      const leg = new THREE.Group();
      const reach = i === 3 ? 0.95 : 1.1;
      leg.add(
        tube(
          [
            new THREE.Vector3(0, 0, 0),
            new THREE.Vector3(side * 0.35 * reach, 0.26, 0),
            new THREE.Vector3(side * 0.75 * reach, 0.32, 0),
          ],
          0.13,
          0.1,
          m.shell,
          8,
        ),
        tube(
          [
            new THREE.Vector3(side * 0.75 * reach, 0.32, 0),
            new THREE.Vector3(side * 1.05 * reach, 0, 0),
            new THREE.Vector3(side * 1.18 * reach, -0.58, 0),
          ],
          0.1,
          0.05,
          m.shell,
          8,
        ),
      );
      const knee = sphere(0.12, m.joint, 10);
      knee.position.set(side * 0.75 * reach, 0.32, 0);
      const foot = cone(0.055, 0.34, m.tip, 8);
      foot.rotation.x = Math.PI;
      foot.position.set(side * 1.19 * reach, -0.71, 0);
      leg.add(knee, foot);
      hip.add(weld(leg));
      hip.rotation.y = -side * (0.45 - i * 0.32);
      hip.userData.yaw = hip.rotation.y;
      body.add(hip);
      legs.push({ hip, side, i });
    }

  // The arms, held out in front: the crusher on the right, a slim pincer on the left.
  const arms: { arm: THREE.Group; jaw: THREE.Group; side: number }[] = [];
  for (const side of [1, -1]) {
    const arm = new THREE.Group();
    arm.position.set(side * 0.82, 0, 0.5);
    const fore = new THREE.Group();
    fore.add(
      tube(
        [
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(side * 0.42, 0.12, 0.25),
          new THREE.Vector3(side * 0.36, 0.1, 0.72),
        ],
        0.15,
        0.12,
        m.shell,
        8,
      ),
    );
    const elbow = sphere(0.16, m.joint, 12);
    elbow.position.set(side * 0.44, 0.12, 0.3);
    fore.add(elbow);
    arm.add(weld(fore));
    const big = side < 0;
    const cl = claw(big ? 0.92 : 0.66, big ? 1.1 : 0.8, m.shell, m.tip);
    const jaw = cl.dactyl;
    const hand = new THREE.Group();
    // Weld the still part and the moving finger apart, so the claw can open.
    cl.g.remove(jaw);
    const at = jaw.position.clone();
    jaw.position.set(0, 0, 0);
    const finger = weld(jaw);
    const hinge = new THREE.Group();
    hinge.position.copy(at);
    hinge.add(finger);
    hand.add(weld(cl.g), hinge);
    hand.position.set(side * 0.36, 0.1, 0.72);
    hand.rotation.set(-Math.PI / 2, 0, side * 0.35, 'ZXY');
    arm.add(hand);
    body.add(arm);
    arms.push({ arm, jaw: hinge, side });
  }

  return {
    group,
    kind: 'scuttler',
    update(t, c) {
      const pace = c.state === 'run' || c.state === 'back' ? 1 : 0.15;
      const step = t * 17 + c.id * 2.1;
      const falling = c.state === 'drop';
      for (const { hip, side, i } of legs) {
        const ph = step + i * Math.PI * 0.55 + (side > 0 ? 0 : Math.PI);
        hip.rotation.y = hip.userData.yaw + Math.cos(ph) * 0.24 * pace;
        // Tucked up while it falls, then stepping.
        hip.rotation.z = side * (falling ? 0.55 : Math.max(0, Math.sin(ph)) * 0.3 * pace);
      }
      const rear = snapPose(c);
      body.position.y = 0.95 + Math.abs(Math.sin(step)) * 0.06 * pace;
      // It lands with a squash and rears before a snap.
      const land = c.state === 'run' && c.since < 0.3 ? Math.sin((c.since / 0.3) * Math.PI) : 0;
      body.position.y -= land * 0.35;
      body.rotation.x = -rear * 0.4;
      body.rotation.z = Math.sin(step * 0.5) * 0.05 * pace;
      // Long antennas sway with its steps, and whip back as it rears.
      antennas.forEach((a, i) => {
        a.rotation.x = Math.sin(step * 0.5 + i) * (0.03 + 0.07 * pace) - rear * 0.25;
        a.rotation.z = Math.sin(t * 1.7 + i * 2 + c.id) * 0.05;
      });
      for (const { arm, jaw, side } of arms) {
        arm.rotation.x = -rear * 0.7 + Math.sin(t * 3 + side + c.id) * 0.06;
        jaw.rotation.x = -(0.15 + 0.12 * Math.sin(t * 5 + side * 2 + c.id) + rear * 0.6);
      }
      for (const f of pack.fires) f.material.opacity = falling ? 0.9 : 0.12;
      m.shell.emissiveIntensity = flareOf(c);
      group.scale.setScalar(swell(c));
    },
    dispose: () => disposeAll(group),
  };
}

/** Lays a pose over the walk of Krabir's rig: the legs keep their stride, the rest is the pose's. */
function setBrute(krab: ReturnType<typeof buildCrab>, p: BrutePose, walk: number) {
  const j = krab.joints;
  j.hips.position.y -= p.sink;
  j.hips.position.x = p.shift;
  j.hips.position.z = p.ahead;
  j.hips.rotation.set(0, p.twist * 0.35, p.tilt * 0.4);
  j.spine.rotation.set(p.lean, p.twist * 0.65, p.tilt);
  j.head.rotation.set(p.head, -p.twist * 0.5, -p.tilt * 0.8);
  j.shoulderL.rotation.set(p.armL[0], 0, p.armL[1]);
  j.shoulderR.rotation.set(p.armR[0], 0, -p.armR[1]);
  j.elbowL.rotation.set(p.armL[2], 0, 0);
  j.elbowR.rotation.set(p.armR[2], 0, 0);
  // The knees give as it sinks, and its feet stay under it as it leans out ahead.
  const [hip, knee] = [p.knees * 0.5 * (1 - walk * 0.6), p.knees * (1 - walk * 0.6)];
  const back = Math.atan2(p.ahead, 1) * 0.9;
  for (const [h, k, side] of [
    [j.hipL, j.kneeL, 1],
    [j.hipR, j.kneeR, -1],
  ] as const) {
    h.rotation.x += back - hip;
    h.rotation.z = side * 0.1 - p.tilt * 0.6 - p.shift * 0.6;
    k.rotation.x += knee;
  }
  krab.claws.crusher.rotation.x = -p.openR;
  krab.claws.pincer.rotation.x = -p.openL;
}

function brute(env: THREE.Texture | null): SpaceCrabView {
  const m = mats(env, BRUTE_SHELL);
  const krab = buildCrab(env, BRUTE_SHELL);
  const group = new THREE.Group();
  group.add(krab.group);
  krab.group.scale.setScalar(BRUTE_SCALE);
  const shells = new Set<THREE.MeshStandardMaterial>();
  krab.group.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const mat = o.material as THREE.MeshStandardMaterial;
    if (mat.map) shells.add(mat);
  });
  for (const s of shells) s.emissive.set('#ff7a24');
  // His long eyes stand inside a tall bubble; the jets ride on his back.
  const dome = helmet(m, 0.42, false);
  dome.scale.set(1.25, 1.3, 1.15);
  dome.position.y = 0.42;
  krab.joints.head.add(dome);
  const pack = jets(m, 1.1);
  pack.g.position.set(0, 0.5, -0.52);
  krab.joints.spine.add(pack.g);
  // A hot ring in the chest, like a reactor.
  const core = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.028, 8, 32), m.seam);
  core.position.set(0, 0.36, 0.46);
  krab.joints.spine.add(core);
  const glow = glowSprite(AMBER.body, 1, 0.5);
  glow.position.set(0, 0.36, 0.5);
  krab.joints.spine.add(glow);
  let blows = 0;
  let was: Crab['state'] = 'run';
  let walk = 0;
  return {
    group,
    kind: 'brute',
    update(t, c) {
      const pace = c.state === 'run' || c.state === 'back' ? 1 : 0;
      krab.update(t + c.id, pace, 0, { ...REST_POSE, rage: c.hp < 7 });
      // A new blow each time it rears.
      if (c.state === 'snap' && was !== 'snap') blows++;
      was = c.state;
      walk += (pace - walk) * 0.12;
      setBrute(krab, brutePose(t, c, walk, blowOf(c.id, blows)), walk);
      const falling = c.state === 'drop';
      for (const f of pack.fires) f.material.opacity = falling ? 0.9 : 0.12;
      for (const s of shells) s.emissiveIntensity = flareOf(c) * 0.8;
      group.scale.setScalar(swell(c));
    },
    dispose: () => disposeAll(group),
  };
}

/** The rare golden crab, bursting like the others. */
function golden(env: THREE.Texture | null): SpaceCrabView {
  const v = buildGoldenCrab(env);
  return {
    group: v.group,
    kind: 'golden',
    update(t, c) {
      v.update(t, c);
      v.flare(flareOf(c) * 0.7);
      v.group.scale.setScalar(GOLDEN_SIZE * swell(c));
    },
    dispose: v.dispose,
  };
}

/** Builds one space crab; `look` picks a Scuttler's shell colour and its eyes. */
export function buildSpaceCrab(
  kind: CrabKind,
  env: THREE.Texture | null = null,
  look = 0,
): SpaceCrabView {
  if (kind === 'golden') return golden(env);
  return kind === 'brute' ? brute(env) : scuttler(env, look);
}
