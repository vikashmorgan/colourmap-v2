/**
 * What the Rebels do with their hands (docs/specs/drive-towns.md, "People"). Asked 2026-12-27: "they
 * have actions, like they're smoking a cigar, or grabbing a drink, or like warming their hands by a
 * fire, or brewing a stew, or like working on a pipe". Each is a pose for the arms, the back and the
 * head, with the thing in their hand, over whatever the legs are doing.
 */

import * as THREE from 'three';
import type { Dressed } from '@/components/mothership/cowboy';
import { ARM, reach } from '@/components/mothership/lantern-suit';
import type { Deed } from '@/lib/art/faction-towns';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const { lerp: mix } = THREE.MathUtils;
const smooth = (x: number, a: number, b: number) => THREE.MathUtils.smoothstep(x, a, b);
/** From the wrist to the middle of the closed hand (m). */
const FIST = 0.12;
/** Elbows: down and out; hands: thumbs up, and ahead. */
const POLE = [V(0.7, -1, -0.35), V(-0.7, -1, -0.35)];
const THUMB = V(0, 1, 0.25);
/** A hand on the hip. */
const HIP = V(0.255, -0.015, 0.03);

export interface Doing {
  deed: Deed;
  /** Call it after the body's own update(). `t` in seconds; `late` keeps two
   * who do the same out of step. */
  update(t: number, late: number): void;
  dispose(): void;
}

const tin = (color: string, rough = 0.45) =>
  new THREE.MeshStandardMaterial({
    color,
    metalness: 0.75,
    roughness: rough,
    side: THREE.DoubleSide,
  });

/** A soft round puff, made once. */
let puff: THREE.DataTexture | null = null;
function puffs() {
  if (puff) return puff;
  const n = 48;
  const d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const r = Math.hypot(x - n / 2 + 0.5, y - n / 2 + 0.5) / (n / 2);
      d.set([255, 255, 255, 255 * (1 - smooth(r, 0.1, 1)) ** 1.5], (y * n + x) * 4);
    }
  puff = new THREE.DataTexture(d, n, n);
  puff.needsUpdate = true;
  return puff;
}

/** Things for the hand. Built along −y from the middle of the fist. */
function thing(deed: Deed): THREE.Object3D | null {
  const g = new THREE.Group();
  const add = (geo: THREE.BufferGeometry, m: THREE.Material) => {
    const o = new THREE.Mesh(geo, m);
    o.userData.part = `held ${deed}`;
    g.add(o);
  };
  if (deed === 'smoke') {
    add(
      new THREE.CylinderGeometry(0.0105, 0.0085, 0.12, 12).translate(0, 0.045, 0),
      new THREE.MeshStandardMaterial({ color: '#4a2a17', roughness: 0.9 }),
    );
    add(
      new THREE.CylinderGeometry(0.0108, 0.0108, 0.012, 12).translate(0, 0.108, 0),
      new THREE.MeshBasicMaterial({ color: '#ff6a22', toneMapped: false }),
    );
  } else if (deed === 'drink') {
    const line = [
      [0, 0],
      [0.036, 0],
      [0.04, 0.01],
      [0.042, 0.1],
      [0.038, 0.1],
      [0.036, 0.014],
      [0, 0.012],
    ];
    add(
      new THREE.LatheGeometry(
        line.map(([x, y]) => new THREE.Vector2(x, y - 0.05)),
        26,
      ),
      tin('#b58a5a'),
    );
    add(
      new THREE.TorusGeometry(0.026, 0.005, 8, 20, Math.PI * 1.1)
        .rotateZ(-Math.PI * 0.55)
        .translate(0.044, 0, 0),
      tin('#b58a5a'),
    );
  } else if (deed === 'stir') {
    add(
      new THREE.CylinderGeometry(0.009, 0.009, 0.56, 10).translate(0, -0.2, 0),
      tin('#6b4a30', 0.8),
    );
    add(
      new THREE.SphereGeometry(0.045, 18, 9, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).translate(
        0,
        -0.47,
        0,
      ),
      tin('#8d8074'),
    );
  } else if (deed === 'mend') {
    add(new THREE.BoxGeometry(0.024, 0.25, 0.011).translate(0, 0.08, 0), tin('#8d8074', 0.35));
    add(
      new THREE.TorusGeometry(0.026, 0.01, 8, 18, Math.PI * 1.5)
        .rotateZ(Math.PI * 0.75 + Math.PI / 2)
        .translate(0, 0.228, 0),
      tin('#8d8074', 0.35),
    );
  } else return null;
  return g;
}

const PUFFS = 7;

