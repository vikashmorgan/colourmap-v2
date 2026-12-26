/**
 * The towers of melting wax in Dalí's land (docs/specs/drive-dali.md, "His land, where time melts"):
 * three forms, drawn many times. The light of its flame shines through the top of each, drops of
 * fresh wax run down, and the flame leans in the wind.
 */

import * as THREE from 'three';
import { AIR, AIR_GLSL } from '@/components/space/mars-air';
import {
  CANDLES,
  type Candle,
  flameOf,
  onCandle,
  RUNS,
  type Wax,
  waxLean,
  waxWide,
} from '@/lib/art/dali-land';
import { MARS_LIGHT } from '@/lib/art/mars-light';

const WAX: Record<Wax, string> = {
  ivory: '#f3e6c6',
  honey: '#cf9a58',
  rose: '#bf7d69',
  wine: '#74302b',
};
/** Steps round and up a tower, near and far; the rows after that go in over its top to the wick. */
const NEAR = { round: 120, up: 110 };
const FAR = { round: 46, up: 52 };
const IN = 4;
/** From nearer than this a tower is drawn finely (m). */
const CLOSE = 190;
const TAU = Math.PI * 2;
const FORMS = [0, 1, 2] as const;
const screen = (w: Wax) =>
  new THREE.Color(WAX[w]).convertLinearToSRGB().toArray() as [number, number, number];

/** One form, one high and one wide. Its faces are worked out from the shape itself, for wax that
 * looks smooth on few triangles. */
