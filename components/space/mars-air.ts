/**
 * The air over Mars (docs/specs/drive-space.md, "Mars: the air, the land and the lights"): one sky,
 * written once in GLSL, that the sky dome paints and every building, dune and mesa fades into. So
 * far things take the colour of the sky right behind them: gold toward the low sun, deep umber away
 * from it. The dust lies thick on the ground and thins as you climb, and a storm thickens it behind
 * its front. Everything that stands on Mars also gets the same warm rim where the sun is behind it,
 * and the same sand on its foot and its ledges (Round 30, "one world").
 */

import * as THREE from 'three';
import { MARS_SUN, MARS_WIND, marsStorm, stormFront } from '@/lib/art/mars-light';
import { hourAt, SUN_UP } from '@/lib/art/mars-night';
import { MARS_GROUND } from '@/lib/art/space';
import { BLACK, BLACK_WAY } from '@/lib/art/space-canyon-dark';

/** Shared by everything over Mars: the sun, how thick the dust is, where its front stands, and the
 * time. */
export const AIR = {
  uSun: { value: new THREE.Vector3(...MARS_SUN) },
  uStorm: { value: 0 },
  uFront: { value: 0 },
  uAirT: { value: 0 },
  /** 0 in the long gold afternoon everywhere, up to 1 at dusk: only the story lets it fall. */
  uLate: { value: 0 },
  /** How dark it is, 0 by day to 1 at night: the one number a new thing on Mars needs. */
  uNight: { value: 0 },
  /** How red the sunset is. */
  uSunset: { value: 0 },
  /** The green moment: 1 when everything is lit up green (lib/art/mars-night.ts greenAt). */
  uGreen: { value: 0 },
  /** 1 once the light in the sky is the moon. */
  uMoon: { value: 0 },
  /** The evening over the Rebel town and the red smoke over the Pirate one, 0 to 1 (setMood). */
  uDusk: { value: 0 },
  uGloom: { value: 0 },
  /** How deep you are in the race's canyon, 0 to 1: its dust hangs pale and bright (canyon-view.ts). */
  uCanyon: { value: 0 },
  /** How deep in the old mine you are, where the dust has little light to show. */
  uMine: { value: 0 },
  /** The storm of the Canyon Race's last lap, 0 to 1, and how far its wind has blown (s of a calm
   * day's wind), so nothing jumps while it rises. */
  uGale: { value: 0 },
  uBlown: { value: 0 },
  /** 1 while you race the Mars Rally: a little dust hangs over its plain, and uGale blows there too. */
  uRally: { value: 0 },
  /** 1 while the mine's dark passage can be seen: it lets no light through but yours. */
  uBlack: { value: 0 },
  /** Your lamp in there: where it is and how strongly it burns, and which way it shines. */
  uLamp: { value: new THREE.Vector4(0, 0, 0, 0) },
  uLampTo: { value: new THREE.Vector3(0, 0, 1) },
};

/** Moves the air on. `night` is how far into the night it is (lib/art/mars-night.ts nightAt); a place
 * whose own lamps are not made for it leaves it out and stays in the day. */
export function stepAir(t: number, night = 0, green = 0) {
  setHour(night, green);
  AIR.uAirT.value = t;
  AIR.uStorm.value = marsStorm(t);
  AIR.uFront.value = stormFront(t).at;
}

/** Sets the hour alone: 0 is the day, 1 the night. */
export function setHour(night: number, green = 0) {
  const h = hourAt(night);
  AIR.uNight.value = h.night;
  AIR.uSunset.value = h.dusk;
  AIR.uGreen.value = green;
  AIR.uMoon.value = h.moon ? 1 : 0;
  // The light goes down and comes up in one place, so the shades on the sand stay true.
  AIR.uSun.value.set(MARS_SUN[0], (h.up * MARS_SUN[1]) / SUN_UP, MARS_SUN[2]).normalize();
}

/** Each town has a sky of its own (docs/specs/drive-towns.md); null is the open desert's. */
export function setMood(side: 'rebel' | 'pirate' | 'outpost' | null) {
  AIR.uDusk.value = side === 'rebel' || side === 'outpost' ? 1 : 0;
  AIR.uGloom.value = side === 'pirate' ? 1 : 0;
}

/** The sky's colour low down, toward the sun and away from it, as shown on screen. */
const HORIZON = { sun: [0.98, 0.69, 0.38], away: [0.47, 0.245, 0.165] } as const;
const STORM = { sun: [0.8, 0.5, 0.27], away: [0.4, 0.215, 0.14] } as const;
/** The same as the sun sets, at night by the moon, and in the green moment: by day a dusty jade, at
 * night a deep glow. */
