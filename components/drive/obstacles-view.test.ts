import * as THREE from 'three';
import { describe, expect, it } from 'vitest';

import { makeTrack, NEON_TRACK } from '@/lib/art/track';

import { OBSTACLE_COLOUR, ObstaclesView } from './obstacles-view';

describe('the obstacles as you see them', () => {
  it('stands a pylon with three bands and a cap for each obstacle near you, and none off', () => {
    const tr = makeTrack(NEON_TRACK);
    const view = new ObstaclesView();
    const list = NEON_TRACK.obstacles?.(1500, 2000) ?? [];
    expect(list.length).toBeGreaterThan(0);
    view.update(tr, list, 0, 0, 0);
    const [cores, light] = view.group.children as THREE.InstancedMesh[];
    expect(cores.count).toBe(list.length);
    expect(light.count).toBe(list.length * 4);
    view.update(null, list, 0, 0, 0);
    expect(cores.count).toBe(0);
    view.dispose();
  });

  it('breathes slowly in the one danger colour, never blinking off', () => {
    const tr = makeTrack(NEON_TRACK);
    const view = new ObstaclesView();
    const light = view.group.children[1] as THREE.InstancedMesh;
    const mat = light.material as THREE.MeshBasicMaterial;
    const hue = (c: THREE.Color) => c.getHSL({ h: 0, s: 0, l: 0 }).h;
    const seen: number[] = [];
    for (let t = 0; t < 2.4; t += 0.2) {
      view.update(tr, [], 0, 0, t);
      seen.push(mat.color.r);
      expect(hue(mat.color)).toBeCloseTo(hue(new THREE.Color(OBSTACLE_COLOUR)), 3);
    }
    expect(Math.min(...seen)).toBeGreaterThan(0.6 * Math.max(...seen));
    view.dispose();
  });

  it('keeps the dark gloss unless a world skins the cores; the bands stay red (Fiji, 2026-12-05)', () => {
    const tr = makeTrack(NEON_TRACK);
    const view = new ObstaclesView();
    const list = NEON_TRACK.obstacles?.(1500, 2000) ?? [];
    const cores = view.group.children[0] as THREE.InstancedMesh;
    const c = new THREE.Color();
    view.update(tr, list, 0, 0, 0);
    cores.getColorAt(0, c);
    expect(c.getHex()).toBe(new THREE.Color(0x120a0c).getHex());
    view.update(tr, list, 0, 0, 0, () => 0xb89a78);
    cores.getColorAt(0, c);
    expect(c.getHex()).toBe(new THREE.Color(0xb89a78).getHex());
    const mat = (view.group.children[1] as THREE.InstancedMesh).material as THREE.MeshBasicMaterial;
    expect(mat.color.r).toBeGreaterThan(mat.color.b);
    view.dispose();
  });
});
