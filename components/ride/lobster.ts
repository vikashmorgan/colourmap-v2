/**
 * The space lobster (docs/specs/drive-tantrum.md): the crabs' big red cousin, and Emperor Tantrum's mount. The crabs' speckled
 * shell, amber seams, chrome jets and eyes on stalks; two huge claws, a plated tail with a fan,
 * and a golden throne of a saddle. +z is the way it faces, y 0 the ground.
 */
import * as THREE from 'three';
import { claw, shellTexture } from '@/components/drive/crab';
import { cone, disposeAll, segment, sphere, tube } from '@/components/drive/delta-rig';
import { glowSprite } from '@/components/drive/vehicles';
import { weld } from '@/components/mothership/space-crab';
import { AMBER } from '@/components/space/amber';

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Joins what is in a group into one mesh for each material; the group itself still moves. */
export function fuse(g: THREE.Object3D) {
  const all = new THREE.Group();
  all.add(...g.children);
  const geos: THREE.BufferGeometry[] = [];
  all.traverse((o) => {
    if (o instanceof THREE.Mesh) geos.push(o.geometry);
  });
  // Skins made here have no uv; they can be joined only if none has.
  if (geos.some((x) => !x.attributes.uv)) for (const x of geos) x.deleteAttribute('uv');
  g.add(...weld(all).children);
}

/** How it holds itself, each 0 to 1. */
export interface LobsterPose {
  /** Strides taken, and how fast it goes. */
  step: number;
  pace: number;
  /** Its claws thrown up, or lying in the sand, out of breath. */
  rear: number;
  slump: number;
}