const DUSK = { sun: [0.86, 0.4, 0.2], away: [0.21, 0.135, 0.16] } as const;
const JADE = { sun: [0.72, 0.8, 0.52], away: [0.3, 0.42, 0.3] } as const;
const GLOW = { sun: [0.17, 0.35, 0.26], away: [0.115, 0.27, 0.2] } as const;
const NIGHT = { sun: [0.2, 0.225, 0.315], away: [0.085, 0.1, 0.165] } as const;
/** What the hour leaves of a colour painted for the day. */
const DIM = {
  night: [0.2, 0.25, 0.4],
  dusk: [0.62, 0.52, 0.55],
  green: [0.75, 1.25, 0.85],
} as const;
const glsl = (c: readonly number[]) => `vec3(${c.map((v) => v.toFixed(3)).join(', ')})`;
/** Settled sand, lit by the scene's own light. */
const SAND = [0.46, 0.225, 0.105] as const;
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** How thick the storm is where you are: nothing until its front has passed you. */
export function stormHere(x: number, z: number): number {
  const up = -(x * MARS_WIND[0] + z * MARS_WIND[1]) - AIR.uFront.value;
  return AIR.uStorm.value * THREE.MathUtils.smoothstep(up, -500, 900);
}

/** The colour ships fade into when you look along `d` from `at`: the low sky that way. */
export function skyToward(d: THREE.Vector3, at: THREE.Vector3, out: THREE.Color): THREE.Color {
  const flat = Math.hypot(d.x, d.z) || 1;
  const s = AIR.uSun.value;
  const az = (0.5 + (0.5 * (d.x * s.x + d.z * s.z)) / (flat * Math.hypot(s.x, s.z))) ** 2;
  const storm = stormHere(at.x, at.z) * 0.75;
  const night = AIR.uNight.value;
  const dusk = AIR.uSunset.value;
  const green = AIR.uGreen.value;
  const [r, g, b] = [0, 1, 2].map((i) => {
    const low = (c: { sun: readonly number[]; away: readonly number[] }) =>
      mix(c.away[i], c.sun[i], az);
    const lit = mix(low(JADE), low(GLOW), night);
    const clear = mix(mix(mix(low(HORIZON), low(NIGHT), night), low(DUSK), dusk), lit, green);
    const dim = mix(mix(1, DIM.night[i], night), DIM.dusk[i], dusk) * mix(1, DIM.green[i], green);
    return mix(clear, low(STORM) * dim, storm);
  });
  // Fog is laid on after the screen's own curve, so the numbers go in as they are.
  return out.setRGB(r, g, b, THREE.LinearSRGBColorSpace);
}

const f1 = (n: number) => n.toFixed(1);
/** The dark passage (docs/specs/drive-canyon-race.md, "What you feel in the mine"): how black a place
 * is, and what your lamp shows of it. */
const BLACK_GLSL = `
  float blackAt(vec3 p){
    float best = 130.0; float s = -1.0; vec2 a; vec2 b; float t; float d;
    ${BLACK_WAY.slice(1)
      .map((q, i) => {
        const o = BLACK_WAY[i];
        return `a = vec2(${o.at.map(f1).join(', ')}); b = vec2(${q.at.map(f1).join(', ')}) - a;
    t = dot(p.xz - a, b) / dot(b, b); d = distance(p.xz, a + b * clamp(t, 0.0, 1.0));
    if (d < best) { best = d; s = ${f1(o.s)} + ${f1(q.s - o.s)} * clamp(t, 0.0, 1.0); }`;
      })
      .join('\n    ')}
    return smoothstep(${f1(BLACK.from)}, ${f1(BLACK.from + BLACK.edge)}, s) * smoothstep(${f1(BLACK.to)}, ${f1(BLACK.to - BLACK.edge)}, s);
  }
  vec3 inTheDark(vec3 c, vec3 p){
    float k = blackAt(p);
    if (k <= 0.0) return c;
    vec3 v = p - uLamp.xyz; float d = length(v); v /= max(d, 0.01);
    float cone = smoothstep(0.80, 0.985, dot(v, uLampTo)) / (1.0 + d * d / 5200.0);
    float close = 0.55 * exp(-d / 9.0);
    vec3 lit = vec3(1.18, 0.98, 0.72) * (cone + close) * uLamp.w;
    return c * mix(vec3(1.0), 0.016 + lit, k);
  }`;