/** Gives somebody something to do. Under a poncho the free arm hangs: an elbow would come through. */
export function doing(b: Dressed, deed: Deed, cloaked = false): Doing {
  const held = thing(deed);
  if (held) b.chest.add(held);
  const smoke: THREE.Sprite[] = [];
  if (deed === 'smoke')
    for (let i = 0; i < PUFFS; i++) {
      const s = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: puffs(),
          color: '#d9c0a4',
          transparent: true,
          opacity: 0,
          depthWrite: false,
        }),
      );
      b.root.add(s);
      smoke.push(s);
    }
  /** Puts a fist somewhere in the chest's space, bent at the elbow. */
  const hand = (i: 0 | 1, fist: THREE.Vector3, front = THUMB, pole = POLE[i]) => {
    const arm = b.arms[i];
    // The hand goes on along the forearm, so the wrist settles behind it.
    const back = arm.group.position.clone().sub(fist).normalize();
    for (let k = 0; k < 4; k++) {
      reach(arm, ARM, fist.clone().addScaledVector(back, FIST), pole, front);
      back.set(0, 1, 0).applyQuaternion(arm.low.quaternion).applyQuaternion(arm.group.quaternion);
    }
    arm.tip.rotation.set(0, 0, 0);
  };
  const way = new THREE.Vector3();
  const hold = (at: THREE.Vector3, up: THREE.Vector3, turn = 0) => {
    held?.position.copy(at);
    held?.quaternion.setFromUnitVectors(way.set(0, 1, 0), up.normalize());
    if (turn) held?.rotateY(turn);
  };
  const rest = (i: 0 | 1) => {
    if (!cloaked)
      hand(i, V(i ? -HIP.x : HIP.x, HIP.y, HIP.z), V(0, 0.4, 1), V(i ? -1 : 1, 0.1, -0.6));
  };

  return {
    deed,
    update(time, late) {
      const t = time + late;
      const breath = Math.sin(t * 1.4) * 0.008;
      if (deed === 'smoke') {
        const long = 9;
        const s = (((t % long) + long) % long) / long;
        const up = smooth(s, 0.02, 0.16) - smooth(s, 0.36, 0.5);
        const at = V(-0.15, 0.17 + breath, 0.47).lerp(V(-0.045, 0.665, 0.21), up);
        at.x -= 0.1 * Math.sin(up * Math.PI);
        hand(1, at);
        // It points up from between the fingers, and lies flat at the mouth.
        hold(at.clone().add(V(0.02, 0.03, 0.02)), V(-0.35, 1, 0.55).lerp(V(-0.25, 0.12, 1), up));
        b.chest.rotation.x -= 0.05;
        b.head.rotation.x += -0.16 * smooth(s, 0.42, 0.52) * (1 - smooth(s, 0.66, 0.8)) + 0.05 * up;
        smoke.forEach((o, i) => {
          // Breathed out after each draw, slowly up and away.
          const age = (s - 0.44 - i * 0.022 + 1) % 1;
          const k = age / 0.42;
          o.visible = k < 1;
          if (!o.visible) return;
          o.position.set(
            0.05 * Math.sin(i * 2.4) * k,
            b.hips.position.y + 0.72 + 0.5 * k,
            0.16 + 0.34 * k ** 0.6,
          );
          o.scale.setScalar(0.05 + 0.26 * k);
          (o.material as THREE.SpriteMaterial).opacity = 0.34 * smooth(k, 0, 0.12) * (1 - k) ** 1.4;
        });
      } else if (deed === 'drink') {
        const long = 11;
        const s = (((t % long) + long) % long) / long;
        const up = smooth(s, 0.05, 0.17) - smooth(s, 0.33, 0.46);
        const tip = smooth(s, 0.15, 0.24) - smooth(s, 0.29, 0.36);
        const at = V(-0.15, 0.2 + breath, 0.47).lerp(V(-0.035, 0.655, 0.25), up);
        hand(1, at);
        hold(at, V(0, 1, -0.9 * tip - 0.02), Math.PI);
        rest(0);
        b.head.rotation.x -= 0.2 * tip;
      } else if (deed === 'warm') {
        // Now and then they rub them together.
        const long = 8;
        const s = (((t % long) + long) % long) / long;
        const rub = smooth(s, 0.6, 0.68) - smooth(s, 0.88, 0.96);
        for (const i of [0, 1] as const) {
          const x = i ? -1 : 1;
          const to = 0.028 * Math.sin(t * 9) * rub * x;
          hand(
            i,
            V(
              x * mix(0.15, 0.03, rub),
              0.17 + 0.02 * Math.sin(t * 0.9 + i) - 0.03 * rub,
              0.5 - 0.1 * rub + to,
            ),
            V(-x, 0.2 + rub, 0),
          );
          // Palms to the fire.
          b.arms[i].tip.rotation.z = x * 0.5 * (1 - rub);
        }
        b.chest.rotation.x += 0.1;
        b.head.rotation.x += 0.16;
      } else if (deed === 'stir') {
        const a = t * 1.9;
        const at = V(-0.03 + 0.055 * Math.cos(a), 0.16 + breath, 0.46 + 0.05 * Math.sin(a));
        hand(1, at);
        // The bowl goes round wider than the hand.
        hold(at, V(-0.09 * Math.cos(a), 1, -0.18 - 0.09 * Math.sin(a)));
        rest(0);
        b.chest.rotation.x += 0.13;
        b.chest.rotation.y += 0.04 * Math.cos(a);
        b.head.rotation.x += 0.2;
      } else {
        // Three pulls on the spanner, then a look at it.
        const long = 7;
        const s = (((t % long) + long) % long) / long;
        const work = smooth(s, 0, 0.06) - smooth(s, 0.7, 0.8);
        const pull = work * Math.sin(Math.min(s / 0.7, 1) * Math.PI * 6);
        const nut = V(0.02, 0.06, 0.56);
        const a = -0.5 + 0.45 * pull;
        const at = nut.clone().add(V(-0.2 * Math.cos(a), 0.2 * Math.sin(a), -0.03));
        hand(1, at);
        hold(at, nut.clone().sub(at));
        hand(0, V(0.17, 0.2, 0.47), V(0.4, 1, 0));
        b.chest.rotation.x += 0.16 + 0.03 * pull;
        b.chest.rotation.z += 0.03 * pull;
        b.head.rotation.x += 0.12;
        b.head.rotation.z += 0.12 * (1 - work);
      }
    },
    dispose() {
      held?.removeFromParent();
      for (const s of smoke) s.removeFromParent();
      for (const o of [...(held?.children ?? []), ...smoke]) {
        if (o instanceof THREE.Mesh) o.geometry.dispose();
        ((o as THREE.Mesh).material as THREE.Material).dispose();
      }
    },
  };
}
