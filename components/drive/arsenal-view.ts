/**
 * Drive: the attacks drawn (lib/art/arsenal.ts): the fire orbs floating over the road, laser beams,
 * the explosive shots, the dust sharks skimming the road, the cartoon smoke trail, the force shield
 * round you and the rivals' life bars. The engine hands it, each frame, where everything is in the
 * game plane (x, y, z up); this file only draws. Drawn at (x - ox, z, -(y - oy)), as everything.
 */

import * as THREE from 'three';

export interface ArsenalFrame {
  orbs: { x: number; y: number; z: number }[];
  beams: {
    ax: number;
    ay: number;
    az: number;
    bx: number;
    by: number;
    bz: number;
    k: number;
    colour: string;
  }[];
  shots: { x: number; y: number; z: number }[];
  sharks: { x: number; y: number; z: number; h: number }[];
  puffs: { x: number; y: number; z: number; size: number; k: number }[];
  shield: { x: number; y: number; z: number; k: number } | null;
  bars: { x: number; y: number; z: number; life: number }[];
  /** Smoke bombs in the air, and the puffs of their clouds (heat 1 orange-yellow to 0 dark red). */
  bombs: { x: number; y: number; z: number }[];
  cloud: { x: number; y: number; z: number; size: number; heat: number }[];
}

export const EMPTY_FRAME: ArsenalFrame = {
  orbs: [],
  beams: [],
  shots: [],
  sharks: [],
  puffs: [],
  shield: null,
  bars: [],
  bombs: [],
  cloud: [],
};

const MAX = {
  ORBS: 16,
  BEAMS: 12,
  SHOTS: 10,
  SHARKS: 8,
  PUFFS: 420,
  BARS: 8,
  BOMBS: 8,
  CLOUD: 300,
};

/** The life bar's size over a racer (m), how high over it, and its colours. */
export const BAR = { W: 3.2, H: 0.32, UP: 3.4 };

const glow = (colour: string, opacity = 1) =>
  new THREE.MeshBasicMaterial({
    color: new THREE.Color(colour),
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });

/** The shield: a bubble bright at its rim, faint through its middle. */
function shieldMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uK: { value: 1 },
      uT: { value: 0 },
      uColour: { value: new THREE.Color('#7fb8ff') },
    },
    vertexShader: `
      varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vP = position;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform float uK; uniform float uT; uniform vec3 uColour;
      varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main() {
        float rim = pow(clamp(1.0 - abs(dot(vN, vV)), 0.0, 1.0), 2.5);
        float hex = 0.5 + 0.5 * sin(vP.x * 6.0 + uT * 3.0) * sin(vP.y * 6.0 - uT * 2.0) * sin(vP.z * 6.0);
        float a = clamp((0.015 + 0.55 * rim * rim + 0.15 * hex * rim) * uK, 0.0, 1.0);
        gl_FragColor = vec4(uColour * (0.6 + 0.8 * rim), a);
      }`,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

/** Cartoon bubbles (the smoke bomb's cloud): lit from above in two soft bands, a darker rim so
 * each bubble stands apart from the next, a small highlight; their own warmth, so they read in any
 * world's light. */
function bubbleMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: `
      varying vec3 vN; varying vec3 vV; varying vec3 vC;
      void main() {
        vC = vec3(1.0);
        #ifdef USE_INSTANCING_COLOR
          vC = instanceColor;
        #endif
        mat4 m = modelMatrix * instanceMatrix;
        vec4 wp = m * vec4(position, 1.0);
        vN = normalize(mat3(m) * normal);
        vV = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: `
      varying vec3 vN; varying vec3 vV; varying vec3 vC;
      void main() {
        vec3 n = normalize(vN);
        float d = dot(n, normalize(vec3(0.3, 1.0, 0.2)));
        float band = smoothstep(-0.3, 0.1, d) * 0.5 + smoothstep(0.35, 0.6, d) * 0.5;
        vec3 col = vC * (0.5 + 0.6 * band);
        float rim = 1.0 - max(dot(n, normalize(vV)), 0.0);
        col = mix(col, vC * vec3(0.42, 0.25, 0.2), smoothstep(0.6, 0.9, rim));
        float hi = pow(max(dot(reflect(-normalize(vec3(0.3, 1.0, 0.2)), n), normalize(vV)), 0.0), 18.0);
        col += vec3(1.0, 0.9, 0.7) * hi * 0.35;
        gl_FragColor = vec4(col, 0.96);
      }`,
    transparent: true,
    depthWrite: true,
  });
}

export interface ArsenalView {
  group: THREE.Group;
  update(f: ArsenalFrame, t: number, ox: number, oy: number, cam: THREE.Camera): void;
  dispose(): void;
}

export function buildArsenalView(): ArsenalView {
  const group = new THREE.Group();
  group.renderOrder = 7;
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const inst = (geo: THREE.BufferGeometry, mat: THREE.Material, n: number) => {
    geos.push(geo);
    mats.push(mat);
    const m = new THREE.InstancedMesh(geo, mat, n);
    m.frustumCulled = false;
    m.count = 0;
    group.add(m);
    return m;
  };
  const ball = new THREE.SphereGeometry(1, 16, 12);
  // The orbs: a white-hot core in three licks of flame.
  const orbCore = inst(ball, glow('#fff1c4'), MAX.ORBS);
  const orbFlame = [
    inst(ball, glow('#ffae3a', 0.55), MAX.ORBS),
    inst(ball, glow('#ff5a1e', 0.35), MAX.ORBS),
    inst(ball, glow('#c81e3c', 0.2), MAX.ORBS),
  ];
  // Beams: a unit cylinder along y, stretched between its ends.
  const beamGeo = new THREE.CylinderGeometry(1, 1, 1, 8, 1, true);
  const beamCore = inst(beamGeo, glow('#ffffff'), MAX.BEAMS);
  const beamGlow = inst(beamGeo, glow('#ffffff', 0.5), MAX.BEAMS);
  beamGlow.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX.BEAMS * 3), 3);
  const shotCore = inst(ball, glow('#fff3b0'), MAX.SHOTS);
  const shotGlow = inst(ball, glow('#ffb52a', 0.45), MAX.SHOTS);
  // The dust shark's fin: a cone flattened sideways, raked back.
  const finGeo = new THREE.ConeGeometry(0.9, 2.2, 4);
  finGeo.scale(1, 1, 0.22);
  finGeo.rotateZ(-0.35);
  const sharks = inst(
    finGeo,
    new THREE.MeshLambertMaterial({ color: '#b98a5c', emissive: '#3a2412', flatShading: true }),
    MAX.SHARKS,
  );
  // The smoke: round, matte, cartoon puffs, white with a lilac shade.
  const puffGeo = new THREE.IcosahedronGeometry(1, 1);
  const puffs = inst(
    puffGeo,
    new THREE.MeshLambertMaterial({
      color: '#f4eefc',
      emissive: '#4a3d5c',
      flatShading: true,
      transparent: true,
      opacity: 0.92,
    }),
    MAX.PUFFS,
  );
  // Smoke bombs: a dark shell with a spitting fuse; their clouds: the start pyres' orange bubbles.
  const bombShell = inst(
    ball,
    new THREE.MeshLambertMaterial({ color: '#2a1a14', emissive: '#3a1606' }),
    MAX.BOMBS,
  );
  const bombFuse = inst(ball, glow('#ffd27a'), MAX.BOMBS);
  // Each bubble shaded round (lit from above, a warm glow of its own so it reads in any light).
  const cloudPuffs = inst(new THREE.IcosahedronGeometry(1, 2), bubbleMaterial(), MAX.CLOUD);
  cloudPuffs.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX.CLOUD * 3), 3);
  const shieldMat = shieldMaterial();
  mats.push(shieldMat);
  const shield = new THREE.Mesh(new THREE.SphereGeometry(3.3, 32, 20), shieldMat);
  geos.push(shield.geometry);
  shield.visible = false;
  shield.renderOrder = 9;
  group.add(shield);
  // Life bars: a dark backing and a fill, both facing the camera.
  const plane = new THREE.PlaneGeometry(1, 1);
  const barBack = inst(
    plane,
    new THREE.MeshBasicMaterial({
      color: '#120c10',
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
      toneMapped: false,
    }),
    MAX.BARS,
  );
  const barFill = inst(
    plane,
    new THREE.MeshBasicMaterial({ color: '#ffffff', depthWrite: false, toneMapped: false }),
    MAX.BARS,
  );
  barFill.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX.BARS * 3), 3);

  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const p = new THREE.Vector3();
  const sc = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const dir = new THREE.Vector3();
  const col = new THREE.Color();
  const place = (
    m: THREE.InstancedMesh,
    i: number,
    x: number,
    y: number,
    z: number,
    s: number,
    rot = q,
  ) => {
    m4.compose(p.set(x, y, z), rot, sc.set(s, s, s));
    m.setMatrixAt(i, m4);
  };
  const done = (m: THREE.InstancedMesh, n: number) => {
    m.count = n;
    m.instanceMatrix.needsUpdate = true;
  };
  const ident = new THREE.Quaternion();

  return {
    group,
    update(f, t, ox, oy, cam) {
      const X = (x: number) => x - ox;
      const Z = (y: number) => -(y - oy);
      // Orbs: they bob and their flames flicker.
      const no = Math.min(MAX.ORBS, f.orbs.length);
      for (let i = 0; i < no; i++) {
        const o = f.orbs[i];
        const bob = 0.25 * Math.sin(t * 2.4 + i);
        const y = o.z + bob;
        place(orbCore, i, X(o.x), y, Z(o.y), 0.42, ident);
        orbFlame.forEach((m, j) => {
          const fl = 1 + 0.18 * Math.sin(t * (9 + j * 3) + i * 1.7) + 0.1 * Math.sin(t * 23 + j);
          place(m, i, X(o.x), y + 0.12 * j, Z(o.y), (0.62 + 0.3 * j) * fl, ident);
        });
      }
      done(orbCore, no);
      for (const m of orbFlame) done(m, no);
      // Beams.
      const nb = Math.min(MAX.BEAMS, f.beams.length);
      for (let i = 0; i < nb; i++) {
        const b = f.beams[i];
        const a = new THREE.Vector3(X(b.ax), b.az, Z(b.ay));
        const e = new THREE.Vector3(X(b.bx), b.bz, Z(b.by));
        dir.subVectors(e, a);
        const len = dir.length();
        q.setFromUnitVectors(up, dir.normalize());
        p.addVectors(a, e).multiplyScalar(0.5);
        const w = 1 - b.k;
        m4.compose(p, q, sc.set(0.07 * w, len, 0.07 * w));
        beamCore.setMatrixAt(i, m4);
        m4.compose(p, q, sc.set(0.32 * w, len, 0.32 * w));
        beamGlow.setMatrixAt(i, m4);
        beamGlow.setColorAt(i, col.set(b.colour));
      }
      done(beamCore, nb);
      done(beamGlow, nb);
      if (beamGlow.instanceColor) beamGlow.instanceColor.needsUpdate = true;
      // Shots.
      const ns = Math.min(MAX.SHOTS, f.shots.length);
      for (let i = 0; i < ns; i++) {
        const s = f.shots[i];
        place(shotCore, i, X(s.x), s.z, Z(s.y), 0.35, ident);
        place(shotGlow, i, X(s.x), s.z, Z(s.y), 0.9 + 0.15 * Math.sin(t * 30 + i), ident);
      }
      done(shotCore, ns);
      done(shotGlow, ns);
      // Sharks: the fin cuts along its heading.
      const nk = Math.min(MAX.SHARKS, f.sharks.length);
      for (let i = 0; i < nk; i++) {
        const k = f.sharks[i];
        q.setFromAxisAngle(up, k.h);
        place(sharks, i, X(k.x), k.z + 0.6, Z(k.y), 1, q);
      }
      done(sharks, nk);
      // Smoke puffs.
      const np = Math.min(MAX.PUFFS, f.puffs.length);
      for (let i = 0; i < np; i++) {
        const s = f.puffs[i];
        q.setFromAxisAngle(up, i * 1.3 + t * 0.2);
        place(puffs, i, X(s.x), s.z, Z(s.y), s.size, q);
      }
      done(puffs, np);
      // Smoke bombs, the fuse flickering.
      const nbm = Math.min(MAX.BOMBS, f.bombs.length);
      for (let i = 0; i < nbm; i++) {
        const b = f.bombs[i];
        place(bombShell, i, X(b.x), b.z, Z(b.y), 0.55, ident);
        place(bombFuse, i, X(b.x), b.z + 0.6, Z(b.y), 0.18 + 0.1 * Math.sin(t * 40 + i), ident);
      }
      done(bombShell, nbm);
      done(bombFuse, nbm);
      // Their clouds: yellow-orange at first, cooling to orange and a dusky red as they hang.
      const nc = Math.min(MAX.CLOUD, f.cloud.length);
      for (let i = 0; i < nc; i++) {
        const c = f.cloud[i];
        place(cloudPuffs, i, X(c.x), c.z, Z(c.y), c.size, ident);
        const h = Math.min(1, Math.max(0, c.heat));
        // Yellow-orange when fresh, a deep orange as it hangs, each bubble a shade apart.
        const v = 0.9 + 0.2 * (((i * 0.618) % 1) - 0.5);
        col.setRGB(1 * v, (0.38 + 0.4 * h) * v, (0.1 + 0.2 * h * h) * v, THREE.SRGBColorSpace);
        cloudPuffs.setColorAt(i, col);
      }
      done(cloudPuffs, nc);
      if (cloudPuffs.instanceColor) cloudPuffs.instanceColor.needsUpdate = true;
      // The shield.
      if (f.shield) {
        shield.visible = true;
        shield.position.set(X(f.shield.x), f.shield.z + 0.6, Z(f.shield.y));
        shieldMat.uniforms.uK.value = f.shield.k;
        shieldMat.uniforms.uT.value = t;
      } else shield.visible = false;
      // Life bars, facing the camera; the fill shrinks to its left end, green to red.
      const nr = Math.min(MAX.BARS, f.bars.length);
      for (let i = 0; i < nr; i++) {
        const b = f.bars[i];
        p.set(X(b.x), b.z + BAR.UP, Z(b.y));
        m4.compose(p, cam.quaternion, sc.set(BAR.W + 0.12, BAR.H + 0.12, 1));
        barBack.setMatrixAt(i, m4);
        const w = Math.max(0.001, b.life) * BAR.W;
        dir.set(-(BAR.W - w) / 2, 0, 0.01).applyQuaternion(cam.quaternion);
        m4.compose(p.add(dir), cam.quaternion, sc.set(w, BAR.H, 1));
        barFill.setMatrixAt(i, m4);
        col.setHSL(0.33 * b.life, 0.85, 0.55);
        barFill.setColorAt(i, col);
      }
      done(barBack, nr);
      done(barFill, nr);
      if (barFill.instanceColor) barFill.instanceColor.needsUpdate = true;
    },
    dispose() {
      for (const g of geos) g.dispose();
      for (const m of mats) m.dispose();
    },
  };
}
