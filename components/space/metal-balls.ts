/**
 * The metal balls of the start menu (docs/specs/drive-space.md, "Round 40"; asked 2026-12-25: "Loves
 * the diff metal balls … that we swiped left right and texture we had"): every ship metal as a ball,
 * rendered once in the ships' own materials and light, so a ball shows just what the ship will wear.
 */

import * as THREE from 'three';
import { hullMaterial } from '@/components/drive/vehicles';
import { SHIP_COLOURS, type ShipWear } from '@/lib/art/space-paint';
import { dropPictures, letGo } from './let-go';
import { spaceEnv } from './props';
import { shipHull, weather } from './ship-paint';

/** The sheet's columns, and its rows: ball n sits in column n % cols, row floor(n / cols). */
export const SHEET = { cols: 5, rows: Math.ceil(SHIP_COLOURS.length / 5) };
/** Pixels a ball: sharp at 72 px on a phone's screen. */
const BALL_PX = 192;

/** Every ball in one finish, in the sheet's grid. */
export function ballScene(wear: ShipWear, env: THREE.Texture | null): THREE.Scene {
  const scene = new THREE.Scene();
  const sun = new THREE.DirectionalLight('#ffe2b8', 2.2);
  sun.position.set(-3, 5, 6);
  scene.add(sun, new THREE.HemisphereLight('#a89480', '#1a120c', 0.7));
  SHIP_COLOURS.forEach((c, i) => {
    const ball = new THREE.Group();
    ball.add(
      new THREE.Mesh(new THREE.SphereGeometry(0.47, 48, 32), hullMaterial(shipHull(c.id), env)),
    );
    // Marks as large on the ball as on a piece of the ship, a different piece for each.
    ball.children[0].rotation.set(0.4, i * 0.9, 0);
    weather(ball, { finish: wear, scale: 2.6 });
    ball.position.set((i % SHEET.cols) + 0.5, -Math.floor(i / SHEET.cols) - 0.5, 0);
    scene.add(ball);
  });
  return scene;
}

/** Renders one finish's sheet of balls as a picture. Throws where there is no WebGL. */
export function drawBalls(wear: ShipWear): string {
  const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  r.setSize(SHEET.cols * BALL_PX, SHEET.rows * BALL_PX, false);
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.25;
  const env = spaceEnv(r);
  const scene = ballScene(wear, env);
  const cam = new THREE.OrthographicCamera(0, SHEET.cols, 0, -SHEET.rows, 0.1, 10);
  cam.position.z = 5;
  r.render(scene, cam);
  const url = r.domElement.toDataURL('image/webp', 0.9);
  dropPictures(r, scene);
  scene.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    o.geometry.dispose();
    o.material.dispose();
  });
  env.dispose();
  // Phones allow only a few live contexts: this one is given back.
  letGo(r);
  return url;
}

const drawn = new Map<ShipWear, string>();

/** The sheet for a finish, drawn the first time it is asked for. */
export function ballSheet(wear: ShipWear): string {
  let url = drawn.get(wear);
  if (!url) {
    url = drawBalls(wear);
    drawn.set(wear, url);
  }
  return url;
}
