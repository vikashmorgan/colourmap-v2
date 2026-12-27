/**
 * The crowd of a town (docs/specs/drive-towns.md, "People"): everybody who is not built in full, as
 * one drawing. The Rebels wear layers of striped desert cloth, a wide hat and chrome goggles; the
 * Pirates long black coats of plate, and one red slit for eyes. Each is 3 m tall, facing +z.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { inAir } from '@/components/space/mars-air';
import type { TownSide } from '@/lib/art/faction-towns';

/** The cloth each side wears: by day's end sand has faded all of it. */
const CLOTH: Record<TownSide, readonly (readonly [string, string])[]> = {
  rebel: [
    ['#7a3a34', '#d3b483'],
    ['#b07a34', '#5a2324'],
    ['#cdb48c', '#7a3a34'],
    ['#8a5536', '#c9a36a'],
    ['#5f4a38', '#b5542c'],
  ],
  pirate: [
    ['#1f1917', '#4a1a1c'],
    ['#2a2320', '#171210'],
    ['#3a1517', '#1c1714'],
  ],
  outpost: [
    ['#4a2a22', '#6a2420'],
    ['#5a4030', '#3a2a22'],
    ['#5c1f20', '#4a382c'],
  ],
};

/** What a point is made of, for the shader: its own colour, cloth, or light. */
const [PLAIN, UNDER, OVER, LIGHT] = [0, 1, 2, 3];

function dress(g: THREE.BufferGeometry, colour: string, kind: number, leg = 0) {
  const n = g.attributes.position.count;
  const c = new THREE.Color(colour);
  const col = new Float32Array(n * 3);
  const what = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    col.set([c.r, c.g, c.b], i * 3);
    what.set([kind, leg], i * 2);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aWhat', new THREE.BufferAttribute(what, 2));
  return g;
}

/** Cloth hanging round a body: [radius, height] from the neck down, in folds that deepen to the hem. */
function hung(line: readonly (readonly [number, number])[], folds: number, seg: number) {
  const g = new THREE.LatheGeometry(
    line.map(([r, y]) => new THREE.Vector2(r, y)),
    seg,
  );
  const p = g.attributes.position;
  const [top, foot] = [line[0][1], line[line.length - 1][1]];
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i));
    const low = (top - p.getY(i)) / (top - foot);
    const k = 1 + 0.13 * low * Math.sin(a * folds) + 0.05 * low * Math.sin(a * 3 + 1);
    p.setXYZ(i, p.getX(i) * k, p.getY(i) + 0.1 * low * Math.cos(a * 2 + 0.6), p.getZ(i) * k * 0.72);
  }
  g.computeVertexNormals();
  return g;
}

export function figure(side: TownSide): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const add = (g: THREE.BufferGeometry, colour: string, kind = PLAIN, leg = 0) =>
    parts.push(dress(g, colour, kind, leg));
  const rebel = side === 'rebel';
  for (const s of [-1, 1]) {
    const leg = new THREE.CylinderGeometry(0.17, 0.13, 1.35, 7).translate(s * 0.2, 0.75, 0);
    add(leg, rebel ? '#4a3222' : '#1b1614', PLAIN, s);
    add(new THREE.BoxGeometry(0.27, 0.2, 0.5).translate(s * 0.2, 0.1, 0.08), '#2c1d15', PLAIN, s);
  }
  if (rebel) {
    // A wrap to the thigh, a square poncho over it, and a scarf wound twice. Never a hood or a robe.
    const long: [number, number][] = [
      [0.3, 2.3],
      [0.48, 2.0],
      [0.48, 1.6],
      [0.52, 1.12],
    ];
    const blanket: [number, number][] = [
      [0.2, 2.46],
      [0.46, 2.32],
      [0.64, 1.95],
      [0.78, 1.42],
    ];
    add(hung(long, 9, 22), '#ffffff', UNDER);
    add(hung(blanket, 7, 22), '#ffffff', OVER);
    for (const [r, y, tilt] of [
      [0.25, 2.47, 0.16],
      [0.22, 2.56, -0.12],
    ])
      add(
        new THREE.TorusGeometry(r, 0.09, 6, 14).rotateX(Math.PI / 2 + tilt).translate(0, y, 0),
        '#ffffff',
        UNDER,
      );
    add(new THREE.SphereGeometry(0.22, 10, 8).scale(0.92, 1.1, 1).translate(0, 2.72, 0), '#6b4a34');
    // A wide hat, its brim bent down fore and aft.
    const brim = new THREE.CylinderGeometry(0.56, 0.56, 0.035, 18, 1).translate(0, 2.86, 0);
    const p = brim.attributes.position;
    for (let i = 0; i < p.count; i++)
      p.setY(i, p.getY(i) + 0.12 * p.getX(i) ** 2 - 0.1 * p.getZ(i) ** 2);
    brim.computeVertexNormals();
    add(brim, '#5b3c27');
    add(new THREE.CylinderGeometry(0.2, 0.25, 0.26, 12).translate(0, 2.98, 0), '#5b3c27');
    add(new THREE.CylinderGeometry(0.256, 0.262, 0.07, 12).translate(0, 2.89, 0), '#ffffff', UNDER);
    for (const s of [-1, 1])
      add(
        new THREE.CylinderGeometry(0.085, 0.085, 0.07, 10)
          .rotateX(Math.PI / 2)
          .translate(s * 0.095, 2.74, 0.21),
        '#d8a050',
      );
  } else {
    // A coat of plates, open in front, a high collar, and shoulders like a ship's.
    const coat: [number, number][] = [
      [0.32, 2.4],
      [0.56, 2.24],
      [0.5, 1.6],
      [0.68, 0.5],
    ];
    add(hung(coat, 4, 10), '#ffffff', UNDER);
    for (const s of [-1, 1]) {
      const plate = new THREE.CylinderGeometry(0.12, 0.34, 0.24, 5).rotateZ(-s * 0.5);
      add(plate.translate(s * 0.55, 2.32, 0), '#2d2420');
      add(
        new THREE.BoxGeometry(0.09, 1.2, 0.05).rotateX(-0.09).translate(s * 0.15, 1.6, 0.42),
        '#4a2c20',
      );
    }
    add(
      new THREE.CylinderGeometry(0.36, 0.24, 0.34, 7, 1, true).translate(0, 2.52, -0.02),
      '#ffffff',
      OVER,
    );
    const helm = new THREE.CylinderGeometry(0.17, 0.25, 0.5, 6).rotateY(Math.PI / 6);
    add(helm.translate(0, 2.76, 0), '#2a211e');
    add(new THREE.BoxGeometry(0.06, 0.2, 0.46).translate(0, 3.02, -0.02), '#332925');
    add(new THREE.BoxGeometry(0.34, 0.045, 0.06).translate(0, 2.76, 0.2), '#ff3018', LIGHT);
  }
  const flat = parts.map((g) => {
    g.deleteAttribute('uv');
    return g.index ? g.toNonIndexed() : g;
  });
  const one = mergeGeometries(flat) as THREE.BufferGeometry;
  for (const g of [...parts, ...flat]) g.dispose();
  return one;
}