/** Colours here are the screen's own (after tone mapping), so sky and haze always meet. */
export const AIR_GLSL = `
  uniform vec3 uSun; uniform float uStorm; uniform float uAirT; uniform float uFront;
  uniform float uNight; uniform float uSunset; uniform float uGreen; uniform float uMoon; uniform float uDusk; uniform float uGloom; uniform float uLate; uniform float uCanyon; uniform float uMine; uniform float uGale; uniform float uRally; uniform float uBlown; uniform float uBlack; uniform vec4 uLamp; uniform vec3 uLampTo;
  ${BLACK_GLSL}
  // A colour painted for the day, as this hour leaves it. Lamps and fire do not need it.
  vec3 marsLit(vec3 c){ return c * mix(mix(vec3(1.0), ${glsl(DIM.night)}, uNight), ${glsl(DIM.dusk)}, uSunset) * mix(vec3(1.0), ${glsl(DIM.green)}, uGreen); }
  float stormHere(){ return uStorm * smoothstep(-500.0, 900.0, -dot(cameraPosition.xz, vec2(${MARS_WIND[0]}, ${MARS_WIND[1]})) - uFront); }
  float airHash(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
  float airNoise(vec2 p){ vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(airHash(i), airHash(i + vec2(1.0, 0.0)), f.x), mix(airHash(i + vec2(0.0, 1.0)), airHash(i + vec2(1.0)), f.x), f.y); }
  // The city breathes: one slow wave of light goes out from the works, on the ore's own beat.
  float cityBreath(vec2 p){
    float k = 0.5 + 0.5 * cos(6.2832 * (uAirT * 0.16 - distance(p, vec2(950.0, 0.0)) / 2600.0));
    return 0.72 + 0.5 * k * k;
  }
  vec3 marsSky(vec3 d){
    float h = max(d.y, 0.0);
    float s = max(dot(d, uSun), 0.0);
    float az = 0.5 + 0.5 * dot(normalize(d.xz + 1e-5), normalize(uSun.xz));
    az *= az;
    vec3 hor = mix(${glsl(HORIZON.away)}, ${glsl(HORIZON.sun)}, az);
    vec3 mid = mix(vec3(0.27, 0.125, 0.095), vec3(0.64, 0.315, 0.175), az);
    vec3 zen = mix(vec3(0.085, 0.045, 0.045), vec3(0.17, 0.08, 0.065), az);
    vec3 c = mix(hor, mid, smoothstep(0.0, 0.26, h));
    c = mix(c, zen, smoothstep(0.12, 0.85, h));
    // Gold round the sun, wide and soft, then close and bright.
    c += vec3(0.50, 0.29, 0.11) * pow(s, 9.0) * 0.45;
    c = mix(c, vec3(1.0, 0.86, 0.60), 0.75 * pow(s, 90.0));
    if (uNight + uSunset + uGreen > 0.0) {
      // Night: ink blue, paler where the dust lies low and round the moon.
      vec3 dark = mix(mix(${glsl(NIGHT.away)}, ${glsl(NIGHT.sun)}, az), mix(vec3(0.034, 0.046, 0.092), vec3(0.075, 0.095, 0.165), az), smoothstep(0.0, 0.3, h));
      dark = mix(dark, vec3(0.013, 0.018, 0.045), smoothstep(0.12, 0.8, h));
      dark += vec3(0.30, 0.33, 0.40) * uMoon * (0.35 * pow(s, 24.0) + 0.55 * pow(s, 420.0));
      // Sunset: embers low over the sand, rose above them, going up into deep blue.
      vec3 dusk = mix(mix(${glsl(DUSK.away)}, ${glsl(DUSK.sun)}, az), mix(vec3(0.115, 0.09, 0.14), vec3(0.42, 0.20, 0.20), az), smoothstep(0.0, 0.2, h));
      dusk = mix(dusk, vec3(0.045, 0.045, 0.095), smoothstep(0.08, 0.7, h));
      dusk += vec3(0.42, 0.20, 0.06) * (1.0 - uMoon) * pow(s, 12.0) * 0.6;
      dusk = mix(dusk, vec3(1.0, 0.74, 0.42), (1.0 - uMoon) * 0.7 * pow(s, 120.0));
      c = mix(mix(c, dark, uNight), dusk, uSunset);
      // The green moment. By day the whole sky turns to jade; at night a glow lies on the horizon.
      vec3 jade = mix(mix(${glsl(JADE.away)}, ${glsl(JADE.sun)}, az), mix(vec3(0.15, 0.27, 0.20), vec3(0.36, 0.50, 0.34), az), smoothstep(0.0, 0.3, h));
      jade = mix(jade, vec3(0.045, 0.115, 0.095), smoothstep(0.12, 0.85, h));
      jade += vec3(0.24, 0.22, 0.08) * pow(s, 9.0) * 0.6;
      jade = mix(jade, vec3(0.97, 0.97, 0.72), 0.75 * pow(s, 90.0));
      vec3 glow = mix(mix(${glsl(GLOW.away)}, ${glsl(GLOW.sun)}, az), vec3(0.03, 0.115, 0.10), smoothstep(0.0, 0.32, h));
      glow = mix(glow, vec3(0.012, 0.045, 0.055), smoothstep(0.2, 0.9, h));
      glow += vec3(0.30, 0.33, 0.40) * uMoon * (0.3 * pow(s, 24.0) + 0.5 * pow(s, 420.0));
      c = mix(c, mix(jade, glow, uNight), uGreen);
    }
    vec3 storm = mix(${glsl(STORM.away)}, ${glsl(STORM.sun)}, az);
    c = mix(c, marsLit(storm), stormHere() * 0.75 * exp(-h * 1.6));
    // At dusk the gold goes to embers near the sun, and to wine and violet away from it.
    vec3 late = c * mix(vec3(0.42, 0.27, 0.40), vec3(0.80, 0.42, 0.34), az) + vec3(0.012, 0.004, 0.030);
    c = mix(c, late, uLate);
    // Over the canyon: dust hung in full sun, pale down low and still warm straight up.
    if (uCanyon > 0.0) {
      vec3 dust = mix(mix(vec3(0.78, 0.60, 0.40), vec3(0.98, 0.80, 0.52), az), mix(vec3(0.68, 0.51, 0.34), vec3(0.84, 0.63, 0.40), az), smoothstep(0.02, 0.62, h));
      dust += vec3(0.30, 0.22, 0.12) * pow(s, 7.0);
      // In the storm the sun is only a stain in it.
      dust = mix(dust, mix(vec3(0.46, 0.29, 0.18), vec3(0.84, 0.56, 0.31), az) * (1.0 - 0.25 * h), 0.85 * uGale);
      // At night only a little of it shows, and the stars come through.
      c = mix(c, marsLit(dust), uCanyon * 0.92 * (1.0 - 0.5 * uLate) * (1.0 - 0.75 * max(uNight, uGreen)));
    }
    // The rally's last lap: the open sky goes brown from the ground up.
    if (uRally * uGale > 0.0) c = mix(c, marsLit(mix(vec3(0.52, 0.32, 0.19), vec3(0.90, 0.60, 0.33), az)), uRally * uGale * 0.95 * exp(-h * 0.7));
    // The towns' own skies cost nothing out in the open desert.
    if (uDusk + uGloom <= 0.0) return c;
    // Evening over the Rebels: embers along the horizon, and plum dark coming down from above.
    vec3 dusk = mix(mix(vec3(0.40, 0.185, 0.145), vec3(0.96, 0.52, 0.20), az), mix(vec3(0.15, 0.082, 0.105), vec3(0.34, 0.145, 0.115), az), smoothstep(0.0, 0.30, h));
    dusk = mix(dusk, vec3(0.055, 0.036, 0.058), smoothstep(0.16, 0.75, h)) + vec3(0.55, 0.30, 0.10) * pow(s, 14.0) * 0.6;
    c = mix(c, dusk, uDusk);
    // Smoke over the Pirates, black above and lit red from under by their fires.
    float roll = airNoise(d.xz / (h + 0.22) * 1.5 + vec2(uAirT * 0.02, 0.0)) * 0.65 + airNoise(d.xz / (h + 0.22) * 4.1) * 0.35;
    vec3 smoke = mix(vec3(0.245, 0.062, 0.042), vec3(0.045, 0.026, 0.027), smoothstep(0.0, 0.42, h));
    smoke += vec3(0.20, 0.040, 0.022) * smoothstep(0.45, 0.85, roll) * smoothstep(0.02, 0.2, h) * exp(-h * 1.8);
    // Their furnaces burn beyond the town, north of its gate: it stands black against them.
    smoke += vec3(0.62, 0.17, 0.055) * pow(max(-normalize(d.xz + 1e-5).y, 0.0), 7.0) * exp(-h * 5.5) * (0.72 + 0.5 * roll);
    return mix(c, smoke, uGloom);
  }
  // How much air lies between the eye and a point: a thin even haze, and dust pooled on the ground.
  float marsHaze(vec3 wp){
    vec3 v = wp - cameraPosition;
    float l = length(v);
    float H = 95.0;
    // Below the floor (in the mine) the dust is no thicker than on it.
    float dy = (max(wp.y - (${MARS_GROUND.toFixed(1)}), 0.0) - max(cameraPosition.y - (${MARS_GROUND.toFixed(1)}), 0.0)) / max(l, 1e-3);
    float y0 = max(cameraPosition.y - (${MARS_GROUND.toFixed(1)}), 0.0);
    float k = l * dy / H;
    float pool = abs(k) < 1e-3 ? l : l * (1.0 - exp(-k)) / k;
    // Clear for the first few hundred metres, so what is near stays crisp; then it builds.
    float far = l * l / (l + 700.0);
    float st = stormHere();
    float od = uCanyon * (0.0019 + 0.021 * uGale) * far + far * (0.00024 + 0.00016 * st + uRally * (0.00022 + 0.016 * uGale)) + 0.0007 * (1.0 + 1.6 * st) * exp(-y0 / H) * pool * far / max(l, 1.0);
    return 1.0 - exp(-od);
  }
  vec3 marsAir(vec3 col, vec3 wp){
    vec3 d = normalize(wp - cameraPosition);
    d.y = max(d.y, 0.015);
    vec3 c = mix(col, marsSky(normalize(d)) * mix(vec3(1.0), vec3(0.34, 0.27, 0.22), uMine), marsHaze(wp));
    return uBlack > 0.0 ? inTheDark(c, wp) : c;
  }
`;

