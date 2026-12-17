/**
 * The pit robot (docs/specs/drive-robots.md, "At the start of a race"): Spindle, the one-wheeled
 * robot with the fin and fire goggles, rolls round your vehicle on the grid while the race intro
 * runs, rolls out of the way when the lights start, waves you off, and is gone once you race.
 * Anchored to where the vehicle starts, so you leave it behind.
 */

import * as THREE from 'three';

import { buildRobot, type RobotView } from '@/components/drive/robots';
import { pitPose, robotById } from '@/lib/art/robots';

/** Its size beside the vehicles (full size: 1.7 m, a head taller than the ship). */
export const PIT_SCALE = 1;

export interface PitAnchor {
  /** World position of the vehicle's middle on the ground, and its heading (rad). */
  x: number;
  y: number;
  ground: number;
  h: number;
  /** Half the vehicle's width and length (m), so the robot circles clear of it. */
  halfW: number;
  halfL: number;
}

export class PitRobot {
  readonly group = new THREE.Group();
  private readonly robot: RobotView;
  private anchor: PitAnchor | null = null;
  private t = 0;

  constructor() {
    this.robot = buildRobot(robotById('spindle'));
    this.robot.group.scale.setScalar(PIT_SCALE);
    this.group.add(this.robot.group);
    this.group.visible = false;
  }

  /** Sets it rolling round a vehicle that has just been placed on the grid. */
  start(anchor: PitAnchor) {
    this.anchor = anchor;
    this.t = 0;
  }

  /** Gone (the race is on, or there is no intro). */
  stop() {
    this.anchor = null;
    this.group.visible = false;
  }

  /**
   * Moves it on. sinceLights: seconds since the countdown began, null while waiting. ox, oy: the
   * scene's origin (world x, y), as the engine draws everything relative to the camera.
   */
  update(dt: number, sinceLights: number | null, ox: number, oy: number) {
    const a = this.anchor;
    if (!a) return;
    this.t += dt;
    const leftAt = sinceLights === null ? null : this.t - sinceLights;
    const p = pitPose(this.t, leftAt, a.halfW + 1.1, a.halfL + 1.1);
    // The ship's frame: its forward is local +z once turned by h + π/2 (as the vehicles are).
    this.group.position.set(a.x - ox, a.ground, -(a.y - oy));
    this.group.rotation.set(0, a.h + Math.PI / 2, 0);
    this.group.visible = true;
    const r = this.robot;
    r.group.position.set(p.x, 0, p.z);
    r.group.rotation.y = p.yaw;
    r.update(this.t, p.walk);
    // Waving: the right arm up, the forearm swinging.
    const j = r.joints;
    j.shoulderR.rotation.x = j.shoulderR.rotation.x * (1 - p.wave) - 2.7 * p.wave;
    j.shoulderR.rotation.z = -0.3 * p.wave;
    j.elbowR.rotation.z = p.wave * (0.5 * Math.sin(this.t * 9) - 0.2);
    j.head.rotation.y = j.head.rotation.y * (1 - p.wave);
  }

  dispose() {
    this.robot.dispose();
  }
}