export function waxShape(form: number, { round: ROUND, up: UP } = NEAR): THREE.BufferGeometry {
  const pos: number[] = [];
  const nor: number[] = [];
  const index: number[] = [];
  const wide = (y: number, a: number) => waxWide(form, Math.max(0, Math.min(0.985, y)), a);
  const [n, d] = [new THREE.Vector3(), 0.004];
  const rows = UP + IN;
  for (let j = 0; j <= rows; j++) {
    // Closer together at the foot, where the pool runs out, and at the top.
    const u = Math.min(1, j / UP);
    const y = 0.985 * (u < 0.12 ? (u / 0.12) ** 2 * 0.06 : 0.06 + ((u - 0.12) / 0.88) * 0.94);
    const [lx, lz] = waxLean(form, y);
    const inward = Math.max(0, j - UP) / IN;
    for (let i = 0; i <= ROUND; i++) {
      const a = (i / ROUND) * TAU;
      const [s, c] = [Math.sin(a), Math.cos(a)];
      const r = wide(y, a);
      const k = r * (1 - inward);
      pos.push(lx + s * k, j > UP ? 0.985 - 0.006 * inward : y, lz + c * k);
      if (j > UP) n.set(0, 1, 0);
      else {
        const da = (wide(y, a + 0.03) - wide(y, a - 0.03)) / 0.06;
        const dy = (wide(y + d, a) - wide(y - d, a)) / (2 * d);
        // Across: the way out, less what it swells sideways. Up: less what it widens (it is about
        // eight times as high as it is wide).
        n.set(s - (c * da) / r, -dy / 8, c + (s * da) / r).normalize();
      }
      nor.push(n.x, n.y, n.z);
      if (j === rows || i === ROUND) continue;
      const q = j * (ROUND + 1) + i;
      index.push(q, q + 1, q + ROUND + 1, q + 1, q + ROUND + 2, q + ROUND + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(index);
  return g;
}

/** What a candle's instance brings along to the shader. */
const EACH = `attribute vec3 aWax; attribute vec3 aSize;`;

function waxSkin(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { ...AIR },
    vertexShader: `${EACH} varying vec3 vN; varying vec3 vW; varying vec3 vWax; varying vec3 vSize; varying float vUp;
      void main(){
        vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
        vW = w.xyz; vUp = position.y; vWax = aWax; vSize = aSize;
        vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * (normal / vec3(aSize.x * aSize.x, aSize.x * aSize.x, aSize.x * aSize.x)));
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: `varying vec3 vN; varying vec3 vW; varying vec3 vWax; varying vec3 vSize; varying float vUp; ${AIR_GLSL}
      void main(){
        vec3 n = normalize(vN);
        vec3 d = normalize(vW - cameraPosition);
        const vec3 L = vec3(${MARS_LIGHT.map((v) => v.toFixed(4)).join(', ')});
        float st = stormHere();
        // Light goes a little way into wax, so its dark side is soft and warm.
        float lit = clamp((dot(n, L) + 0.32) / 1.32, 0.0, 1.0);
        vec3 sun = vec3(1.0, 0.74, 0.50) * 0.72 * (1.0 - 0.6 * st);
        vec3 round_ = mix(vec3(0.22, 0.10, 0.06), vec3(0.34, 0.21, 0.17), 0.5 + 0.5 * n.y);
        vec3 c = vWax * (sun * lit * lit + round_ + vec3(0.34, 0.12, 0.04) * lit * (1.0 - lit));
        // The flame shines down through the top of it.
        float below = (1.0 - vUp) * vSize.y;
        float flick = 0.92 + 0.08 * sin(uAirT * 5.3 + vSize.z) * sin(uAirT * 2.1 + vSize.z * 3.0);
        float through = exp(-below / (vSize.x * 1.3)) * flick;
        c += (vWax * vec3(0.72, 0.42, 0.18) + vec3(0.12, 0.045, 0.01)) * through;
        // A soft shine, and the low sun on its edge.
        vec3 h = normalize(L - d);
        c += vec3(1.0, 0.80, 0.55) * (0.10 * pow(max(dot(n, h), 0.0), 26.0) + 0.05 * pow(max(dot(n, h), 0.0), 8.0)) * (1.0 - st);
        float edge = pow(1.0 - max(dot(n, -d), 0.0), 3.0);
        c += vec3(1.0, 0.55, 0.26) * edge * (0.12 + 0.30 * pow(max(dot(d, uSun), 0.0), 1.5)) * (1.0 - st);
        // Sand has blown over the pool it stands in.
        float high = vUp * vSize.y;
        float sand = smoothstep(1.3, 0.1, high + 1.4 * (airNoise(vW.xz * 0.35) - 0.5));
        c = mix(c, vec3(0.62, 0.27, 0.13) * (0.45 + 0.6 * lit), 0.8 * sand);
        gl_FragColor = vec4(marsAir(min(c, vec3(1.0, 0.95, 0.82)), vW), 1.0);
      }`,
    fog: false,
    toneMapped: false,
  });
}

/** A flame that always faces you: a long drop of light that leans and licks. */
function flameSkin(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { ...AIR },
    vertexShader: `attribute vec4 aAt; varying vec2 vU; varying float vK; varying vec3 vW;
      void main(){
        vU = position.xy; vK = aAt.w;
        vec4 w = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float tall = aAt.x;
        vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), cameraPosition - w.xyz));
        w.xyz += side * position.x * tall * 1.6 + vec3(0.0, position.y * tall * 1.6, 0.0);
        vW = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: `varying vec2 vU; varying float vK; varying vec3 vW; ${AIR_GLSL}
      void main(){
        float t = uAirT;
        // From the wick up: it is widest low down, and its tip licks from side to side.
        float y = vU.y * 1.6;
        float lean = (0.10 * sin(t * 1.7 + vK) + 0.05 * sin(t * 4.3 + vK * 2.0)) * y * y;
        float x = (vU.x * 1.6 - lean) / (1.0 + 0.06 * sin(t * 6.1 + vK));
        float up = clamp(y / (0.94 + 0.07 * sin(t * 3.1 + vK)), 0.0, 1.0);
        float wide = 0.235 * pow(up, 0.42) * pow(1.0 - up, 0.75) * 1.55;
        float in_ = wide - abs(x);
        float body = smoothstep(-0.012, 0.035, in_) * step(0.0, y) * step(y, 1.05);
        float core = smoothstep(0.0, 0.13, in_);
        vec3 c = mix(vec3(1.0, 0.46, 0.10), vec3(1.0, 0.88, 0.58), core);
        c = mix(c, vec3(0.85, 0.32, 0.12), 0.65 * smoothstep(0.16, 0.0, y));
        // The light it gives the dust round it.
        float r = length(vec2(vU.x * 1.6, y - 0.42));
        float halo = 0.34 * exp(-r * 4.4) * smoothstep(0.8, 0.45, r);
        float a = max(body * 0.96, halo);
        gl_FragColor = vec4(mix(vec3(1.0, 0.52, 0.18), c, body) * a, body * 0.85);
        // Far off it fades with the air, but slower than the land: fire is seen a long way.
        gl_FragColor *= 1.0 - 0.75 * marsHaze(vW);
      }`,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    // Its colours are laid on ready mixed: light added, over what is behind.
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    fog: false,
    toneMapped: false,
  });
}

/** Drops of fresh wax on their way down: how many, and how long one takes (s). */
const DROPS = 3;
const FALL = 26;
/** From farther off than this nobody sees a drop (m). */
const SEEN = 420;

