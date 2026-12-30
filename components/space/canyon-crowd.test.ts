import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { FOLK_POSES, readFolk } from '@/components/canyon/folk-pack';
import { MARS_GROUND } from '@/lib/art/space';
import { WATCHERS } from '@/lib/art/space-canyon-land';
import { CAMPERS } from '@/lib/art/space-canyon-sights';
import { REGULARS } from '@/lib/art/space-canyon-start';
import { TOWNSFOLK } from '@/lib/art/space-canyon-town';
import { crowdView, type Person, SEEN, TALL, watchers, whoIs } from './canyon-crowd';

const raw = readFileSync('public/models/canyon-folk.bin');
const shapes = readFolk(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length));
const people = watchers();

const meshes = (v: ReturnType<typeof crowdView>) => v.group.children as THREE.InstancedMesh[];
const drawn = (v: ReturnType<typeof crowdView>, level: string) =>
  meshes(v)
    .filter((m) => m.name.endsWith(level))
    .reduce((n, m) => n + m.count, 0);
/** From this far before the first of them (m), looking at them or away. */
const eye = (far: number, away = false) => {
  const [x, y, z] = people[0].at;
  const camera = new THREE.PerspectiveCamera();
  camera.position.set(x + far, y + MARS_GROUND + 2, z);
  camera.lookAt(away ? x + far * 2 : x, y + MARS_GROUND + 2, z);
  camera.updateMatrixWorld();
  return camera;
};

describe('the people along the canyon', () => {
  it('are all there, and each has a pose in the file', () => {
    expect(people.length).toBe(
      WATCHERS.length + TOWNSFOLK.length + REGULARS.length + CAMPERS.length,
    );
    for (const p of people) expect(FOLK_POSES[p.name].map((q) => q.mood)).toContain(p.mood);
  });

  it('gives the rifles to the guards, and none to the town', () => {
    expect(['watch', 'sentry']).toContain(whoIs({ mood: 'guard', armed: true, look: 0.3 }));
    for (let look = 0; look < 1; look += 0.05) {
      expect(['watch', 'sentry']).not.toContain(whoIs({ mood: 'lean', armed: false, look }, true));
      expect(['watch', 'sentry']).not.toContain(whoIs({ mood: 'wave', armed: true, look }));
    }
  });

  it('shows many different people', () => {
    expect(new Set(people.map((p) => p.name)).size).toBe(9);
    expect(new Set(people.map((p) => p.dye.join())).size).toBeGreaterThan(3);
  });

  it('draws nobody before the file has come', () => {
    const v = crowdView(people);
    v.update(eye(10));
    expect(v.group.children).toHaveLength(0);
  });

  it('draws the nearest in full and the rest lighter, fewer of them on a phone', () => {
    for (const [phone, most] of [
      [false, SEEN.desk],
      [true, SEEN.phone],
    ] as const) {
      const v = crowdView(people, phone);
      v.dress(shapes);
      v.update(eye(10));
      expect(drawn(v, 'near')).toBeGreaterThan(0);
      expect(drawn(v, 'near')).toBeLessThanOrEqual(most);
      expect(drawn(v, 'far')).toBeGreaterThan(0);
      for (const m of meshes(v)) expect(m.visible).toBe(m.count > 0);
    }
  });

  it('draws nobody from far off, nor who is behind you', () => {
    const v = crowdView([people[0]]);
    v.dress(shapes);
    v.update(eye(20));
    expect(drawn(v, 'near') + drawn(v, 'far')).toBe(1);
    v.update(eye(20, true));
    expect(drawn(v, 'near') + drawn(v, 'far')).toBe(0);
    v.update(eye(SEEN.far + 20));
    expect(drawn(v, 'near') + drawn(v, 'far')).toBe(0);
  });

  it('puts them where they stand, as tall as they should be', () => {
    const v = crowdView([people[0]]);
    v.dress(shapes);
    v.update(eye(20));
    const [m] = meshes(v).filter((one) => one.count);
    const at = new THREE.Matrix4();
    m.getMatrixAt(0, at);
    const box = new THREE.Box3().setFromBufferAttribute(
      m.geometry.attributes.position as THREE.BufferAttribute,
    );
    box.applyMatrix4(at);
    expect(Math.abs(box.min.y - people[0].at[1])).toBeLessThan(0.15);
    expect(box.max.y - people[0].at[1]).toBeGreaterThan(TALL * 0.85);
  });

  it('follows whoever changes what they do, leaning as they lean', () => {
    const who: Person = {
      ...people[0],
      name: 'hauler',
      mood: 'push',
      also: ['wave'],
      tilt: [0.2, 0],
    };
    const v = crowdView([who]);
    v.dress(shapes);
    const now = () =>
      meshes(v)
        .filter((m) => m.count)
        .map((m) => m.name.split(' ')[1]);
    v.update(eye(20));
    expect(now()).toEqual(['push']);
    const at = new THREE.Matrix4();
    meshes(v)
      .find((m) => m.count)
      ?.getMatrixAt(0, at);
    const up = new THREE.Vector3().setFromMatrixColumn(at, 1).normalize();
    expect(up.y).toBeCloseTo(Math.cos(0.2));
    who.mood = 'wave';
    v.update(eye(20));
    expect(now()).toEqual(['wave']);
  });
});
