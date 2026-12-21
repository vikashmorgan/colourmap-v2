/**
 * The alien swarm's picture (lib/art/space-swarm.ts; his picture, 2026-12-21: a white ball of
 * light with glowing red-orange rings all round it, fine lines between them). The ball is a
 * white-hot sphere in a warm glow; each drone a small glowing ring that turns to face its way;
 * faint threads tie the nearest drones to the ball while they are calm. Turning, they flicker
 * red; hostile, they burn red; cleared, the ball dims.
 */

import * as THREE from 'three';
import { glowSprite } from '@/components/drive/vehicles';
import { DRONES, type Swarm } from '@/lib/art/space-swarm';

export interface SwarmView {
  group: THREE.Group;
  update(s: Swarm, t: number): void;
  dispose(): void;
}

const CALM = new THREE.Color('#ff8a3a').multiplyScalar(1.8);
const ANGRY = new THREE.Color('#ff2a1a').multiplyScalar(2.2);

export function swarmView(): SwarmView {
  const group = new THREE.Group();
  const ballMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#fff4e4').multiplyScalar(1.6),
    toneMapped: false,
  });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(16, 32, 20), ballMat);
  ball.userData.ball = true;
  group.add(ball);
  const halo = glowSprite('#ffb070', 150, 0.7);
  const halo2 = glowSprite('#ff5a2a', 320, 0.3);
  group.add(halo, halo2);
  const droneMat = new THREE.MeshBasicMaterial({ color: CALM.clone(), toneMapped: false });
  const drones = new THREE.InstancedMesh(
    new THREE.TorusGeometry(3.2, 0.6, 6, 18),
    droneMat,
    DRONES,
  );
  drones.frustumCulled = false;
  drones.userData.drones = true;
  group.add(drones);
  // Threads: one from the ball to each drone of the inner two rings.
  const threadPos = new Float32Array(DRONES * 6);
  const threadGeo = new THREE.BufferGeometry();
  threadGeo.setAttribute('position', new THREE.BufferAttribute(threadPos, 3));
  const threadMat = new THREE.LineBasicMaterial({
    color: '#ff8a5a',
    transparent: true,
    opacity: 0.25,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const threads = new THREE.LineSegments(threadGeo, threadMat);
  threads.frustumCulled = false;
  group.add(threads);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const one = new THREE.Vector3(1, 1, 1);
  const none = new THREE.Vector3(0, 0, 0);
  const at = new THREE.Vector3();
  return {
    group,
    update(s, t) {
      const gone = s.mood === 'gone';
      ball.position.set(...s.core);
      halo.position.copy(ball.position);
      halo2.position.copy(ball.position);
      const pulse = 1 + 0.06 * Math.sin(t * 2.4);
      ball.scale.setScalar(gone ? 0.5 : pulse);
      (halo.material as THREE.SpriteMaterial).opacity = gone ? 0.15 : 0.7;
      (halo2.material as THREE.SpriteMaterial).opacity = gone ? 0.05 : 0.3;
      const angry = s.mood === 'hostile' || (s.mood === 'turning' && Math.sin(t * 24) > 0);
      droneMat.color.copy(angry ? ANGRY : CALM);
      let n = 0;
      s.drones.forEach((d, i) => {
        at.set(...d.pos);
        e.set(t * 1.5 + i, t * 0.9 + i * 0.5, 0);
        q.setFromEuler(e);
        m.compose(at, q, d.alive ? one : none);
        drones.setMatrixAt(i, m);
        if (s.mood === 'calm' && d.alive && i < 16) {
          threadPos.set([...s.core, ...d.pos], n * 6);
          n++;
        }
      });
      drones.instanceMatrix.needsUpdate = true;
      threadGeo.setDrawRange(0, n * 2);
      threadGeo.attributes.position.needsUpdate = true;
      threads.visible = n > 0;
    },
    dispose() {
      group.traverse((o) => {
        if (o instanceof THREE.Mesh || o instanceof THREE.LineSegments) o.geometry.dispose();
      });
      ballMat.dispose();
      droneMat.dispose();
      threadMat.dispose();
    },
  };
}
