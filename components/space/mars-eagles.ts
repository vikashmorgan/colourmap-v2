/**
 * The eagles over Mars (docs/specs/drive-space.md, "Round 47"): big golden eagles soaring in circles.
 * Broad wings held a little up, the long feathers at their ends spread like fingers, a fanned tail
 * and a golden nape; the low sun shines through their feathers. Where they are and how they hold
 * their wings is lib/art/mars-eagles.ts; one body, moved and bent on the graphics chip.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { eaglesAt, type Kettle } from '@/lib/art/mars-eagles';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import { MARS_GROUND } from '@/lib/art/space';
import { AIR, AIR_GLSL } from './mars-air';

/** What a point is made of, for the shader: x its kind, y how far along the feather, z across it. */
const PLUME = 0;
const FLIGHT = 1;
const BEAK = 2;
/** Gold by degrees: plumage below 0, all gold at -1, so it melts into the brown of the back. */
const GOLD = -1;

type Row = [number, number, number];
const lerpRows = (rows: [number, number][], s: number) => {
  let i = 0;
  while (i < rows.length - 2 && rows[i + 1][0] < s) i++;
  const [[a, va], [b, vb]] = [rows[i], rows[i + 1]];
  const u = Math.max(0, Math.min(1, (s - a) / (b - a)));
  return va + (vb - va) * u * u * (3 - 2 * u);
};

