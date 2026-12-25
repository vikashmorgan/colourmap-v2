import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { GLOW, Glow, sunInView } from './glow';

function fake(w = 400, h = 200) {
  const drawn: (THREE.WebGLRenderTarget | null)[] = [];
  let to: THREE.WebGLRenderTarget | null = null;
  const r = {
    autoClear: true,
    copies: 0,
    getDrawingBufferSize: (v: THREE.Vector2) => v.set(w, h),
    copyFramebufferToTexture() {
      r.copies++;
    },
    setRenderTarget(t: THREE.WebGLRenderTarget | null) {
      to = t;
    },
    render() {
      drawn.push(to);
    },
  };
  return { r: r as unknown as THREE.WebGLRenderer & { copies: number }, drawn };
}

const camera = () => {
  const c = new THREE.PerspectiveCamera(60, 2, 0.5, 5000);
  c.lookAt(0, 0, -1);
  c.updateMatrixWorld();
  return c;
};

describe('the sun in the picture', () => {
  it('is in the middle when you look at it, and shines fully', () => {
    const v = sunInView(new THREE.Vector3(0, 0, -1), camera());
    expect(v.x).toBeCloseTo(0.5);
    expect(v.y).toBeCloseTo(0.5);
    expect(v.z).toBe(1);
  });

  it('throws no shafts from behind you or far off the edge', () => {
    expect(sunInView(new THREE.Vector3(0, 0, 1), camera()).z).toBe(0);
    expect(sunInView(new THREE.Vector3(3, 0, -1).normalize(), camera()).z).toBe(0);
  });
});

describe('the glow', () => {
  it('works on small pictures and lays the last one on the screen', () => {
    const { r, drawn } = fake();
    new Glow().draw(r, 'mars', camera(), new THREE.Vector3(0, 0, -1));
    expect(r.copies).toBe(1);
    expect(drawn.at(-1)).toBeNull();
    for (const t of drawn.slice(0, -1)) expect(t?.width).toBeLessThanOrEqual(100);
    // The game clears its own picture as before.
    expect(r.autoClear).toBe(true);
  });

  it('does nothing once it is off', () => {
    const { r, drawn } = fake();
    const g = new Glow();
    g.on = false;
    g.draw(r, 'space', camera(), null);
    expect(r.copies + drawn.length).toBe(0);
    g.dispose();
  });

  it('leaves the plain sky of Mars out: only what is brighter glows', () => {
    // The low sky away from the sun, as mars-air.ts paints it, is far under the line.
    expect(GLOW.mars.from).toBeGreaterThan(0.47);
    expect(GLOW.space.from).toBeLessThan(GLOW.mars.from);
  });
});
