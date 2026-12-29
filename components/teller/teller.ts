/**
 * The fortune teller in her tent (docs/specs/drive-towns.md, "The fortune teller"; asked 2026-12-29:
 * "a woman bohemian gipsy with crystal ball reading ur future"). She breathes, her hands move round the
 * glass, she looks up when somebody comes in, and she reads.
 */

import * as THREE from 'three';
import { V } from '@/components/dali/solids';
import { GLASS, type Moment, SEAT_Z, TELLER_SIZE, type Vision } from '@/lib/art/fortune';
import { HEAD_AT, tellerBody } from './body';
import { glassBall } from './glass';
import { necklaces, onHand, onHead, tellerHair } from './hair';
import { HEAD_BIG, tellerHead } from './head';
import { TENT_LIGHT } from './light';
import { type Stuff, stuff } from './stuff';
import { LANTERN, tellerTent } from './tent';

export interface TellerView {
  /** The tent with her in it, its opening toward +z, at the size of the town. */
  group: THREE.Group;
  /** `you`: where your head is, in the tent; null while nobody is near. */
  update(t: number, you: THREE.Vector3 | null, reads: { shows: Vision; now: Moment } | null): void;
  dispose(): void;
}

/** Her hands beside the glass: which way the fingers and the palm point, the left one. */
function handTurn(s: 1 | -1): THREE.Quaternion {
  const up = V(-0.2 * s, 0.5, 0.84).normalize();
  const palm = V(-s, -0.06, 0.12);
  palm.addScaledVector(up, -palm.dot(up)).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(
    new THREE.Matrix4().makeBasis(V(0, 0, 0).crossVectors(up, palm), up, palm),
  );
}

export function buildTeller(env: THREE.Texture | null, fine: boolean): TellerView {
  const p: Stuff = stuff(env, fine);
  const group = new THREE.Group();
  group.name = 'teller';
  const tent = tellerTent(p);
  const her = new THREE.Group();
  her.name = 'her';
  her.scale.setScalar(TELLER_SIZE);
  her.position.z = SEAT_Z;
  const { tips } = tellerBody(p, her);
  const head = tellerHead(p);
  head.group.position.copy(HEAD_AT);
  head.group.scale.setScalar(HEAD_BIG);
  onHead(p, head.group);
  her.add(head.group);
  tellerHair(p, HEAD_AT, her);
  necklaces(p, her);
  const rest = tips.map((g, i) => {
    onHand(p, g, i ? 1 : -1);
    return { at: g.position.clone(), turn: handTurn(i ? -1 : 1) };
  });
  const glass = glassBall(GLASS.r, fine);
  glass.mesh.position.set(0, GLASS.y, GLASS.z);
  group.add(tent.group, her, glass.mesh);
  her.traverse((o) => {
    if (o instanceof THREE.Mesh) o.receiveShadow = true;
  });

  const [turn, eyes, bend] = [new THREE.Vector2(), new THREE.Vector2(), new THREE.Euler()];
  let [met, last] = [0, 0];
  const update: TellerView['update'] = (t, you, reads) => {
    const dt = Math.min(0.1, Math.max(0, t - last));
    last = t;
    const now = reads?.now;
    // Down in the glass; up at you when you come; down again while she reads, and up for the last line.
    const up = now ? now.looksUp : you ? 1 : 0;
    met += (up - met) * Math.min(1, dt * 2.6);
    const want = you
      ? Math.max(-0.6, Math.min(0.6, Math.atan2(you.x, you.z - SEAT_Z)))
      : 0.12 * Math.sin(t * 0.21);
    turn.x += (want * met - turn.x) * Math.min(1, dt * 3);
    const nod =
      0.02 * Math.sin(t * 0.9) +
      (now && now.line >= 0 ? 0.018 * Math.sin(t * 5.1) * Math.sin(t * 1.7) : 0);
    head.group.rotation.set(0.33 - 0.3 * met + nod, turn.x * 0.7, 0.05 + 0.03 * Math.sin(t * 0.37));
    eyes.set(turn.x * 0.3 + 0.03 * Math.sin(t * 0.8), -0.42 + 0.44 * met);
    const blink = Math.max(0, 1 - Math.abs(((t * 0.23) % 1) - 0.5) * 60);
    head.eyes(eyes.x, eyes.y, (0.42 + 0.5 * met) * (1 - blink));
    // Her hands go round the glass and never touch it.
    const busy = now ? 0.55 + 0.45 * now.clear : 0.4;
    tips.forEach((g, i) => {
      const s = i ? -1 : 1;
      const a = t * 0.8 + i * 2.1;
      g.position
        .copy(rest[i].at)
        .add(
          V(0.006 * s * Math.sin(a), 0.008 * Math.sin(a * 0.7), 0.004 * Math.cos(a)).multiplyScalar(
            busy,
          ),
        );
      bend.set(
        0.1 * busy * Math.sin(a * 0.9),
        0.12 * busy * Math.sin(a * 0.6 + 1),
        0.07 * busy * Math.cos(a),
      );
      g.quaternion.copy(rest[i].turn).multiply(new THREE.Quaternion().setFromEuler(bend));
    });
    glass.show(reads?.shows ?? 'sun', now?.clear ?? 0);
    tent.update(t);
    const L = TENT_LIGHT;
    L.uFlame.value = 1 + 0.05 * Math.sin(t * 7.3) + 0.04 * Math.sin(t * 11.9 + 1);
    L.uShine.value = 0.5 + 0.06 * Math.sin(t * 1.1) + 0.75 * (now?.clear ?? 0);
    group.updateWorldMatrix(true, false);
    L.uLantern.value.copy(LANTERN).applyMatrix4(group.matrixWorld);
    L.uGlass.value.set(0, GLASS.y, GLASS.z).applyMatrix4(group.matrixWorld);
  };
  update(0, null, null);
  return {
    group,
    update,
    dispose() {
      group.traverse((o) => {
        if (!(o instanceof THREE.Mesh || o instanceof THREE.Points)) return;
        o.geometry.dispose();
        const m = o.material as THREE.ShaderMaterial;
        for (const u of Object.values(m.uniforms ?? {}))
          if (u?.value instanceof THREE.Texture) u.value.dispose();
        (m as unknown as THREE.PointsMaterial).map?.dispose();
        m.dispose();
      });
    },
  };
}