export class Crowd {
  readonly mesh: THREE.InstancedMesh;
  private move: THREE.InstancedBufferAttribute;
  private m = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private s = new THREE.Vector3();
  private p = new THREE.Vector3();

  constructor(side: TownSide, cloths: number[]) {
    const g = figure(side);
    const n = cloths.length;
    const [a, b] = [new Float32Array(n * 3), new Float32Array(n * 3)];
    cloths.forEach((k, i) => {
      const [one, two] = CLOTH[side][Math.floor(k * 0.999 * CLOTH[side].length)];
      new THREE.Color(one).toArray(a, i * 3);
      new THREE.Color(two).toArray(b, i * 3);
    });
    g.setAttribute('aOne', new THREE.InstancedBufferAttribute(a, 3));
    g.setAttribute('aTwo', new THREE.InstancedBufferAttribute(b, 3));
    // How far into a stride, and how wide it is.
    this.move = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2);
    this.move.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('aMove', this.move);
    this.mesh = new THREE.InstancedMesh(g, cloth(), n);
    this.mesh.frustumCulled = false;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  }

  /** Puts one of them somewhere, `stride` radians into a step `wide` (0 standing). `tall` 0 hides. */
  put(
    i: number,
    at: readonly [number, number, number],
    yaw: number,
    tall: number,
    stride: number,
    wide: number,
  ) {
    this.q.setFromAxisAngle(this.s.set(0, 1, 0), yaw);
    const bob = 0.05 * wide * Math.abs(Math.cos(stride));
    this.m.compose(this.p.set(at[0], at[1] + bob, at[2]), this.q, this.s.setScalar(tall));
    this.mesh.setMatrixAt(i, this.m);
    this.move.setXY(i, stride, wide);
  }

  done() {
    this.mesh.instanceMatrix.needsUpdate = true;
    this.move.needsUpdate = true;
  }
}

function cloth(): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.9,
    side: THREE.DoubleSide,
  });
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute vec2 aWhat; attribute vec3 aOne; attribute vec3 aTwo; attribute vec2 aMove;
        varying vec3 vBody; varying float vKind; varying vec3 vOne; varying vec3 vTwo;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vBody = position; vKind = aWhat.x; vOne = aOne; vTwo = aTwo;
        // Legs swing from the hip; the cloth over them follows a little.
        float hip = max(0.0, 1.45 - position.y);
        transformed.z += aWhat.y * sin(aMove.x) * aMove.y * hip * 0.42;
        transformed.y += max(0.0, aWhat.y * cos(aMove.x)) * aMove.y * hip * 0.13;
        if (vKind > 0.5) transformed.z += sin(aMove.x * 2.0 + position.x * 3.0) * aMove.y * hip * 0.07;`,
      );
    s.fragmentShader = s.fragmentShader.replace(
      '#include <common>',
      `#include <common>
      varying vec3 vBody; varying float vKind; varying vec3 vOne; varying vec3 vTwo;`,
    );
  };
  mat.customProgramCacheKey = () => 'town-crowd';
  return inAir(mat, {
    key: 'town-crowd',
    ownSand: true,
    colour: `
      if (vKind > 0.5 && vKind < 2.5) {
        // Woven in bands across it, no two of one width; mended here and there.
        float over = step(1.5, vKind);
        vec3 base = mix(vOne * 0.72, vOne, over);
        float y = vBody.y * mix(3.1, 5.3, over);
        float w = fwidth(y);
        float band = smoothstep(0.5 - w, 0.5 + w, fract(y)) * step(0.35, airHash(vec2(floor(y), over)));
        float thin = smoothstep(0.42 - w, 0.42 + w, abs(fract(y * 3.0) - 0.5)) * step(0.55, airHash(vec2(floor(y), 3.0)));
        diffuseColor.rgb = mix(base, vTwo, clamp(max(band, thin * 0.8) * mix(0.35, 0.9, over), 0.0, 1.0) * (1.0 - smoothstep(0.6, 1.6, w)));
        diffuseColor.rgb *= 0.78 + 0.4 * airNoise(vBody.xy * 6.0 + vBody.z * 5.0);
      }
      // Sand to the knees.
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.36, 0.19, 0.10), 0.55 * smoothstep(1.1, 0.0, vBody.y));`,
    emissive: 'if (vKind > 2.5) totalEmissiveRadiance += vec3(3.2, 0.32, 0.12);',
  });
}
