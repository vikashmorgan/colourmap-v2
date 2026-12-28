/**
 * Bent bodywork (docs/specs/drive-bike.md): a hull drawn through sections along a line that may climb
 * and bend, and plates that lie on it with rounded edges and a gap between them, the way a machine's
 * panels do.
 */

import * as THREE from 'three';

/** One section: where its middle is (z, y), half its width and half its height. */
export type Section = [z: number, y: number, wide: number, high: number];

const TAU = Math.PI * 2;

export class Hull {
  private lines: THREE.CatmullRomCurve3[];

  /** `square` 2 is an ellipse, more has fuller corners. `x` sets it aside of the middle. */
  constructor(
    private sections: Section[],
    private square = 2.6,
    private x = 0,
    /** Off on a phone: fewer, bigger cells. */
    private fine = true,
  ) {
    const line = (f: (s: Section) => THREE.Vector3) =>
      new THREE.CatmullRomCurve3(sections.map(f), false, 'centripetal');
    this.lines = [
      line(([z, y]) => new THREE.Vector3(0, y, z)),
      line(([, , w, h]) => new THREE.Vector3(w, h, 0)),
    ];
    // Sizes go from section to section in step with the places, not at a pace of their own.
    this.lines[1].curveType = 'catmullrom';
    this.lines[1].tension = 0.35;
  }

  /** `u` 0 to 1 from the first section to the last, `a` round it: 0 on top, a quarter turn at +x. */
  at(u: number, a: number, lift = 0): THREE.Vector3 {
    const p = this.skin(u, a);
    if (lift === 0) return p;
    const e = 0.004;
    const along = this.skin(Math.min(1, u + e), a).sub(this.skin(Math.max(0, u - e), a));
    const round = this.skin(u, a + e * 4).sub(this.skin(u, a - e * 4));
    const out = along.cross(round).normalize();
    const mid = this.lines[0].getPoint(u);
    mid.x = this.x;
    if (out.dot(p.clone().sub(mid)) < 0) out.negate();
    return p.addScaledVector(out, lift);
  }

  private skin(u: number, a: number): THREE.Vector3 {
    const mid = this.lines[0].getPoint(u);
    const size = this.lines[1].getPoint(u);
    const way = this.lines[0].getTangent(u);
    // Up of the section: square to the line, in the plane it bends in.
    const up = new THREE.Vector3(0, way.z, -way.y).multiplyScalar(
      Math.sign(this.sections[this.sections.length - 1][0] - this.sections[0][0]) || 1,
    );
    const pow = (v: number) => Math.sign(v) * Math.abs(v) ** (2 / this.square);
    mid.x = this.x + Math.max(0, size.x) * pow(Math.sin(a));
    return mid.addScaledVector(up, Math.max(0, size.y) * pow(Math.cos(a)));
  }

  /** The whole body from u0 to u1, open at its ends. */
  body(u0 = 0, u1 = 1, n = 40, round = 40, lift = 0): THREE.BufferGeometry {
    const k = this.fine ? 1 : 0.55;
    return grid(Math.ceil(n * k), Math.ceil(round * k), (i, j) =>
      this.at(u0 + (u1 - u0) * i, j * TAU, lift),
    );
  }

  /** A plate from u0 to u1 and from angle a0 to a1, standing `thick` off the body. */
  plate(
    [u0, u1]: [number, number],
    [a0, a1]: [number, number],
    thick = 0.02,
    n = 22,
    round = 18,
  ): THREE.BufferGeometry {
    // The edge: straight up out of the body, then rounded over onto the top.
    const edge: [number, number][] = [
      [0, -0.2],
      [0, 0.55],
      [0.3, 0.88],
      [1, 1],
    ];
    const long = this.at(u0, (a0 + a1) / 2).distanceTo(this.at(u1, (a0 + a1) / 2));
    const middle = (u0 + u1) / 2;
    const wide =
      this.at(middle, a0).distanceTo(this.at(middle, (a0 + a1) / 2)) +
      this.at(middle, (a0 + a1) / 2).distanceTo(this.at(middle, a1));
    const steps = (size: number, k: number) => {
      const b = Math.min(0.3, (thick * 0.7) / size);
      const inner = Array.from({ length: k - 1 }, (_, i): [number, number] => [
        b + ((i + 1) / k) * (1 - 2 * b),
        1,
      ]);
      return [
        ...edge.map(([s, l]): [number, number] => [s * b, l]),
        ...inner,
        ...edge.map(([s, l]): [number, number] => [1 - s * b, l]).reverse(),
      ];
    };
    const few = (k: number) => Math.max(3, Math.ceil(k * (this.fine ? 0.7 : 0.4)));
    const [us, as] = [steps(long, few(n)), steps(wide, few(round))];
    const worn: number[] = [];
    for (const [, l] of us) for (const [, k] of as) worn.push(Math.min(l, k) < 1 ? 1 : 0);
    const geo = grid(us.length - 1, as.length - 1, (i, j) => {
      const [u, l] = us[Math.round(i * (us.length - 1))];
      const [a, k] = as[Math.round(j * (as.length - 1))];
      return this.at(u0 + (u1 - u0) * u, a0 + (a1 - a0) * a, thick * Math.min(l, k));
    });
    // Paint wears off at its edges first.
    geo.setAttribute('aEdge', new THREE.Float32BufferAttribute(worn, 1));
    return geo;
  }