/** Sand on whatever stands on Mars: banked against its foot, thinner on its ledges and roofs. */
const SETTLE = `
  {
    vec3 up = normalize(cross(dFdx(vAirP), dFdy(vAirP)));
    float high = vAirP.y - (${MARS_GROUND.toFixed(1)});
    float n = airNoise(vAirP.xz * 0.05 + vAirP.y * 0.03) * 0.65 + airNoise(vAirP.xz * 0.21) * 0.35;
    float foot = smoothstep(4.0 + 34.0 * n, 1.0, high);
    float lie = smoothstep(0.6, 0.97, up.y) * smoothstep(420.0, 60.0, high) * (0.25 + 0.6 * n);
    settled = clamp(max(foot * 0.92, lie * 0.8), 0.0, 1.0);
    diffuseColor.rgb = mix(diffuseColor.rgb, ${glsl(SAND)} * (0.82 + 0.3 * n), settled);
  }`;

/** The one warm rim: the edge of anything with the sun behind it burns gold. Sand takes none. */
const RIM = `
  {
    vec3 toEye = normalize(vViewPosition);
    vec3 sunV = normalize((viewMatrix * vec4(uSun, 0.0)).xyz);
    float edge = pow(1.0 - clamp(dot(normalize(normal), toEye), 0.0, 1.0), 3.0);
    float behind = 0.25 + 0.75 * pow(max(dot(-toEye, sunV), 0.0), 1.5);
    float side = smoothstep(-0.35, 0.5, dot(normalize(normal), sunV));
    reflectedLight.directDiffuse += mix(mix(vec3(1.0, 0.55, 0.22), vec3(0.22, 0.30, 0.50), uNight), vec3(0.18, 0.62, 0.34), uGreen) * edge * behind * side * 1.1 * (1.0 - settled) * (1.0 - 0.7 * stormHere()) * (1.0 - 0.9 * uGloom);
  }`;

