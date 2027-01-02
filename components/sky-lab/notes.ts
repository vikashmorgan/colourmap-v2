/** The notes that hang in the air beside each bench (docs/specs/drive-sky-lab.md): a sheet of dark glass
 * with its question, what is known and what comes next, in the letters of Sky Maps. */

import * as THREE from 'three';
import type { Bench } from '@/lib/art/sky-lab';

const [W, H] = [1024, 704];
const CREAM = '#fbe3bb';

/** The line cut where it is too long for the sheet. */
export function wrap(text: string, fits: (s: string) => boolean): string[] {
  const out: string[] = [];
  for (const word of text.split(' ')) {
    const longer = out.length ? `${out[out.length - 1]} ${word}` : word;
    if (out.length && fits(longer)) out[out.length - 1] = longer;
    else out.push(word);
  }
  return out;
}

/** A family of letters of the page, by the name of its variable. */
export const family = (name: string, or: string) => {
  // A page may bring letters of its own, on the element that says so.
  const places = [document.documentElement, document.body, document.getElementById('letters')];
  const own = places
    .map((e) => e && getComputedStyle(e).getPropertyValue(name).trim())
    .find(Boolean);
  return own ? `${own}, ${or}` : or;
};

export function drawNotes(c: CanvasRenderingContext2D, bench: Bench) {
  const glow = family('--font-glow', 'Georgia, serif');
  const serif = family('--font-serif', 'Georgia, serif');
  c.clearRect(0, 0, W, H);
  c.fillStyle = 'rgba(26, 15, 24, 0.82)';
  c.strokeStyle = 'rgba(251, 214, 150, 0.55)';
  c.lineWidth = 3;
  c.beginPath();
  c.roundRect(4, 4, W - 8, H - 8, 56);
  c.fill();
  c.stroke();
  c.textBaseline = 'alphabetic';
  let y = 122;
  const say = (text: string, font: string, colour: string, high: number) => {
    c.font = font;
    c.fillStyle = colour;
    for (const line of wrap(text, (s) => c.measureText(s).width < W - 136)) {
      c.fillText(line, 68, y);
      y += high;
    }
  };
  say(bench.name, `italic 84px ${glow}`, CREAM, 92);
  say(bench.ask, `italic 54px ${serif}`, '#f4bd7c', 60);
  y += 30;
  for (const [what, text] of [
    ['We know', bench.know],
    ['Next', bench.next],
  ]) {
    say(what, `600 32px ${serif}`, '#d9a4c4', 48);
    say(text, `44px ${serif}`, CREAM, 52);
    y += 20;
  }
}

/** Two flat letters' sheet, 1.5 m wide. It is drawn again once the letters have come. */
export function notes(bench: Bench): THREE.Mesh {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [W, H];
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const c = canvas.getContext('2d');
  const draw = () => {
    if (!c) return;
    drawNotes(c, bench);
    map.needsUpdate = true;
  };
  draw();
  const letters = ['--font-glow', '--font-serif'].map((f) => `40px ${family(f, 'serif')}`);
  void Promise.all(letters.map((f) => document.fonts?.load(f))).then(draw, draw);
  return new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, (1.5 * H) / W),
    new THREE.MeshBasicMaterial({
      map,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
}
