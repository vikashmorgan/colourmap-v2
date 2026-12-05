/**
 * Drive: the psychedelic pass (docs/specs/drive-fiji.md, "Psychedelic mode"; the trip's strength
 * comes from lib/art/fiji-trip.ts). The picture ripples like liquid, mirrors itself left and
 * right, echoes outward from the middle in fading copies, and its hues turn slowly. At 0 it is
 * off (the engine disables it); it eases in and out, never flashing.
 */

import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';

/** How far each part reaches at full strength: the ripple's sway (share of the screen), the
 * echoes' step outward, the mirror's share, how fast the hues turn (turns a second), and how much
 * the colour is lifted back out of the echoes' milk. */
export const TRIP_LOOK = {
  RIPPLE: 0.012,
  ECHO: 0.045,
  MIRROR: 0.3,
  HUE_SPEED: 0.04,
  SATURATE: 0.6,
};

export function makeTripPass(): ShaderPass {
  const pass = new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      uAmt: { value: 0 },
      uTime: { value: 0 },
    },
    vertexShader: `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`,
    fragmentShader: `
uniform sampler2D tDiffuse;
uniform float uAmt;
uniform float uTime;
varying vec2 vUv;
vec3 turnHue(vec3 c, float a) {
  // Turn round the grey axis (Rodrigues), keeping brightness.
  vec3 k = vec3(0.57735);
  float ca = cos(a);
  return c * ca + cross(k, c) * sin(a) + k * dot(k, c) * (1.0 - ca);
}
void main() {
  float a = uAmt;
  vec2 uv = vUv;
  uv += a * ${TRIP_LOOK.RIPPLE.toFixed(4)} * vec2(
    sin(uv.y * 17.0 + uTime * 1.5) + 0.5 * sin(uv.y * 41.0 - uTime * 2.3),
    cos(uv.x * 13.0 + uTime * 1.2)
  );
  vec3 c = texture2D(tDiffuse, uv).rgb;
  // The mirror: the picture's other half, as a ghost (a blend: a max() would whiten it all).
  vec3 m = texture2D(tDiffuse, vec2(1.0 - uv.x, uv.y)).rgb;
  c = mix(c, m, a * ${TRIP_LOOK.MIRROR.toFixed(3)});
  // The echoes: fading copies stepping outward from the middle.
  vec2 d = uv - 0.5;
  vec3 e = vec3(0.0);
  float w = 0.0;
  for (int i = 1; i <= 3; i++) {
    float f = float(i);
    float k = 1.0 - a * ${TRIP_LOOK.ECHO.toFixed(4)} * f;
    vec3 s = texture2D(tDiffuse, 0.5 + d * k).rgb;
    e += turnHue(s, f * 0.7) * (1.0 / f);
    w += 1.0 / f;
  }
  c = mix(c, (c + e) / (1.0 + w), a * 0.45);
  // The hues turn slowly, a little more toward the edges.
  c = turnHue(c, a * (uTime * ${(TRIP_LOOK.HUE_SPEED * Math.PI * 2).toFixed(4)} + length(d) * 2.0));
  // Lift the colour back out of the echoes' milk.
  float grey = dot(c, vec3(0.299, 0.587, 0.114));
  c = max(vec3(0.0), mix(vec3(grey), c, 1.0 + a * ${TRIP_LOOK.SATURATE.toFixed(3)}));
  gl_FragColor = vec4(c, 1.0);
}`,
  });
  pass.enabled = false;
  return pass;
}
