import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BACK, type CoverSide, type CoverStance } from '@/lib/art/cover-poses';
import { Gunman, type GunmanState, PARTS, TIMES } from './detective-gunman';

const DT = 1 / 60;
const raw = readFileSync('public/models/detective.bin');
beforeEach(() => {
  const arrayBuffer = async () =>
    raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength) as ArrayBuffer;
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({ ok: true, arrayBuffer })),
  );
});
afterEach(() => vi.unstubAllGlobals());

/** In cover the ones he shoots at are behind him: the way his group does not face. */
function enter(stance: CoverStance, side: CoverSide = 0, out = 0) {
  const him = new Gunman(null);
  const yaw = stance === 'low' || stance === 'wall' ? Math.PI : 0;
  const s: GunmanState = { stance, side, out, aim: { yaw, pitch: 0 }, move: [0, 0] };
  const run = (secs: number, each?: () => void) => {
    for (let t = 0; t < secs - 1e-6; t += DT) {
      him.update(DT, s);
      each?.();
    }
  };
  run(1);
  return { him, s, run };
}

/** The box round all of him, skin and coat, as he is now. */
async function box(him: Gunman) {
  const mesh = him.puppet.rig.root.children[0] as THREE.SkinnedMesh;
  await vi.waitFor(() =>
    expect(mesh.geometry.getAttribute('position').count).toBeGreaterThan(10000),
  );
  him.group.updateMatrixWorld(true);
  mesh.skeleton.update();
  const b = new THREE.Box3();
  const p = new THREE.Vector3();
  const count = mesh.geometry.getAttribute('position').count;
  for (let i = 0; i < count; i += 3)
    b.expandByPoint(mesh.getVertexPosition(i, p).applyMatrix4(mesh.matrixWorld));
  return b;
}

describe('the detective with his gun', () => {
  it('sits hidden behind a low rock, hat and all, on the ground and out of the stone', async () => {
    const b = await box(enter('low', 1).him);
    expect(b.max.y).toBeLessThan(1.08);
    expect(b.min.y).toBeGreaterThan(-0.06);
    expect(b.min.z).toBeGreaterThan(-BACK - 0.06);
  });

  it('stands hidden behind a wall, his back to it', async () => {
    const b = await box(enter('wall', 1).him);
    expect(b.max.y).toBeLessThan(2.05);
    expect(b.min.z).toBeGreaterThan(-BACK - 0.06);
    expect(enter('wall', 1).him.muzzle().at.z).toBeGreaterThan(-BACK);
  });

  it('rises over the top until the gun clears a rock of 1.15 m', () => {
    const { him } = enter('low', 0, 1);
    const { at, way } = him.muzzle();
    expect(at.y).toBeGreaterThan(1.2);
    expect(way.z).toBeLessThan(-0.99);
  });

  it.each([
    ['wall', 1],
    ['wall', -1],
    ['low', 1],
    ['low', -1],
  ] as const)('leans out of a %s on side %i until the gun clears its edge', (stance, side) => {
    const { him, s, run } = enter(stance, side);
    expect(Math.abs(him.eye().x)).toBeLessThan(0.25);
    s.out = 1;
    run(1);
    const { at, way } = him.muzzle();
    expect(at.x * side).toBeGreaterThan(0.36);
    expect(way.z).toBeLessThan(-0.99);
    s.out = 0;
    run(1);
    expect(Math.abs(him.eye().x)).toBeLessThan(0.25);
  });

  it('points the gun where he aims, whichever way he stands', () => {
    for (const [stance, face] of [
      ['stand', 0],
      ['crouch', 0],
      ['low', Math.PI],
    ] as const) {
      const { him, s, run } = enter(stance, 0, 1);
      him.group.rotation.y = 0.8;
      s.aim = { yaw: 0.8 + face + 0.4, pitch: 0.25 };
      run(1);
      const yaw = s.aim.yaw;
      const want = new THREE.Vector3(
        Math.sin(yaw) * Math.cos(0.25),
        Math.sin(0.25),
        Math.cos(yaw) * Math.cos(0.25),
      );
      expect(him.muzzle().way.angleTo(want)).toBeLessThan(0.03);
    }
  });

  it('has his fist round the grip and both feet on the floor wherever he is', () => {
    for (const stance of ['stand', 'crouch', 'wall', 'low'] as const)
      for (const out of [0, 1]) {
        const { him } = enter(stance, 0, out);
        him.group.updateMatrixWorld(true);
        const { arms, legs } = him.puppet.rig.joints;
        const at = (o: THREE.Object3D) => o.getWorldPosition(new THREE.Vector3());
        expect(at(arms[1].tip).distanceTo(at(him.gun.group))).toBeLessThan(0.12);
        for (const l of legs) {
          expect(at(l.tip).y).toBeGreaterThan(0.06);
          expect(at(l.tip).y).toBeLessThan(0.24);
        }
      }
  });

  it('kicks up at a shot and comes back, one chamber further', () => {
    const { him, run } = enter('stand', 0, 1);
    him.shoot();
    run(DT);
    expect(him.muzzle().way.y).toBeGreaterThan(0.2);
    expect(him.spent).toBe(1);
    run(TIMES.kick + 0.1);
    expect(Math.abs(him.muzzle().way.y)).toBeLessThan(0.02);
  });

  it('hides while he loads, then comes out again with every chamber full', () => {
    const { him, run } = enter('low', 0, 1);
    him.shoot();
    him.reload();
    run(0.6);
    expect(him.loading).toBe(true);
    expect(him.spent).toBe(0);
    expect(him.eye().y).toBeLessThan(1);
    run(TIMES.reload);
    expect(him.loading).toBe(false);
    expect(him.eye().y).toBeGreaterThan(1.2);
  });

  it('is thrown back by a hit, and recovers', () => {
    const { him, run } = enter('stand');
    const before = him.eye();
    him.hit(new THREE.Vector3(0, 1, 5));
    run(0.12);
    expect(him.eye().z).toBeLessThan(before.z - 0.04);
    run(1);
    expect(him.eye().distanceTo(before)).toBeLessThan(0.03);
  });

  it('goes down when he is switched off, and gets up again', () => {
    const { him, run } = enter('stand');
    him.fall();
    run(TIMES.fall + 0.1);
    expect(him.eye().y).toBeLessThan(0.95);
    him.rise();
    run(TIMES.rise + 0.5);
    expect(him.eye().y).toBeGreaterThan(1.5);
  });

  it('takes steps when he moves', () => {
    const { him, s, run } = enter('crouch');
    s.move = [0, 2];
    const seen: number[] = [];
    run(1, () => seen.push(him.parts().legL.z - him.parts().legR.z));
    expect(Math.max(...seen)).toBeGreaterThan(0.1);
    expect(Math.min(...seen)).toBeLessThan(-0.1);
  });

  it('stands perfectly still while time does', () => {
    const { him, s, run } = enter('low', 0, 0.5);
    s.move = [0, 1];
    him.shoot();
    him.hit(new THREE.Vector3(2, 1, 1));
    run(0.05);
    const was = him.parts();
    const way = him.muzzle().way;
    s.out = 1;
    for (let i = 0; i < 30; i++) him.update(0, s);
    const now = him.parts();
    for (const id of PARTS) expect(now[id].distanceTo(was[id])).toBeLessThan(1e-6);
    expect(him.muzzle().way.angleTo(way)).toBeLessThan(1e-4);
  });
});