  /** A lid over the section at u, pushed `deep` along the line. */
  cap(u: number, deep = 0, round = 40): THREE.BufferGeometry {
    const way = this.lines[0].getTangent(u);
    const mid = this.lines[0].getPoint(u);
    mid.x = this.x;
    return grid(5, round, (i, j) =>
      this.at(u, j * TAU)
        .lerp(mid, i)
        .addScaledVector(way, deep * Math.sqrt(1 - (1 - i) ** 2)),
    );
  }
}

/** A skin of n by m cells through points; both sides show, so which way it winds is no matter. */
function grid(n: number, m: number, at: (i: number, j: number) => THREE.Vector3) {
  const pts: THREE.Vector3[] = [];
  const index: number[] = [];
  for (let i = 0; i <= n; i++)
    for (let j = 0; j <= m; j++) {
      pts.push(at(i / n, j / m));
      if (i === n || j === m) continue;
      const a = i * (m + 1) + j;
      const b = a + m + 1;
      index.push(a, a + 1, b, a + 1, b + 1, b);
    }
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  geo.setIndex(index);
  geo.computeVertexNormals();
  const [p, q] = [pts[0], new THREE.Vector3()];
  const nor = geo.attributes.normal;
  // The seam of a body that closes on itself shares one light.
  if (p.distanceTo(pts[m]) < 1e-5)
    for (let i = 0; i <= n; i++) {
      const [a, b] = [i * (m + 1), i * (m + 1) + m];
      q.fromBufferAttribute(nor, a).add(new THREE.Vector3().fromBufferAttribute(nor, b));
      q.normalize();
      nor.setXYZ(a, q.x, q.y, q.z);
      nor.setXYZ(b, q.x, q.y, q.z);
    }
  return geo;
}

/**
 * Paint on a machine: chipped to dark metal along the edges of its plates and here and there between,
 * scratched the way it rides. `clean`: hardly a mark on it. `metal` near 1: chrome, not paint.
 */
export function machinePaint(
  color: string,
  env: THREE.Texture | null,
  clean = false,
  rough = 0.42,
  metal = 0.25,
) {
  const m = new THREE.MeshStandardMaterial({
    color,
    metalness: metal,
    roughness: rough,
    envMap: env,
    side: THREE.DoubleSide,
  });
  m.onBeforeCompile = (s) => {
    s.vertexShader =
      `attribute float aEdge; varying float vEdge; varying vec3 vAt;\n${s.vertexShader}`.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvAt = position; vEdge = aEdge;',
      );
    s.fragmentShader = `${WEAR}${s.fragmentShader}`
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float mA = mN(vAt * 9.) * .55 + mN(vAt * 31.) * .3 + mN(vAt * 120.) * .15;
        float mS = mN(vAt * vec3(150., 150., 5.));
        float chip = smoothstep(0., .02, mA - ${clean ? '(.86 - .2 * vEdge)' : '(.76 - .27 * vEdge)'});
        float bare = chip * step(mN(vAt * 60.), .45);
        diffuseColor.rgb *= mix(.8, 1.08, mA) * (1. - .16 * smoothstep(.62, .9, mS));
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.05, .036, .028), vec3(.42, .36, .3), bare), chip);`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor + (.5 - mA) * .5 + .12 * mS, .1, 1.);`,
      )
      .replace(
        '#include <metalnessmap_fragment>',
        '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, .9, chip);',
      );
  };
  m.customProgramCacheKey = () => `machine-paint-${clean}`;
  return m;
}

const WEAR = `
varying vec3 vAt; varying float vEdge;
float mH(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float mN(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(mH(i), mH(i + vec3(1,0,0)), f.x), mix(mH(i + vec3(0,1,0)), mH(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(mH(i + vec3(0,0,1)), mH(i + vec3(1,0,1)), f.x), mix(mH(i + vec3(0,1,1)), mH(i + vec3(1,1,1)), f.x), f.y), f.z); }
`;
