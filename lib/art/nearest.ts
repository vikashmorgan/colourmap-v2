/** Telling colours apart as the eye does, to find the nearest of a list (robots, aliens, ships). Pure. */

/** A colour in Oklab: how light, then how green or red, blue or yellow. */
export function seen(hex: string): [number, number, number] {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

/** The one of the list nearest to `hex`. How light it is counts for half as much as the colour itself. */
export function nearest<T extends { hex: string }>(
  list: readonly T[],
  hex: string,
  light = 0.5,
): T {
  const a = seen(hex);
  const far = (o: T) => {
    const b = seen(o.hex);
    return Math.hypot((a[0] - b[0]) * light, a[1] - b[1], a[2] - b[2]);
  };
  return list.reduce((best, o) => (far(o) < far(best) ? o : best));
}
