import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Arcs, Limb, type Loose, Shards, tumble } from './wreck';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const flat = () => 0;

describe('what comes off', () => {
  it('flies, bounces and comes to rest on the ground', () => {
    const o: Loose = {
      at: V(0, 1, 0),
      turn: new THREE.Quaternion(),
      vel: V(2, 3, 0),
      spin: V(5, 0, 0),
      r: 0.1,
      still: false,
    };
    let struck = 0;
    for (let i = 0; i < 200; i++) if (tumble(o, 1 / 60, flat)) struck++;
    expect(struck).toBeGreaterThan(1);
    expect(o.still).toBe(true);
    expect(o.at.y).toBeCloseTo(0.1, 6);
    expect(o.at.x).toBeGreaterThan(1);
    expect(tumble(o, 1 / 60, flat)).toBe(false);
  });

  it('stands still while time does', () => {
    const o: Loose = {
      at: V(0, 1, 0),
      turn: new THREE.Quaternion(),
      vel: V(2, 3, 0),
      spin: V(),
      r: 0.1,
      still: false,
    };
    tumble(o, 0, flat);
    expect(o.at.toArray()).toEqual([0, 1, 0]);
  });

  it('keeps its bones together, wherever the body goes', () => {
    const group = new THREE.Group();
    const [a, b] = [new THREE.Bone(), new THREE.Bone()];
    a.position.set(0, 1, 0);
    b.position.set(0, 0.6, 0);
    const limb = new Limb([a, b], group, V(0, -0.2, 0), V(1, 2, 0), V(0, 0, 4), 0.05);
    for (let i = 0; i < 200; i++) {
      group.position.x += 0.01;
      limb.update(1 / 60, flat);
    }
    expect(a.position.distanceTo(b.position)).toBeCloseTo(0.4, 5);
    // Left where it fell, while the group went on.
    const x = group.position.x + a.position.x;
    group.position.x += 5;
    limb.update(1 / 60, flat);
    expect(group.position.x + a.position.x).toBeCloseTo(x, 5);
  });

  it('bursts plates that lie about for a while and are gone', () => {
    const s = new Shards(null, 12, () => 0.5);
    const size = () => {
      const m = new THREE.Matrix4();
      s.mesh.getMatrixAt(0, m);
      return V().setFromMatrixScale(m).x;
    };
    expect(size()).toBe(0);
    s.burst(V(0, 1, 0), 20, 3, V(0, 1, 0));
    s.draw(1 / 30, flat);
    expect(size()).toBeGreaterThan(0.01);
    for (let i = 0; i < 400; i++) s.draw(1 / 30, flat);
    expect(size()).toBe(0);
    s.burst(V(0, 1, 0), 1, 3, V(0, 1, 0));
    s.clear();
    s.draw(0, flat);
    expect(size()).toBe(0);
  });
});

describe('electricity on torn wires', () => {
  it('jumps from where they hang out, rests in between, and goes out', () => {
    let next = 0;
    const arcs = new Arcs(2, () => next);
    const drawn = () => {
      const m = new THREE.Matrix4();
      let n = 0;
      for (let i = 0; i < arcs.mesh.count; i++) {
        arcs.mesh.getMatrixAt(i, m);
        if (Math.abs(m.determinant()) > 1e-12) n++;
      }
      return n;
    };
    const wire = [new THREE.Vector3(1, 2, 3)];
    expect(drawn()).toBe(0);
    arcs.update(0.1, wire);
    expect(drawn()).toBe(arcs.mesh.count / 2);
    next = 0.9;
    arcs.update(0.1, wire);
    expect(drawn()).toBe(0);
    arcs.dispose();
  });
});
