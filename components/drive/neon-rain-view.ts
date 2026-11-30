/**
 * Chinatown's rain drawn (lib/art/neon-rain.ts): drops falling round the camera as additive lines,
 * bright at the head and fading to nothing along the streak, and small splashes on the road.
 */

import * as THREE from 'three';
import { dropTint, FALL, RAIN_BOX, SPLASH, splashLift, streak } from '@/lib/art/neon-rain';

export interface RainFrame {
  /** The camera (world x, y and height) and how it moves (m/s). */
  cam: { x: number; y: number; z: number };
  vel: { x: number; y: number };
  /** Which way the camera looks (rad), for where the splashes land. */
  heading: number;
  /** How much rain (0..1). */
  amount: number;
  /** The road's height under a point. */
  ground(x: number, y: number): number;
}

export interface NeonRain {
  group: THREE.Group;
  update(ox: number, oy: number, dt: number, f: RainFrame): void;
  dispose(): void;
}

export function buildNeonRain(): NeonRain {
  const N = RAIN_BOX.DROPS;
  const W = RAIN_BOX.W;
  // Each drop's place in its tile (x, y) and height in the box, its brightness and its tint.
  const drops = new Float32Array(N * 3);
  const tint = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    drops[i * 3] = Math.random() * W;
    drops[i * 3 + 1] = Math.random() * W;
    drops[i * 3 + 2] = Math.random() * RAIN_BOX.H;
    const c = dropTint(Math.random());
    const b = 0.9 + 0.8 * Math.random();
    tint.set([c[0] * b, c[1] * b, c[2] * b], i * 3);
  }
  const pos = new Float32Array(N * 6);
  const col = new Float32Array(N * 6);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage));
  const mat = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const lines = new THREE.LineSegments(geo, mat);
  lines.frustumCulled = false;
  lines.renderOrder = 9;

  // The splashes: points flicking up off the road.
  const S = SPLASH.MAX;
  const sx = new Float32Array(S);
  const sy = new Float32Array(S);
  const sz = new Float32Array(S);
  const sAge = new Float32Array(S).fill(SPLASH.LIFE + 1);
  const sCol = new Float32Array(S * 3);
  const sTint = new Float32Array(S * 3);
  const sPos = new Float32Array(S * 3);
  const sGeo = new THREE.BufferGeometry();
  sGeo.setAttribute(
    'position',
    new THREE.BufferAttribute(sPos, 3).setUsage(THREE.DynamicDrawUsage),
  );
  sGeo.setAttribute('color', new THREE.BufferAttribute(sCol, 3).setUsage(THREE.DynamicDrawUsage));
  const sMat = new THREE.PointsMaterial({
    size: 0.09,
    vertexColors: true,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const splashes = new THREE.Points(sGeo, sMat);
  splashes.frustumCulled = false;
  splashes.renderOrder = 9;

  const group = new THREE.Group();
  group.add(lines, splashes);
  let next = 0;
  let owed = 0;

  return {
    group,
    update(ox, oy, dt, f) {
      group.visible = f.amount > 0.01;
      if (!group.visible) return;
      const fall = FALL.SPEED * dt;
      const [tx, ty, tz] = streak(f.vel.x, f.vel.y);
      const live = Math.floor(N * f.amount);
      for (let i = 0; i < N; i++) {
        let z = drops[i * 3 + 2] - fall;
        if (z < 0) z += RAIN_BOX.H;
        drops[i * 3 + 2] = z;
        drops[i * 3] += FALL.WIND_X * dt;
        drops[i * 3 + 1] += FALL.WIND_Y * dt;
        if (i >= live) {
          col.fill(0, i * 6, i * 6 + 6);
          continue;
        }
        // Each drop keeps its place on a grid of tiles round the camera.
        const wx = f.cam.x + ((((drops[i * 3] - f.cam.x) % W) + W) % W) - W / 2;
        const wy = f.cam.y + ((((drops[i * 3 + 1] - f.cam.y) % W) + W) % W) - W / 2;
        const wz = f.cam.z - RAIN_BOX.H * 0.35 + z;
        const hx = wx - ox;
        const hy = wy - oy;
        pos.set([hx, wz, -hy, hx + tx, wz + tz, -(hy + ty)], i * 6);
        // Bright at the head, nothing at the tail (additive: black is clear); nearer the camera's
        // height a little brighter, so the rain reads round you rather than as a sheet.
        const near = 1 - Math.min(1, Math.abs(wz - f.cam.z) / (RAIN_BOX.H * 0.6)) * 0.5;
        col[i * 6] = tint[i * 3] * near;
        col[i * 6 + 1] = tint[i * 3 + 1] * near;
        col[i * 6 + 2] = tint[i * 3 + 2] * near;
        col[i * 6 + 3] = 0;
        col[i * 6 + 4] = 0;
        col[i * 6 + 5] = 0;
      }
      geo.attributes.position.needsUpdate = true;
      geo.attributes.color.needsUpdate = true;

      // New splashes ahead of you on the road, as many as the rain brings.
      owed += dt * 900 * f.amount;
      const ch = Math.cos(f.heading);
      const shh = Math.sin(f.heading);
      while (owed >= 1) {
        owed -= 1;
        const a = SPLASH.NEAR + Math.random() * (SPLASH.FAR - SPLASH.NEAR);
        const b = (Math.random() - 0.5) * a * 1.1;
        const x = f.cam.x + ch * a - shh * b;
        const y = f.cam.y + shh * a + ch * b;
        sx[next] = x;
        sy[next] = y;
        sz[next] = f.ground(x, y) + 0.04;
        sAge[next] = 0;
        const c = dropTint(Math.random());
        sTint.set([c[0] * 1.3, c[1] * 1.3, c[2] * 1.3], next * 3);
        next = (next + 1) % S;
      }
      for (let i = 0; i < S; i++) {
        sAge[i] += dt;
        const k = sAge[i] <= SPLASH.LIFE ? 1 - sAge[i] / SPLASH.LIFE : 0;
        sPos.set([sx[i] - ox, sz[i] + splashLift(sAge[i]), -(sy[i] - oy)], i * 3);
        sCol.set([sTint[i * 3] * k, sTint[i * 3 + 1] * k, sTint[i * 3 + 2] * k], i * 3);
      }
      sGeo.attributes.position.needsUpdate = true;
      sGeo.attributes.color.needsUpdate = true;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
      sGeo.dispose();
      sMat.dispose();
    },
  };
}