/** In the dark an eye sees shapes more than hues: rust goes to slate, and what is green stays. */
const DARK_EYES = `
  diffuseColor.rgb = mix(diffuseColor.rgb, dot(diffuseColor.rgb, vec3(0.42, 0.46, 0.12)) * vec3(0.92, 0.98, 1.12), 0.72 * uNight);`;

/** GLSL for a point's place in the world, for patched three.js materials. */
const WORLD_POS = `
  vec4 airP = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    airP = instanceMatrix * airP;
  #endif
  vAirP = (modelMatrix * airP).xyz;`;

/** A short name for a surface's own words: the same words, the same number. */
const spoken = new Map<string, number>();
const numberOf = (words: string) => {
  const n = spoken.get(words) ?? spoken.size + 1;
  spoken.set(words, n);
  return n;
};

/**
 * Puts a three.js material in the Mars air instead of the scene's plain fog. `extra` may add its
 * own GLSL: to the surface's colour (diffuseColor), its own light (totalEmissiveRadiance), or the
 * light falling on it.
 */
export function inAir<M extends THREE.Material>(
  mat: M,
  extra: {
    key?: string;
    pars?: string;
    colour?: string;
    emissive?: string;
    light?: string;
    uniforms?: Record<string, THREE.IUniform>;
    /** It is sand itself, or lays its own sand: none is added. */
    ownSand?: boolean;
    /** Flat ground: seen edge-on everywhere, so it takes no rim. */
    flat?: boolean;
  } = {},
): M {
  mat.userData.air = true;
  // A material that already patches its own shader keeps that, under the air.
  const own = Object.hasOwn(mat, 'onBeforeCompile') ? mat.onBeforeCompile : null;
  const ownKey = own ? mat.customProgramCacheKey() : '';
  const shaded =
    mat instanceof THREE.MeshLambertMaterial || mat instanceof THREE.MeshStandardMaterial;
  // Glass stays clean, and rock carries sand of its own.
  const sandy = shaded && !extra.ownSand && !mat.transparent && !ownKey.includes('rock');
  // Two surfaces with the same words share one shader, whatever they are called: each one more is
  // work for the graphics card before anything shows. Only a patch that has no name of its own needs
  // the name it is given here.
  const named = !own || Object.hasOwn(mat, 'customProgramCacheKey');
  const words = [extra.pars, extra.colour, extra.emissive, extra.light].map((w) => w ?? '');
  const said = `${named ? '' : (extra.key ?? '')}${words.some(Boolean) ? numberOf(words.join('|')) : ''}`;
  mat.customProgramCacheKey = () =>
    `mars-air-${said}${extra.flat ? '-flat' : ''}${ownKey}${sandy ? '-sand' : ''}`;
  mat.onBeforeCompile = (s, renderer) => {
    own?.(s, renderer);
    Object.assign(s.uniforms, AIR, extra.uniforms);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vAirP;')
      .replace('#include <project_vertex>', `#include <project_vertex>\n${WORLD_POS}`);
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec3 vAirP;\n${AIR_GLSL}\nfloat settled = 0.0;\n${extra.pars ?? ''}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>\n${extra.colour ?? ''}\n${sandy ? SETTLE : ''}`,
      )
      // Sand is neither shiny nor metal, whatever it lies on.
      .replace(
        '#include <lights_physical_fragment>',
        `metalnessFactor *= 1.0 - settled; roughnessFactor = mix(roughnessFactor, 0.96, settled);
        #include <lights_physical_fragment>`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>\n${extra.emissive ?? ''}
        ${shaded ? DARK_EYES : ''}
        // Lamps and windows tell more in the dark.
        totalEmissiveRadiance *= 1.0 + 0.7 * uNight;`,
      )
      .replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
        reflectedLight.directSpecular *= 1.0 - settled; reflectedLight.indirectSpecular *= 1.0 - settled;
        // What it mirrors was painted for the day.
        reflectedLight.indirectSpecular *= marsLit(vec3(1.0));
        ${extra.light ?? ''}\n${shaded && !extra.flat ? RIM : ''}`,
      )
      .replace('#include <fog_fragment>', 'gl_FragColor.rgb = marsAir(gl_FragColor.rgb, vAirP);');
  };
  return mat;
}

