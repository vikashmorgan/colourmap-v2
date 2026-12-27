import * as THREE from 'three';
import { beforeEach, describe, expect, it } from 'vitest';
import { BUILD_KEY, DEFAULT_BUILD, type RobotBuild, STARTS } from '@/lib/art/robot-build';
import { buildYou, type RebelView } from './rebels';
import { yourBody, yourBuild, yourCape } from './your-robot';

const keep = (b: Partial<RobotBuild>) =>
  localStorage.setItem(BUILD_KEY, JSON.stringify({ ...DEFAULT_BUILD, ...b }));
const cloth = (o: THREE.Object3D) => o.getObjectByName('cape') as THREE.Mesh | undefined;
const box = (v: RebelView) => {
  v.group.updateMatrixWorld(true);
  return new THREE.Box3().setFromObject(v.group, true);
};

beforeEach(() => localStorage.clear());

describe('the robot you play', () => {
  it('is the yellow one until you build another', () => {
    expect(yourBuild()).toEqual(DEFAULT_BUILD);
    keep({ head: 'bell', back: 'jets' });
    expect(yourBuild()).toMatchObject({ head: 'bell', back: 'jets' });
  });

  it.each(
    STARTS.map((s) => [s.name, s.build] as const),
  )('can be "%s": it stands, runs, aims and rides', (_, build) => {
    keep(build);
    const v = buildYou('yellow', null, false);
    v.hold(new THREE.Group());
    for (let t = 0; t < 1; t += 0.1) {
      v.update(t, 1);
      v.aim(1);
      v.flow(0.1);
    }
    const on = box(v);
    expect(on.max.y).toBeGreaterThan(2);
    expect(Math.abs(on.min.y)).toBeLessThan(0.25);
    v.ride({
      grip: new THREE.Vector3(0.1, 1.35, 0.75),
      yaw: 0,
      tilt: 0,
      up: 1,
      kick: 0,
      lean: 0.1,
      bank: 0,
    });
    const at = box(v);
    expect(Number.isFinite(at.max.length())).toBe(true);
    v.dispose();
  });

  it('carries what you put on its back', () => {
    const back = (b: Partial<RobotBuild>) => {
      keep(b);
      return box(buildYou('yellow', null, false)).min.z;
    };
    expect(back({ back: 'jets' })).toBeLessThan(back({}) - 0.05);
  });

  // One cape to a test: cloth is slow to hang on the machine that counts coverage.
  it.each([
    ['moss', false],
    ['burgundy', true],
  ] as const)('wears a cape in the colour you chose: %s', (capeDye, red) => {
    keep({ back: 'halfcape', capeDye });
    const c = cloth(buildYou('yellow', null, false).group)?.geometry.attributes.color;
    if (!c) throw new Error('no cape');
    let more = 0;
    for (let i = 0; i < c.count; i++) more += c.getX(i) - c.getY(i) * 1.6;
    expect(more > 0).toBe(red);
  });

  it('wears another cape when asked, and keeps its pack when asked for none', () => {
    keep({ back: 'cape' });
    expect(yourBuild('none').back).toBe('none');
    expect(yourBuild('torncape').back).toBe('torncape');
    keep({ back: 'bottles' });
    expect(yourBuild('none').back).toBe('bottles');
    expect(cloth(buildYou('yellow', null, false, 'none').group)).toBeUndefined();
  });

  it('sits with its long coat over the saddle, and stands up with it hanging again', () => {
    keep({ coat: 'captain' });
    const v = buildYou('yellow', null, false);
    const tails = () => {
      v.group.updateMatrixWorld(true);
      const all = new THREE.Box3();
      v.group.traverse((o) => {
        if (/^tail/.test(o.userData.part ?? '')) all.expandByObject(o, true);
      });
      return all;
    };
    v.update(0, 0);
    const hung = tails();
    const pose = { yaw: 0, tilt: 0, up: 1, kick: 0, lean: 0, bank: 0 };
    v.ride({ ...pose, grip: new THREE.Vector3(0.1, 1.35, 0.75) });
    const lying = tails();
    expect(lying.min.y).toBeGreaterThan(0.4);
    expect(lying.max.x).toBeGreaterThan(hung.max.x + 0.2);
    v.ride(null);
    v.update(0, 0);
    expect(tails().min.y).toBeCloseTo(hung.min.y, 1);
  });

  it('gives its body and its cape to whoever poses it another way', () => {
    keep({ back: 'halfcape', build: 'big' });
    const body = yourBody(null, false);
    expect(body.close).toBeTypeOf('function');
    expect(body.root.scale.y).toBeGreaterThan(1);
    const flow = yourCape(body, null, false);
    flow?.(0.02);
    expect(cloth(body.root)).toBeDefined();
  });

  it('has no cape to move until it wears one', () => {
    expect(yourCape(yourBody(null, false), null, false)).toBeNull();
  });
});
