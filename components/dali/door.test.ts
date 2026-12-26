import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { DOOR } from '@/lib/art/dali-stroll';
import { buildDoor, ROOM_PICTURE } from './door';

describe('the painted door', () => {
  it('shows nothing until he paints, then the line, then the room', () => {
    const load = vi.spyOn(THREE.TextureLoader.prototype, 'load');
    const door = buildDoor(null);
    expect(load).toHaveBeenCalledWith(ROOM_PICTURE);
    const line = door.group.children[0] as THREE.Mesh;
    const pane = door.group.children.find(
      (o) => o instanceof THREE.Mesh && o.geometry instanceof THREE.PlaneGeometry,
    ) as THREE.Mesh;
    door.update(0, 0);
    expect(door.group.visible).toBe(false);
    door.update(0.25, 0);
    expect(door.group.visible).toBe(true);
    expect(pane.visible).toBe(false);
    const drawn = line.geometry.drawRange.count;
    expect(drawn / (line.geometry.index?.count ?? 1)).toBeCloseTo(0.25);
    door.update(1, 0.5);
    expect(line.geometry.drawRange.count).toBeGreaterThan(drawn);
    expect(pane.visible).toBe(true);
    line.geometry.computeBoundingBox();
    expect(line.geometry.boundingBox?.max.y).toBeCloseTo(DOOR.tall, 0);
    door.dispose();
  });
});
