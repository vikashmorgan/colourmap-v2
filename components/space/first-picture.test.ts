import type * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { NO_LAND, openPlace, painted } from './first-picture';
import { later } from './slices';

const place = (said: string[], compile = () => Promise.resolve()) => ({
  renderer: {
    debug: { checkShaderErrors: true },
    compileAsync: () => {
      said.push('shaders');
      return compile();
    },
    render: () => said.push('picture'),
  } as unknown as THREE.WebGLRenderer,
  scene: {} as THREE.Scene,
  camera: {} as THREE.Camera,
  dispose: () => said.push('put away'),
});

describe('opening a place behind the atom', () => {
  afterEach(() => vi.useRealTimers());

  it('makes the land in turns, then the place on it, its shaders and its first picture', async () => {
    const said: string[] = [];
    const land = () => {
      later(() => said.push('hills'));
      later(() => said.push('stones'));
      return { name: 'dunes' };
    };
    const made = place(said);
    const opened = await openPlace(
      land,
      (l) => {
        said.push(`on the ${l.name}`);
        return made;
      },
      () => false,
    );
    expect(opened).toBe(made);
    expect(said).toEqual(['hills', 'stones', 'on the dunes', 'shaders', 'picture']);
  });

  it('makes nothing more once you have left', async () => {
    const make = vi.fn();
    expect(await openPlace(NO_LAND, make, () => true)).toBeNull();
    expect(make).not.toHaveBeenCalled();
  });

  it('puts the place away again when you leave while its shaders are made', async () => {
    const said: string[] = [];
    let gone = false;
    const leave = async () => {
      gone = true;
    };
    expect(
      await openPlace(
        NO_LAND,
        () => place(said, leave),
        () => gone,
      ),
    ).toBeNull();
    expect(said).toEqual(['shaders', 'put away']);
  });

  it('does not wait for ever for the graphics card', async () => {
    vi.useFakeTimers();
    const said: string[] = [];
    const opening = openPlace(
      NO_LAND,
      () => place(said, () => new Promise(() => {})),
      () => false,
    );
    await vi.advanceTimersByTimeAsync(9000);
    expect(said).toEqual(['shaders']);
    await vi.advanceTimersByTimeAsync(2000);
    expect(await opening).not.toBeNull();
    expect(said).toEqual(['shaders', 'picture']);
  });

  it('goes on by itself in a page nobody looks at, where nothing is drawn', async () => {
    vi.stubGlobal('requestAnimationFrame', () => 0);
    await expect(painted()).resolves.toBeUndefined();
    vi.unstubAllGlobals();
  });
});
