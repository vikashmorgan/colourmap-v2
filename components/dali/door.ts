/**
 * The door Dalí paints in the air (docs/specs/drive-dali.md): one wet golden line that runs, and
 * behind it his throne room. Its middle is at 0 and its front is +z.
 */

import * as THREE from 'three';
import { bakeStill } from '@/components/space/bake';
import { DOOR, strokeAt } from '@/lib/art/dali-stroll';
import { Hose, letGo, smooth, uneven, V } from './solids';

/** The room as you see it through the door, his seat empty: he is out here. */
export const ROOM_PICTURE = '/dali/throne-room.webp';
const STEPS = 240;
const ROUND = 8;

export interface DoorView {
  group: THREE.Group;
  /** How far it is drawn and how far it stands open (0 to 1). */
  update(drawn: number, open: number): void;
  dispose(): void;
}

export function buildDoor(env: THREE.Texture | null): DoorView {
  const group = new THREE.Group();
  const paint = new THREE.MeshStandardMaterial({
    color: '#f0a020',
    emissive: '#ff7a00',
    emissiveIntensity: 0.6,
    metalness: 0.6,
    roughness: 0.25,
    envMap: env,
  });
  const wobble = (i: number) => 0.022 * Math.sin(i * 1.9) + 0.012 * Math.sin(i * 4.1);
  const points = Array.from({ length: 49 }, (_, i) => {
    const [x, y] = strokeAt(i / 48);
    return V(x * DOOR.half + wobble(i), y * DOOR.tall + wobble(i + 20), 0);
  });
  const thick = (u: number, a: number) =>
    0.05 * (0.75 + 0.35 * Math.sin(u * 41) * Math.sin(u * 17)) + 0.008 * Math.sin(a * 3 + u * 90);
  const line = new Hose(STEPS, ROUND, thick).lay(points, V(0, 0, 1)).geo;
  group.add(new THREE.Mesh(line, paint));

  // Paint runs down from the top.
  const drips = new THREE.Group();
  for (let i = 0; i < 24; i++) {
    const long = 0.06 + 0.34 * uneven(i, 2) ** 2;
    const x = ((i + uneven(i, 1)) / 12 - 1) * DOOR.half;
    const run = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, long, 3, 6), paint);
    run.position.set(x, -long / 2, 0);
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.021, 8, 6).scale(1, 1.4, 1), paint);
    bead.position.set(x, -long, 0);
    drips.add(run, bead);
  }
  drips.position.set(0, DOOR.tall - 0.03, 0.012);
  group.add(bakeStill(drips));

  const picture = new THREE.TextureLoader().load(ROOM_PICTURE);
  picture.colorSpace = THREE.SRGBColorSpace;
  const uOpen = { value: 0 };
  const room = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    transparent: true,
    uniforms: { uRoom: { value: picture }, uOpen },
    // The room lies far behind the door, so it slides as you pass, as through a window.
    vertexShader: `varying vec2 vUv; varying vec3 vWay;
      void main(){
        vUv = uv;
        vWay = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz - position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `uniform sampler2D uRoom; uniform float uOpen; varying vec2 vUv; varying vec3 vWay;
      void main(){
        vec2 slide = clamp(vWay.xy / max(abs(vWay.z), 0.4), -1.2, 1.2);
        slide.x *= sign(vWay.z);
        vec2 at = 0.5 + (vUv - 0.5) * 0.84 - slide * vec2(0.065, 0.03);
        vec3 c = texture2D(uRoom, at).rgb;
        // It opens from the middle, with a bright edge.
        float r = length((vUv - 0.5) * vec2(1.0, 1.6));
        float edge = uOpen * 1.15 - r;
        c = mix(c, vec3(1.0, 0.62, 0.2), 0.8 * smoothstep(0.12, 0.0, edge) * (1.0 - uOpen));
        gl_FragColor = vec4(c, smoothstep(0.0, 0.03, edge));
        #include <colorspace_fragment>
      }`,
  });
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(DOOR.half * 2, DOOR.tall * 2), room);
  group.add(pane);
  const light = new THREE.PointLight('#ff5a9a', 0, 9, 2);
  light.position.set(0, -0.3, 0.9);
  group.add(light);
  group.visible = false;

  return {
    group,
    update(drawn, open) {
      group.visible = drawn > 0.002;
      line.setDrawRange(0, Math.round(drawn * STEPS) * ROUND * 6);
      drips.scale.set(1, Math.max(0.001, smooth(0.45, 1, drawn)), 1);
      drips.visible = drawn > 0.6;
      pane.visible = open > 0.002;
      uOpen.value = open;
      light.intensity = 5 * open;
    },
    dispose() {
      picture.dispose();
      letGo(group);
    },
  };
}
