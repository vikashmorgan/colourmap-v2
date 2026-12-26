import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { MARS_GROUND } from '@/lib/art/space';
import {
  bakeShade,
  inMist,
  jungleSkyDome,
  MIST,
  mistToward,
  PLANET_WAY,
  ringPlanet,
  SHADE_LAYER,
  shadeMaker,
} from './jungle-air';

/** What a material's shader is after its own patches. */
function patched(m: THREE.Material, lib: 'standard' | 'lambert' | 'basic') {
  const { vertexShader, fragmentShader } = THREE.ShaderLib[lib];
  const s = { vertexShader, fragmentShader, uniforms: {} as Record<string, THREE.IUniform> };
  m.onBeforeCompile(s as never, {} as never);
  return s;
}

describe('the air of the jungle', () => {
  it('puts a lit material in the valley: its shade, its light in the mine, and its mist', () => {
    const m = inMist(new THREE.MeshStandardMaterial(), { key: 'x', colour: '/* mine */' });
    const s = patched(m, 'standard');
    expect(s.fragmentShader).toContain('gl_FragColor.rgb = jungleAir(gl_FragColor.rgb, vAirP);');
    expect(s.fragmentShader).toContain('gSun = sunAt(vAirP, wn)');
    expect(s.fragmentShader).toContain('/* mine */');
    expect(s.vertexShader).toContain('vAirP = (modelMatrix * mistP).xyz;');
    expect(s.uniforms.uSun).toBe(MIST.uSun);
    expect(m.customProgramCacheKey()).toBe('jungle-x');
  });

  it('keeps what a material already did to its own shader, and tells the two apart', () => {
    const m = new THREE.MeshBasicMaterial();
    m.onBeforeCompile = (s) => {
      s.fragmentShader += '// first';
    };
    m.customProgramCacheKey = () => '-own';
    inMist(m, { key: 'y' });
    expect(patched(m, 'basic').fragmentShader).toContain('// first');
    expect(m.customProgramCacheKey()).toBe('jungle-y-own');
  });

  it('is gold toward the sun and sage away from it', () => {
    const sun = MIST.uSun.value.clone();
    const to = mistToward(sun, new THREE.Color());
    const away = mistToward(sun.clone().negate(), new THREE.Color());
    expect(to.r).toBeGreaterThan(to.b * 1.5);
    expect(away.g).toBeGreaterThan(away.r);
  });

  it('works out the shade once, from the plain copy of the forest, and puts everything back', () => {
    const scene = new THREE.Scene();
    const lod = new THREE.LOD();
    const levels = [0, 1, 2].map(() => new THREE.Mesh());
    for (const [i, l] of levels.entries()) lod.addLevel(l, i * 10);
    scene.add(lod);
    const seen: boolean[][] = [];
    let target: unknown = null;
    const renderer = {
      getRenderTarget: () => target,
      setRenderTarget: (t: unknown) => {
        target = t;
      },
      clear() {},
      render: (_: THREE.Scene, cam: THREE.Camera) => {
        expect(cam.layers.isEnabled(SHADE_LAYER)).toBe(true);
        seen.push(levels.map((l) => l.visible));
      },
    } as unknown as THREE.WebGLRenderer;
    const before = levels.map((l) => l.visible);
    const m = shadeMaker(64);
    m.onBeforeRender(renderer, scene, null as never, null as never, null as never, null as never);
    m.onBeforeRender(renderer, scene, null as never, null as never, null as never, null as never);
    expect(seen).toEqual([
      [false, true, false],
      [false, true, false],
    ]);
    expect(levels.map((l) => l.visible)).toEqual(before);
    expect(target).toBeNull();
    expect(scene.overrideMaterial).toBeNull();
    expect(MIST.uShaded.value).toBe(1);
    // The middle of the valley lies in the middle of the picture of its shade.
    const at = new THREE.Vector3(0, MARS_GROUND + 60, 0).applyMatrix4(MIST.uShadeAt.value);
    expect(at.x).toBeCloseTo(0.5);
    expect(at.y).toBeCloseTo(0.5);
    const letGo = bakeShade(renderer, scene, 32);
    expect(seen).toHaveLength(4);
    // Left for good, the shade goes too, and nothing asks for it any more.
    letGo();
    expect(MIST.uShaded.value).toBe(0);
    expect(MIST.uShade.value).toBeNull();
    expect(MIST.uTops.value).toBeNull();
  });

  it('has a sky that is never culled', () => {
    const sky = jungleSkyDome();
    expect(sky.userData.sky).toBe(true);
    expect(sky.frustumCulled).toBe(false);
  });

  it('hangs the ring planet over the great temple, as far off wherever you are', () => {
    const planet = ringPlanet(true);
    const camera = new THREE.PerspectiveCamera();
    for (const eye of [new THREE.Vector3(0, 60, 700), new THREE.Vector3(-900, 300, -400)]) {
      planet.follow(eye, camera);
      const way = planet.group.position.clone().sub(eye);
      expect(way.length()).toBeCloseTo(6400, 0);
      expect(way.normalize().dot(PLANET_WAY)).toBeCloseTo(1);
    }
  });
});
