import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { HALF_LIFE, Halves } from './slice';

const box = () => {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial()));
  g.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.ShaderMaterial()));
  g.position.y = 1;
  return g;
};
const cut = () =>
  new Halves(box(), new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0), new THREE.Vector3());

describe('cut in two', () => {
  it('makes two halves of the body and leaves its light out', () => {
    const h = cut();
    expect(h.group.children).toHaveLength(2);
    for (const half of h.group.children) expect(half.children).toHaveLength(1);
  });

  it('leaves living skin its own way of drawing itself, up to the cut', () => {
    const drawn = vi.fn();
    const mat = new THREE.MeshStandardMaterial();
    mat.userData.living = true;
    mat.onBeforeCompile = drawn;
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.BoxGeometry(), mat));
    const o = new THREE.Vector3();
    const h = new Halves(g, new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0), o);
    const half = h.group.children[0].children[0] as THREE.Mesh;
    const { vertexShader, fragmentShader } = THREE.ShaderLib.standard;
    const shader = { uniforms: {}, vertexShader, fragmentShader };
    (half.material as THREE.Material).onBeforeCompile(shader as never, null as never);
    expect(drawn).toHaveBeenCalled();
    h.dispose();
  });

  it('takes sets of like parts along, held as they stood', () => {
    const g = box();
    const legs = new THREE.InstancedMesh(
      new THREE.BoxGeometry(),
      new THREE.MeshStandardMaterial(),
      2,
    );
    legs.setMatrixAt(1, new THREE.Matrix4().makeTranslation(3, 0, 0));
    g.add(legs);
    const h = new Halves(
      g,
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(1, 0, 0),
      new THREE.Vector3(),
    );
    legs.setMatrixAt(1, new THREE.Matrix4());
    for (const half of h.group.children) {
      const set = half.children[1] as THREE.InstancedMesh;
      const at = new THREE.Matrix4();
      set.getMatrixAt(1, at);
      expect(set.count).toBe(2);
      expect(new THREE.Vector3().setFromMatrixPosition(at).x).toBe(3);
    }
    h.dispose();
  });

  it('stops a body on bones in the pose it was cut in, and keeps how its metal draws itself', () => {
    const bone = new THREE.Bone();
    const geo = new THREE.BoxGeometry();
    const n = geo.attributes.position.count;
    geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Uint16Array(n * 4), 4));
    const w = new Float32Array(n * 4).map((_, i) => (i % 4 ? 0 : 1));
    geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(w, 4));
    const mat = new THREE.MeshStandardMaterial();
    const own = vi.fn();
    mat.onBeforeCompile = own;
    const body = new THREE.SkinnedMesh(geo, mat);
    body.add(bone);
    body.bind(new THREE.Skeleton([bone]));
    bone.position.x = 2;
    const g = new THREE.Group();
    g.add(body);
    const h = new Halves(g, new THREE.Vector3(), new THREE.Vector3(1, 0, 0), new THREE.Vector3());
    bone.position.x = 9;
    g.updateMatrixWorld(true);
    body.skeleton.update();
    const half = h.group.children[0].children[0] as THREE.SkinnedMesh;
    half.skeleton.update();
    expect(half.skeleton.boneMatrices?.[12]).toBe(2);
    const shader = { uniforms: {}, vertexShader: '', fragmentShader: '' };
    (half.material as THREE.Material).onBeforeCompile(shader as never, null as never);
    expect(own).toHaveBeenCalled();
    h.dispose();
  });

  it('cuts cloth on bones where it is, not where it was first put on', () => {
    const bone = new THREE.Bone();
    const geo = new THREE.BoxGeometry();
    const n = geo.attributes.position.count;
    geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Uint16Array(n * 4), 4));
    const w = new Float32Array(n * 4).map((_, i) => (i % 4 ? 0 : 1));
    geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(w, 4));
    const cloth = new THREE.SkinnedMesh(geo, new THREE.MeshStandardMaterial());
    cloth.add(bone);
    const g = new THREE.Group();
    g.add(cloth);
    g.position.set(5, 0, 0);
    g.updateMatrixWorld(true);
    cloth.bind(new THREE.Skeleton([bone]));
    g.position.set(-3, 1, 2);
    g.rotation.y = 1;
    const where = (m: THREE.SkinnedMesh) =>
      m.getVertexPosition(0, new THREE.Vector3()).applyMatrix4(m.matrixWorld);
    g.updateMatrixWorld(true);
    const before = where(cloth);
    const h = new Halves(g, g.position.clone(), new THREE.Vector3(1, 0, 0), new THREE.Vector3());
    h.group.updateMatrixWorld(true);
    for (const half of h.group.children)
      expect(where(half.children[0] as THREE.SkinnedMesh).distanceTo(before)).toBeLessThan(1e-4);
    h.dispose();
  });

  it('melts the inside of a shell, never hair or cloth seen from both sides', () => {
    const molten = (side: THREE.Side) => {
      const g = new THREE.Group();
      g.add(new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial({ side })));
      const h = new Halves(g, new THREE.Vector3(), new THREE.Vector3(1, 0, 0), new THREE.Vector3());
      const mesh = h.group.children[0].children[0] as THREE.Mesh;
      const shader = {
        uniforms: {} as Record<string, { value: number }>,
        vertexShader: '',
        fragmentShader: '',
      };
      (mesh.material as THREE.Material).onBeforeCompile(shader as never, null as never);
      h.dispose();
      return shader.uniforms.uShell.value;
    };
    expect(molten(THREE.FrontSide)).toBe(1);
    expect(molten(THREE.DoubleSide)).toBe(0);
  });

  it('parts them, to either side of the cut', () => {
    const h = cut();
    for (let i = 0; i < 20; i++) h.update(1 / 60);
    const [a, b] = h.group.children;
    expect(a.position.x).toBeGreaterThan(0.3);
    expect(b.position.x).toBeLessThan(-0.3);
  });

  it('cools, rests on the floor, and is gone in time', () => {
    const h = cut();
    expect(h.heat).toBe(1);
    let t = 0;
    while (h.update(1 / 60)) t += 1 / 60;
    expect(t).toBeCloseTo(HALF_LIFE, 1);
    expect(h.heat).toBe(0);
    h.dispose();
  });
});