export function buildLobster(env: THREE.Texture | null) {
  const map = shellTexture('#ee3a20');
  if (map) map.anisotropy = 4;
  const shell = new THREE.MeshStandardMaterial({
    color: map ? '#ffffff' : '#c42a1c',
    map,
    roughness: 0.3,
    metalness: 0.15,
    envMap: env,
    envMapIntensity: 1.1,
  });
  const joint = new THREE.MeshStandardMaterial({ color: '#d98a58', roughness: 0.6, envMap: env });
  const tip = new THREE.MeshStandardMaterial({ color: '#4a130c', roughness: 0.3, envMap: env });
  const gold = new THREE.MeshStandardMaterial({
    color: '#e8a93c',
    metalness: 0.95,
    roughness: 0.24,
    envMap: env,
  });
  const chrome = new THREE.MeshStandardMaterial({
    color: '#a8a29a',
    metalness: 0.9,
    roughness: 0.28,
    envMap: env,
  });
  const plush = new THREE.MeshStandardMaterial({ color: '#7a1020', roughness: 0.8 });
  const seam = new THREE.MeshBasicMaterial({
    color: new THREE.Color(AMBER.edge).multiplyScalar(1.6),
    toneMapped: false,
  });
  const group = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 1.75;
  group.add(body);
  /** What never moves on it: one mesh a material. */
  const still = new THREE.Group();
  body.add(still);

  // The front: one long shell, a spike over the face, a glowing seam down each side.
  const front = sphere(1, shell, 32);
  front.scale.set(1.02, 0.86, 1.75);
  front.position.z = 0.55;
  const belly = sphere(1, joint, 18);
  belly.scale.set(0.86, 0.6, 1.6);
  belly.position.set(0, -0.32, 0.5);
  const horn = cone(0.2, 1.05, shell, 14);
  horn.position.set(0, 0.36, 2.42);
  horn.rotation.x = Math.PI / 2 - 0.22;
  still.add(front, belly, horn);
  for (const s of [1, -1]) {
    for (let i = 0; i < 6; i++) {
      const k = cone(0.09, 0.34, shell, 8);
      const z = 1.75 - i * 0.44;
      const w = Math.sqrt(Math.max(0, 1 - ((z - 0.55) / 1.75) ** 2));
      k.position.set(s * 0.93 * w, 0.42 * w + 0.1, z);
      k.rotation.set(0.5, 0, -s * 1.0);
      still.add(k);
    }
    const line: THREE.Vector3[] = [];
    for (let i = 0; i <= 10; i++) {
      const z = 2.1 - i * 0.31;
      const w = Math.sqrt(Math.max(0, 1 - ((z - 0.55) / 1.75) ** 2));
      line.push(v(s * 1.025 * w, -0.02, z));
    }
    still.add(tube(line, 0.035, 0.035, seam, 8));
  }

  // The tail: plates one under the other, curling up behind, a fan at the end.
  const tail: THREE.Group[] = [];
  let hold: THREE.Object3D = body;
  for (let i = 0; i < 7; i++) {
    const g = new THREE.Group();
    g.position.set(0, i ? 0 : 0.02, i ? -0.5 + i * 0.012 : -0.85);
    const r = 0.88 - i * 0.075;
    const plate = sphere(1, shell, 20);
    plate.scale.set(r, r * 0.78, 0.5);
    plate.position.z = -0.12;
    const edge = new THREE.Mesh(new THREE.TorusGeometry(1, 0.03, 5, 20, Math.PI), seam);
    edge.scale.set(r * 0.93, r * 0.725, 1);
    edge.position.z = -0.31;
    g.add(plate, edge);
    for (const s of [1, -1]) {
      const f = cone(0.13, 0.5, shell, 8);
      f.position.set(s * r * 0.92, -0.3 * r, -0.18);
      f.rotation.set(-0.4, 0, s * 2.6);
      g.add(f);
    }
    fuse(g);
    hold.add(g);
    hold = g;
    tail.push(g);
  }
  const fan = new THREE.Group();
  for (const a of [-1.05, -0.52, 0, 0.52, 1.05]) {
    const pivot = new THREE.Group();
    pivot.position.z = -0.35;
    pivot.rotation.y = a;
    const blade = sphere(1, shell, 14);
    blade.scale.set(0.33, 0.085, 0.72);
    blade.position.z = -0.68;
    const hem = new THREE.Mesh(new THREE.TorusGeometry(1, 0.045, 5, 14, Math.PI), seam);
    hem.rotation.x = -Math.PI / 2;
    hem.scale.set(0.33, 0.7, 1);
    hem.position.z = -0.7;
    pivot.add(blade, hem);
    fan.add(pivot);
  }
  fuse(fan);
  hold.add(fan);

  // The eyes: big, high up on long stalks, like the crabs'.
  const eyes: THREE.Group[] = [];
  for (const s of [1, -1]) {
    const e = new THREE.Group();
    e.position.set(s * 0.36, 0.42, 1.78);
    const stalk = segment(0.1, 0.075, 0.98, joint, 14);
    stalk.rotation.x = Math.PI;
    e.add(stalk);
    const at = new THREE.Group();
    at.position.y = 1.1;
    at.add(
      sphere(
        0.3,
        new THREE.MeshStandardMaterial({
          color: '#ffc24a',
          roughness: 0.15,
          emissive: '#c05a08',
          emissiveIntensity: 0.7,
          envMap: env,
        }),
        20,
      ),
    );
    const pupil = sphere(
      0.17,
      new THREE.MeshStandardMaterial({ color: '#160806', roughness: 0.1, envMap: env }),
      14,
    );
    pupil.scale.set(0.7, 1, 0.5);
    pupil.position.set(-s * 0.04, 0, 0.225);
    const lid = new THREE.Mesh(
      new THREE.SphereGeometry(0.325, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.4),
      shell,
    );
    lid.rotation.set(0.2, 0, s * 0.42, 'ZXY');
    at.add(pupil, lid);
    e.add(at);
    fuse(e);
    e.rotation.set(0.14, 0, -s * 0.3);
    body.add(e);
    eyes.push(e);
  }
  // Two long whips of antennas, sweeping back over the rider; two short ones.
  const whips: THREE.Group[] = [];
  for (const s of [1, -1]) {
    const w = new THREE.Group();
    w.position.set(s * 0.24, 0.12, 2.12);
    w.add(
      tube(
        [
          v(0, 0, 0),
          v(s * 0.5, 0.5, 0.95),
          v(s * 1.5, 1.7, 0.9),
          v(s * 2.5, 2.8, -0.6),
          v(s * 2.9, 3.2, -2.6),
        ],
        0.075,
        0.012,
        shell,
        8,
      ),
    );
    w.add(
      tube([v(0, -0.05, 0), v(s * 0.12, 0.15, 0.7), v(s * 0.4, 0.05, 1.35)], 0.05, 0.012, joint, 8),
    );
    fuse(w);
    body.add(w);
    whips.push(w);
  }
  // Feelers round the mouth.
  for (const s of [1, -1])
    for (let i = 0; i < 3; i++)
      still.add(
        tube(
          [
            v(s * (0.1 + i * 0.13), -0.2, 1.95),
            v(s * (0.14 + i * 0.16), -0.45, 2.3),
            v(s * (0.05 + i * 0.12), -0.85, 2.2),
          ],
          0.075,
          0.03,
          joint,
          8,
        ),
      );

  // Eight legs.
  const legs: { hip: THREE.Group; side: number; i: number }[] = [];
  for (const s of [1, -1])
    for (let i = 0; i < 4; i++) {
      const hip = new THREE.Group();
      hip.position.set(s * 0.72, -0.35, 1.25 - i * 0.5);
      hip.rotation.y = -s * (0.5 - i * 0.33);
      hip.userData.yaw = hip.rotation.y;
      hip.add(
        tube([v(0, 0, 0), v(s * 0.55, 0.42, 0), v(s * 1.1, 0.5, 0)], 0.17, 0.13, shell, 10),
        tube(
          [v(s * 1.1, 0.5, 0), v(s * 1.5, 0.05, 0), v(s * 1.68, -0.95, 0)],
          0.13,
          0.07,
          shell,
          10,
        ),
      );
      const knee = sphere(0.17, joint, 16);
      knee.position.set(s * 1.1, 0.5, 0);
      const foot = cone(0.075, 0.5, tip, 10);
      foot.rotation.x = Math.PI;
      foot.position.set(s * 1.69, -1.16, 0);
      hip.add(knee, foot);
      fuse(hip);
      body.add(hip);
      legs.push({ hip, side: s, i });
    }

  // The claws: a crusher and a cutter, held up and open.
  const arms: { arm: THREE.Group; hand: THREE.Group; jaw: THREE.Group; side: number }[] = [];
  for (const s of [1, -1]) {
    const arm = new THREE.Group();
    arm.position.set(s * 0.72, -0.12, 1.7);
    arm.add(
      tube([v(0, 0, 0), v(s * 0.95, 0.02, 0.25), v(s * 1.4, 0.1, 0.85)], 0.26, 0.2, shell, 12),
    );
    const elbow = sphere(0.27, joint, 20);
    elbow.position.set(s * 1.4, 0.1, 0.85);
    arm.add(elbow);
    const big = s < 0;
    const c = claw(big ? 1.72 : 1.42, big ? 1.12 : 0.88, shell, tip);
    fuse(arm);
    const hand = new THREE.Group();
    c.g.remove(c.dactyl);
    fuse(c.dactyl);
    hand.add(c.g);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.075, 10, 32), gold);
    band.rotation.x = Math.PI / 2;
    band.position.y = -0.1;
    hand.add(band);
    fuse(hand);
    hand.add(c.dactyl);
    hand.position.set(s * 1.4, 0.1, 0.85);
    hand.rotation.set(-Math.PI / 2 - 0.2, 0, s * 0.12, 'ZXY');
    arm.add(hand);
    body.add(arm);
    arms.push({ arm, hand, jaw: c.dactyl, side: s });
  }

  // The saddle: a small golden throne, plush red, and jets under it.
  const throne = new THREE.Group();
  throne.position.set(0, 0.8, 0.05);
  const seat = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.42, 5, 16), plush);
  seat.rotation.x = Math.PI / 2;
  seat.scale.set(1, 1, 0.42);
  seat.position.y = 0.06;
  const rail = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.055, 8, 28), gold);
  rail.rotation.x = Math.PI / 2;
  rail.scale.set(0.95, 1.35, 1);
  rail.position.y = 0.0;
  const back = sphere(0.5, plush, 18);
  back.scale.set(0.92, 1.15, 0.2);
  back.position.set(0, 0.62, -0.62);
  const frame = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.06, 8, 28), gold);
  frame.scale.set(0.94, 1.17, 1);
  frame.position.copy(back.position);
  throne.add(seat, rail, back, frame);
  for (let i = -2; i <= 2; i++) {
    const k = cone(0.075, i ? 0.24 : 0.36, gold, 10);
    const a = i * 0.34;
    k.position.set(Math.sin(a) * 0.53, 0.62 + Math.cos(a) * 0.7, -0.62);
    k.rotation.z = -a;
    throne.add(k);
  }
  still.add(throne);
  const fires: THREE.Sprite[] = [];
  for (const s of [1, -1]) {
    const tank = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.75, 4, 14), chrome);
    tank.rotation.x = Math.PI / 2;
    tank.position.set(s * 0.72, 0.66, -0.55);
    const noz = cone(0.2, 0.26, tip, 18);
    noz.rotation.x = Math.PI / 2;
    noz.position.set(s * 0.72, 0.66, -1.14);
    const f = glowSprite('#ff9a40', 1.5, 0.5);
    f.position.set(s * 0.72, 0.66, -1.38);
    still.add(tank, noz);
    body.add(f);
    fires.push(f);
  }
  // Reins to the horn.
  for (const s of [1, -1])
    still.add(
      tube(
        [v(s * 0.13, 0.5, 2.3), v(s * 0.3, 0.98, 1.5), v(s * 0.24, 1.32, 0.86)],
        0.024,
        0.024,
        gold,
        8,
      ),
    );

  fuse(still);
  group.traverse((o) => {
    if (o instanceof THREE.Mesh) o.castShadow = true;
  });

  /** Where his hips are when he sits on it. */
  const saddle = new THREE.Group();
  saddle.position.set(0, 1.02, 0.05);
  body.add(saddle);

  return {
    group,
    saddle,
    update(t: number, { step, pace, rear, slump }: LobsterPose) {
      for (const { hip, side, i } of legs) {
        const ph = step + i * Math.PI * 0.5 + (side > 0 ? 0 : Math.PI);
        hip.rotation.y = hip.userData.yaw + Math.cos(ph) * 0.26 * pace;
        hip.rotation.z = side * (Math.max(0, Math.sin(ph)) * 0.32 * pace + 0.3 * slump);
      }
      // Out of breath it lies low and heaves.
      const breath = Math.sin(t * (2 + 5 * slump)) * (0.03 + 0.07 * slump);
      body.position.y = 1.75 + Math.abs(Math.sin(step)) * 0.08 * pace + breath - 0.45 * slump;
      body.rotation.x = -rear * 0.28 + slump * 0.1;
      body.rotation.z = Math.sin(step * 0.5) * 0.04 * pace;
      for (const { arm, hand, jaw, side } of arms) {
        arm.rotation.x = -0.05 - rear * 0.55 + slump * 0.32 + Math.sin(t * 2.4 + side) * 0.06;
        arm.rotation.y = side * (0.1 + rear * 0.3 + slump * 0.35);
        hand.rotation.x = -Math.PI / 2 - 0.2 - rear * 0.6 + slump * 0.35;
        jaw.rotation.x = -(0.3 + 0.14 * Math.sin(t * 4 + side * 2) + rear * 0.35);
      }
      tail.forEach((g, i) => {
        g.rotation.x = (i < 2 ? 0.06 : 0.2 - 0.17 * slump) + Math.sin(t * 3 - i * 0.6) * 0.03;
        g.rotation.y = Math.sin(t * 2.6 - i * 0.5) * 0.05 * (0.4 + pace);
      });
      whips.forEach((w, i) => {
        w.rotation.set(Math.sin(t * 2.2 + i) * 0.08, Math.sin(t * 1.7 + i * 2) * 0.08, 0);
      });
      eyes.forEach((e, i) => {
        e.rotation.x = 0.14 + slump * 0.6 + Math.sin(t * 3.1 + i) * 0.05;
      });
      for (const f of fires) f.material.opacity = 0.25 + 0.5 * pace;
    },
    dispose: () => disposeAll(group),
  };
}
export type LobsterView = ReturnType<typeof buildLobster>;
