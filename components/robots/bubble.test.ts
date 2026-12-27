import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { HEADS, isDome, isLamp, onTop, type RobotBuild } from '@/lib/art/robot-build';
import { BIGGEST, glassBubble, roomFor } from './bubble';
import { robotHead } from './head';
import { shop } from './kit';
import { TONES } from './tones';

const headed = (skull: Exclude<RobotBuild['head'], 'bulb' | 'valve'>) =>
  robotHead({ skull, face: 'lone', ears: 'pebble', tone: 'rebel' }, null, false).group;

describe('the glass bubble', () => {
  it('grows with what is inside it, up to a size', () => {
    const bare = roomFor(new THREE.Group());
    const wide = new THREE.Group();
    wide.add(new THREE.Mesh(new THREE.BoxGeometry(2, 0.1, 0.1)));
    expect(bare).toBe(0.25);
    expect(roomFor(wide)).toBe(BIGGEST);
  });

  it.each(HEADS.map((h) => h.id).filter((id) => !isLamp(id)))('takes in the head "%s"', (id) => {
    const head = headed(id);
    const r = roomFor(head);
    expect(r).toBeGreaterThanOrEqual(0.25);
    expect(r).toBeLessThan(BIGGEST);
  });

  it.each(
    onTop('glass').flatMap(({ id }) => (id === 'none' || isDome(id) ? [] : [id])),
  )('has "%s" on top of the head inside it', (top) => {
    const g = robotHead(
      { skull: 'block', face: 'lone', ears: 'shell', tops: [top], covered: true, tone: 'rebel' },
      null,
      false,
    ).group;
    const high = new THREE.Box3().setFromObject(g, true).max.y;
    expect(glassBubble({ p: shop(null, false), g, t: TONES.rebel })).toBeLessThan(BIGGEST);
    expect(new THREE.Box3().setFromObject(g, true).max.y).toBeGreaterThan(high);
  });

  it('is clear, throws no shadow, and stands on a collar', () => {
    const g = headed('bell');
    const r = glassBubble({ p: shop(null, false), g, t: TONES.rebel });
    const clear: THREE.Mesh[] = [];
    g.traverse((o) => {
      if (o instanceof THREE.Mesh && o.userData.clear) clear.push(o);
    });
    expect(clear).toHaveLength(1);
    const glass = clear[0].material as THREE.Material;
    expect(glass.transparent).toBe(true);
    expect(glass.depthWrite).toBe(false);
    const box = new THREE.Box3().setFromObject(clear[0], true);
    expect(box.max.x).toBeCloseTo(r, 2);
    expect(box.min.y).toBeCloseTo(-0.2, 1);
  });
});
