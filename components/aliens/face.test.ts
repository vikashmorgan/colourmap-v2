import { describe, expect, it } from 'vitest';
import { V } from '@/components/dali/solids';
import { bend, type Face, face, front, MOODS, onHead } from './face';
import { Clay, F } from './flesh';

const KID: Face = {
  mood: 'smile',
  skin: '#2f6fc0',
  deep: '#16387e',
  pale: '#92bce8',
  iris: '#ffb42a',
  skull: [0.09, 0.08],
};
const made = (more: Partial<Face> = {}) => {
  const c = new Clay(0.3);
  const f = face(c, { ...KID, ...more });
  const g = c.done();
  const { position: p, aLook } = g.attributes;
  const of = (kind: number) =>
    Array.from({ length: p.count }, (_, i) => i)
      .filter((i) => aLook.getX(i) === kind)
      .map((i) => V(p.getX(i), p.getY(i), p.getZ(i)));
  return { f, of };
};

describe('an alien’s face', () => {
  it('has no nose: between the eyes and the mouth nothing stands out', () => {
    const { f } = made();
    const lips = front(f, 0, -0.052);
    for (let y = -0.03; y < 0.03; y += 0.01) expect(front(f, 0, y)).toBeLessThan(lips + 0.006);
  });

  it('has two eyes, or one in the middle', () => {
    const xs = (l: { x: number }[]) => l.map((p) => p.x);
    const two = xs(made().of(F.eye));
    expect(Math.min(...two)).toBeLessThan(-0.03);
    expect(two.some((x) => Math.abs(x) < 0.005)).toBe(false);
    const one = xs(made({ lone: true }).of(F.eye));
    expect((Math.min(...one) + Math.max(...one)) / 2).toBeCloseTo(0, 3);
  });

  it('smiles: the corners of a closed mouth are higher than its middle', () => {
    const line = made().of(F.wet);
    const y = (near: (x: number) => boolean) => {
      const l = line.filter((p) => near(Math.abs(p.x)));
      return l.reduce((s, p) => s + p.y, 0) / l.length;
    };
    expect(y((x) => x > 0.034)).toBeGreaterThan(y((x) => x < 0.008) + 0.006);
  });

  it('opens its mouth when it laughs, with teeth and a tongue in it', () => {
    const { f, of } = made({ mood: 'laugh' });
    expect(front(f, 0, -0.056)).toBeLessThan(front(made().f, 0, -0.056) - 0.01);
    expect(of(F.wet).length).toBeGreaterThan(40);
    expect(MOODS.laugh.open).toBeGreaterThan(MOODS.grin.open);
  });

  it('puts its few dots on the skin, low on both cheeks', () => {
    const dots = { at: [[0.7, -0.7, 0.003]] as [number, number, number][], colour: '#ffffff' };
    const plain = made().of(F.wet).length;
    const { f, of } = made({ dots });
    const more = of(F.wet).slice(plain);
    expect(more.length).toBeGreaterThan(0);
    for (const p of more) {
      expect(p.y).toBeLessThan(-0.01);
      expect(Math.abs(f(p.x, p.y, p.z))).toBeLessThan(0.006);
    }
  });

  it('finds the skin from outside', () => {
    const { f } = made();
    const p = onHead(f, 0.4, 0.8);
    expect(Math.abs(f(p.x, p.y, p.z))).toBeLessThan(0.002);
    const arc = bend(
      [
        [0, 0, 0],
        [0, 1, 0],
        [1, 1, 0],
      ],
      [0.1, 0.1, 0.1],
    );
    expect(arc(0, 0.5, 0)).toBeLessThan(0);
    expect(arc(0.5, 0.5, 0)).toBeGreaterThan(0.2);
  });
});
