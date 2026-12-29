/**
 * The energy tunnel: the ride behind every gate (docs/specs/drive-space.md, "The energy tunnel").
 * Straight, warm and quick: rings of orange lamps, streams of energy along the wall, a light at the
 * end, your ship in front of you the whole way. Its plan is `lib/art/gate-tunnel.ts`.
 *
 * It is a small scene of its own, drawn over the world, which shows through its far end as you come
 * out. The haze that hangs in the gate thins into it as you go in. Everything in it moves with you, so it can go on for as
 * long as the far side still needs, and it costs next to nothing to draw.
 */

import * as THREE from 'three';
import { alongAt, hazeAt, RING_GAP, TUNNEL_LONG, TUNNEL_TIME } from '@/lib/art/gate-tunnel';

/** The tunnel's radius, and how far down it you can see (m). */
const WIDE = 17;
const SIGHT = 620;
/** From here before the far end the world behind it starts to show. */
const DAWN = 250;
/** What is kept of it behind you, so its wall never ends beside your view. */
const BEHIND = 30;

/** The light waiting at the end, by where you come out. */
export const OUT_LIGHT = { space: '#c98a5a', mars: '#ffc27a', jungle: '#e6d98c' } as const;

/** A colour as it is, for shaders that write it straight to the screen. */
const ink = (hex: string) => new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace);

