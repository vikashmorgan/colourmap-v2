/**
 * The supernova, the Nova Core station and its comet factory (docs/specs/drive-space.md, "The
 * supernova" and "Nova Core").
 *
 * Asked 2026-12-19: "a supernova … like that fire Saturn thing … a small supernova fire thing,
 * ring", "a bit of psychedelic effects, which I think would be cool around that supernova", and
 * earlier "a Nova Core station, like a fire energy centre … factories on a comet".
 *
 * The supernova is a white-hot core in a tilted ring of moving fire, wrapped in slow halos that
 * drift from orange through rose to violet. The Nova Core station drinks from it down a beam of
 * light; a comet with factories on its back circles the station, trailing a long tail.
 */

import * as THREE from 'three';
import { glowSprite } from '@/components/drive/vehicles';
import { NOVA_CORE, NOVA_RING } from '@/lib/art/space-supernova';

const fireVert = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/** A ring (or disc) of moving fire: hot inside, licking outward, warm through rose at the edge. */
const ringFrag = /* glsl */ `
  uniform float uTime;
  uniform float uInner;
  uniform float uShift;
  varying vec2 vUv;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
  }
  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    float a = atan(p.y, p.x);
    float band = (r - uInner) / (1.0 - uInner);
    if (band < 0.0 || band > 1.0) discard;
    float flames = noise(vec2(a * 6.0 + uTime * 0.6, band * 3.0 - uTime * 1.4))
      + 0.5 * noise(vec2(a * 14.0 - uTime * 0.9, band * 7.0 - uTime * 2.3));
    float body = smoothstep(0.0, 0.18, band) * (1.0 - smoothstep(0.35, 1.0, band + flames * 0.35));
    vec3 hot = vec3(1.0, 0.86, 0.6);
    vec3 fire = vec3(1.0, 0.42, 0.12);
    vec3 rose = mix(vec3(0.95, 0.25, 0.35), vec3(0.55, 0.2, 0.75), 0.5 + 0.5 * sin(uTime * 0.25 + a + uShift));
    vec3 col = mix(hot, fire, smoothstep(0.0, 0.4, band));
    col = mix(col, rose, smoothstep(0.35, 0.9, band));
    gl_FragColor = vec4(col * 1.25, body * 0.9);
  }
`;

function fireRing(radius: number, inner: number, shift = 0): THREE.Mesh {
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uInner: { value: inner }, uShift: { value: shift } },
    vertexShader: fireVert,
    fragmentShader: ringFrag,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), mat);
  m.userData.fire = true;
  return m;
}

/** The three halos' sizes, in ring radii. */
const HALO_SIZES = [3.2, 5, 7.5];

export interface NovaView {
  group: THREE.Group;
  update(t: number, heat: number): void;
}

/** The supernova: a white-hot core, a tilted Saturn ring of fire, slow psychedelic halos. */
export function supernova(): NovaView {
  const group = new THREE.Group();
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(NOVA_CORE * 0.7, 32, 20),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#ffd8a0').multiplyScalar(1.3),
      toneMapped: false,
    }),
  );
  group.add(core);
  // A corona of fire round the core, always facing you, and the tilted ring.
  const corona = fireRing(NOVA_CORE * 2.4, 0.3);
  corona.userData.billboard = true;
  group.add(corona);
  const ring = fireRing(NOVA_RING, 0.55, 1.3);
  ring.rotation.set(-Math.PI / 2 + 0.42, 0, 0.25);
  group.add(ring);
  const ring2 = fireRing(NOVA_RING * 1.35, 0.82, 2.6);
  ring2.rotation.copy(ring.rotation);
  group.add(ring2);
  // Halos that drift through warm, rose and violet: the psychedelic glow he asked for.
  const halos = (['#ff9a40', '#ff4a6a', '#9a4ad0'] as const).map((c, i) =>
    glowSprite(c, NOVA_RING * HALO_SIZES[i], [0.26, 0.16, 0.12][i]),
  );
  for (const h of halos) group.add(h);
  const fires: THREE.ShaderMaterial[] = [];
  group.traverse((o) => {
    if (o instanceof THREE.Mesh && o.userData.fire) fires.push(o.material as THREE.ShaderMaterial);
  });
  const hues = halos.map((h) => (h.material as THREE.SpriteMaterial).color.clone());
  return {
    group,
    update(t, heat) {
      for (const f of fires) f.uniforms.uTime.value = t;
      ring.rotation.z = 0.25 + t * 0.05;
      ring2.rotation.z = -t * 0.03;
      core.scale.setScalar(1 + 0.05 * Math.sin(t * 3.1) + 0.03 * Math.sin(t * 7.7));
      halos.forEach((h, i) => {
        const m = h.material as THREE.SpriteMaterial;
        // Each halo slides round the warm side of the wheel and back, out of step.
        const c = hues[i].clone();
        c.offsetHSL(0.12 * Math.sin(t * 0.3 + i * 2.1), 0, 0);
        m.color.copy(c);
        const k = 1 + 0.08 * Math.sin(t * 0.7 + i) + heat * 0.15;
        h.scale.setScalar(HALO_SIZES[i] * NOVA_RING * k);
      });
    },
  };
}

/** Points a billboarded corona at the camera. */
export function faceCamera(v: NovaView, camera: THREE.Camera) {
  v.group.traverse((o) => {
    if (o.userData.billboard) o.quaternion.copy(camera.quaternion);
  });
}

