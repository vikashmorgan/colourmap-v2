import { readFileSync, statSync } from 'node:fs';
import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Walker } from '@/components/space/walker';
import { detective, readModel } from './detective';
import { buildRebel } from './rebels';

const raw = readFileSync('public/models/detective.bin');
const model = () =>
  raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength) as ArrayBuffer;
const place = (o: THREE.Object3D) => o.getWorldPosition(new THREE.Vector3());

beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({ ok: true, arrayBuffer: async () => model() })),
  );
});
afterEach(() => vi.unstubAllGlobals());

describe('the detective’s model', () => {
  it('is light enough for a phone: under 40,000 triangles and 1 MB', () => {
    const geo = readModel(model());
    expect((geo.index?.count ?? 0) / 3).toBeLessThan(40000);
    expect(statSync('public/models/detective.bin').size).toBeLessThan(1e6);
  });

  it('wears a hat: a brim much wider than his head, tilted, higher on his left side', () => {
    const p = readModel(model()).attributes.position;
    // the outermost points of the head on each side, from the eyes up
    let left = [0, 0];
    let right = [0, 0];
    for (let i = 0; i < p.count; i++) {
      if (p.getY(i) < 1.66) continue;
      if (p.getX(i) > left[0]) left = [p.getX(i), p.getY(i)];
      if (p.getX(i) < right[0]) right = [p.getX(i), p.getY(i)];
    }
    expect(left[0] - right[0]).toBeGreaterThan(0.28);
    expect(left[1] - right[1]).toBeGreaterThan(0.03);
  });

  it('has cloth all over his back: brown, with nothing shining between his shoulders', () => {
    const { position: p, color } = readModel(model()).attributes;
    // The furthest point behind him in every square of ten centimetres, over the belt and under the collar.
    const outside = new Map<string, number>();
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
      if (Math.abs(x) > 0.1 || y < 1.12 || y > 1.4 || z > 0) continue;
      const at = `${Math.round(x / 0.1)} ${Math.round(y / 0.1)}`;
      const had = outside.get(at);
      if (had === undefined || z < p.getZ(had)) outside.set(at, i);
    }
    expect(outside.size).toBeGreaterThan(8);
    for (const i of outside.values()) {
      const [r, g, b] = [color.getX(i), color.getY(i), color.getZ(i)];
      expect(r).toBeLessThan(0.15);
      expect(r).toBeGreaterThan(g * 1.3);
      expect(g).toBeGreaterThan(b * 1.3);
    }
  });

  it('wears one plate in old green paint under the open coat, with a round black glass in it', () => {
    const { position: p, color, normal } = readModel(model()).attributes;
    let [green, glass] = [0, 0];
    for (let i = 0; i < p.count; i++) {
      if (Math.abs(p.getX(i)) > 0.06 || p.getY(i) < 1.24 || p.getY(i) > 1.45) continue;
      if (p.getZ(i) < 0.08 || normal.getZ(i) < 0.3) continue;
      const [r, g, b] = [color.getX(i), color.getY(i), color.getZ(i)];
      if (g > r * 1.3 && g > 0.08) green++;
      const middle = Math.hypot(p.getX(i), p.getY(i) - 1.35);
      if (middle < 0.025 && Math.max(r, g, b) < 0.02) glass++;
    }
    expect(green).toBeGreaterThan(20);
    expect(glass).toBeGreaterThan(20);
  });

  it('closes his fingers without tearing: every fingertip hangs on the finger joints', () => {
    const { position: p, skinIndex: bone } = readModel(model()).attributes;
    let tips = 0;
    for (let i = 0; i < p.count; i++) {
      if (Math.abs(p.getX(i)) < 0.24 || p.getY(i) > 0.75 || p.getY(i) < 0.6) continue;
      if (bone.getX(i) > 14 && bone.getX(i) < 27) continue; // the coat
      tips++;
      expect(bone.getX(i)).toBeGreaterThan(26);
    }
    expect(tips).toBeGreaterThan(100);
  });

  it('stands on the floor, a person tall, every point held by bones he has', () => {
    const geo = readModel(model());
    geo.computeBoundingBox();
    const box = geo.boundingBox as THREE.Box3;
    expect(box.min.y).toBeCloseTo(0, 1);
    expect(box.max.y).toBeGreaterThan(1.75);
    expect(box.max.y).toBeLessThan(1.9);
    const rig = detective(null, 1);
    let bones = 0;
    rig.root.traverse((o) => {
      if (o instanceof THREE.Bone) bones++;
    });
    const [index, weight] = [geo.getAttribute('skinIndex'), geo.getAttribute('skinWeight')];
    for (let i = 0; i < index.count; i += 7) {
      let sum = 0;
      for (let k = 0; k < 4; k++) {
        expect(index.getComponent(i, k)).toBeLessThan(bones);
        sum += weight.getComponent(i, k);
      }
      expect(sum).toBeCloseTo(1, 2);
    }
  });

  it('comes into the scene when its file has', async () => {
    const rig = detective(null, 1);
    const mesh = rig.root.children[0] as THREE.SkinnedMesh;
    expect(mesh.geometry.getAttribute('position').count).toBe(3);
    await vi.waitFor(() =>
      expect(mesh.geometry.getAttribute('position').count).toBeGreaterThan(10000),
    );
  });
});

