/**
 * The Scavengers (components/scavengers/raid.ts) as what comes at you in the story
 * (docs/specs/drive-story.md, "How they fight"): they run, swing, leap, aim, and fall. The line of a gun
 * is drawn before it goes off, so that you can step out of it.
 */

import * as THREE from 'three';
import { reelOf } from '@/components/ride/reel';
import { buildRaider, type RaiderBody, type RaiderLook } from '@/components/scavengers/raid';
import { inAir } from '@/components/space/mars-air';
import type { Foe, Vec2 } from '@/lib/art/lizard-ride';
import { BLOW, DOWN_TIME, PISTOL, POUNCE, type RaiderKind, UP_AGAIN } from '@/lib/art/raiders';
import type { FoeView } from './termite';

const MEN: RaiderLook[] = ['bat', 'wrench', 'saw', 'magpie'];
export const raiderLook = (kind: RaiderKind, look: number): RaiderLook =>
  kind === 'scavenger' ? MEN[look % MEN.length] : kind;

/** How far the line of his aim is seen (m), and how long the shot itself (s). */
const LINE = 46;
const FLASH = 0.12;
/** Metres a second at a full run. */
const PACE = 5.5;
const ease = (k: number) => {
  const u = Math.max(0, Math.min(1, k));
  return u * u * (3 - 2 * u);
};

export interface RaiderView extends FoeView {
  readonly body: RaiderBody;
}

/** How far he lies on his back, 0 to 1. */
export function lying(c: Pick<Foe, 'state' | 'since' | 'raider'>): number {
  if (c.state === 'pop') return ease(c.since / 0.45);
  if (c.raider?.act !== 'floored') return 0;
  return 1 - ease((c.since - UP_AGAIN + 0.7) / 0.7);
}

/** Lays somebody on his back: `down` 0 stands, 1 lies. */
export function layDown(g: THREE.Object3D, down: number, y: number, yaw: number) {
  g.rotation.set(-down * 1.5, yaw, 0, 'YXZ');
  g.position.y = y + 0.24 * down;
}

export function buildRaiderMan(
  kind: RaiderKind,
  env: THREE.Texture | null,
  look: number,
  fine = true,
): RaiderView {
  const body = buildRaider(raiderLook(kind, look), env, fine);
  dressed(body.group);
  const group = new THREE.Group();
  group.add(body.group);
  const line = kind === 'gunner' ? aimLine() : null;
  if (line) group.add(line.mesh);
  let id: number | null = null;
  let last: Vec2 = [0, 0];
  let walk = 0;
  let clock = 0;
  return {
    group,
    kind,
    body,
    update(_t, c, _floor, dt) {
      if (c.id !== id) {
        id = c.id;
        last = c.pos;
        walk = 0;
        clock = look * 1.7;
      }
      const speed = dt > 0 ? Math.hypot(c.pos[0] - last[0], c.pos[1] - last[1]) / dt : 0;
      last = c.pos;
      const act = c.state === 'pop' ? 'floored' : (c.raider?.act ?? 'come');
      const runs = act === 'pounce' || act === 'floored' ? 0 : Math.min(1.2, speed / PACE);
      walk += (runs - walk) * (1 - Math.exp(-10 * dt));
      clock += dt * (1 + 0.7 * walk);
      const down = lying(c);
      // Once it is over the sand takes him back.
      const under = c.state === 'pop' ? Math.max(0, c.since / DOWN_TIME - 0.75) * 4 : 0;
      group.position.set(c.pos[0], 0, c.pos[1]);
      layDown(group, down, c.y - under, c.yaw);
      body.update(clock, walk, {
        blow: act === 'blow' ? Math.min(1, c.since / BLOW[kind].time) : null,
        aims: act === 'aim' || (act === 'rest' && kind === 'gunner' && c.since < 0.5),
        leaps: act === 'pounce' && c.since > POUNCE.wind * 0.4,
        reel: reelOf(c),
      });
      if (!line) return;
      line.show(
        act === 'aim' ? c.since / PISTOL.aim : 0,
        act === 'rest' && c.since < FLASH && c.state !== 'pop',
      );
      // It leaves by the mouth of his gun.
      const tip = line.mesh.visible && body.muzzle();
      if (tip) line.mesh.position.y = group.worldToLocal(tip).y;
    },
    dispose() {
      line?.mesh.geometry.dispose();
      line?.mat.dispose();
      body.dispose();
    },
  };
}

/** In the Mars air, with a shadow, and drawn wherever his bones take him. */
export function dressed(g: THREE.Object3D) {
  g.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const m = o.material as THREE.Material;
    o.castShadow = !m.transparent;
    o.frustumCulled = false;
    if (m instanceof THREE.MeshStandardMaterial && !m.userData.air) inAir(m, { ownSand: true });
  });
}

/** A thread of red light where his shot will go: thin at first, then bright, then the shot. */
function aimLine() {
  const mat = new THREE.MeshBasicMaterial({
    color: '#ff4a26',
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, LINE), mat);
  mesh.position.set(0, 1.62, LINE / 2 + 0.9);
  mesh.name = 'aim';
  mesh.visible = false;
  mesh.frustumCulled = false;
  return {
    mesh,
    mat,
    show(u: number, shot: boolean) {
      mesh.visible = u > 0 || shot;
      if (!mesh.visible) return;
      // Still for its last part: then it is brightest.
      const still = u > PISTOL.follow;
      const wide = shot ? 0.12 : still ? 0.035 : 0.018;
      mesh.scale.set(wide, wide, 1);
      mat.color.set(shot ? '#ffd9a0' : '#ff4a26');
      mat.opacity = shot ? 1 : still ? 0.95 : 0.25 + 0.4 * u;
    },
  };
}
