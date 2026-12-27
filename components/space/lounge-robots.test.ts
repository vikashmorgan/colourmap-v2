import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { HeadKind } from '@/components/mothership/rebel-heads';
import { rebelRobot } from '@/components/mothership/rebel-robot';
import { FOLK } from '@/components/town/folk';
import { DRAW, drawn, inFewPieces, layDown, loungers, PIPE, SPOTS } from './lounge-robots';
import { PORT } from './lounge-things';

const room = new THREE.Group();
loungers(room);
const beds = room.children.filter((o) => o.name.startsWith('lounger'));
const meshes = (o: THREE.Object3D) => {
  const out: THREE.Mesh[] = [];
  o.traverse((m) => {
    if (m instanceof THREE.Mesh) out.push(m);
  });
  return out;
};

describe('who lies in the lounge', () => {
  it('are five of the town’s own painted robots, each somebody else', () => {
    expect(beds).toHaveLength(5);
    expect(new Set(SPOTS.map((s) => s.who)).size).toBe(5);
    for (const s of SPOTS) expect(FOLK.some((f) => f.name === s.who)).toBe(true);
  });

  it('lie down: longer than they are high, and never under the floor', () => {
    for (const [i, bed] of beds.entries()) {
      const box = new THREE.Box3().setFromObject(bed);
      const size = box.getSize(new THREE.Vector3());
      expect(box.min.y, SPOTS[i].who).toBeGreaterThan(-0.12);
      expect(Math.hypot(size.x, size.z), SPOTS[i].who).toBeGreaterThan(size.y * 1.2);
    }
  });

  it('have their heads over their cushions', () => {
    for (const s of SPOTS.filter((q) => q.bed)) {
      const f = FOLK.find((q) => q.name === s.who) as (typeof FOLK)[number];
      const b = rebelRobot(
        f.kind.slice(6) as HeadKind,
        null,
        { ...f.choice, poncho: undefined },
        false,
      );
      layDown(b, s.pose);
      b.root.updateMatrixWorld(true);
      const head = b.head.getWorldPosition(new THREE.Vector3());
      const near = Math.min(...s.pillows.map(([x, , z]) => Math.hypot(x - head.x, z - head.z)));
      expect(near, s.who).toBeLessThan(0.6);
    }
  });

  it('are a few pieces each', () => {
    for (const bed of beds) expect(meshes(bed).length).toBeLessThan(40);
  });
});

describe('drawing on the water pipe', () => {
  it('goes up, stays, and comes down again, over and over', () => {
    expect(drawn(0)).toBe(0);
    expect(drawn((DRAW.up + DRAW.hold) / 2)).toBe(1);
    expect(drawn(DRAW.down + 1)).toBe(0);
    expect(drawn(DRAW.every + 2.5)).toBeCloseTo(drawn(2.5));
  });

  it('keeps the hose between the pipe and the hand', () => {
    const hose = room.getObjectByName('hose') as THREE.Mesh;
    const at = hose.geometry.attributes.position;
    const end = () => new THREE.Vector3().fromBufferAttribute(at, 0);
    const far = new THREE.Vector3().fromBufferAttribute(at, at.count - 1);
    expect(far.distanceTo(new THREE.Vector3(PIPE[0], PORT, PIPE[2]))).toBeLessThan(0.1);
    const moves = room.userData.moves as ((t: number) => void)[];
    for (const m of moves) m(0);
    const low = end();
    for (const m of moves) m((DRAW.up + DRAW.hold) / 2);
    expect(end().distanceTo(low)).toBeGreaterThan(0.3);
  });
});

describe('few pieces', () => {
  it('merges what is still by its stuff and leaves what moves on its own', () => {
    const [root, head] = [new THREE.Group(), new THREE.Group()];
    head.position.y = 2;
    root.add(head);
    const [a, b] = [new THREE.MeshBasicMaterial(), new THREE.MeshBasicMaterial()];
    const box = (m: THREE.Material, y: number, on: THREE.Object3D) => {
      const o = new THREE.Mesh(new THREE.BoxGeometry(), m);
      o.position.y = y;
      on.add(o);
    };
    box(a, 0, root);
    box(a, 5, root);
    box(b, 1, root);
    box(a, 1, head);
    inFewPieces(root, [head]);
    expect(meshes(root)).toHaveLength(3);
    expect(meshes(head)).toHaveLength(1);
    const all = new THREE.Box3().setFromObject(root);
    expect(all.max.y).toBeCloseTo(5.5);
    expect(new THREE.Box3().setFromObject(head).max.y).toBeCloseTo(3.5);
  });
});
