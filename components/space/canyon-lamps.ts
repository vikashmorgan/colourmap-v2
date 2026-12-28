/**
 * The mine's failing lamps and the light in its dust (docs/specs/drive-canyon-race.md, "What you feel
 * in the mine"). Asked 2026-12-28: "flashing ones like old broken lights". The broken lamps are one
 * drawing whose brightness changes lamp by lamp; under them, and under some good ones, a cone of
 * light hangs in the dust. Which lamps and in what beat is lib/art/space-canyon-dark.ts.
 */

import * as THREE from 'three';
import { MARS_GROUND } from '@/lib/art/space';
import { flicker, lampOf } from '@/lib/art/space-canyon-dark';
import { FRAMES } from '@/lib/art/space-canyon-frames';
import { cornersOf, HUNG, LIT } from './canyon-frames';
import { AIR, AIR_GLSL } from './mars-air';

export interface FrameLamp {
  at: THREE.Vector3;
  s: number;
  /** Its own beat, or null for one that burns steadily. */
  seed: number | null;
}
/** Every third good lamp shows its light in the dust, and every broken one. */
const CLEAR = 3;

/** The broken lamps of the frames, then the good ones with a beam. */
export function frameLamps(): FrameLamp[] {
  const out: FrameLamp[] = [];
  FRAMES.forEach((m, i) => {
    const corners = cornersOf(m);
    LIT.forEach((k, row) => {
      const kind = lampOf(i, row);
      if ((m.broken && k === 4) || kind === 'dead') return;
      if (kind === 'lit' && (i + row) % CLEAR) return;
      const c = corners[k];
      out.push({
        at: new THREE.Vector3(c.x, c.y - HUNG, c.z),
        s: m.s,
        seed: kind === 'broken' ? i * 2 + row : null,
      });
    });
  });
  return out.sort((a, b) => Number(a.seed === null) - Number(b.seed === null));
}

export interface LampsView {
  group: THREE.Group;
  update(t: number): void;
}

const glows = (vertex: string, fragment: string) =>
  new THREE.ShaderMaterial({
    uniforms: { ...AIR },
    vertexShader: `attribute float aOn; varying float vOn; varying vec2 vU; varying vec3 vP; varying vec3 vN;
      void main(){ vOn = aOn; vU = uv; ${vertex} }`,
    fragmentShader: `varying float vOn; varying vec2 vU; varying vec3 vP; varying vec3 vN; ${AIR_GLSL}
      void main(){ ${fragment} }`,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false,
    toneMapped: false,
  });

export function lampsView(): LampsView {
  const group = new THREE.Group();
  group.position.y = MARS_GROUND;
  const lamps = frameLamps();
  const broken = lamps.filter((l) => l.seed !== null);
  const on = new THREE.InstancedBufferAttribute(new Float32Array(lamps.length).fill(1), 1);
  const put = (m: THREE.InstancedMesh, down: number) => {
    const o = new THREE.Matrix4();
    for (let i = 0; i < m.count; i++) {
      const { at } = lamps[i];
      m.setMatrixAt(i, o.makeTranslation(at.x, at.y + down, at.z));
    }
    m.geometry.setAttribute('aOn', on);
    m.computeBoundingSphere();
    group.add(m);
    return m;
  };
  // The glass of the broken ones: a dull ember, or alight.
  const glass = new THREE.MeshBasicMaterial({ toneMapped: false, fog: false });
  const bulbs = put(
    new THREE.InstancedMesh(new THREE.CylinderGeometry(0.62, 0.55, 1.35, 8), glass, broken.length),
    -0.6,
  );
  bulbs.userData.broken = broken.length;
  const halo = glows(
    `vec4 v = viewMatrix * modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
     v.xy += position.xy * 11.0; v.z += 2.0; vP = vec3(0.0); vN = vec3(0.0); gl_Position = projectionMatrix * v;`,
    `float r = min(length(vU - 0.5) * 2.0, 1.0);
     gl_FragColor = vec4(vec3(1.0, 0.56, 0.20) * (pow(1.0 - r, 3.0) * 0.5 + smoothstep(0.14, 0.0, r) * 0.5) * vOn, 1.0);`,
  );
  const shine = put(
    new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), halo, broken.length),
    -0.6,
  );
  shine.renderOrder = 6;
  // Wide and soft at its foot, thick through the middle; the dust drifts through it.
  const LONG = 19;
  const cone = new THREE.CylinderGeometry(0.7, 6.4, LONG, 20, 1, true);
  const beam = glows(
    `vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); vP = w.xyz; vN = normal; gl_Position = projectionMatrix * viewMatrix * w;`,
    `vec3 v = vP - cameraPosition; float d = length(v); v /= d;
     float body = pow(abs(dot(normalize(vec3(vN.x, 0.0, vN.z)), normalize(vec3(v.x, 0.0, v.z)))), 2.0);
     float smoke = 0.35 + 1.0 * airNoise(vec2(vP.x + vP.z, vP.y * 0.8 + uAirT * 0.9) * 0.28) * (0.6 + 0.8 * airNoise(vP.xz * 0.7 - uAirT * 0.3));
     float a = 0.34 * vOn * body * smoke * pow(vU.y, 1.5) * smoothstep(2.0, 16.0, d) * smoothstep(260.0, 120.0, d);
     gl_FragColor = vec4(vec3(1.0, 0.68, 0.34) * a, 1.0);`,
  );
  const beams = put(new THREE.InstancedMesh(cone, beam, lamps.length), -LONG / 2 - 1.2);
  beams.renderOrder = 6;
  beams.userData.beams = lamps.length;
  const colour = new THREE.Color();
  const view: LampsView = {
    group,
    update(t) {
      broken.forEach((l, i) => {
        const k = flicker(t, l.seed ?? 0);
        on.setX(i, k);
        bulbs.setColorAt(i, colour.setRGB(0.12 + 1.1 * k, 0.05 + 0.78 * k, 0.02 + 0.42 * k));
      });
      on.needsUpdate = true;
      if (bulbs.instanceColor) bulbs.instanceColor.needsUpdate = true;
    },
  };
  view.update(0);
  return view;
}
