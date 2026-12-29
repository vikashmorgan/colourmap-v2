import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { RING_GAP, TUNNEL_LONG, TUNNEL_SWAP, TUNNEL_TIME } from '@/lib/art/gate-tunnel';
import { gateTunnel, type TunnelView } from './gate-tunnel';

const like = new THREE.PerspectiveCamera(74, 0.5);
const piece = (v: TunnelView, kind: string) =>
  v.scene.children.find((o) => o.userData[kind]) as THREE.Mesh;
const uniform = (v: TunnelView, name: string) =>
  (piece(v, 'tunnel').material as THREE.ShaderMaterial).uniforms[name].value;

describe('the energy tunnel', () => {
  it('is straight: the view never turns, your ship before you with its nose ahead', () => {
    const v = gateTunnel(true);
    v.begin('mars');
    const way = new THREE.Vector3();
    for (let u = 0; u <= TUNNEL_TIME; u += 0.1) {
      v.update(u, u, 0, like);
      expect(v.camera.getWorldDirection(way).z).toBeCloseTo(-1);
      expect([v.camera.position.x, v.camera.position.y]).toEqual([0, 0]);
      expect(v.ship.pos.z).toBeLessThan(-10);
      // A ship's nose is its +z.
      expect(new THREE.Vector3(0, 0, 1).applyQuaternion(v.ship.turn).z).toBeLessThan(-0.95);
    }
  });

  it('starts and ends as the fight’s own camera sees it', () => {
    const v = gateTunnel(true);
    v.begin('mars');
    for (const u of [0, TUNNEL_TIME]) {
      v.update(1, u, 0, like);
      expect(v.ship.share).toBeCloseTo(0);
      expect(v.camera.fov).toBeCloseTo(like.fov);
    }
    // Then the world is all round you.
    expect(v.worldShows).toBe(true);
    v.update(1, TUNNEL_TIME / 2, 0, like);
    expect(v.ship.share).toBe(1);
    expect(v.worldShows).toBe(false);
  });

  it('starts in the haze of the gate, which is gone a moment later', () => {
    const v = gateTunnel(true);
    v.begin('mars');
    v.update(1, 0, 0, like);
    expect(uniform(v, 'uHaze')).toBe(1);
    v.update(1, TUNNEL_TIME / 2, 0, like);
    expect(uniform(v, 'uHaze')).toBe(0);
  });

  it('takes the light of where you come out', () => {
    const v = gateTunnel(true);
    v.begin('jungle');
    const jungle = uniform(v, 'uOut').getHex();
    v.begin('mars');
    expect(uniform(v, 'uOut').getHex()).not.toBe(jungle);
  });

  it('goes on while the far side still needs it: the end stays as far off, all of it comes along', () => {
    const v = gateTunnel(true);
    v.begin('mars');
    const left = () => uniform(v, 'uEnd') - uniform(v, 'uAt');
    v.update(1, TUNNEL_SWAP * 0.95, 0, like);
    const was = left();
    v.update(30, TUNNEL_SWAP * 0.95, 5000, like);
    expect(left()).toBeCloseTo(was);
    expect(uniform(v, 'uEnd')).toBeCloseTo(TUNNEL_LONG + 5000);
    expect(v.worldShows).toBe(false);
    const at = uniform(v, 'uAt');
    expect(piece(v, 'tunnel').position.z).toBeCloseTo(-at);
    expect(Math.abs(piece(v, 'rings').position.z + at)).toBeLessThan(RING_GAP + 30);
  });
});
