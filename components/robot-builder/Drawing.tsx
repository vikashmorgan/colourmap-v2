/**
 * What is drawn behind the robot while you choose or build one (docs/specs/drive-robot-builder.md). Asked
 * 2026-12-27, with two pictures: "the orange one with the wheel around, and the beige one that's like a
 * concept art. So we need this for when we choose a robot and when we create our robot."
 */

import {
  ALIEN_SHADES,
  ARMS,
  BACKS,
  BUBBLES,
  CHESTS,
  COATS,
  HEADS,
  isAlien,
  KINDS,
  type RobotBuild,
  TROUSER_CUTS,
} from '@/lib/art/robot-build';

/** A part on the shelf; made by components/robot-builder/portrait.ts. */
export const picture = (key: string, id: string) =>
  id === 'none' && key === 'back' ? undefined : `/robot-builder/parts/${key}-${id}.webp`;

const TAU = Math.PI * 2;
const at = (r: number, a: number) =>
  `${(200 + Math.cos(a) * r).toFixed(1)} ${(200 + Math.sin(a) * r).toFixed(1)}`;
const arc = (r: number, a: number, b: number) =>
  `M${at(r, a)}A${r} ${r} 0 ${b - a > Math.PI ? 1 : 0} 1 ${at(r, b)}`;
/** `n` marks round a circle, every `every`-th of them longer. */
const marks = (n: number, r: number, long: number, every: number, longer: number) =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * TAU;
    return `M${at(r, a)}L${at(r + (i % every ? long : longer), a)}`;
  }).join('');
const scale = (x: number, side: number) =>
  Array.from({ length: 33 }, (_, i) => `M${x} ${40 + i * 10}h${side * (i % 5 ? 5 : 12)}`).join('');

const CSS = `
  .rb-draw { position: absolute; inset: 0; color: #5C3018; }
  .rb-draw > svg, .rb-draw > div { position: absolute; left: 0; right: 424px; top: 64px; bottom: 16px; }
  .rb-draw > svg { width: calc(100% - 424px); height: calc(100% - 80px); }
  .rb-draw path, .rb-draw circle { fill: none; stroke: currentColor; }
  .rb-wheel { background: radial-gradient(90% 60% at 50% 24%, #eda544, #df8b2c 62%, #c56f1f); }
  .rb-wheel g { transform-origin: 200px 200px; animation: rb-round 160s linear infinite; }
  .rb-wheel g + g { animation-duration: 90s; animation-direction: reverse; }
  .rb-wheel circle.rb-knob { fill: #df8b2c; }
  .rb-wheel circle.rb-pin { fill: currentColor; stroke: none; }
  @keyframes rb-round { to { transform: rotate(360deg); } }
  .rb-sheet { background: repeating-linear-gradient(90deg, rgba(92,48,24,0.16) 0 1px, transparent 1px 30px),
      repeating-linear-gradient(rgba(92,48,24,0.16) 0 1px, transparent 1px 30px),
      radial-gradient(60% 40% at 24% 70%, rgba(150,110,66,0.2), transparent),
      radial-gradient(50% 30% at 82% 18%, rgba(150,110,66,0.18), transparent), #d9ccb0; }
  .rb-sheet > div { box-sizing: border-box; margin: 0 8px; border: 1px solid rgba(92,48,24,0.6); }
  .rb-part { position: absolute; margin: 0; width: 25%; max-width: 200px; font-size: 13px; line-height: 1.25; }
  .rb-part b { display: block; }
  .rb-part img { display: block; width: 100%; filter: saturate(0.55) contrast(1.05); }
  .rb-part, .rb-sheet svg { transition: opacity 0.4s; }
  .rb-near .rb-part, .rb-near svg { opacity: 0; }
  @media (max-width: 760px), (max-aspect-ratio: 5/6) {
    .rb-draw > svg, .rb-draw > div { right: 0; top: 56px; bottom: clamp(340px, 55%, 560px); }
    .rb-draw > svg { width: 100%; height: calc(100% - clamp(340px, 55%, 560px) - 56px); }
    .rb-wheel > svg { height: calc(100% - clamp(340px, 55%, 560px) - 20px); }
  }
  @media (max-width: 760px), (max-aspect-ratio: 5/6) { .rb-part { width: 22%; } }
  @media (max-width: 760px) and (max-height: 820px) {
    .rb-part:nth-of-type(3), .rb-part:nth-of-type(4), .rb-sheet path:nth-of-type(3), .rb-sheet path:nth-of-type(4) { display: none; } }
  @media (prefers-reduced-motion: reduce) { .rb-wheel g { animation: none; } }
`;