export interface NovaCoreView {
  group: THREE.Group;
  /** The comet, which circles the station. */
  comet: THREE.Group;
  /** Stretches the beam to this length (the distance to the supernova). */
  reach(len: number): void;
  update(t: number): void;
}

/**
 * The Nova Core station: a dark drum with a burning core in its open heart, armoured fins and a
 * dish that pulls a beam of fire from the supernova (along +z in its own frame: turn the
 * station to face it, and stretch the beam with `reach`). A comet circles
 * it with factory blocks, chimneys and warm windows on its back and a long pale tail.
 */
export function novaCore(env: THREE.Texture | null): NovaCoreView {
  const group = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({
    color: 0x4a4744,
    metalness: 0.8,
    roughness: 0.45,
    envMap: env,
  });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1c1a18, metalness: 0.5, roughness: 0.7 });
  const lamp = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#ff9a50').multiplyScalar(1.8),
    toneMapped: false,
  });
  // Two drums with an open heart between them, where the core burns.
  for (const y of [-22, 22]) {
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(34, 30, 26, 24), metal);
    drum.position.y = y;
    group.add(drum);
    const band = new THREE.Mesh(new THREE.TorusGeometry(34.5, 0.8, 6, 32), lamp);
    band.rotation.x = Math.PI / 2;
    band.position.y = y + (y > 0 ? -13 : 13);
    group.add(band);
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const strut = new THREE.Mesh(new THREE.BoxGeometry(3, 22, 3), dark);
    strut.position.set(Math.cos(a) * 28, 0, Math.sin(a) * 28);
    group.add(strut);
    const fin = new THREE.Mesh(new THREE.BoxGeometry(2, 60, 18), metal);
    fin.position.set(Math.cos(a) * 40, 0, Math.sin(a) * 40);
    fin.rotation.y = -a;
    group.add(fin);
  }
  const heart = new THREE.Mesh(
    new THREE.SphereGeometry(13, 24, 16),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#ffd0a0').multiplyScalar(2.2),
      toneMapped: false,
    }),
  );
  group.add(heart);
  const heartGlow = glowSprite('#ff7a30', 120, 0.7);
  group.add(heartGlow);
  // The dish on top and the beam it pulls in.
  const dish = new THREE.Mesh(
    new THREE.SphereGeometry(18, 20, 10, 0, Math.PI * 2, 0, Math.PI / 3),
    metal,
  );
  dish.rotation.x = Math.PI / 2;
  dish.position.set(0, 50, 6);
  group.add(dish);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 2.5, 20, 8), dark);
  mast.position.y = 42;
  group.add(mast);
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(1.6, 4, 1, 12, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.5),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#ff8a40').multiplyScalar(1.6),
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  beam.position.set(0, 50, 14);
  beam.userData.beam = true;
  group.add(beam);

  const comet = cometFactory(env);
  group.add(comet);
  return {
    group,
    comet,
    reach(len) {
      beam.scale.z = len;
    },
    update(t) {
      const k = 1 + 0.12 * Math.sin(t * 2.3);
      heart.scale.setScalar(k);
      heartGlow.scale.setScalar(120 * k);
      (beam.material as THREE.MeshBasicMaterial).opacity = 0.4 + 0.2 * Math.sin(t * 5);
      const a = t * 0.05;
      comet.position.set(Math.cos(a) * 260, 40 + 20 * Math.sin(a * 2), Math.sin(a) * 260);
    },
  };
}

/** The comet: a rough icy rock with factory blocks, chimneys and windows, and a long tail. */
export function cometFactory(env: THREE.Texture | null): THREE.Group {
  const g = new THREE.Group();
  const geo = new THREE.IcosahedronGeometry(30, 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(p, i);
    const n = 1 + 0.18 * Math.sin(v.x * 0.3) * Math.cos(v.y * 0.25 + v.z * 0.2);
    v.multiplyScalar(n);
    v.y *= 0.7;
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  g.add(
    new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({ color: 0x8a8278, roughness: 0.9, flatShading: true }),
    ),
  );
  const block = new THREE.MeshStandardMaterial({
    color: 0x3a3634,
    metalness: 0.6,
    roughness: 0.5,
    envMap: env,
  });
  const win = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#ffb070').multiplyScalar(1.5),
    toneMapped: false,
  });
  for (const [x, z, w, h, d] of [
    [-8, 4, 14, 8, 10],
    [8, -6, 10, 12, 8],
    [2, 12, 8, 6, 8],
    [-12, -10, 8, 5, 12],
  ] as const) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), block);
    b.position.set(x, 18 + h / 2, z);
    g.add(b);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(w * 0.8, 0.6, 0.2), win);
    strip.position.set(x, 18 + h * 0.65, z + d / 2 + 0.1);
    g.add(strip);
  }
  for (const [x, z] of [
    [10, -2],
    [-4, -12],
  ] as const) {
    const chimney = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.6, 16, 8), block);
    chimney.position.set(x, 30, z);
    g.add(chimney);
    const fire = glowSprite('#ff7a30', 10, 0.8);
    fire.position.set(x, 39, z);
    g.add(fire);
  }
  const tail = new THREE.Mesh(
    new THREE.ConeGeometry(26, 320, 20, 1, true).rotateX(-Math.PI / 2).translate(0, 0, 170),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#d8e0e8').multiplyScalar(0.5),
      transparent: true,
      opacity: 0.12,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    }),
  );
  tail.userData.tail = true;
  g.add(tail);
  g.add(glowSprite('#e8ecf0', 110, 0.25));
  return g;
}