function sheet(
  nu: number,
  nv: number,
  at: (u: number, v: number) => { p: Row; look: Row },
): THREE.BufferGeometry {
  const pos: number[] = [];
  const look: number[] = [];
  const index: number[] = [];
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      const q = at(i / nu, j / nv);
      pos.push(...q.p);
      look.push(...q.look);
      if (i < nu && j < nv) {
        const k = j * (nu + 1) + i;
        index.push(k, k + 1, k + nu + 1, k + 1, k + nu + 2, k + nu + 1);
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aLook', new THREE.Float32BufferAttribute(look, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** Its body from tail to brow: along it, how high its middle, half its width, half its height. */
const BODY: [number, number, number, number][] = [
  [-0.3, 0.012, 0.012, 0.008],
  [-0.22, 0.01, 0.04, 0.026],
  [-0.1, 0, 0.074, 0.064],
  [0.04, -0.006, 0.09, 0.082],
  [0.15, 0, 0.082, 0.074],
  [0.23, 0.01, 0.058, 0.056],
  [0.29, 0.018, 0.047, 0.047],
  [0.335, 0.021, 0.041, 0.042],
  [0.365, 0.018, 0.026, 0.028],
  [0.378, 0.014, 0.004, 0.005],
];

function body(): THREE.BufferGeometry {
  const col = (k: number) => BODY.map((r) => [r[0], r[k]] as [number, number]);
  const [ys, ws, hs] = [col(1), col(2), col(3)];
  return sheet(12, 26, (u, v) => {
    const z = -0.3 + 0.678 * v;
    const a = -u * Math.PI * 2;
    const nape = Math.max(0, Math.min(1, (z - 0.17) / 0.09));
    return {
      p: [Math.cos(a) * lerpRows(ws, z), lerpRows(ys, z) + Math.sin(a) * lerpRows(hs, z), z],
      look: [GOLD * nape, v, u],
    };
  });
}

/** The hooked beak. */
function beak(): THREE.BufferGeometry {
  return sheet(8, 6, (u, v) => {
    const a = -u * Math.PI * 2;
    const r = 0.027 * (1 - v) ** 0.6;
    return {
      p: [
        Math.cos(a) * r * 0.75,
        0.014 - 0.045 * v * v + Math.sin(a) * r,
        0.352 + 0.078 * Math.sin(v * 1.75),
      ],
      look: [BEAK, v, u],
    };
  });
}

/** The arm of a wing (s 0 at the shoulder, 1 where the long feathers begin). */
const ARM = 0.7;
const LEAD: [number, number][] = [
  [0.05, 0.15],
  [0.2, 0.175],
  [0.42, 0.225],
  [0.6, 0.2],
  [ARM, 0.165],
];
const TRAIL: [number, number][] = [
  [0.05, -0.13],
  [0.16, -0.2],
  [0.36, -0.215],
  [0.56, -0.16],
  [ARM, -0.08],
];

function arm(side: number, face: number): THREE.BufferGeometry {
  return sheet(36, 7, (u, v) => {
    const x = 0.05 + (ARM - 0.05) * u;
    // The ends of its flight feathers make the edge a row of soft scallops.
    const lobe = 0.016 * (Math.abs(Math.sin(u * Math.PI * 9)) - 0.5);
    const [z0, z1] = [lerpRows(LEAD, x), lerpRows(TRAIL, x) - lobe];
    const c = face > 0 ? v : 1 - v;
    // Thick and round in front, thin behind, hollow below.
    const thick = 0.1 * (1 - 0.75 * u) * Math.sqrt(c) * (1 - c) ** 1.5;
    const hollow = -0.022 * Math.sin(c * Math.PI);
    return {
      p: [x * side, (face > 0 ? thick : -thick * 0.35) - hollow * 0.5, z0 + (z1 - z0) * c],
      look: [c > 0.45 ? FLIGHT : PLUME, (c - 0.45) / 0.55, u * 9],
    };
  });
}

/** One long feather: from its root, which way (rad, 0 straight out, below 0 back), how long and wide. */
function feather(root: Row, way: number, long: number, wide: number, side: number, curl: number) {
  return sheet(4, 10, (u, v) => {
    // Broad from the root, cut in half way along, round at the end.
    const w =
      wide *
      (v < 0.42 ? 1 : 1 - 0.38 * Math.min(1, (v - 0.42) / 0.14)) *
      Math.sqrt(Math.max(0, 1 - Math.max(0, (v - 0.8) / 0.2) ** 2));
    const across = (u - 0.5) * w;
    const [c, s] = [Math.cos(way), Math.sin(way)];
    return {
      p: [
        (root[0] + c * v * long - s * across) * side,
        root[1] + curl * v * v - 0.12 * Math.abs(across),
        root[2] + s * v * long + c * across,
      ],
      look: [FLIGHT, v, 0.5 + (u - 0.5) * 0.98],
    };
  });
}

/** Tip to tip two wide, flying toward +z. */
export function eagleBody(): THREE.BufferGeometry {
  const parts = [body(), beak()];
  for (const side of [-1, 1]) {
    parts.push(arm(side, 1), arm(side, -1));
    for (let i = 0; i < 7; i++) {
      const u = i / 6;
      parts.push(
        feather(
          [0.665 - 0.015 * u, 0.004 - 0.003 * i, 0.15 - 0.2 * u],
          0.2 - 1.0 * u,
          [0.29, 0.335, 0.345, 0.325, 0.285, 0.24, 0.2][i],
          0.052 + 0.012 * u,
          side,
          0.05 * (1 - 0.6 * u),
        ),
      );
    }
  }
  for (let i = -4; i <= 4; i++)
    parts.push(
      feather([0, 0.008 + 0.002 * Math.abs(i), -0.2], -Math.PI / 2 + i * 0.085, 0.3, 0.05, 1, 0),
    );
  const whole = mergeGeometries(parts) as THREE.BufferGeometry;
  for (const g of parts) g.dispose();
  return whole;
}

const VERTEX = `attribute vec3 aLook; attribute vec2 aWing;
  varying vec3 vN; varying vec3 vW; varying vec3 vLook; varying float vOut;
  void main(){
    vec3 p = position;
    // Two joints: the shoulder, and the wrist a moment behind it.
    float side = sign(p.x);
    float d = abs(p.x) - 0.055;
    vOut = clamp(d / 0.9, 0.0, 1.0);
    if (d > 0.0) {
      float a = 0.13 + 0.62 * aWing.x;
      float b = 0.05 + 0.80 * aWing.y;
      float near = min(d, 0.37); float far = max(d - 0.37, 0.0);
      p.x = side * (0.055 + cos(a) * near + cos(b) * far);
      p.y += sin(a) * near + sin(b) * far + 0.16 * far * far;
    }
    vec4 w = modelMatrix * instanceMatrix * vec4(p, 1.0);
    vW = w.xyz; vN = mat3(instanceMatrix) * normal; vLook = aLook;
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;

const FRAGMENT = `varying vec3 vN; varying vec3 vW; varying vec3 vLook; varying float vOut;
  ${AIR_GLSL}
  void main(){
    vec3 d = normalize(vW - cameraPosition);
    vec3 L = vec3(${MARS_LIGHT.map((v) => v.toFixed(4)).join(', ')});
    bool flight = vLook.x > 0.5 && vLook.x < 1.5;
    // A wing bends, so it is lit by the way it really lies; the body by its own roundness.
    vec3 flat_ = normalize(cross(dFdx(vW), dFdy(vW)));
    vec3 n = vOut > 0.0 ? flat_ : normalize(vN);
    if (dot(n, d) > 0.0) n = -n;

    vec3 c = vec3(0.30, 0.185, 0.115);
    float scale_ = airNoise(vec2(vLook.z * 34.0, vLook.y * 26.0));
    c *= 0.72 + 0.6 * scale_;
    if (flight) {
      // Flight feathers: paler and barred toward the root, dark at the end, a line down the middle.
      float bars = smoothstep(0.35, 0.65, 0.5 + 0.5 * sin(vLook.y * 24.0));
      c = mix(vec3(0.68, 0.49, 0.32), vec3(0.42, 0.27, 0.165), bars);
      c = mix(c, vec3(0.15, 0.09, 0.06), smoothstep(0.40, 0.72, vLook.y));
      float shaft = abs(fract(vLook.z) - 0.5);
      c *= 0.80 + 0.35 * smoothstep(0.5, 0.36, shaft);
    }
    c = mix(c, vec3(0.78, 0.50, 0.22) * (0.75 + 0.5 * scale_), clamp(-vLook.x, 0.0, 1.0));
    if (vLook.x > 1.5) c = mix(vec3(0.90, 0.62, 0.16), vec3(0.09, 0.07, 0.06), smoothstep(0.12, 0.35, vLook.y));

    float open = 1.0 - 0.6 * stormHere();
    float sun = max(dot(n, L), 0.0);
    float up = 0.5 + 0.5 * n.y;
    vec3 lit = c * (mix(vec3(0.92, 0.60, 0.40), vec3(0.72, 0.50, 0.41), up) + vec3(2.3, 1.55, 0.92) * sun * open);
    // Against the sun its feathers glow, and every edge of it burns.
    float behind = pow(max(dot(d, uSun), 0.0), 4.0) * open;
    if (flight) lit += c * vec3(2.2, 1.15, 0.45) * behind * max(dot(-n, L), 0.0);
    float edge = pow(1.0 - abs(dot(n, d)), 3.0);
    lit += vec3(1.0, 0.56, 0.22) * edge * (0.28 + 0.5 * behind);
    gl_FragColor = vec4(marsAir(marsLit(lit), vW), 1.0);
  }`;

export interface EaglesView {
  mesh: THREE.InstancedMesh;
  update(t: number): void;
}

/** Every eagle of these kettles, as one drawing. */
export function marsEagles(kettles: Kettle[]): EaglesView {
  const n = kettles.reduce((s, k) => s + k.eagles.length, 0);
  const geo = eagleBody();
  const wing = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2);
  wing.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('aWing', wing);
  const mesh = new THREE.InstancedMesh(
    geo,
    new THREE.ShaderMaterial({
      uniforms: { ...AIR },
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      side: THREE.DoubleSide,
      fog: false,
      toneMapped: false,
    }),
    n,
  );
  mesh.frustumCulled = false;
  mesh.userData.eagles = n;
  const o = new THREE.Object3D();
  // It turns, then leans.
  o.rotation.order = 'YXZ';
  const update = (t: number) => {
    eaglesAt(kettles, t).forEach((e, i) => {
      o.position.set(e.x, MARS_GROUND + e.y, e.z);
      o.rotation.set(0, e.yaw, -e.bank);
      o.scale.setScalar(e.span / 2);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      wing.setXY(i, e.wing, e.tip);
    });
    mesh.instanceMatrix.needsUpdate = true;
    wing.needsUpdate = true;
  };
  update(0);
  return { mesh, update };
}