/**
 * Curtains of green light, hung high and folded, tallest over the fallen ring in the north. The light
 * is gathered through a few sheets of air, each a little higher than the last. Goes after AIR_GLSL.
 */
export const curtains = (sheets: number) => `
  vec3 curtains(vec3 d, float jog){
    vec3 sum = vec3(0.0);
    float north = 0.5 + 0.5 * dot(normalize(d.xz + 1e-5), vec2(-0.309, 0.951));
    for (int i = 0; i < ${sheets}; i++) {
      float k = (float(i) + jog) / ${sheets.toFixed(1)};
      vec2 p = d.xz / (d.y + 0.10) * (1.0 + 1.1 * k * k + 0.25 * k) * 0.62;
      p += 0.55 * (vec2(airNoise(p * 0.9 + uAirT * 0.02), airNoise(p * 0.9 + 31.0 - uAirT * 0.017)) - 0.5);
      // A thin bright fold wherever the noise crosses its middle.
      vec2 q = vec2(p.x * 0.75 + p.y * 0.35, p.y * 1.25 - p.x * 0.25) + vec2(3.0, uAirT * 0.012);
      float n = airNoise(q) * 0.8 + airNoise(q * 2.7 + 5.0) * 0.2;
      float fold = exp(-pow((n - 0.5) * 21.0, 2.0));
      float ray = airNoise(p * 11.0 + uAirT * 0.05);
      ray = 0.3 + 1.2 * ray * ray;
      // Green at the foot, thinning to teal, then the faintest rose at the top.
      vec3 hue = mix(vec3(0.24, 0.90, 0.50), mix(vec3(0.10, 0.55, 0.50), vec3(0.42, 0.24, 0.46), smoothstep(0.55, 1.0, k)), smoothstep(0.05, 0.6, k));
      sum += hue * fold * ray * exp(-k * 2.2);
    }
    return sum * ${(4.1 / 1).toFixed(1)} / ${sheets.toFixed(1)} * (0.55 + 0.75 * north * north) * smoothstep(0.02, 0.22, d.y);
  }`;

