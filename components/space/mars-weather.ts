/**
 * Moments that move over Mars (docs/specs/drive-space.md, "Round 30: one world"): the wall of dust
 * a storm rolls in behind, and the sand that streams off the dunes' crests. Each is one drawing,
 * moved on the graphics chip.
 */

import * as THREE from 'three';
import { cityFeet, levelAt, MARS_WIND, stormFront } from '@/lib/art/mars-light';
import { crests, floorDip } from '@/lib/art/mars-sand';
import { SULFUR } from '@/lib/art/mars-sulfur';
import { MARS_GROUND } from '@/lib/art/space';
import { AIR, AIR_GLSL } from './mars-air';

const WIND = `vec3(${MARS_WIND[0]}, 0.0, ${MARS_WIND[1]})`;

/** The storm's wall: three billowing sheets, one behind the other, that cross the whole field. */
export function stormWall(): THREE.InstancedMesh {
  const uWall = { value: 0 };
  const sheets = 3;
  const mesh = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1, 1, 48, 1).translate(0, 0.5, 0),
    new THREE.ShaderMaterial({
      uniforms: { ...AIR, uWall },
      vertexShader: `varying vec2 vP; varying vec3 vW; varying float vI; uniform float uFront;
        void main(){
          float i = float(gl_InstanceID); vI = i;
          vec3 wind = ${WIND}; vec3 side = vec3(-wind.z, 0.0, wind.x);
          float across = position.x * 17000.0;
          float high = 1150.0 + 260.0 * i;
          vP = vec2(across, position.y * high);
          // Its middle runs ahead of its wings, and each sheet stands behind the last.
          float bow = 1500.0 * position.x * position.x * 4.0 + i * 330.0;
          vec3 w = side * across - wind * (uFront + bow);
          w.y = ${MARS_GROUND.toFixed(1)} - 40.0 + vP.y;
          vW = w;
          gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
        }`,
      fragmentShader: `varying vec2 vP; varying vec3 vW; varying float vI; uniform float uWall; ${AIR_GLSL}
        void main(){
          // Billows: round heads on round heads, rolling up and over.
          vec2 q = vP * vec2(0.0019, 0.0027) + vec2(vI * 7.3, -uAirT * 0.06);
          q += (airNoise(q * 0.7 + uAirT * 0.03) - 0.5) * 0.9;
          float n = 0.0; float amp = 0.52; vec2 p = q;
          for (int i = 0; i < 4; i++) {
            n += amp * (1.0 - abs(2.0 * airNoise(p) - 1.0));
            p = p * 2.13 + vec2(3.7, -uAirT * 0.05); amp *= 0.5;
          }
          float u = vP.y / (1150.0 + 260.0 * vI);
          float body = smoothstep(0.0, 0.16, n * 0.95 - u * 1.05 + 0.1);
          // It thins to nothing as it reaches you, and the thick air takes over.
          float near = smoothstep(120.0, 1100.0, length(vW - cameraPosition));
          float a = body * uWall * near * mix(0.95, 0.75, vI / 2.0);
          if (a < 0.004) discard;
          vec3 d = normalize(vW - cameraPosition);
          float toSun = max(dot(d, uSun), 0.0);
          float round = smoothstep(0.32, 0.85, n);
          // Sunlit gold from upwind; from downwind a dark cliff with burning edges.
          float front = smoothstep(0.5, -0.5, dot(normalize(d.xz), normalize(uSun.xz)));
          vec3 lit = mix(vec3(0.44, 0.22, 0.12), vec3(0.93, 0.60, 0.33), round);
          vec3 dark = mix(vec3(0.30, 0.13, 0.075), vec3(0.80, 0.44, 0.22), clamp(round * 0.8 + 0.35 * u, 0.0, 1.0));
          vec3 c = mix(dark, lit, front);
          c += vec3(1.0, 0.62, 0.26) * pow(toSun, 6.0) * (0.12 + 0.3 * u);
          c = marsLit(c);
          c = mix(c, marsSky(normalize(vec3(d.x, max(d.y, 0.02), d.z))), 0.45 * marsHaze(vW));
          gl_FragColor = vec4(c, a);
        }`,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
      toneMapped: false,
    }),
    sheets,
  );
  const id = new THREE.Matrix4();
  for (let i = 0; i < sheets; i++) mesh.setMatrixAt(i, id);
  mesh.frustumCulled = false;
  mesh.visible = false;
  // Behind the lamps, the steam and the glass.
  mesh.renderOrder = -1;
  mesh.userData.stormWall = true;
  mesh.userData.tick = (t: number) => {
    uWall.value = stormFront(t).wall;
    mesh.visible = uWall.value > 0.01;
  };
  return mesh;
}

