import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { MARS_GROUND } from '@/lib/art/space';
import { rockSkin } from './copper';
import { boulders, desert } from './mars-land';
import { marsRock } from './mars-rock';

/** The fragment shader a material ends up with, its own patches in. */
function shaderOf(mat: THREE.Material): string {
  const lib = THREE.ShaderLib[mat instanceof THREE.MeshStandardMaterial ? 'standard' : 'lambert'];
  const s = { uniforms: {}, vertexShader: lib.vertexShader, fragmentShader: lib.fragmentShader };
  mat.onBeforeCompile(s as never, undefined as never);
  return s.fragmentShader;
}

describe('the stone of Mars', () => {
  it('wears the sand of the desert itself, and the same moss', () => {
    const [rock, floor] = [marsRock(), desert().material as THREE.Material].map(shaderOf);
    for (const part of ['vec3 marsSand(', 'vec4 moss(']) {
      const from = (s: string) => s.slice(s.indexOf(part), s.indexOf(part) + 700);
      expect(rock).toContain(part);
      expect(from(rock)).toBe(from(floor));
    }
  });

  it('lays its sand as the desert does, so no edge shows where they meet: ripples, no shine, no rim', () => {
    const rock = shaderOf(marsRock());
    expect(rock).toContain('settled = dust;');
    expect(rock).toContain('marsDunes(vAirP.xz, 1.0)');
    expect(rock).toContain('reflectedLight.directSpecular *= 1.0 - settled');
    expect(rock).toMatch(/directDiffuse \+= vec3\([^)]*\) \* edge .*\(1\.0 - settled\)/);
  });

  it('grows the desert’s own moss on the sand at its foot, so no patch is cut where they meet', () => {
    const rock = shaderOf(marsRock());
    expect(rock).toMatch(/float foot = flatly \* .*over/);
    expect(rock).toContain('far, foot, lift, rim)');
  });

  it('shows fine beds and grit to a rider who climbs it, and only from near', () => {
    const rock = shaderOf(marsRock());
    expect(rock).toMatch(/float stone = 0\.0;\s+if \(far < 90\.0\)/);
    expect(rock).toContain('stone * 0.12 * (1.0 - dust)');
  });

  it('keeps the stations’ rock and its ore, clean, off Mars', () => {
    expect(shaderOf(rockSkin())).not.toContain('moss(');
    expect(shaderOf(marsRock())).toContain('uPulse');
    expect(marsRock().userData.air).toBe(true);
    expect(marsRock(0x96522c).color.getHex()).toBe(0x96522c);
  });

  it('grows no moss on basalt', () => {
    // Basalt is a y above 0 in the uv, away from the cliffs, whose x is below -1.
    const want = shaderOf(marsRock())
      .split('\n')
      .find((l) => l.includes('grow = moss('));
    expect(want).toContain('(1.0 - step(-1.0, vPlate.x) * step(0.01, vPlate.y))');
  });

  it('strews broken boulders in the dips, none above the flying floor', () => {
    const g = boulders();
    const all = g.children as THREE.InstancedMesh[];
    expect(all).toHaveLength(4);
    expect(all.reduce((n, m) => n + m.count, 0)).toBe(520);
    expect(g.position.y).toBe(MARS_GROUND);
    const m = new THREE.Matrix4();
    for (const mesh of all)
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, m);
        expect(new THREE.Vector3().setFromMatrixPosition(m).y).toBeLessThan(0);
      }
  });
});
