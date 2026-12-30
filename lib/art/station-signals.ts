/**
 * What the radars of the old launch station hear (docs/specs/drive-communist-insides.md): the hum of old
 * machines, a radar going round, the beeps of something still up there, a whistle between two stations.
 * Pure: it writes the sound itself, so there is no recording to load. It goes round without a break.
 */

/** How long it goes on before it comes round (s). */
export const LONG = 24;
/** Numbers a second: enough for old radios. */
export const RATE = 22050;
const TAU = Math.PI * 2;

/** When the radar's line passes something, and when the far one calls (s). */
export const BLIPS = [0.4, 3.4, 6.4, 9.4, 12.4, 15.4, 18.4, 21.4];
export const CALLS = [
  ...Array.from({ length: 9 }, (_, i) => 4.6 + i * 0.62),
  ...Array.from({ length: 6 }, (_, i) => 16.2 + i * 0.62),
];
const [WHISTLE, WHISTLES] = [11.2, 3.4];

/** All of it in one line of numbers, -1 to 1, for `rate` of them a second. */
export function signals(rate = RATE): Float32Array<ArrayBuffer> {
  const n = LONG * rate;
  const out = new Float32Array(n);
  // Noise that is the same every time: the air of the short waves, dull and far.
  let seed = 7;
  const chance = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 31 - 1;
  };
  const cut = 1 - Math.exp((-TAU * 1500) / rate);
  const low = 1 - Math.exp((-TAU * 350) / rate);
  let [a, b] = [0, 0];
  const over = rate;
  const air = new Float32Array(n + over);
  for (let i = 0; i < air.length; i++) {
    a += (chance() - a) * cut;
    b += (a - b) * low;
    air[i] = a - b;
  }
  for (let i = 0; i < n; i++) {
    const t = i / rate;
    // Its end runs into its beginning.
    const k = Math.min(1, i / over);
    const hiss = i < over ? air[i] * Math.sqrt(k) + air[n + i] * Math.sqrt(1 - k) : air[i];
    const swell = 0.6 + 0.4 * Math.sin((TAU * t * 3) / LONG) * Math.sin((TAU * t * 5) / LONG);
    out[i] = hiss * 0.1 * swell + 0.035 * Math.sin(TAU * 50 * t) + 0.016 * Math.sin(TAU * 100 * t);
  }
  const tone = (from: number, long: number, loud: (t: number) => number, hz: number, to = hz) => {
    let turn = 0;
    for (let i = 0; i < long * rate; i++) {
      const t = i / rate;
      turn += (TAU * (hz + (to - hz) * (t / long))) / rate;
      out[(Math.round(from * rate) + i) % n] += Math.sin(turn) * loud(t);
    }
  };
  // One soft drop of sound, and once more from the wall.
  for (const [i, at] of BLIPS.entries())
    for (const [late, loud] of [
      [0, 0.16],
      [0.34, 0.05],
    ])
      tone(
        at + late,
        1.1,
        (t) => loud * Math.min(1, t / 0.006) * Math.exp(-t * 6),
        i % 4 === 2 ? 988 : 740,
      );
  for (const at of CALLS)
    tone(at, 0.3, (t) => 0.045 * Math.min(1, t / 0.02, (0.3 - t) / 0.03), 1420);
  tone(WHISTLE, WHISTLES, (t) => 0.022 * Math.sin((Math.PI * t) / WHISTLES) ** 2, 1900, 520);
  return out;
}