/** Veils of sand blown off the crests of the open dunes, thicker in a storm. */
export function spindrift(n = 340): THREE.Mesh {
  const feet = cityFeet();
  for (const f of SULFUR) feet.push([f.x, f.z, f.r]);
  const spots = crests(n, 3600, MARS_WIND, (x, z) => levelAt(x, z, feet) < 0.25);
  const g = new THREE.InstancedBufferGeometry();
  const card = new THREE.PlaneGeometry(1, 1, 6, 1).translate(0.5, 0.5, 0);
  g.index = card.index;
  g.setAttribute('position', card.attributes.position);
  g.setAttribute('uv', card.attributes.uv);
  g.instanceCount = spots.length;
  const at = new Float32Array(spots.length * 4);
  spots.forEach(([x, z], i) => {
    at.set([x, MARS_GROUND + floorDip(x, z), z, (i * 0.618) % 1], i * 4);
  });
  g.setAttribute('aAt', new THREE.InstancedBufferAttribute(at, 4));
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: { ...AIR },
      vertexShader: `attribute vec4 aAt; varying vec2 vU; varying float vSeed; varying float vNear; varying vec3 vW;
        uniform float uAirT; uniform float uStorm;
        void main(){
          vU = uv; vSeed = aAt.w * 57.0;
          vec3 wind = ${WIND};
          float gust = 0.75 + 0.25 * sin(uAirT * 0.5 + vSeed);
          float len = (120.0 + 110.0 * aAt.w) * gust * (1.0 + 0.5 * uStorm);
          float high = (22.0 + 22.0 * fract(aAt.w * 7.0)) * (1.0 + 0.6 * uStorm);
          // It lifts off the crest, then sags and spreads downwind.
          vec3 w = aAt.xyz + wind * (position.x * len - 14.0);
          w.y += position.y * high * (0.35 + position.x) + 7.0 * sin(position.x * 2.6) - 1.0;
          // Seen along the wind the card would vanish, so it leans toward the eye.
          vec3 to = cameraPosition - aAt.xyz;
          vec3 side = vec3(-wind.z, 0.0, wind.x) * sign(dot(to, vec3(-wind.z, 0.0, wind.x)));
          w += side * position.y * high * 1.3;
          float d = length(to);
          vNear = smoothstep(15.0, 90.0, d) * smoothstep(2300.0, 1300.0, d);
          vW = w;
          gl_Position = vNear > 0.0 ? projectionMatrix * viewMatrix * vec4(w, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
        }`,
      fragmentShader: `varying vec2 vU; varying float vSeed; varying float vNear; varying vec3 vW; ${AIR_GLSL}
        void main(){
          float run = vU.x * 3.4 - uAirT * 0.9 + vSeed;
          float n = airNoise(vec2(run, vU.y * 1.6 + vSeed)) * 0.7 + airNoise(vec2(run * 2.4, vU.y * 4.0)) * 0.3;
          float a = 1.5 * smoothstep(0.15, 0.75, n) * smoothstep(0.0, 0.22, vU.x) * pow(1.0 - vU.x, 1.3)
                  * smoothstep(0.0, 0.4, vU.y) * smoothstep(1.0, 0.35, vU.y);
          a *= vNear * (0.7 + 0.3 * uStorm);
          if (a < 0.004) discard;
          float toSun = max(dot(normalize(vW - cameraPosition), uSun), 0.0);
          vec3 c = mix(vec3(0.93, 0.66, 0.41), vec3(1.0, 0.84, 0.56), pow(toSun, 3.0));
          gl_FragColor = vec4(marsAir(marsLit(c), vW), a);
        }`,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
      toneMapped: false,
    }),
  );
  m.frustumCulled = false;
  m.userData.spindrift = spots.length;
  return m;
}
