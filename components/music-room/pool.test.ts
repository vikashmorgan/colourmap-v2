import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { Jam } from '@/lib/art/alien-jam';
import { POOL, STANDS } from '@/lib/art/music-room';
import { hall } from './hall';
import { colourAt, Shine } from './light';
import { instruments, TUBES, tube } from './liquid';
import { FALL, fallOf, Pool, PULLS } from './pool';

const jamAt = (secs: number, shine: Shine) => {
  const jam = new Jam(3);
  for (let t = 0; t < secs; t += 1 / 30) {
    jam.step(1 / 30);
    shine.update(jam, 1 / 30);
  }
  return jam;
};
const clean = (g: THREE.BufferGeometry) => {
  for (const v of g.attributes.position.array) if (!Number.isFinite(v)) return false;
  return true;
};

describe('the light everything liquid shares', () => {
  it('keeps what was just played, and lights the hall where it was played', () => {
    const shine = new Shine();
    const jam = jamAt(5, shine);
    const loud = jam.playing.findIndex((p) => p.on);
    expect(loud).toBeGreaterThanOrEqual(0);
    const past = shine.uPast.value.image as { data: Uint16Array; width: number };
    expect(THREE.DataUtils.fromHalfFloat(past.data[(loud + 1) * past.width * 4])).toBeCloseTo(
      jam.playing[loud].level,
      1,
    );
    const ring = shine.uRing.value.image as unknown as { data: Uint16Array; width: number };
    const at = (deg: number) => {
      const i = Math.floor(((((deg / 360) % 1) + 1) % 1) * ring.width);
      return THREE.DataUtils.fromHalfFloat(ring.data[i * 4 + 3]);
    };
    expect(at(STANDS[loud].deg)).toBeGreaterThan(at(180));
    const gone = vi.fn();
    shine.uPast.value.addEventListener('dispose', gone);
    shine.dispose();
    expect(gone).toHaveBeenCalled();
  });
  it('has the colours of the wheel all the way round', () => {
    expect(colourAt(1.25).getHexString()).toBe(colourAt(0.25).getHexString());
    expect(colourAt(0).getHexString()).not.toBe(colourAt(0.5).getHexString());
  });
});

describe('the pool', () => {
  it('fits its rim, and takes the liquid of everybody inside it', () => {
    const p = new Pool(new Shine(), true);
    p.mesh.geometry.computeBoundingBox();
    const { min, max } = p.mesh.geometry.boundingBox as THREE.Box3;
    expect(max.x).toBeCloseTo(POOL, 1);
    expect(min.y).toBeCloseTo(-POOL, 1);
    expect(FALL).toBeLessThan(POOL);
    for (const i of STANDS.keys()) expect(Math.hypot(...fallOf(i))).toBeCloseTo(FALL);
    expect(p.uPull.value).toHaveLength(PULLS);
    for (let i = 0; i < 90; i++) p.update(1, 0.05);
    const kind = (p as unknown as { uKind: { value: THREE.Vector3 } }).uKind.value;
    expect(kind.x).toBeGreaterThan(0.9);
    p.dispose();
  });
  it('feels somebody who walks on it: a crown that grows with the pace, steps behind them, a ring from a roll', () => {
    const p = new Pool(new Shine(), true);
    const eye: [number, number] = [0, 5];
    const walk = (fast: number, rolls = false) => {
      for (let i = 0; i < 40; i++)
        p.walked({ at: [0, 4 - i * 0.1 * fast], fast, rolls, eye }, 0.03);
    };
    const trail = () => p.uStep.value.reduce((n, s) => n + s.z, 0);
    walk(0);
    expect(p.uYou.value.w).toBeGreaterThan(0.9);
    expect(trail()).toBe(0);
    walk(0.5);
    const slow = p.uYou.value.z;
    const steps = trail();
    expect(steps).toBeGreaterThan(0.5);
    walk(1, true);
    expect(p.uYou.value.z).toBeGreaterThan(slow);
    expect(p.uEye.value.z).toBeGreaterThan(5);
    expect(p.uEye.value.w).toBeGreaterThan(0.1);
    for (let i = 0; i < 200; i++) p.walked(null, 0.05);
    expect(p.uYou.value.w).toBeLessThan(0.01);
    expect(trail()).toBeLessThan(0.01);
    p.dispose();
  });
});

describe('the instruments and the hall', () => {
  it('are the same on both sides, and whole', () => {
    const shine = new Shine();
    const all = instruments(shine, true);
    all.group.updateMatrixWorld(true);
    const body = all.group.getObjectByName('instruments') as THREE.Mesh;
    expect(clean(body.geometry)).toBe(true);
    const box = new THREE.Box3().setFromObject(body);
    expect(box.max.x).toBeCloseTo(-box.min.x, 0);
    const room = hall(shine, true);
    room.traverse((o) => {
      if (o instanceof THREE.Mesh) expect(clean(o.geometry)).toBe(true);
    });
  });
  it('fill the tubes when the one at the far end plays, and empty them after', () => {
    const shine = new Shine();
    const all = instruments(shine, true);
    const quiet = Array.from({ length: 8 }, () => ({ level: 0, hit: 0, high: 0.5 }));
    const loud = quiet.map((q, i) => (i ? q : { level: 1, hit: 1, high: 0.5 }));
    const most = () => Math.max(...all.fill);
    expect(all.fill).toHaveLength(TUBES);
    for (let i = 0; i < 40; i++) all.update(i / 20, loud, 0.05);
    const full = most();
    for (let i = 0; i < 120; i++) all.update(2 + i / 20, quiet, 0.05);
    expect(full).toBeGreaterThan(most() + 0.2);
  });
  it('closes a tube without a seam', () => {
    const line = new THREE.CatmullRomCurve3([
      new THREE.Vector3(),
      new THREE.Vector3(0, 1, 0.2),
      new THREE.Vector3(0, 2, 0),
    ]);
    const g = tube(line, () => 0.1, { long: 4, round: 6, row: 2, swell: 0.5 });
    const n = g.attributes.normal;
    expect([n.getX(0), n.getY(0), n.getZ(0)]).toEqual([n.getX(6), n.getY(6), n.getZ(6)]);
    expect(g.attributes.aRun.getY(3)).toBe(2);
  });
});