/** The sky: the gradient, the golden sun, ranks of far mountains going pale into the dust, long
 * bands of high dust and a few stars straight up. */
export function marsSkyDome(): THREE.Mesh {
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...AIR },
    vertexShader: `varying vec3 vD;
      void main(){ vD = position;
        vec4 p = projectionMatrix * viewMatrix * vec4(position * 100.0 + cameraPosition, 1.0);
        gl_Position = p.xyww; }`,
    fragmentShader: `varying vec3 vD; ${AIR_GLSL}${curtains(18)}
      // One rank of mountains: how high its skyline stands that way (as a slope).
      float skyline(vec2 way, float f, float seed){
        vec2 q = way * f + seed;
        float n = airNoise(q) * 0.6 + airNoise(q * 2.7) * 0.28 + airNoise(q * 7.1) * 0.12;
        // Flat tops here and there, as mesas have.
        return mix(n, smoothstep(0.42, 0.56, n) * 0.5 + 0.22, 0.45);
      }
      // The night's stars, and the river of light they make across the sky.
      float hash3(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
      vec3 field(vec3 d, float n, float rare){
        // On the faces of a cube, so they are as round overhead as low down.
        vec3 a = abs(d); float big = max(a.x, max(a.y, a.z));
        vec3 q = d / big; float face = a.x == big ? sign(d.x) : a.y == big ? 2.0 * sign(d.y) : 3.0 * sign(d.z);
        vec2 u = (a.x == big ? q.yz : a.y == big ? q.xz : q.xy) * n;
        vec2 i = floor(u); vec3 key = vec3(i + 200.0, face * 17.0 + 60.0);
        float r = hash3(key);
        if (r < rare) return vec3(0.0);
        float lum = (r - rare) / (1.0 - rare);
        vec2 at = vec2(hash3(key + 7.0), hash3(key + 13.0)) * 0.6 + 0.2;
        float wide = max(0.05 + 0.07 * pow(lum, 6.0), 0.9 * max(fwidth(u.x), fwidth(u.y)));
        // At a cube's edge the squares jump: no wider than a star may be.
        wide = min(wide, 0.2);
        float s = smoothstep(wide, wide * 0.2, length(fract(u) - at));
        return mix(vec3(1.0, 0.82, 0.62), vec3(0.72, 0.84, 1.0), hash3(key + 3.0)) * s * (0.22 + 0.9 * pow(lum, 3.0));
      }
      vec3 stars(vec3 d){
        vec3 pole = normalize(vec3(0.42, 0.50, 0.76));
        float off = dot(d, pole);
        vec3 w = d - pole * off;
        vec2 q = vec2(atan(w.z, w.x), off) * 4.2;
        float cloud = airNoise(q * vec2(0.8, 1.1) + 9.0) * 0.42 + airNoise(q * 2.3) * 0.28 + airNoise(q * 5.9) * 0.18 + airNoise(q * 14.0) * 0.12;
        float river = exp(-off * off * 26.0);
        // A dark lane runs along its middle, as dust does.
        float lane = smoothstep(0.62, 0.36, cloud) * exp(-pow(off + 0.05 * sin(q.x * 0.9), 2.0) * 220.0);
        vec3 milk = mix(vec3(0.10, 0.13, 0.21), vec3(0.24, 0.20, 0.19), smoothstep(0.4, 0.75, cloud)) * river * smoothstep(0.22, 0.75, cloud) * (1.0 - 0.75 * lane);
        return milk + field(d, 34.0, 0.86) * 1.15 + field(d, 95.0, 0.90 - 0.30 * river) * 0.55;
      }
      void main(){
        vec3 d = normalize(vD);
        vec3 c = marsSky(d);
        float h = max(d.y, 0.0);
        float s = max(dot(d, uSun), 0.0);
        // High dust in long torn bands, lit from under on the sun's side.
        vec2 q = d.xz / (h + 0.16);
        float n = airNoise(q * vec2(0.8, 2.2) + uAirT * 0.006) * 0.6
                + airNoise(q * vec2(2.1, 5.5) - uAirT * 0.009) * 0.3
                + airNoise(q * vec2(5.0, 13.0)) * 0.1;
        float band = smoothstep(0.46, 0.78, n) * smoothstep(0.02, 0.16, h) * smoothstep(0.95, 0.35, h);
        c = mix(c, c * 1.12 + marsLit(vec3(0.10, 0.055, 0.03)) * (0.35 + 1.6 * pow(s, 3.0)), band * 0.8 * (1.0 - 0.8 * uGloom));
        // The disc: low, broad and golden.
        float st = stormHere();
        float disc = smoothstep(0.99925, 0.99945, dot(d, uSun));
        vec3 ball = vec3(1.0, 0.93, 0.74);
        // Stars first, so the moon stands before them.
        if (uNight > 0.02) c += stars(d) * uNight * uNight * (1.0 - st) * smoothstep(0.03, 0.3, h) * (1.0 - 0.85 * pow(s, 30.0));
        if (uGreen * uNight > 0.01) { vec3 g = curtains(d, airHash(gl_FragCoord.xy)) * uGreen * uNight * (1.0 - st); c = c + g * (1.0 - 0.45 * c); }
        if (uMoon > 0.5) {
          // The small white moon: grey seas, and a soft edge.
          vec3 side = normalize(cross(uSun, vec3(0.0, 1.0, 0.0)));
          vec2 m = vec2(dot(d, side), dot(d, cross(side, uSun))) / 0.0265;
          float r = length(m);
          disc = smoothstep(1.0, 0.94, r);
          float sea = airNoise(m * 2.1 + 5.0) * 0.65 + airNoise(m * 5.3 + 2.0) * 0.35;
          ball = mix(vec3(0.97, 0.96, 0.90), vec3(0.76, 0.77, 0.77), smoothstep(0.38, 0.72, sea)) * (1.0 - 0.16 * r * r);
        }
        c = mix(c, ball, disc * (1.0 - 0.65 * st) * (1.0 - 0.94 * uGloom));
        // Ranks of mountains, each nearer one a shade deeper: all of them more dust than rock.
        if (d.y < 0.13) {
          vec2 way = normalize(d.xz);
          vec3 low = marsSky(normalize(vec3(d.x, 0.02, d.z)));
          float px = fwidth(d.y) + 0.0006;
          for (int i = 0; i < 3; i++) {
            float k = float(i);
            float top = 0.026 + (0.092 - 0.027 * k) * skyline(way, 3.0 + 2.6 * k, 11.0 + 17.0 * k);
            // Clear of the sun, so it sets over open desert.
            top *= mix(1.0, 0.35, smoothstep(0.93, 0.99, dot(way, normalize(uSun.xz))));
            float on = smoothstep(px, -px, d.y - top);
            // Dust pools at each one's foot.
            vec3 body = mix(low * vec3(0.60, 0.53, 0.52), low, 0.74 - 0.17 * k + 0.3 * smoothstep(top, 0.0, d.y));
            c = mix(c, mix(body, low, 0.8 * st), on);
          }
        }
        // The day's few stars, only where the air is thin.
        vec2 g = d.xz / (h + 0.4) * 90.0;
        vec2 f = fract(g) - 0.5;
        float star = step(0.985, airHash(floor(g))) * smoothstep(0.16, 0.02, length(f));
        c += vec3(0.75, 0.68, 0.58) * star * smoothstep(mix(0.45, 0.14, uDusk), mix(0.9, 0.5, uDusk), h) * (1.0 - st) * (1.0 - uNight) * (1.0 - uGloom) * (1.0 - uCanyon);
        gl_FragColor = vec4(c + (airHash(gl_FragCoord.xy) - 0.5) / 160.0, 1.0);
      }`,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), mat);
  m.frustumCulled = false;
  // Last of the solid things: only the sky you can really see is painted.
  m.renderOrder = 3;
  m.userData.sky = true;
  return m;
}
