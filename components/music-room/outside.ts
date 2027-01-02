/**
 * The way into the music room (docs/specs/drive-music-room.md): the sand of Mars before its dome of
 * magnetic liquid, which moves with what is played inside, and the door, a curtain of the same liquid
 * that parts round you.
 */

import * as THREE from 'three';
import { Glass } from '@/components/sky-compound/glass';
import { AIR, AIR_GLSL, marsSkyDome } from '@/components/space/mars-air';
import { SAND as DUNES, SAND_GLSL } from '@/components/space/mars-dunes';
import type { Jam } from '@/lib/art/alien-jam';
import { DOOR, HALL, SHELL, SIZE } from '@/lib/art/music-room';
import { LIGHT, MERCURY, OUT, type Shine } from './light';

const f = (n: number) => n.toFixed(3);
/** Low and golden, over your shoulder from the left. */
const SUN = new THREE.Vector3(-0.66, 0.5, 0.56).normalize();
/** Where the curtain hangs, and the ends of the passage behind it. */
const CURTAIN = SHELL.r - 0.5;
const PASSAGE = { from: HALL.r - 1.3, to: SHELL.r + 0.5 } as const;

function sand(): THREE.Mesh {
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...AIR, uDunes: DUNES.uDunes },
    vertexShader:
      'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vP; ${AIR_GLSL}${SAND_GLSL}
      const vec3 TO = vec3(${SUN.toArray().map(f).join(', ')});
      void main(){ vec2 gp = vP.xz * ${f(SIZE)}; float r = length(vP.xz); vec3 c = marsSand(gp, r * 0.4); vec3 n = marsDunes(gp, 0.82);
        // The dome throws its shadow away from you, and its light on the sand at its foot.
        vec2 away = -normalize(TO.xz); float along = dot(vP.xz, away); float off = abs(dot(vP.xz, vec2(-away.y, away.x)));
        float dark = smoothstep(1.5, -1.0, off - ${f(SHELL.r)}) * step(0.0, along) * smoothstep(34.0, 20.0, along);
        float sun = max(dot(n, TO), 0.0); c *= vec3(1.0, 0.92, 0.78) * sun * 2.7 * (1.0 - 0.8 * dark) + vec3(0.42, 0.36, 0.42) * 0.75;
        c += vec3(1.0, 0.42, 0.11) * 0.3 * exp(-max(r - ${f(SHELL.r)}, 0.0) * 0.55);
        // The path to the door, where many have walked.
        float path = smoothstep(1.9, 0.5, abs(vP.x + 0.35 * sin(vP.z * 0.4))) * step(0.0, vP.z) * smoothstep(40.0, 24.0, vP.z); c = mix(c, c * 1.25 + vec3(0.10, 0.035, 0.05), 0.55 * path);
        c = mix(c, vec3(0.62, 0.33, 0.19), smoothstep(40.0, 92.0, r));
        gl_FragColor = vec4(c, 1.0); }`,
  });
  return new THREE.Mesh(
    new THREE.RingGeometry(HALL.r + 0.1, 96, 96, 4).rotateX(-Math.PI / 2).translate(0, -0.03, 0),
    mat,
  );
}

/** The passage: an arch of still liquid, and the floor in it. */
function passage(shine: Shine): THREE.Mesh {
  const [n, at, index] = [28, [] as number[], [] as number[]];
  for (const z of [PASSAGE.from, PASSAGE.to])
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI;
      at.push(Math.cos(a) * DOOR.half, Math.sin(a) * DOOR.high, z);
    }
  for (let i = 0; i < n; i++) index.push(i, i + 1, i + n + 1, i + 1, i + n + 2, i + n + 1);
  const floor = (n + 1) * 2;
  for (const [x, z] of [
    [-1, PASSAGE.from],
    [1, PASSAGE.from],
    [-1, PASSAGE.to],
    [1, PASSAGE.to],
  ])
    at.push(x * DOOR.half, 0.01, z);
  index.push(floor, floor + 2, floor + 1, floor + 1, floor + 2, floor + 3);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: shine.all,
      // Only from inside it: a camera beside it looks through.
      side: THREE.BackSide,
      vertexShader:
        'varying vec3 vP; varying vec3 vN; varying vec3 vW; void main(){ vP = position; vN = normal; vec4 q = modelMatrix * vec4(position, 1.0); vW = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }',
      fragmentShader: `varying vec3 vP; varying vec3 vN; varying vec3 vW; ${LIGHT} ${MERCURY}
        void main(){ vec3 v = normalize(cameraPosition - vW); vec3 n = normalize(vN); if (dot(n, v) < 0.0) n = -n; n = normalize(n + 0.08 * vec3(sin(vP.z * 6.0 + uT), cos(vP.y * 5.0 - uT * 0.8), 0.0));
          // Rings of light run inwards, with the heart of the music.
          float ring = pow(0.5 + 0.5 * sin(vP.z * 5.0 + uT * 2.4), 6.0); vec3 tint = wheelAt(0.1 * vP.y + uT * 0.02);
          gl_FragColor = vec4(mercury(vW, n, v, tint, 0.5) + tint * ring * (0.22 + 0.4 * uHeart), 1.0); ${OUT} }`,
    }),
  );
}

/** The curtain in the door: you see the light of the hall through it, and it parts round you. */
function curtain(shine: Shine, uYou: THREE.IUniform<THREE.Vector2>): THREE.Mesh {
  const shape = new THREE.Shape();
  shape.absellipse(0, 0, DOOR.half * 1.02, DOOR.high * 1.02, 0, Math.PI);
  const m = new THREE.Mesh(
    new THREE.ShapeGeometry(shape, 32).translate(0, 0, CURTAIN),
    new THREE.ShaderMaterial({
      uniforms: { ...shine.all, uYou },
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
      vertexShader:
        'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform vec2 uYou; varying vec3 vP; ${LIGHT}
        void main(){ float near = exp(-pow((uYou.y - vP.z) / 1.5, 2.0)); vec2 o = vec2(vP.x - uYou.x, (vP.y - 1.0) * 0.62); float gap = length(o);
          // Threads of liquid that run down; they swing aside where you come through.
          float x = vP.x + near * 0.5 * o.x / max(gap, 0.2); float run = sin(x * 9.0 + 0.8 * sin(vP.y * 2.0 + uT * 1.3) + 0.5 * sin(x * 23.0)); float fall = 0.5 + 0.5 * sin(vP.y * 5.0 + uT * 3.0 + 3.0 * sin(x * 5.0));
          vec3 c = wheelAt(0.5 + 0.12 * x + uT * 0.02) * (0.26 + 0.5 * pow(0.5 + 0.5 * run, 3.0) + 0.25 * fall * uHeart + 0.2 * uHeart);
          c += vec3(1.0, 0.86, 0.7) * pow(max(run, 0.0), 24.0) * 0.5;
          float rim = near * smoothstep(0.35, 0.0, abs(gap - 1.05)); c += wheelAt(0.1 + 0.3 * vP.y) * rim;
          float a = 0.72 * mix(1.0, smoothstep(0.75, 1.1, gap), near); gl_FragColor = vec4(c, a); ${OUT} }`,
    }),
  );
  m.renderOrder = 4;
  return m;
}

export class Outside {
  readonly group = new THREE.Group();
  private readonly sky: THREE.Object3D[];
  private readonly dome: Glass;
  private readonly uYou = { value: new THREE.Vector2(0, 99) };

  constructor(shine: Shine, phone: boolean) {
    this.dome = new Glass(
      shine.uT,
      { wide: SHELL.r, rise: SHELL.high, spike: 3.6, rows: 9, sun: SUN, door: DOOR },
      phone ? 0.6 : 1,
    );
    this.sky = [marsSkyDome(), sand(), this.dome.mesh];
    this.group.add(...this.sky, passage(shine), curtain(shine, this.uYou));
  }

  /** `you` in the room's own metres; `eye`: how far from the middle the camera is. */
  update(jam: Jam, you: [number, number], eye: number, dt: number) {
    this.uYou.value.set(...you);
    // From inside you see none of it but the curtain.
    for (const o of this.sky) o.visible = eye > HALL.r - 1.6;
    let [level, hit] = [0, 0];
    for (const p of jam.playing) {
      level = Math.max(level, p.level);
      hit = Math.max(hit, p.hit);
    }
    this.dome.hear([0.25 + 0.75 * jam.heart, 0.9 * level, hit], dt);
  }
}
