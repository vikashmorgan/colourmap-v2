/**
 * Sand from close by (docs/specs/drive-lizard.md, "The sand"): what the desert's own look has no need
 * of from the air. Wind ripples in two sizes that wander and run into each other, grains, a few that
 * glint, paler and darker drifts, thin slides down whatever is steep, and a cool shade behind it. It
 * is laid over the far desert's shader, so both are one sand.
 */

const PARS = `
  varying vec2 vTilt;
  /** How high the ripples stand here (0 to 1), and how they slope, in the wind's own frame. */
  float ripHigh = 0.5; vec2 ripTilt = vec2(0.0); float slide = 0.0; float glint = 0.0;
  void ripple(float at, float wave, float tall, float dark){
    float a = at * 6.2832 / wave;
    // Once a ripple is no wider than a dot of the screen, it is gone.
    float seen = 1.0 - smoothstep(0.7, 2.4, fwidth(a));
    // Long and soft toward the wind, short and steep behind.
    float b = a + 0.6 * sin(a);
    ripHigh += 0.5 * sin(b) * seen * dark;
    ripTilt.x += cos(b) * (1.0 + 0.6 * cos(a)) * seen * tall;
  }
  vec3 closeSand(vec3 ground, vec2 gp, float far){
    vec2 w = windward(gp);
    float steep = smoothstep(0.38, 0.72, length(vTilt));
    float patchy = airNoise(gp * 0.043 + 17.0);
    float wander = airNoise(w * vec2(0.16, 0.09)) * 5.0 + airNoise(w * vec2(0.55, 0.34) + 7.0) * 1.1;
    float calm = mix(0.35, 1.0, smoothstep(0.25, 0.6, patchy)) * (1.0 - 0.6 * steep);
    ripple(w.x + wander * 0.8, 0.62, 0.34 * calm, 0.55 * calm);
    float broad = smoothstep(0.35, 0.7, airNoise(w * vec2(0.05, 0.022) + 3.0)) * (1.0 - 0.7 * steep);
    ripple(w.x + wander * 1.2, 3.7, 0.15 * broad, 0.16 * broad);
    // Drifts: pale new sand over the old red one.
    float drift = airNoise(gp * 0.021) * 0.6 + airNoise(vec2(w.x * 0.11, w.y * 0.05) + 31.0) * 0.4;
    ground = mix(ground * vec3(0.86, 0.80, 0.78), ground * vec3(1.14, 1.12, 1.06), smoothstep(0.32, 0.68, drift));
    // Heavy dark grains lie in the troughs, light ones on the backs.
    ground *= 0.80 + 0.40 * ripHigh;
    // Where it is steep it has slid, in thin tongues straight down.
    if (steep > 0.0) {
      float y = vAirP.y * 0.16;
      float px = airNoise(vec2(gp.y * 1.3, y)) * 0.6 + airNoise(vec2(gp.y * 4.1, y * 2.0)) * 0.4;
      float pz = airNoise(vec2(gp.x * 1.3, y)) * 0.6 + airNoise(vec2(gp.x * 4.1, y * 2.0)) * 0.4;
      slide = (mix(pz, px, smoothstep(0.35, 0.65, abs(vTilt.x) / (abs(vTilt.x) + abs(vTilt.y) + 1e-4))) - 0.5) * steep * smoothstep(160.0, 40.0, far);
      ground *= 1.0 + 0.55 * slide;
    }
    // Grains, and now and then one that turns its face to you.
    float near = smoothstep(26.0, 5.0, far);
    if (near > 0.0) {
      vec2 cell = floor(gp * 42.0);
      float g = airHash(cell);
      ground *= 1.0 + 0.26 * (g - 0.5) * near;
      float turn = airHash(cell + floor(cameraPosition.xz * 1.5 + cameraPosition.y * 2.0));
      glint = step(0.9975, g) * step(0.55, turn) * near;
    }
    return ground;
  }
  vec3 closeDunes(vec3 n){
    vec2 up = -n.xz / n.y + vTilt;
    up += -SAND_WIND * ripTilt.x + vec2(SAND_WIND.y, -SAND_WIND.x) * ripTilt.y;
    up *= 1.0 + 0.5 * slide;
    return normalize(vec3(-up.x, 1.0, -up.y));
  }
`;

/** The places in the far desert's shader where this is put in, and what goes there. */
const PUT: [string, string][] = [
  ['void main() {', `${PARS}\nvoid main() {`],
  [
    'diffuseColor.rgb = ground * mix(',
    'ground = closeSand(ground, gp, far);\n      diffuseColor.rgb = ground * mix(',
  ],
  ['marsDunes(vAirP.xz, vColor.g)', 'closeDunes(marsDunes(vAirP.xz, vColor.g))'],
  [
    'reflectedLight.directDiffuse *= 1.0 - 0.94 * sand.r;',
    `reflectedLight.directDiffuse *= (1.0 - 0.94 * sand.r) * (1.0 - 0.9 * vColor.b);
      reflectedLight.directDiffuse += reflectedLight.directDiffuse * glint * 3.0;
      // In the shade only the sky lights it, and that is cooler.
      reflectedLight.indirectDiffuse *= mix(vec3(1.0), vec3(0.74, 0.72, 0.92), vColor.b);`,
  ],
];

/** The desert's fragment shader, made for close by. */
export function closeSand(shader: string): string {
  return PUT.reduce((s, [at, to]) => {
    if (!s.includes(at)) throw new Error(`The desert's shader has changed: no "${at}" in it`);
    return s.replace(at, () => to);
  }, shader);
}