const TUBE_V = `
  varying vec3 vP;
  void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const TUBE_F = `
  uniform float uT; uniform float uAt; uniform float uEnd; uniform float uHaze; uniform vec3 uOut; varying vec3 vP;
  float hash(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  float noise(vec3 p){ vec3 i = floor(p); vec3 f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z); }
  // A thread of energy: long drawn out along the tunnel, running ahead of you.
  float thread(vec2 way, float d, float many, float thin){ float n = noise(vec3(way * many + 40.0, d * 0.006 - uT * 0.7)); return smoothstep(thin, 0.0, abs(n - 0.5)); }
  void main(){
    float d = -vP.z; if (d > uEnd) discard;
    float far = max(d - uAt, 0.0); vec2 way = normalize(vP.xy); float turn = atan(vP.y, vP.x) / 6.2831853 + 0.5;
    float ring = abs(mod(d + ${(RING_GAP / 2).toFixed(1)}, ${RING_GAP.toFixed(1)}) - ${(RING_GAP / 2).toFixed(1)});
    vec3 c = vec3(0.150, 0.056, 0.026) + vec3(0.17, 0.062, 0.018) * noise(vec3(way * 3.0 + 9.0, d * 0.02 - uT * 0.3));
    // The wall takes the light of the ring beside it.
    c += vec3(0.62, 0.25, 0.07) * exp(-ring / 17.0);
    // Two kinds of energy: broad and soft, thin and bright.
    c += vec3(0.80, 0.29, 0.06) * thread(way, d, 3.2, 0.11) * 0.55;
    float bright = thread(way, d + 300.0, 6.0, 0.028); c += mix(vec3(1.0, 0.50, 0.14), vec3(1.0, 0.84, 0.55), bright) * bright * 0.75;
    // Long lamps let into the wall, each row by itself.
    float row = turn * 12.0; float lane = floor(row); float side = abs(fract(row) - 0.5); float x = fract(d / 190.0 + hash(vec3(lane, 4.0, 2.0)));
    float lamp = smoothstep(0.13, 0.08, side) * smoothstep(0.0, 0.03, x) * smoothstep(0.40, 0.36, x); float halo = exp(-side * 11.0) * smoothstep(0.0, 0.12, x) * smoothstep(0.46, 0.30, x);
    c += vec3(0.80, 0.29, 0.05) * halo * 0.55; c = mix(c, mix(vec3(1.0, 0.45, 0.11), vec3(1.0, 0.68, 0.34), smoothstep(0.08, 0.0, side)), lamp * 0.92);
    // Far off it all runs together into the light at the end.
    float fog = 1.0 - exp(-pow(far / 390.0, 1.6)) * (1.0 - uHaze); c = mix(c, uOut * vec3(1.0, 0.80, 0.62), fog);
    c += uOut * 0.5 * exp(-max(uEnd - d, 0.0) / 60.0);
    gl_FragColor = vec4(c / (1.0 + max(c - 0.72, 0.0)), 1.0);
  }`;

const RING_V = `
  varying vec3 vP; varying vec2 vU;
  void main(){ vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); vP = w.xyz; vU = uv; gl_Position = projectionMatrix * viewMatrix * w; }`;
const RING_F = `
  uniform float uAt; uniform float uEnd; uniform float uHaze; uniform vec3 uOut; varying vec3 vP; varying vec2 vU;
  void main(){
    float d = -vP.z; if (d < 1.0 || d > uEnd - 1.0) discard;
    float lamp = smoothstep(0.36, 0.28, abs(fract(vU.x * 24.0) - 0.5));
    vec3 c = mix(vec3(0.30, 0.13, 0.06), vec3(1.0, 0.70, 0.34), lamp);
    gl_FragColor = vec4(mix(c, uOut, 1.0 - exp(-pow(max(d - uAt, 0.0) / 460.0, 1.6)) * (1.0 - uHaze)), 1.0);
  }`;

const SPARK_V = `
  uniform float uAt; uniform float uEnd; attribute vec4 aSpot; varying vec2 vU; varying float vA;
  void main(){
    // Slower than you, so they rush back past; each one drawn out along its way.
    float d = uAt + mod(aSpot.z - uAt * 0.9, 260.0) + 6.0; vec2 out2 = vec2(cos(aSpot.x), sin(aSpot.x)); vec2 beside = vec2(-out2.y, out2.x);
    vec3 p = vec3(out2 * aSpot.y + beside * position.x * 0.07, -d - position.y * aSpot.w);
    vU = position.xy; vA = smoothstep(260.0, 150.0, d - uAt) * smoothstep(4.0, 26.0, d - uAt) * step(4.0, d) * step(d, uEnd - 4.0);
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`;
const SPARK_F = `varying vec2 vU; varying float vA;
  void main(){ float a = (1.0 - abs(vU.x)) * (1.0 - vU.y * vU.y) * vA; gl_FragColor = vec4(vec3(1.0, 0.72, 0.40) * a * 0.7, 1.0); }`;

const FLAT_V =
  'varying vec2 vU; void main(){ vU = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const VEIL_F = `uniform vec3 uOut; uniform float uVeil; varying vec2 vU;
  void main(){ float r = length(vU); gl_FragColor = vec4(mix(mix(uOut, vec3(1.0, 0.93, 0.76), 0.6), uOut * vec3(1.0, 0.80, 0.62), smoothstep(0.0, 0.8, r)), uVeil); }`;
const GLOW_F =
  'uniform vec3 uOut; uniform float uVeil; varying vec2 vU; void main(){ float r = max(1.0 - length(vU), 0.0); gl_FragColor = vec4(uOut * r * r * uVeil * 0.6, 1.0); }';
export interface TunnelView {
  /** Its own small world: your ship rides in it. */
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  /** Into the tunnel, and where it comes out. */
  begin(out: keyof typeof OUT_LIGHT): void;
  /** One frame: `u` seconds into the ride, `extra` metres gone while the far side was still coming. */
  update(t: number, u: number, extra: number, like: THREE.PerspectiveCamera): void;
  /** Whether the world already shows through the far end. */
  worldShows: boolean;
  /** Your ship's place before the camera. `share`: how far it has gone there from the fight's own. */
  ship: { pos: THREE.Vector3; turn: THREE.Quaternion; share: number };
}

export function gateTunnel(phone: boolean): TunnelView {
  const u = {
    uT: { value: 0 },
    uAt: { value: 0 },
    uEnd: { value: TUNNEL_LONG },
    uHaze: { value: 0 },
    uVeil: { value: 1 },
    uOut: { value: ink(OUT_LIGHT.mars) },
  };
  const scene = new THREE.Scene();
  // The same kinds of light and air as the world's, so your ship is not made ready twice.
  scene.fog = new THREE.FogExp2('#000000', 0);
  const sun = new THREE.DirectionalLight('#ffd9a8', 3.6);
  const fill = new THREE.HemisphereLight('#ffdcb0', '#6a3a20', 1.5);
  scene.add(sun, sun.target, fill);
  const dark = new THREE.Color().setRGB(0.15, 0.056, 0.026, THREE.SRGBColorSpace);
  const add = <T extends THREE.Mesh>(m: T, kind: string) => {
    m.frustumCulled = false;
    m.userData[kind] = true;
    scene.add(m);
    return m;
  };
  const light = { transparent: true, depthWrite: false } as const;

  const pipe = new THREE.CylinderGeometry(WIDE, WIDE, SIGHT + BEHIND, phone ? 40 : 72, 1, true);
  pipe.rotateX(Math.PI / 2).translate(0, 0, BEHIND - (SIGHT + BEHIND) / 2);
  const tube = add(
    new THREE.Mesh(
      pipe,
      new THREE.ShaderMaterial({
        uniforms: u,
        vertexShader: TUBE_V,
        fragmentShader: TUBE_F,
        side: THREE.BackSide,
      }),
    ),
    'tunnel',
  );

  const RINGS = Math.ceil((SIGHT + BEHIND) / RING_GAP) + 1;
  const rings = add(
    new THREE.InstancedMesh(
      new THREE.TorusGeometry(WIDE - 0.4, 0.62, 6, phone ? 48 : 96),
      new THREE.ShaderMaterial({ uniforms: u, vertexShader: RING_V, fragmentShader: RING_F }),
      RINGS,
    ),
    'rings',
  );
  for (let i = 0; i < RINGS; i++)
    rings.setMatrixAt(i, new THREE.Matrix4().makeTranslation(0, 0, -i * RING_GAP));

  const SPARKS = phone ? 70 : 130;
  const spots = new Float32Array(SPARKS * 4);
  // Spread evenly without chance: steps of the golden angle.
  for (let i = 0; i < SPARKS; i++)
    spots.set(
      [i * 2.39996, 6 + 9 * ((i * 0.618) % 1), (i * 97.3) % 260, 3 + 5 * ((i * 0.37) % 1)],
      i * 4,
    );
  const quad = new THREE.PlaneGeometry(2, 2);
  const spark = new THREE.InstancedBufferGeometry();
  spark.index = quad.index;
  spark.setAttribute('position', quad.attributes.position);
  spark.setAttribute('aSpot', new THREE.InstancedBufferAttribute(spots, 4));
  spark.instanceCount = SPARKS;
  add(
    new THREE.Mesh(
      spark,
      new THREE.ShaderMaterial({
        uniforms: u,
        vertexShader: SPARK_V,
        fragmentShader: SPARK_F,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        ...light,
      }),
    ),
    'sparks',
  );

  // The light at the end, which thins as you come to it until you see the world through it.
  const veil = add(
    new THREE.Mesh(
      new THREE.CircleGeometry(1, 48),
      new THREE.ShaderMaterial({
        uniforms: u,
        vertexShader: FLAT_V,
        fragmentShader: VEIL_F,
        ...light,
      }),
    ),
    'veil',
  );
  veil.scale.setScalar(WIDE);
  const glow = add(
    new THREE.Mesh(
      quad,
      new THREE.ShaderMaterial({
        uniforms: u,
        vertexShader: FLAT_V,
        fragmentShader: GLOW_F,
        blending: THREE.AdditiveBlending,
        depthTest: false,
        ...light,
      }),
    ),
    'glow',
  );
  glow.scale.setScalar(WIDE * 3.4);

  const camera = new THREE.PerspectiveCamera(60, 1, 0.5, 1200);
  const lean = new THREE.Euler();
  const ship = { pos: new THREE.Vector3(), turn: new THREE.Quaternion(), share: 0 };
  const { smoothstep } = THREE.MathUtils;
  const view: TunnelView = {
    scene,
    camera,
    ship,
    worldShows: false,
    begin(out) {
      u.uOut.value.copy(ink(OUT_LIGHT[out]));
    },
    update(t, secs, extra, like) {
      const end = TUNNEL_LONG + extra;
      const along = alongAt(secs) + extra;
      const mid = Math.sin((Math.PI * Math.min(TUNNEL_TIME, secs)) / TUNNEL_TIME) ** 2;
      u.uT.value = t;
      u.uAt.value = along;
      u.uEnd.value = end;
      u.uHaze.value = extra > 0 ? 0 : hazeAt(secs);
      view.worldShows = end - along < DAWN;
      scene.background = view.worldShows ? null : dark;
      tube.position.z = -along;
      rings.position.z = -Math.floor((along - BEHIND) / RING_GAP) * RING_GAP;
      // As far as you can see there is light, and at the end the world behind it.
      veil.position.z = -Math.min(end - 1, along + SIGHT - 5);
      u.uVeil.value = smoothstep(end - along, 60, DAWN - 20);
      glow.position.z = veil.position.z;

      camera.fov = like.fov + 10 * mid;
      camera.aspect = like.aspect;
      camera.updateProjectionMatrix();
      camera.position.set(0, 0, -along);
      camera.updateMatrixWorld();

      // Your ship: straight ahead, a little farther off at full speed, hardly stirring.
      ship.pos.set(0, -2.9 + 0.1 * Math.sin(t * 2.3), -11.5 - 2 * mid);
      ship.turn.setFromEuler(lean.set(-0.06, Math.PI, 0.03 * Math.sin(t * 1.7), 'YXZ'));
      ship.share =
        smoothstep(secs, 0, 0.6) * (1 - smoothstep(secs, TUNNEL_TIME - 0.6, TUNNEL_TIME));
      sun.position.set(9, 14, 5 - along);
      sun.target.position.copy(camera.position);
    },
  };
  return view;
}
