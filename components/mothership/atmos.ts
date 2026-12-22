/**
 * Air inside the motherships (asked 2026-12-21: "work on the inside the spaceships and improve it"):
 * soft shafts of light falling from the lamps, dust drifting through them, and the command room's
 * holo projection. All additive and dim, so the rooms stay dark with light effects.
 */

import * as THREE from 'three';

/** A soft cone of light, bright at the lamp and fading to nothing on the floor. */
export function lightShaft(
  colour: THREE.ColorRepresentation,
  top: number,
  bottom: number,
  height: number,
  opacity = 0.08,
): THREE.Mesh {
  const geo = new THREE.CylinderGeometry(top, bottom, height, 32, 8, true);
  // Fade by height: vertex alpha 1 at the top, 0 at the floor.
  const pos = geo.attributes.position;
  const cols: number[] = [];
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getY(i) / height + 0.5;
    const a = u * u;
    cols.push(a, a, a);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  const mat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(colour),
    vertexColors: true,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  const shaft = new THREE.Mesh(geo, mat);
  shaft.userData.shaft = true;
  return shaft;
}

export interface Motes {
  points: THREE.Points;
  update(t: number): void;
}

/**
 * Dust drifting in a box (size [x, y, z], centred on the floor), rising slowly and swaying; each
 * speck wraps back to the floor when it reaches the ceiling.
 */
