import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { OUTPOST_KINDS, OUTPOSTS } from '@/lib/art/space-outposts';
import { outposts } from './outposts';

const shown = (g: THREE.Group) =>
  g.children.filter((c) => c.visible).map((c) => c.userData.outpost);

describe('the outposts in the field', () => {
  const view = outposts();

  it('builds nothing until it is wanted, then shows only what was chosen', () => {
    expect(view.group.children).toHaveLength(0);
    view.choose('ring');
    expect(shown(view.group)).toEqual(['ring']);
    view.choose('all');
    expect(shown(view.group).sort()).toEqual([...OUTPOST_KINDS].sort());
    // Built once and kept.
    expect(view.group.children).toHaveLength(OUTPOST_KINDS.length);
    view.choose('town');
    expect(shown(view.group)).toEqual(['town']);
    view.choose('none');
    expect(shown(view.group)).toEqual([]);
    view.choose('all');
    expect(view.group.children).toHaveLength(OUTPOST_KINDS.length);
  });

  it('draws each station in a handful of pieces, light enough for a phone', () => {
    for (const s of view.group.children) {
      let pieces = 0;
      let corners = 0;
      s.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        pieces++;
        corners += o.geometry.index?.count ?? 0;
      });
      expect(pieces).toBeLessThanOrEqual(7);
      expect(corners / 3).toBeLessThan(120000);
    }
  });

  it('has a gold dome in some places, never in all', () => {
    const golden = view.group.children.filter((s) => {
      let gold = false;
      s.traverse((o) => {
        if (o.userData.gold) gold = true;
      });
      return gold;
    });
    expect(golden.length).toBeGreaterThan(2);
    expect(golden.length).toBeLessThan(OUTPOST_KINDS.length);
    // The dome ship keeps its own copper.
    expect(golden.map((s) => s.userData.outpost)).not.toContain('ship');
  });

  it('stands each where its plan says, inside its reach', () => {
    view.group.updateMatrixWorld(true);
    for (const o of OUTPOSTS) {
      const s = view.group.children.find((c) => c.userData.outpost === o.kind) as THREE.Group;
      const at = new THREE.Vector3(...o.pos);
      expect(s.position.distanceTo(at)).toBeLessThan(0.01);
      const p = new THREE.Vector3();
      let far = 0;
      s.traverse((m) => {
        if (!(m instanceof THREE.Mesh) || m.userData.halos) return;
        const a = m.geometry.attributes.position;
        for (let i = 0; i < a.count; i += 7)
          far = Math.max(
            far,
            p.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld).distanceTo(at),
          );
      });
      expect(far).toBeLessThan(o.reach);
    }
  });

  it('gives the dome ship a round stern, not a square block', () => {
    const ship = view.group.children.find((c) => c.userData.outpost === 'ship') as THREE.Object3D;
    ship.updateMatrixWorld(true);
    const home = ship.matrixWorld.clone().invert();
    // How far the shoulder reaches from the hull's middle line, looked at from behind.
    const reach = new Array(12).fill(0);
    const p = new THREE.Vector3();
    ship.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const at = o.geometry.getAttribute('position');
      for (let i = 0; i < at.count; i++) {
        p.fromBufferAttribute(at, i).applyMatrix4(o.matrixWorld).applyMatrix4(home);
        if (p.x > -126 || p.x < -134) continue;
        const turn = (Math.atan2(p.y, p.z) / (2 * Math.PI) + 1) % 1;
        const k = Math.floor(turn * 12) % 12;
        reach[k] = Math.max(reach[k], Math.hypot(p.y, p.z));
      }
    });
    expect(Math.min(...reach)).toBeGreaterThan(28);
    expect(Math.max(...reach) / Math.min(...reach)).toBeLessThan(1.12);
  });

  it('turns the drill as time passes', () => {
    const drill = view.group.children.find((c) => c.userData.outpost === 'drill') as THREE.Group;
    const turned = () => drill.children.map((c) => c.rotation.y);
    view.update(0);
    const before = turned();
    view.update(2);
    expect(turned()).not.toEqual(before);
  });
});
