import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { GLOWS, statue } from './statue';

const part = (g: THREE.BufferGeometry, name: string, x: number, y: number, colour = '#ffffff') => {
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: colour, metalness: 1 }));
  m.userData.part = name;
  m.position.set(x, y, 0);
  return m;
};
const body = () =>
  new THREE.Group().add(
    part(new THREE.SphereGeometry(0.3, 60, 40), 'chest metal', 0, 1.5, '#ff0000'),
    part(new THREE.CylinderGeometry(0.08, 0.08, 1, 40, 20), 'trousers weave', 0.12, 0.5),
    part(new THREE.CylinderGeometry(0.08, 0.08, 1, 40, 20), 'trousers weave', -0.12, 0.5),
  );

describe('somebody seen from afar', () => {
  it('has the same size and colours with far fewer corners', () => {
    const b = body();
    const g = statue(b, 0.06);
    let was = 0;
    b.traverse((o) => {
      if (o instanceof THREE.Mesh) was += o.geometry.index.count;
    });
    expect((g.index as THREE.BufferAttribute).count).toBeLessThan(was / 3);
    g.computeBoundingBox();
    const box = g.boundingBox as THREE.Box3;
    expect(box.max.y).toBeCloseTo(1.8, 1);
    expect(box.min.y).toBeCloseTo(0, 1);
    const { position: p, color: c } = g.attributes;
    for (let i = 0; i < p.count; i++) if (p.getY(i) > 1.3) expect(c.getY(i)).toBe(0);
  });

  it('keeps the two legs apart, and nothing else walks', () => {
    const { position: p, aLeg } = statue(body(), 0.06).attributes;
    const legs = new Set<number>();
    for (let i = 0; i < p.count; i++) {
      if (p.getY(i) > 1.1) expect(aLeg.getX(i)).toBe(0);
      else if (aLeg.getX(i)) {
        legs.add(aLeg.getX(i));
        expect(Math.sign(p.getX(i))).toBe(aLeg.getX(i));
      }
    }
    expect([...legs].sort()).toEqual([-1, 1]);
  });

  it('faces outward all over', () => {
    const g = statue(body(), 0.06);
    const { position: p, normal: n } = g.attributes;
    for (let i = 0; i < p.count; i++)
      if (p.getY(i) > 1.25)
        expect(p.getX(i) * n.getX(i) + p.getZ(i) * n.getZ(i)).toBeGreaterThanOrEqual(-1e-6);
  });

  it('keeps a thin bar of light, and not the glow in the air round it', () => {
    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(0.15, 0.014, 0.014, 12, 2, 2),
      new THREE.MeshBasicMaterial({ color: '#ffffff' }),
    );
    const haze = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1, 8, 8),
      new THREE.MeshBasicMaterial({ blending: THREE.AdditiveBlending }),
    );
    const g = statue(new THREE.Group().add(bar, haze), 0.06);
    g.computeBoundingBox();
    const size = (g.boundingBox as THREE.Box3).getSize(new THREE.Vector3());
    expect(size.x).toBeGreaterThan(0.14);
    expect(size.x).toBeLessThan(0.25);
    expect(size.y).toBeGreaterThan(0.014);
    const { aShine } = g.attributes;
    for (let i = 0; i < aShine.count; i++) expect(aShine.getX(i)).toBe(GLOWS);
  });

  it('gives printed cloth the middling colour of its print', () => {
    const texels = new Uint8Array(4 * 122).map((_, i) => [255, 0, 0, 255][i % 4]);
    const map = new THREE.DataTexture(texels, 122, 1);
    map.colorSpace = THREE.SRGBColorSpace;
    const shirt = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1, 4, 4, 4),
      new THREE.MeshStandardMaterial({ map }),
    );
    const first = (prints: boolean) => {
      const g = statue(new THREE.Group().add(shirt), 0.06, undefined, prints);
      return [...g.attributes.color.array.slice(0, 3)];
    };
    expect(first(true)).toEqual([1, 0, 0]);
    expect(first(false)).toEqual([1, 1, 1]);
  });

  it('leaves out what is cut away', () => {
    const one = () => {
      const g = new THREE.PlaneGeometry(1, 1, 20, 20);
      g.setAttribute('aOn', g.attributes.uv);
      return part(g, 'poncho weave', 0, 1);
    };
    const [whole, cut] = [one(), one()];
    cut.userData.open = (u: number) => u < 0.5;
    const count = (o: THREE.Object3D) => statue(o, 0.05).index?.count ?? 0;
    expect(count(cut)).toBeLessThan(count(whole) * 0.6);
  });
});