/** The towers, standing on the sand as `floor` gives it. */
export function daliCandles(floor: (x: number, z: number) => number): {
  group: THREE.Group;
  update(t: number, eye?: THREE.Vector3): void;
} {
  const group = new THREE.Group();
  const [m, q, up] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Vector3(0, 1, 0)];
  const foot = (c: Candle) => floor(c.x, c.z) - 0.35;
  const skin = waxSkin();
  const near: { set(eye?: THREE.Vector3): void }[] = [];
  for (const form of FORMS) {
    const all = CANDLES.filter((c) => c.form === form);
    // Each stands in both drawings' lists, but is drawn in the one that suits how near you are.
    const two = [NEAR, FAR].map((steps) => {
      const mesh = new THREE.InstancedMesh(waxShape(form, steps), skin, all.length);
      for (const name of ['aWax', 'aSize'])
        mesh.geometry.setAttribute(
          name,
          new THREE.InstancedBufferAttribute(new Float32Array(all.length * 3), 3),
        );
      mesh.castShadow = true;
      mesh.userData.candles = form;
      group.add(mesh);
      return mesh;
    });
    let was = '';
    const set = (eye?: THREE.Vector3) => {
      const close = all.map((c) => !!eye && Math.hypot(eye.x - c.x, eye.z - c.z) < CLOSE);
      if (close.join() === was) return;
      was = close.join();
      two.forEach((mesh, k) => {
        mesh.count = 0;
        all.forEach((c, i) => {
          if (close[i] !== (k === 0)) return;
          q.setFromAxisAngle(up, c.turn);
          m.compose(new THREE.Vector3(c.x, foot(c), c.z), q, new THREE.Vector3(c.r, c.high, c.r));
          mesh.setMatrixAt(mesh.count, m);
          const { aWax, aSize } = mesh.geometry.attributes;
          // The shader's colours are the screen's own.
          (aWax as THREE.BufferAttribute).setXYZ(mesh.count, ...screen(c.wax));
          (aSize as THREE.BufferAttribute).setXYZ(mesh.count, c.r, c.high, i * 2.4 + form);
          mesh.count++;
        });
        for (const a of [
          mesh.instanceMatrix,
          mesh.geometry.attributes.aWax,
          mesh.geometry.attributes.aSize,
        ])
          a.needsUpdate = true;
        mesh.visible = mesh.count > 0;
        if (mesh.count) mesh.computeBoundingSphere();
      });
    };
    set();
    near.push({ set });
  }

  const quad = new THREE.PlaneGeometry(1.25, 1.25).translate(0, 0.45, 0);
  const flames = new THREE.InstancedMesh(quad, flameSkin(), CANDLES.length);
  const at: number[] = [];
  CANDLES.forEach((c, i) => {
    const f = flameOf(c);
    flames.setMatrixAt(i, m.makeTranslation(f.at[0], foot(c) + f.at[1], f.at[2]));
    at.push(f.tall, 0, 0, i * 1.9);
  });
  quad.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(at), 4));
  flames.renderOrder = 6;
  flames.userData.flames = CANDLES.length;
  group.add(flames);

  // Drops of wax, each on one of its candle's own drips.
  const drops = new THREE.InstancedMesh(
    new THREE.SphereGeometry(1, 10, 8),
    skin.clone(),
    CANDLES.length * DROPS,
  );
  Object.assign((drops.material as THREE.ShaderMaterial).uniforms, AIR);
  const [dw, ds] = [[] as number[], [] as number[]];
  for (const c of CANDLES)
    for (let k = 0; k < DROPS; k++) {
      dw.push(...screen(c.wax));
      ds.push(1.4, 5, k);
    }
  drops.geometry.setAttribute('aWax', new THREE.InstancedBufferAttribute(new Float32Array(dw), 3));
  drops.geometry.setAttribute('aSize', new THREE.InstancedBufferAttribute(new Float32Array(ds), 3));
  drops.frustumCulled = false;
  drops.userData.drops = true;
  group.add(drops);
  const p = new THREE.Vector3();
  const still = new THREE.Quaternion();
  const place = (t: number) => {
    CANDLES.forEach((c, i) => {
      const runs = RUNS[c.form];
      for (let k = 0; k < DROPS; k++) {
        const go = t / FALL + k / DROPS + i * 0.37;
        const run = runs[(Math.floor(go) * 7 + k * 5 + i * 3) % runs.length];
        const u = go - Math.floor(go);
        // It hangs at the edge, lets go, and slows as it goes cold.
        const down = u * u * (3 - 2 * u);
        const y = run.from - (run.from - run.to) * down;
        p.fromArray(onCandle(c, y, run.a, waxWide(c.form, y, run.a)));
        p.y += foot(c);
        const s = c.r * 0.055 * Math.sin(Math.PI * Math.min(1, u * 1.04)) ** 0.5;
        m.compose(p, still, new THREE.Vector3(s, s * 1.9, s));
        drops.setMatrixAt(i * DROPS + k, m);
      }
    });
    drops.instanceMatrix.needsUpdate = true;
  };
  place(0);
  return {
    group,
    update(t, eye) {
      for (const n of near) n.set(eye);
      drops.visible = !eye || CANDLES.some((c) => Math.hypot(eye.x - c.x, eye.z - c.z) < SEEN);
      if (drops.visible) place(t);
    },
  };
}