/** The thin wheel of an instrument, turning slowly, on burnt orange. */
export function Wheel() {
  return (
    <div className="rb-draw rb-wheel" aria-hidden data-testid="wheel">
      <style>{CSS}</style>
      <svg viewBox="0 0 400 400" aria-hidden="true" opacity="0.75">
        <g>
          <circle cx="200" cy="200" r="186" strokeWidth="1.2" />
          <circle cx="200" cy="200" r="178" strokeWidth="0.6" />
          <path d={marks(120, 178, 4, 10, -9)} strokeWidth="0.8" />
          <path d={arc(167, -2.6, -2)} strokeWidth="7" />
          <path d={arc(167, 0.35, 0.8)} strokeWidth="7" />
          <path d={arc(167, -1, -0.86)} strokeWidth="7" />
          {Array.from({ length: 6 }, (_, i) => at(178, (i / 6) * TAU + 0.26).split(' ')).map(
            ([x, y]) => (
              <g key={x + y} style={{ animation: 'none' }}>
                <circle className="rb-knob" cx={x} cy={y} r="6" />
                <circle className="rb-pin" cx={x} cy={y} r="2.2" />
              </g>
            ),
          )}
        </g>
        <g>
          <circle cx="200" cy="200" r="156" strokeWidth="0.8" />
          <circle cx="200" cy="200" r="118" strokeWidth="0.6" />
          <circle cx="200" cy="200" r="112" strokeWidth="0.6" />
          <circle cx="200" cy="200" r="62" strokeWidth="0.5" />
          <path d={marks(48, 112, 6, 4, 14)} strokeWidth="0.6" />
          <path d={arc(138, 2.3, 3.6)} strokeWidth="2" />
        </g>
        <path d="M4 200H396M200 4V396" strokeWidth="0.6" strokeDasharray="10 3 2 3" />
        <path d={scale(22, -1) + scale(378, 1)} strokeWidth="0.7" />
      </svg>
    </div>
  );
}

const nameOf = (list: readonly { id: string; name: string }[], id: string) =>
  list.find((o) => o.id === id)?.name ?? '';

/** What the sheet shows round the robot: what it wears there, or the part itself. */
export function partsOn(b: RobotBuild): { what: string; name: string; pic?: string }[] {
  const part = (
    what: string,
    key: keyof RobotBuild,
    list: readonly { id: string; name: string }[],
  ) => ({
    what,
    name: nameOf(list, b[key]),
    pic: picture(key, b[key]),
  });
  return [
    isAlien(b)
      ? part('Alien', 'kind', KINDS)
      : b.bubble === 'none'
        ? part('Head', 'head', HEADS)
        : part('Hat', 'bubble', BUBBLES),
    b.coat === 'none' && !isAlien(b)
      ? part('Chest', 'chest', CHESTS)
      : part('Jacket', 'coat', COATS),
    b.back !== 'none'
      ? part('Back', 'back', BACKS)
      : isAlien(b)
        ? part('Glasses', 'shades', ALIEN_SHADES)
        : part('Arms', 'arms', ARMS),
    part('Legs', 'cut', TROUSER_CUTS),
  ];
}
/** Where they are on the sheet, and the line from each to the robot (%). */
const SPOTS = [
  { at: { left: '1%', top: '1%' }, line: 'M24 12H34L46 9' },
  { at: { right: '1%', top: '1%' }, line: 'M76 14H66L54 30' },
  { at: { left: '1%', top: '33%' }, line: 'M22 46H30L42 38' },
  { at: { right: '1%', top: '42%' }, line: 'M76 54H68L55 62' },
];

/** A concept drawing: squared paper with the parts of this robot round it, and how tall it is. */
export function Sheet({ build, near }: { build: RobotBuild; near: boolean }) {
  return (
    <div className={near ? 'rb-draw rb-sheet rb-near' : 'rb-draw rb-sheet'} aria-hidden>
      <style>{CSS}</style>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" opacity="0.8">
        {SPOTS.map((s) => (
          <path key={s.line} d={s.line} strokeWidth="1" vectorEffect="non-scaling-stroke" />
        ))}
        <path
          d="M69 7V97M67.5 7h3M67.5 97h3"
          strokeWidth="1"
          opacity="0.6"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <div>
        {partsOn(build).map((p, i) => (
          <p key={p.what} className="rb-part" style={SPOTS[i].at}>
            {p.pic && <img src={p.pic} alt="" width={128} height={108} />}
            <b>{p.what}</b>
            {p.name}
          </p>
        ))}
        <p className="rb-part" style={{ left: '71%', bottom: '3%', width: 'auto' }}>
          1.80 m
        </p>
      </div>
    </div>
  );
}
