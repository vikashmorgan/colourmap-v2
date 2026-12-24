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

  it.each(['split', 'drill'] as const)('makes the great crystals on the %s rock solid', (kind) => {
    const plan = OUTPOSTS.find((o) => o.kind === kind);
    const station = view.group.children.find((c) => c.userData.outpost === kind);
    if (!plan || !station) throw new Error(`no ${kind}`);
    view.choose(kind);
    view.update(0, new THREE.PerspectiveCamera());
    const m = new THREE.Matrix4();
    let great = 0;
    station.traverse((o) => {
      if (!(o instanceof THREE.InstancedMesh) || !o.userData.crystals) return;
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, m);
        if (m.getMaxScaleOnAxis() < 40) continue;
        great++;
        // A third of the way up it, where it is thickest.
        const [x, y, z] = new THREE.Vector3(0, 0.35, 0).applyMatrix4(m).toArray();
        const solid = plan.balls.some(([a, b, c, r]) => Math.hypot(a - x, b - y, c - z) < r / 2);
        expect(solid, `${x} ${y} ${z}`).toBe(true);
      }
    });
    expect(great).toBeGreaterThanOrEqual(2);
    view.choose('all');
  });

  it('draws each station in a handful of pieces, light enough for a phone', () => {
    for (const s of view.group.children) {
      let pieces = 0;
      let gems = 0;
      let corners = 0;
      s.traverseVisible((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        if (o instanceof THREE.InstancedMesh || o.userData.auras) gems++;
        else pieces++;
        const { index, attributes } = o.geometry;
        const many = o instanceof THREE.InstancedMesh ? o.count : 1;
        corners += (index?.count ?? attributes.position.count) * many;
      });
      expect(pieces).toBeLessThanOrEqual(7);
      // Its crystals: one piece for each colour and shape.
      expect(gems).toBeLessThanOrEqual(12);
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
