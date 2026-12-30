/**
 * What makes Hound the biker (docs/specs/drive-bike-racers.md): a big moustache of steel rods bound in brass, as
 * hair is not for robots, and a rusted gear for a crest.
 */

import * as THREE from 'three';
import { join } from '@/components/pirates/paint';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const { PI } = Math;
function rust(env: THREE.Texture | null) {
  const m = new THREE.MeshStandardMaterial({
    // As it is from far away; up close it is drawn below.
    color: '#6e3a1c',
    metalness: 0.45,
    roughness: 0.8,
    envMap: env,
  });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vR;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvR = position;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
      varying vec3 vR; float rH(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7)))*43758.5453); }
      float rN(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(rH(i),rH(i+vec3(1,0,0)),f.x),mix(rH(i+vec3(0,1,0)),rH(i+vec3(1,1,0)),f.x),f.y),mix(mix(rH(i+vec3(0,0,1)),rH(i+vec3(1,0,1)),f.x),mix(rH(i+vec3(0,1,1)),rH(i+vec3(1,1,1)),f.x),f.y),f.z); }`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
      float rA = rN(vR*28.)*.55 + rN(vR*75.)*.3 + rN(vR*260.)*.15; diffuseColor.rgb = mix(vec3(.10,.045,.025), vec3(.40,.15,.05), smoothstep(.25,.6,rA)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62,.29,.09), smoothstep(.58,.74,rA)); float rB = smoothstep(.62,.7,rN(vR*19.+7.)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.30,.27,.24), rB*.7);`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\nroughnessFactor = mix(.92, .5, rB);',
      );
  };
  return m;
}
/** An old gear, its axle along x, its middle at 0. */
function gear(r: number, tooth: number, n: number, thick: number) {
  const s = new THREE.Shape();
  const p = (a: number, q: number) => [Math.cos(a) * q, Math.sin(a) * q] as const;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * PI * 2,
      w = (PI * 2) / n;
    for (const [k, q] of [
      [-0.3, r],
      [-0.17, r + tooth],
      [0.17, r + tooth],
      [0.3, r],
      [0.5, r - 0.002],
    ] as const) {
      const [x, y] = p(a + k * w, q);
      if (!i && k === -0.3) s.moveTo(x, y);
      else s.lineTo(x, y);
    }
  }
  s.closePath();
  for (let i = 0; i < 6; i++) {
    const h = new THREE.Path();
    const a0 = (i / 6) * PI * 2 + 0.17,
      a1 = ((i + 1) / 6) * PI * 2 - 0.17;
    h.absarc(0, 0, r * 0.76, a0, a1, false);
    h.absarc(0, 0, r * 0.4, a1 - 0.1, a0 + 0.1, true);
    h.closePath();
    s.holes.push(h);
  }
  const g = new THREE.ExtrudeGeometry(s, {
    depth: thick,
    bevelSize: 0.0028,
    bevelThickness: 0.003,
    bevelSegments: 2,
    curveSegments: 14,
  });
  return g.translate(0, 0, -thick / 2).rotateY(PI / 2);
}
export function moustache(head: THREE.Object3D, env: THREE.Texture | null, fine: boolean) {
  head.updateMatrixWorld(true);
  const inv = head.matrixWorld.clone().invert();
  const on: THREE.Mesh[] = [];
  head.traverse((o) => {
    if (o instanceof THREE.Mesh) on.push(o);
  });
  const ray = new THREE.Raycaster();
  const front = (x: number, y: number) => {
    ray.set(
      V(x, y, 0.6).applyMatrix4(head.matrixWorld),
      V(0, 0, -1).transformDirection(head.matrixWorld),
    );
    const h = ray.intersectObjects(on, false)[0];
    return h ? h.point.clone().applyMatrix4(inv).z : 0.06;
  };
  const add = (g: THREE.BufferGeometry, m: THREE.Material) => {
    const o = new THREE.Mesh(g, m);
    o.castShadow = o.receiveShadow = true;
    all.add(o);
    return o;
  };
  const all = new THREE.Group();
  const steel = ['#8a8078', '#a79c90', '#6e645c'].map(
    (color, i) =>
      new THREE.MeshStandardMaterial({
        color,
        metalness: 0.9,
        roughness: 0.34 + 0.06 * i,
        envMap: env,
      }),
  );
  const brass = new THREE.MeshStandardMaterial({
    color: '#b98a4a',
    metalness: 0.95,
    roughness: 0.28,
    envMap: env,
  });
  const y0 = -0.048,
    z0 = front(0, y0),
    z1 = front(0.034, y0 - 0.008);
  for (const s of [1, -1]) {
    const n = 15;
    for (let i = 0; i < n; i++) {
      const a = i * 2.4,
        q = Math.sqrt((i + 0.5) / n);
      const [u, w] = [Math.cos(a) * q, Math.sin(a) * q];
      const o = (x: number, y: number, z: number, r: number, across: THREE.Vector3) =>
        V(x, y, z)
          .addScaledVector(across, u * r)
          .add(V(0, 0, w * r * 0.75));
      // Fat under the nose, over the lip, then straight down past the chin.
      const pts = [
        o(0.004, y0 + 0.004, z0 + 0.008, 0.009, V(0, 1, 0)),
        o(0.024, y0 + 0.002, Math.max(z0, z1) + 0.011, 0.016, V(0, 1, 0)),
        o(0.049, y0 - 0.014, z1 + 0.012, 0.0165, V(0.6, 0.8, 0)),
        o(0.062, y0 - 0.045, z1 + 0.007, 0.015, V(1, 0.1, 0)),
        o(0.064, y0 - 0.082, z1 + 0.006, 0.0115, V(1, 0, 0)),
        o(0.067, y0 - 0.112 - 0.012 * Math.abs(u), z1 + 0.009, 0.007, V(1, 0, 0)),
      ].map((p) => V(p.x * s, p.y, p.z));
      add(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3(pts),
          fine ? 36 : 14,
          0.0042,
          fine ? 7 : 4,
        ),
        steel[i % 3],
      );
    }
    for (const [y, r] of [
      [y0 - 0.074, 0.0165],
      [y0 - 0.083, 0.0155],
    ]) {
      const o = add(
        new THREE.TorusGeometry(r, 0.0032, 8, 28).scale(1, 0.85, 1).rotateX(PI / 2),
        brass,
      );
      o.position.set(s * 0.064, y, z1 + 0.006);
    }
  }
  const knot = add(new THREE.CapsuleGeometry(0.0085, 0.01, 6, 14), brass);
  knot.position.set(0, y0 + 0.004, z0 + 0.012);
  // The crest: a gear let into the skull, front to back, bolted on each side.
  const r = rust(env);
  const crest = add(gear(0.128, 0.034, 17, 0.022), r);
  crest.position.set(0, 0.075, -0.062);
  crest.rotation.x = 0.1;
  for (const s of [1, -1])
    for (const z of [-0.02, -0.1]) {
      const b = add(new THREE.CylinderGeometry(0.009, 0.009, 0.012, 6).rotateZ(PI / 2), brass);
      b.position.set(s * 0.014, 0.112 - (z < -0.05 ? 0.008 : 0), z);
    }
  head.add(join(all));
}
