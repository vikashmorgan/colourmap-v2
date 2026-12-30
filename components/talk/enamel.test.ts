import { afterEach, describe, expect, it, vi } from 'vitest';
import { enamel, mixEnamel, paintPlate, paintSwatch, wornAt, wornWords } from './enamel';

const W = 300;
const H = 100;
/** How much of a part of the plate is bare metal. */
const bare = (dots: Uint8ClampedArray, inside: (x: number, y: number) => boolean) => {
  let [all, chips] = [0, 0];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      if (!inside(x, y)) continue;
      all++;
      // The paint is yellow: a chip has lost its light.
      if (dots[(y * W + x) * 4] < 150) chips++;
    }
  return chips / all;
};

describe('old paint', () => {
  afterEach(() => vi.restoreAllMocks());

  it('is one colour in the middle and chipped along the edges', () => {
    const dots = enamel(W, H, 1, '#d2933a', [40, 30], (x, y) => wornAt(x, y, W, H));
    const edge = (x: number, y: number) => x < 4 || y < 4 || x > W - 5 || y > H - 5;
    const middle = (x: number, y: number) => x > 30 && x < W - 30 && y > 25 && y < H - 25;
    expect(bare(dots, middle)).toBeLessThan(0.01);
    expect(bare(dots, edge)).toBeGreaterThan(0.15);
    expect(bare(dots, edge)).toBeLessThan(0.9);
  });

  it('is mixed once', () => {
    expect(mixEnamel()).toBe(mixEnamel());
  });

  it('paints a plate twice as fine on a sharp screen, with room for its shadow', () => {
    vi.stubGlobal('devicePixelRatio', 3);
    const c = document.createElement('canvas');
    vi.spyOn(c, 'getContext').mockReturnValue(null);
    paintPlate(c, 200, 60, '#d2933a', 1);
    expect([c.width, c.height]).toEqual([448, 168]);
    vi.unstubAllGlobals();
  });

  it('draws the plate, its rim and four bolts', () => {
    const fade = { addColorStop: vi.fn() };
    const pen = Object.fromEntries(
      'scale translate beginPath moveTo lineTo closePath save restore fill stroke clip drawImage fillRect arc putImageData'
        .split(' ')
        .map((k) => [k, vi.fn()]),
    );
    Object.assign(pen, {
      createLinearGradient: () => fade,
      createRadialGradient: () => fade,
      createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    });
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(pen as never);
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:,');
    paintPlate(document.createElement('canvas'), 120, 50, '#3d5238', 4);
    expect(pen.drawImage).toHaveBeenCalledOnce();
    expect(pen.stroke).toHaveBeenCalledOnce();
    expect(pen.arc).toHaveBeenCalledTimes(8);
    // Both are kept.
    expect(paintSwatch('#3d5238')).toBe('data:,');
    paintSwatch('#3d5238');
    expect(wornWords()).toBe('url(data:,)');
    wornWords();
    expect(HTMLCanvasElement.prototype.toDataURL).toHaveBeenCalledTimes(2);
  });
});
