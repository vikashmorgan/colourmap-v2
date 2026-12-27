/**
 * A game stands still while its Keys page is open (docs/specs/drive-keys.md). The scenes' loops ask
 * `standing()` before they move a frame on; the picture stays as it was.
 */

let still = false;

export const standing = () => still;

export function standStill(on: boolean) {
  still = on;
}
