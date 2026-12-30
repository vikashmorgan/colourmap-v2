/**
 * Who you have to take down (docs/specs/drive-story.md, "In a fight"): a small amber arrow over the head
 * of each one, and at the edge of the picture, pointing outward, for each one you do not see.
 */

import * as THREE from 'three';

/** How big one is (px), how many there can be, and how far before the eye they hang (m). */
const SIZE = 26;
const MOST = 8;
const NEAR = 1;
/** On the screen, from its middle to its edge: where an arrow over a head may be, and where it waits
 * for somebody out of sight, clear of the buttons and the words. */
const EDGE = { x: 0.9, high: 0.5, low: -0.2 };

/** An arrow that points down, dark round amber. */
function arrow(): THREE.BufferGeometry {
  const flat = (k: number, colour: string, z: number) => {
    const s = new THREE.Shape();
    const at: [number, number][] = [
      [0, -0.5],
      [0.46, 0.28],
      [0, 0.08],
      [-0.46, 0.28],
    ];
    at.forEach(([x, y], i) => (i ? s.lineTo(x * k, y * k) : s.moveTo(x * k, y * k)));
    const g = new THREE.ShapeGeometry(s).toNonIndexed();
    const c = new THREE.Color(colour);
    const n = g.attributes.position.count;
    return {
      at: Array.from({ length: n }, (_, i) => [
        g.attributes.position.getX(i),
        g.attributes.position.getY(i),
        z,
      ]).flat(),
      colour: Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(),
    };
  };
  const [back, front] = [flat(1.5, '#2a160c', 0), flat(1, '#ffb63d', 0.001)];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([...back.at, ...front.at], 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute([...back.colour, ...front.colour], 3));
  return g;
}

/** Where a mark goes: across and up the screen (-1 to 1), and which way it points (rad from down). */
export function markAt(p: { x: number; y: number }, behind: boolean) {
  const inside = !behind && Math.abs(p.x) < EDGE.x && Math.abs(p.y) < 0.95;
  if (inside) return { x: p.x, y: p.y, turn: 0 };
  // Behind you everything is the other way round.
  const side = Math.sign(behind ? -p.x : p.x) || 1;
  const y = behind ? EDGE.low : Math.max(EDGE.low, Math.min(EDGE.high, p.y));
  return { x: side * EDGE.x, y, turn: (side * Math.PI) / 2 };
}

export class FoeMarks {
  readonly group = new THREE.Group();
  private marks: THREE.Mesh[] = [];
  private geometry = arrow();
  private material = new THREE.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  });

  constructor() {
    for (let i = 0; i < MOST; i++) {
      const m = new THREE.Mesh(this.geometry, this.material);
      m.renderOrder = 20;
      m.frustumCulled = false;
      m.visible = false;
      this.marks.push(m);
      this.group.add(m);
    }
  }

  /** `heads`: over whom, in the world. `high`: the picture's height (px). */
  update(camera: THREE.PerspectiveCamera, heads: THREE.Vector3[], high: number) {
    camera.updateMatrixWorld();
    const half = NEAR * Math.tan((camera.fov * Math.PI) / 360);
    const p = new THREE.Vector3();
    this.marks.forEach((m, i) => {
      const at = heads[i];
      m.visible = at !== undefined;
      if (!at) return;
      p.copy(at).applyMatrix4(camera.matrixWorldInverse);
      const behind = p.z > -0.1;
      p.applyMatrix4(camera.projectionMatrix);
      const { x, y, turn } = markAt(p, behind);
      m.position.set(x * half * camera.aspect, y * half, -NEAR).applyMatrix4(camera.matrixWorld);
      m.quaternion.copy(camera.quaternion);
      m.rotateZ(turn);
      m.scale.setScalar((SIZE * 2 * half) / Math.max(1, high));
    });
  }

  dispose() {
    this.group.removeFromParent();
    this.geometry.dispose();
    this.material.dispose();
  }
}
