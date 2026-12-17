import * as THREE from 'three';
import { describe, expect, it } from 'vitest';

import { PitRobot } from './pit-robot';

const anchor = { x: 10, y: 20, ground: 2, h: 0, halfW: 2, halfL: 3 };

describe('PitRobot', () => {
  it('is hidden until a race starts', () => {
    const pit = new PitRobot();
    pit.update(0.1, null, 0, 0);
    expect(pit.group.visible).toBe(false);
    pit.dispose();
  });

  it('circles clear of the vehicle on the grid, in scene coordinates', () => {
    const pit = new PitRobot();
    pit.start(anchor);
    for (let i = 0; i < 20; i++) {
      pit.update(0.2, null, 4, 5);
      expect(pit.group.visible).toBe(true);
      expect(pit.group.position.toArray()).toEqual([6, 2, -15]);
      const robot = pit.group.children[0];
      const local = new THREE.Vector2(robot.position.x / 3.1, robot.position.z / 4.1);
      expect(local.length()).toBeCloseTo(1);
    }
    pit.dispose();
  });

  it('raises an arm to wave once it has rolled aside, and is gone when stopped', () => {
    const pit = new PitRobot();
    pit.start(anchor);
    pit.update(1, null, 0, 0);
    pit.update(3, 3, 0, 0);
    const robot = pit.group.children[0];
    expect(robot.position.z).toBeCloseTo(0);
    expect(robot.name).toBe('robot-spindle');
    expect(robot.position.x).toBeCloseTo(3.1 + 2.6);
    pit.stop();
    expect(pit.group.visible).toBe(false);
    pit.dispose();
  });
});
