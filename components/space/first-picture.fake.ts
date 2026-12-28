/**
 * For the tests of the pages: opens a stand-in for a 3D place at once, without a graphics card. The
 * real one has tests of its own.
 */

export const NO_LAND = () => null;

export async function painted() {}

export async function openPlace<W, S>(land: () => W, make: (land: W) => S, gone: () => boolean) {
  const place = make(land());
  return gone() ? null : place;
}
