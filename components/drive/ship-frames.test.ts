import * as THREE from 'three';
import { describe, expect, it } from 'vitest';

import {
  buildFrame,
  buildTail,
  edgeCurve,
  loft,
  nacelle,
  pylon,
  type Station,
  smoothStations,
  TAIL_AT,
} from './ship-frames';

const mats = () => ({
  paint: new THREE.MeshStandardMaterial(),
  dark: new THREE.MeshStandardMaterial(),
  trim: new THREE.MeshStandardMaterial(),
  light: new THREE.MeshBasicMaterial(),
});

const pebble: Station[] = [
  { z: 1, w: 0, top: 0, bot: 0, y: 0 },
  { z: 0, w: 1, top: 0.5, bot: 0.3, y: 0.2 },
  { z: -1, w: 0, top: 0, bot: 0, y: 0 },
];

describe('loft', () => {
  it('draws a closed body through its stations, its faces pointing outward', () => {
    const g = loft(pebble, 2, 8);
    const pos = g.getAttribute('position');
    const nrm = g.getAttribute('normal');
    expect(pos.count).toBe(3 * 9);
    // The middle ring's top point (a quarter turn round) sits at y + top and faces up.
    const top = 9 + 2;
    expect(pos.getY(top)).toBeCloseTo(0.7);
    expect(nrm.getY(top)).toBeGreaterThan(0.9);
    // Its side point faces out to the side.
    expect(nrm.getX(9)).toBeGreaterThan(0.9);
  });

  it('joins the seam so the surface reads as one piece', () => {
    const g = loft(pebble, 2, 8);
    const nrm = g.getAttribute('normal');
    expect(nrm.getX(9)).toBeCloseTo(nrm.getX(9 + 8));
    expect(nrm.getY(9)).toBeCloseTo(nrm.getY(9 + 8));
  });
});

describe('smoothStations and edgeCurve', () => {
  it('resamples through the control stations, never below zero', () => {
    const s = smoothStations(pebble, 11);
    expect(s).toHaveLength(11);
    expect(s[0].z).toBeCloseTo(1);
    expect(s[10].z).toBeCloseTo(-1);
    expect(s[5].w).toBeCloseTo(1);
    for (const st of s) expect(Math.min(st.w, st.top, st.bot)).toBeGreaterThanOrEqual(0);
  });

  it('follows the widest line on the side asked for', () => {
    const c = edgeCurve(smoothStations(pebble, 11), -1);
    expect(c.getPoint(0.5).x).toBeLessThan(-0.9);
  });
});

describe('buildFrame', () => {
  it('builds each frame with at least one light line', () => {
    for (const frame of ['manta', 'dart', 'catamaran', 'wedge'] as const) {
      const body = new THREE.Group();
      const m = mats();
      buildFrame(frame, body, m);
      let lines = 0;
      body.traverse((o) => {
        if (o instanceof THREE.Mesh && o.material === m.light) lines++;
      });
      expect(lines).toBeGreaterThan(0);
    }
  });

  it('joins the Bridge tail’s back fins with a floating wing above them', () => {
    const body = new THREE.Group();
    const m = mats();
    buildTail('bridge', 'dart', body, m);
    body.updateMatrixWorld(true);
    const boxes = body.children.map((c) => new THREE.Box3().setFromObject(c));
    const fins = boxes.slice(0, 4);
    const wing = boxes[4];
    // The wing spans both back fins and sits on their tops, clear of the hull below.
    expect(wing.min.x).toBeLessThan(Math.min(...fins.map((f) => f.min.x)) + 0.2);
    expect(wing.max.x).toBeGreaterThan(Math.max(...fins.map((f) => f.max.x)) - 0.2);
    expect(wing.min.y).toBeGreaterThan(TAIL_AT.dart.y + 0.5);
  });
});

describe('nacelle and pylon', () => {
  it('lights the intake and the nozzle', () => {
    const pod = new THREE.Group();
    const m = mats();
    nacelle(pod, m);
    const rings = pod.children.filter((c) => c instanceof THREE.Mesh && c.material === m.light);
    expect(rings.map((r) => Math.sign(r.position.z))).toEqual([1, -1]);
  });

  it('reaches from the pod to the hull', () => {
    const p = pylon(-1, 0, new THREE.MeshStandardMaterial());
    expect(p.position.x).toBeCloseTo(-0.5);
    expect(p.scale.x).toBeGreaterThan(0.5);
  });
});
