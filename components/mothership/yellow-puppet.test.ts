import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { BACK, type CoverSide, type CoverStance } from '@/lib/art/cover-poses';
import { DEFAULT_BUILD, type RobotBuild, STARTS } from '@/lib/art/robot-build';
import { Gunman, type GunmanState } from './detective-gunman';
import { YellowPuppet } from './yellow-puppet';

const DT = 1 / 60;
const enter = (stance: CoverStance, side: CoverSide = 0, out = 0, build?: RobotBuild) => {
  const him = new Gunman(null, new YellowPuppet(null, false, build));
  const yaw = stance === 'low' || stance === 'wall' ? Math.PI : 0;
  const s: GunmanState = { stance, side, out, aim: { yaw, pitch: 0 }, move: [0, 0] };
  for (let t = 0; t < 1; t += DT) him.update(DT, s);
  him.group.updateMatrixWorld(true);
  return him;
};
const at = (o: THREE.Object3D) => o.getWorldPosition(new THREE.Vector3());

describe('the yellow robot in the detective’s poses', () => {
  it('hides whole behind a low rock and a wall, out of the stone', () => {
    const low = new THREE.Box3().setFromObject(enter('low', 1).puppet.rig.root, true);
    // His two antennas may show; his head does not.
    expect(low.max.y).toBeLessThan(1.3);
    expect(enter('low', 1).eye().y).toBeLessThan(1);
    expect(low.min.z).toBeGreaterThan(-BACK - 0.16);
    expect(enter('wall', 1).eye().y).toBeLessThan(1.9);
  });

  it('has the gun in his fist and both feet on the floor wherever he is', () => {
    for (const stance of ['stand', 'crouch', 'wall', 'low'] as const)
      for (const out of [0, 1]) {
        const him = enter(stance, 0, out);
        const { arms, legs } = him.puppet.rig.joints;
        expect(at(arms[1].tip).distanceTo(at(him.gun.group))).toBeLessThan(0.17);
        for (const l of legs) {
          expect(at(l.tip).y).toBeGreaterThan(0.02);
          expect(at(l.tip).y).toBeLessThan(0.24);
        }
      }
  });

  it('comes out over the rock and points where he aims', () => {
    const { at: tip, way } = enter('low', 0, 1).muzzle();
    expect(tip.y).toBeGreaterThan(1.2);
    expect(way.z).toBeLessThan(-0.99);
  });

  it('leans round either edge until the gun clears it', () => {
    for (const side of [1, -1] as const)
      expect(enter('wall', side, 1).muzzle().at.x * side).toBeGreaterThan(0.36);
  });
});

describe('the robot you built in the detective’s poses', () => {
  const built: [string, RobotBuild][] = [
    ...STARTS.map((s): [string, RobotBuild] => [s.name, { ...DEFAULT_BUILD, ...s.build }]),
    ['slim', { ...DEFAULT_BUILD, build: 'slim', cut: 'boots' }],
    ['big in a cape', { ...DEFAULT_BUILD, build: 'big', cut: 'boots', back: 'cape' }],
    ['in a long coat', { ...DEFAULT_BUILD, coat: 'captain' }],
  ];

  // One robot to a test: a caped one takes seconds in the coverage job.
  const each = built.flatMap(([name, build]) =>
    (['stand', 'crouch', 'low'] as const).map((stance) => ({ name, build, stance })),
  );
  it.each(each)('$name, $stance: gun in his fist, feet on the floor, head behind the stone', ({
    build,
    stance,
  }) => {
    const him = enter(stance, 0, 0, build);
    const { arms, legs } = him.puppet.rig.joints;
    expect(at(arms[1].tip).distanceTo(at(him.gun.group))).toBeLessThan(0.17);
    for (const l of legs) {
      expect(at(l.tip).y).toBeGreaterThan(0.02);
      expect(at(l.tip).y).toBeLessThan(0.24);
    }
    if (stance === 'low') expect(him.eye().y).toBeLessThan(1);
  });
});