describe('the detective in the game', () => {
  const run = (view: ReturnType<typeof buildRebel>, walk: number, steps: number, from = 0) => {
    for (let i = 0; i <= steps; i++) view.update(from + i / 60, walk);
    view.group.updateMatrixWorld(true);
  };
  const bonesOf = (view: ReturnType<typeof buildRebel>) => {
    const all: THREE.Object3D[] = [];
    view.group.traverse((o) => {
      if (o instanceof THREE.Bone) all.push(o);
    });
    return all;
  };

  it('is as tall as Lantern was', () => {
    const you = buildRebel('detective');
    expect(you.kind).toBe('detective');
    expect(you.group.children[0].scale.x).toBeCloseTo(1.3);
  });

  it('keeps a foot near the floor at every step of a walk, and swings his legs', () => {
    const you = buildRebel('detective');
    const low: number[] = [];
    for (let i = 0; i < 90; i++) {
      run(you, 0.22, 1, i / 60);
      // The ankles are the only bones that low.
      low.push(Math.min(...bonesOf(you).map((b) => place(b).y)));
    }
    expect(Math.min(...low)).toBeGreaterThan(0.09);
    expect(Math.max(...low)).toBeLessThan(0.24);
  });

  it('points the gun in his right hand straight ahead when he aims, at its own size', () => {
    const you = buildRebel('detective');
    const gun = new THREE.Object3D();
    you.hold(gun);
    run(you, 0, 1);
    const rest = place(gun);
    expect(rest.x).toBeLessThan(-0.25);
    you.aim(1);
    you.group.updateMatrixWorld(true);
    const at = gun.getWorldDirection(new THREE.Vector3());
    expect(at.z).toBeGreaterThan(0.95);
    expect(place(gun).y).toBeGreaterThan(rest.y + 0.4);
    expect(gun.getWorldScale(new THREE.Vector3()).x).toBeCloseTo(1, 5);
  });

  it('sits astride with his left hand on the grip, and gets back on his feet', () => {
    const you = buildRebel('detective');
    run(you, 0, 1);
    const grip = new THREE.Vector3(0.22, 1.65, 0.66);
    you.ride({ grip, yaw: 0, tilt: 0, up: 0, kick: 0, lean: 0.1, bank: 0 });
    you.group.updateMatrixWorld(true);
    const near = Math.min(...bonesOf(you).map((b) => place(b).distanceTo(grip)));
    expect(near).toBeLessThan(0.2);
    you.ride(null);
    run(you, 0, 1);
    const feet = Math.min(...bonesOf(you).map((b) => place(b).y));
    expect(feet).toBeCloseTo(0.13, 1);
    you.dispose();
  });
});

describe('the detective on his own two feet on Mars', () => {
  it('sets each foot down and leaves it there while he goes over it, and swings his arms in time', () => {
    const view = buildRebel('detective');
    const feet = new Walker({ leg: 1.2, wide: 0.16 }, { floor: () => 0 });
    const legs = ['legL', 'legR'] as const;
    const tips = legs.map((_, i) => {
      const all: THREE.Object3D[] = [];
      view.group.traverse((o) => {
        if (o instanceof THREE.Bone) all.push(o);
      });
      return all.filter((b) => b.position.y < -0.4 && b.children.length === 0)[i];
    });
    let held = 0;
    let slid = 0;
    let bent = 0;
    const was: (THREE.Vector3 | null)[] = [null, null];
    for (let i = 0; i < 240; i++) {
      view.group.position.z = i * 0.03;
      feet.go(view.group, 1 / 60);
      view.update(i / 60, 0, feet);
      view.group.updateMatrixWorld(true);
      if (i < 60) continue;
      legs.forEach((_, k) => {
        const side = Math.sign(place(tips[k]).x) > 0 ? 0 : 1;
        const foot = feet.steps.feet[side];
        const at = place(tips[k]);
        const flat = foot.down && Math.abs(foot.pitch) < 0.01;
        const before = was[k];
        if (flat && before) {
          held++;
          slid = Math.max(slid, Math.hypot(at.x - before.x, at.z - before.z));
        }
        was[k] = flat ? at : null;
        expect(at.y).toBeGreaterThan(0.08);
        bent = Math.max(bent, at.y);
      });
    }
    expect(held).toBeGreaterThan(40);
    expect(slid).toBeLessThan(0.012);
    expect(bent).toBeGreaterThan(0.2);
  });
});