export function motes(
  count: number,
  size: [number, number, number],
  colour: THREE.ColorRepresentation,
  speck = 0.12,
  seed = 1,
): Motes {
  let s = seed;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  const base: number[] = [];
  for (let i = 0; i < count; i++) {
    base.push((rand() - 0.5) * size[0], rand() * size[1], (rand() - 0.5) * size[2], rand() * 6.28);
  }
  const pos = new Float32Array(count * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const points = new THREE.Points(
    geo,
    new THREE.PointsMaterial({
      color: new THREE.Color(colour),
      size: speck,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  points.userData.motes = count;
  const update = (t: number) => {
    for (let i = 0; i < count; i++) {
      const [x, y, z, ph] = base.slice(i * 4, i * 4 + 4);
      pos[i * 3] = x + Math.sin(t * 0.2 + ph) * 0.8;
      pos[i * 3 + 1] = (y + t * 0.25) % size[1];
      pos[i * 3 + 2] = z + Math.cos(t * 0.17 + ph) * 0.8;
    }
    geo.attributes.position.needsUpdate = true;
  };
  update(0);
  return { points, update };
}

/**
 * The holo projection over the command table: a wide fan of light up from the table, a gridded
 * floor of light, and three thin scanning rings that climb and fade.
 */
export function holoProjection(
  colour: THREE.ColorRepresentation,
  r: number,
  h: number,
  ringCount = 3,
) {
  const g = new THREE.Group();
  g.userData.holoProjection = true;
  const fan = lightShaft(colour, r, r * 0.2, h, 0.1);
  fan.position.y = h / 2;
  g.add(fan);
  const grid = new THREE.PolarGridHelper(r, 12, 5, 64, colour, colour);
  const gm = grid.material as THREE.LineBasicMaterial;
  gm.transparent = true;
  gm.opacity = 0.35;
  gm.toneMapped = false;
  gm.blending = THREE.AdditiveBlending;
  grid.position.y = 0.05;
  g.add(grid);
  const rings: THREE.Mesh[] = [];
  for (let i = 0; i < ringCount; i++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1, 0.015, 4, 96),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(colour).multiplyScalar(1.6),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    ring.rotation.x = Math.PI / 2;
    g.add(ring);
    rings.push(ring);
  }
  return {
    group: g,
    rings,
    update(t: number) {
      rings.forEach((ring, i) => {
        const u = (t * 0.25 + i / ringCount) % 1;
        ring.position.y = u * h;
        ring.scale.setScalar(r * (1 - 0.8 * u) + 0.2 * r);
        (ring.material as THREE.MeshBasicMaterial).opacity = 0.6 * Math.sin(u * Math.PI);
      });
    },
  };
}

/* ── The Saturn hologram ─────────────────────────────────── */

/** A see-through hologram skin: bright at the rim, faint in the face, crossed by drifting scan
 * lines that flicker a little, so it reads as projected light, not a solid thing. */
export function holoSkin(colour: THREE.ColorRepresentation, bands = 0): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColour: { value: new THREE.Color(colour) },
      uTime: { value: 0 },
      uBands: { value: bands },
    },
    vertexShader: `varying vec3 vN; varying vec3 vView; varying vec3 vLocal; varying vec3 vWorld;
      void main() {
        vLocal = position;
        vec4 w = modelMatrix * vec4(position, 1.0);
        vWorld = w.xyz;
        vN = normalize(mat3(modelMatrix) * normal);
        vView = normalize(cameraPosition - w.xyz);
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: `uniform vec3 uColour; uniform float uTime; uniform float uBands;
      varying vec3 vN; varying vec3 vView; varying vec3 vLocal; varying vec3 vWorld;
      void main() {
        float rim = pow(1.0 - abs(dot(normalize(vN), vView)), 2.2);
        float scan = 0.65 + 0.35 * sin(vWorld.y * 26.0 - uTime * 4.0);
        float flick = 0.92 + 0.08 * sin(uTime * 31.0) * sin(uTime * 7.0);
        float band = uBands > 0.0 ? 0.75 + 0.25 * sin(normalize(vLocal).y * uBands) : 1.0;
        float a = (0.1 + 0.9 * rim) * scan * flick * band;
        gl_FragColor = vec4(uColour * 1.6 * a, a);
      }`,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

/** How many ships circle the hologram, and the size of the planet. */
export const HOLO_SHIPS = 6;
export const HOLO_PLANET = 4.2;

/**
 * The commander's hologram (asked 2026-12-21: "a big Saturn planet, big as a hologram in the
 * center … and maybe spaceships flying around the planet so that … we understand that it's a
 * hologram"): a banded globe of light, its tilted ring of bands, and small light-drawn ships
 * circling it on faint orbit lines. It turns slowly.
 */
export function holoSaturn(colour: THREE.ColorRepresentation) {
  const g = new THREE.Group();
  g.userData.holoSaturn = true;
  const skin = holoSkin(colour, 34);
  const globe = new THREE.Mesh(new THREE.SphereGeometry(HOLO_PLANET, 48, 32), skin);
  globe.userData.planet = true;
  g.add(globe);
  // Latitude lines, so the globe reads as drawn light.
  const line = new THREE.LineBasicMaterial({
    color: new THREE.Color(colour).multiplyScalar(1.3),
    transparent: true,
    opacity: 0.35,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  for (let i = 1; i < 7; i++) {
    const lat = -Math.PI / 2 + (i / 7) * Math.PI;
    const r = HOLO_PLANET * Math.cos(lat) * 1.003;
    const pts = Array.from({ length: 65 }, (_, k) => {
      const a = (k / 64) * Math.PI * 2;
      return new THREE.Vector3(Math.cos(a) * r, HOLO_PLANET * Math.sin(lat), Math.sin(a) * r);
    });
    g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), line));
  }
  // The ring: bands of light, tilted with the planet.
  const tilt = new THREE.Group();
  tilt.rotation.set(0.42, 0, 0.18);
  const ringSkin = new THREE.ShaderMaterial({
    uniforms: {
      uColour: { value: new THREE.Color(colour) },
      uTime: { value: 0 },
      uGap: { value: HOLO_PLANET * 1.8 },
    },
    vertexShader: `varying vec3 vLocal; void main() { vLocal = position;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform vec3 uColour; uniform float uTime; uniform float uGap; varying vec3 vLocal;
      void main() {
        float r = length(vLocal.xy);
        float band = 0.45 + 0.55 * pow(0.5 + 0.5 * sin(r * 7.0), 3.0);
        float gap = smoothstep(uGap - 0.2, uGap, r) * (1.0 - smoothstep(uGap + 0.25, uGap + 0.45, r));
        float a = band * (1.0 - 0.85 * gap) * (0.32 + 0.06 * sin(r * 30.0 - uTime * 2.0));
        gl_FragColor = vec4(uColour * 1.5 * a, a);
      }`,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(HOLO_PLANET * 1.35, HOLO_PLANET * 2.3, 128, 1),
    ringSkin,
  );
  ring.rotation.x = -Math.PI / 2;
  ring.userData.ring = true;
  tilt.add(globe, ring);
  g.remove(globe);
  for (const c of [...g.children]) tilt.add(c);
  g.add(tilt);
  // Ships of light circling on tilted lanes, each lane a faint dotted orbit.
  const shipMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(colour).multiplyScalar(1.15),
    wireframe: true,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const lanes = [
    { r: 10.5, tilt: 0.28, spin: 0.5, phase: 0 },
    { r: 12, tilt: -0.22, spin: -0.36, phase: 2 },
    { r: 13.5, tilt: 0.12, spin: 0.28, phase: 4 },
  ];
  const ships: { mesh: THREE.Group; lane: (typeof lanes)[number]; off: number }[] = [];
  const laneGroups: THREE.Group[] = [];
  for (const lane of lanes) {
    const lg = new THREE.Group();
    lg.rotation.set(lane.tilt, lane.phase, 0);
    const pts = Array.from({ length: 97 }, (_, k) => {
      const a = (k / 96) * Math.PI * 2;
      return new THREE.Vector3(Math.cos(a) * lane.r, 0, Math.sin(a) * lane.r);
    });
    const orbit = new THREE.LineDashedMaterial({
      color: new THREE.Color(colour),
      dashSize: 0.3,
      gapSize: 0.5,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const path = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), orbit);
    path.computeLineDistances();
    lg.add(path);
    g.add(lg);
    laneGroups.push(lg);
    for (let k = 0; k < HOLO_SHIPS / lanes.length; k++) {
      const ship = holoShip(shipMat);
      ship.userData.holoShip = true;
      lg.add(ship);
      ship.scale.setScalar(1.3);
      ships.push({ mesh: ship, lane, off: k * Math.PI * 0.9 + lane.phase });
    }
  }
  const skins = [skin, ringSkin];
  return {
    group: g,
    ships: ships.map((s) => s.mesh),
    update(t: number) {
      for (const m of skins) m.uniforms.uTime.value = t;
      tilt.rotation.y = t * 0.08;
      ring.rotation.z = t * 0.05;
      for (const s of ships) {
        const a = s.off + t * s.lane.spin;
        s.mesh.position.set(Math.cos(a) * s.lane.r, 0, Math.sin(a) * s.lane.r);
        // Nose along the lane, the way it is flying.
        s.mesh.rotation.y = -a + (s.lane.spin > 0 ? Math.PI : 0);
      }
    },
  };
}

/** A small fighter drawn in light: a dart with swept wings and a tail fin. */
function holoShip(mat: THREE.Material): THREE.Group {
  const s = new THREE.Group();
  const body = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.3, 4), mat);
  body.rotation.x = Math.PI / 2;
  s.add(body);
  const wings = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.04, 0.45), mat);
  wings.position.z = -0.25;
  s.add(wings);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.35, 0.3), mat);
  fin.position.set(0, 0.17, -0.45);
  s.add(fin);
  return s;
}
