/** What the round screens of the launch station show, drawn in one green line (drive-communist-insides.md). */

import * as THREE from 'three';
import { odd } from './room';

export const SHOWS = [
  'saturn',
  'radar',
  'pulse',
  'radar',
  'climb',
  'planets',
  'radar',
  'waves',
] as const;
/** Each screen turns its own way. */
export type Show = (typeof SHOWS)[number];
const TAU = Math.PI * 2;

export function drawShow(c: CanvasRenderingContext2D, show: Show, n = 512) {
  const m = n / 2;
  const g = c.createRadialGradient(m, m, 10, m, m, m);
  g.addColorStop(0, '#1c6b48');
  g.addColorStop(1, '#07251a');
  c.fillStyle = g;
  c.fillRect(0, 0, n, n);
  c.lineCap = 'round';
  const line = (colour: string, wide: number, path: () => void) => {
    c.strokeStyle = colour;
    c.lineWidth = wide;
    c.beginPath();
    path();
    c.stroke();
  };
  const curve = (f: (u: number) => number, from = -0.9, to = 0.9) => {
    for (let i = 0; i <= 120; i++) {
      const u = from + ((to - from) * i) / 120;
      if (i) c.lineTo(m + u * m, m - f(u) * m);
      else c.moveTo(m + u * m, m - f(u) * m);
    }
  };
  const [faint, bright] = ['rgba(120,255,180,0.22)', '#a6ffc6'];
  if (show !== 'radar')
    for (let i = 1; i < 8; i++)
      line(faint, 2, () => {
        c.moveTo((i / 8) * n, 0);
        c.lineTo((i / 8) * n, n);
        c.moveTo(0, (i / 8) * n);
        c.lineTo(n, (i / 8) * n);
      });
  if (show === 'pulse')
    line(bright, 7, () =>
      curve((u) => {
        const v = ((u + 1) % 0.62) - 0.3;
        return (
          0.55 * Math.exp(-((v * 22 + 1) ** 2)) -
          0.3 * Math.exp(-((v * 22 - 0.6) ** 2)) +
          0.08 * Math.exp(-((v * 12 - 2) ** 2))
        );
      }),
    );
  if (show === 'waves')
    for (const [i, k] of [5, 8, 13].entries())
      line(i ? 'rgba(150,255,190,0.6)' : bright, 6 - i, () =>
        curve((u) => 0.42 * (1 - u * u) * Math.sin(u * k + i)),
      );
  if (show === 'climb') {
    line(bright, 7, () => curve((u) => -0.62 + 1.2 * ((u + 0.85) / 1.7) ** 0.5, -0.8, 0.45));
    line('rgba(150,255,190,0.7)', 4, () => {
      c.setLineDash([12, 16]);
      curve((u) => -0.62 + 1.2 * ((u + 0.85) / 1.7) ** 0.5, 0.45, 0.85);
    });
    c.setLineDash([]);
    c.fillStyle = bright;
    c.beginPath();
    c.arc(m * 1.45, m - (-0.62 + 1.2 * (1.3 / 1.7) ** 0.5) * m, 13, 0, TAU);
    c.fill();
    line('rgba(150,255,190,0.7)', 4, () => c.arc(m * 0.5, n * 1.5, n * 0.66, 0, TAU));
  }
  if (show === 'radar') {
    for (const r of [0.25, 0.5, 0.75, 0.96]) line(faint, 3, () => c.arc(m, m, r * m, 0, TAU));
    const s = c.createConicGradient(-1.2, m, m);
    s.addColorStop(0, 'rgba(150,255,190,0)');
    s.addColorStop(0.75, 'rgba(150,255,190,0)');
    s.addColorStop(1, 'rgba(160,255,200,0.75)');
    c.fillStyle = s;
    c.fillRect(0, 0, n, n);
    c.fillStyle = bright;
    for (let i = 0; i < 7; i++) {
      const [a, r] = [odd(i) * TAU, (0.25 + 0.6 * odd(i, 2)) * m];
      c.beginPath();
      c.arc(m + Math.cos(a) * r, m + Math.sin(a) * r, 5 + 6 * odd(i, 3), 0, TAU);
      c.fill();
    }
  }
  if (show === 'planets') {
    [0.2, 0.36, 0.54, 0.74, 0.92].forEach((r, i) => {
      line('rgba(150,255,190,0.55)', 3, () => c.ellipse(m, m, r * m, r * m * 0.55, -0.3, 0, TAU));
      const a = odd(i, 4) * TAU;
      const [x, y] = [Math.cos(a) * r * m, Math.sin(a) * r * m * 0.55];
      c.fillStyle = bright;
      c.beginPath();
      c.arc(
        m + x * Math.cos(-0.3) - y * Math.sin(-0.3),
        m + x * Math.sin(-0.3) + y * Math.cos(-0.3),
        8 + 7 * odd(i, 5),
        0,
        TAU,
      );
      c.fill();
    });
    c.beginPath();
    c.arc(m, m, 20, 0, TAU);
    c.fill();
  }
  if (show === 'saturn') {
    const R = 0.34 * m;
    for (const k of [1.45, 1.7, 1.95, 2.3])
      line('rgba(150,255,190,0.85)', 4, () => c.ellipse(m, m, R * k, R * k * 0.3, -0.35, 0, TAU));
    c.fillStyle = '#0c3a28';
    c.beginPath();
    c.arc(m, m, R, 0, TAU);
    c.fill();
    line(bright, 7, () => c.arc(m, m, R, 0, TAU));
    for (const q of [-0.6, -0.25, 0.1, 0.45, 0.75])
      line('rgba(150,255,190,0.7)', 4, () =>
        c.ellipse(m, m + q * R, Math.sqrt(1 - q * q) * R, 0.16 * R, -0.12, 0.1, Math.PI - 0.1),
      );
    for (const k of [1.45, 1.7, 1.95, 2.3])
      line(bright, 4, () => c.ellipse(m, m, R * k, R * k * 0.3, -0.35, 0, Math.PI));
  }
  // The rows it is written in.
  c.fillStyle = 'rgba(0,16,10,0.28)';
  for (let y = 0; y < n; y += 6) c.fillRect(0, y, n, 2);
}

/** Its glass, a little domed, facing +z, 1 m across. */
export function screen(show: Show): THREE.Mesh {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  // None in a test, where nothing is drawn.
  const c = canvas.getContext('2d');
  if (c) drawShow(c, show);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const g = new THREE.SphereGeometry(0.7, 40, 14, 0, TAU, 0, 0.8).rotateX(Math.PI / 2);
  const p = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) + 0.5, p.getY(i) + 0.5);
  g.translate(0, 0, -0.7 * Math.cos(0.8)).scale(1, 1, 0.5);
  return new THREE.Mesh(
    g,
    new THREE.MeshStandardMaterial({
      color: '#04140d',
      emissive: '#ffffff',
      emissiveMap: map,
      emissiveIntensity: 1.25,
      roughness: 0.12,
    }),
  );
}
