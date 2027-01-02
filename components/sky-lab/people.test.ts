import { describe, expect, it } from 'vitest';
import { BENCHES } from '@/lib/art/sky-lab';
import { SWEEP } from '@/lib/art/sky-lab-shapes';
import { WORKERS, Worker, workPose } from './people';

describe('who works in the lab', () => {
  it('is six different aliens, each in a colour of their own, light enough for a phone', () => {
    expect(Object.keys(WORKERS).sort()).toEqual(BENCHES.map((b) => b.id).sort());
    for (const k of ['who', 'shirt'] as const)
      expect(new Set(Object.values(WORKERS).map((w) => w[k])).size).toBe(6);
    for (const i of BENCHES.keys()) {
      const { robot } = new Worker(i, null, 0.3);
      expect(robot.triangles).toBeGreaterThan(5_000);
      expect(robot.triangles).toBeLessThan(70_000);
    }
  });
  it('sends the hand across while what floats moves on', () => {
    const at = (t: number) => JSON.stringify(workPose(t, 0, false).hands);
    expect(at(0)).not.toBe(at(SWEEP / 2));
  });
  it('turns the head to you', () => {
    expect(workPose(1, 0.6, false).head?.[1]).toBeGreaterThan(
      workPose(1, -0.6, false).head?.[1] ?? 9,
    );
  });
});
