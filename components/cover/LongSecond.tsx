'use client';

/**
 * The long second (docs/specs/drive-radio-tower.md): time stands still, and each part of the robot
 * you look at gets a watch dial that shows how likely a shot there is to land. Tap a dial to give it
 * a shot, then let them go. Drawn like a page of the detective's notebook: ink, cream and ochre.
 */

import type { CSSProperties } from 'react';
import type { CoverStatus, Mark } from '@/components/cover/scene';
import { LONG_SECOND, type Part, TRAITS } from '@/lib/art/cover-fight';
import { TRIBE } from '@/lib/art/cover-ground';

const type = 'var(--font-cowboy), "Courier New", monospace';
const hand = 'var(--font-handwritten), cursive';
const CREAM = '#F5ECDC';
const OCHRE = '#E0B35C';

export const PART_NAMES: Record<CoverSecond['kind'], Record<Part, string>> = {
  mask: { head: 'Mask', heart: 'Heart', arm: 'Gun', legs: 'Legs' },
  hat: { head: 'Eye', heart: 'Heart', arm: 'Rifle', legs: 'Legs' },
  bell: { head: 'Glass', heart: 'Heart', arm: 'Arm', legs: 'Tail' },
  boxer: { head: 'Eyes', heart: 'Boiler', arm: 'Fist', legs: 'Legs' },
  boss: { head: 'Head', heart: 'Heart', arm: 'Tommy gun', legs: 'Legs' },
  tommy: { head: 'Head', heart: 'Heart', arm: 'Tommy gun', legs: 'Legs' },
};
/** What a shot there does, in the detective's own hand. */
export const partNote = (kind: CoverSecond['kind'], part: Part): string =>
  ({
    head: 'cannot see',
    heart: 'falls soonest',
    arm: TRAITS[kind].gun ? 'cannot shoot' : 'half a blow',
    legs: 'cannot run',
  })[part];
type CoverSecond = NonNullable<CoverStatus['second']>;

/** Which side each dial hangs on, and from the top down. */
const PLACES: [Part, 'left' | 'right'][] = [
  ['head', 'right'],
  ['arm', 'left'],
  ['heart', 'right'],
  ['legs', 'left'],
];

export interface Placed extends Mark {
  /** The middle of its dial (px). */
  dx: number;
  dy: number;
  side: 'left' | 'right';
}

/** Lays the dials out beside the robot, never on each other or off the screen. */
export function layOut(marks: Mark[], w: number, h: number): Placed[] {
  const tall = w < h * 0.8;
  const mid = marks.reduce((a, m) => a + m.x, 0) / marks.length;
  const reach = tall ? w * 0.33 : Math.min(300, w * 0.26);
  const [top, foot, gap] = [tall ? h * 0.2 : 116, h - (tall ? 284 : 184), 124];
  const out: Placed[] = [];
  for (const side of ['left', 'right'] as const) {
    const x = Math.min(w - 64, Math.max(64, mid * w + (side === 'left' ? -reach : reach)));
    const mine = PLACES.filter(([, s]) => s === side)
      .map(([part]) => marks.find((m) => m.part === part))
      .filter((m): m is Mark => !!m);
    if (foot - top < gap * (mine.length - 1)) {
      // A phone on its side is too low for two, one over the other: they stand side by side.
      const dy = Math.max(top, Math.min(foot, (mine[0]?.y ?? 0) * h));
      mine.forEach((m, i) => {
        const beside = side === 'left' ? -i * 116 : i * 116;
        out.push({ ...m, side, dx: Math.min(w - 58, Math.max(58, x + beside)), dy });
      });
      continue;
    }
    let y = Math.max(top, Math.min(foot - gap * (mine.length - 1), (mine[0]?.y ?? 0) * h - 34));
    mine.forEach((m, i) => {
      // Each leaves room for those still to come under it.
      y = Math.min(foot - gap * (mine.length - 1 - i), Math.max(y, m.y * h));
      out.push({ ...m, side, dx: x, dy: y });
      y += gap;
    });
  }
  return out;
}

/** A watch dial: seven strokes round it, filled as far as the chance goes. */
function Dial({ chance, picked }: { chance: number; picked: number }) {
  const r = 31;
  const long = 2 * Math.PI * r;
  const none = chance <= 0;
  return (
    <svg width="80" height="80" viewBox="-40 -40 80 80" aria-hidden>
      <circle
        r="37"
        fill="rgba(34,18,10,0.82)"
        stroke={picked ? OCHRE : 'rgba(245,236,220,0.35)'}
      />
      {Array.from({ length: 7 }, (_, i) => (
        <line
          key={i}
          x1="0"
          y1="-26"
          x2="0"
          y2="-22"
          stroke="rgba(245,236,220,0.5)"
          transform={`rotate(${(i * 360) / 7})`}
        />
      ))}
      <circle r={r} fill="none" stroke="rgba(245,236,220,0.16)" strokeWidth="5" />
      <circle
        r={r}
        fill="none"
        stroke={OCHRE}
        strokeWidth="5"
        strokeDasharray={`${long * chance} ${long}`}
        transform="rotate(-90)"
        style={{ transition: 'stroke-dasharray 260ms ease-out' }}
      />
      {!none && (
        <line
          x1="0"
          y1="-34"
          x2="0"
          y2="-28"
          stroke={CREAM}
          strokeWidth="2"
          transform={`rotate(${chance * 360})`}
        />
      )}
      <text
        textAnchor="middle"
        y="7"
        fill={none ? 'rgba(245,236,220,0.6)' : CREAM}
        style={{ fontFamily: type, fontSize: 21, fontWeight: 700 }}
      >
        {none ? '–' : Math.round(chance * 100)}
      </text>
    </svg>
  );
}

const paperText: CSSProperties = {
  textShadow: '0 1px 6px rgba(28,14,8,0.95), 0 0 2px rgba(28,14,8,0.9)',
};

export default function LongSecond({
  second,
  size,
  onPick,
  onOther,
  onBack,
  onGo,
}: {
  second: CoverSecond;
  size: { w: number; h: number };
  onPick: (part: Part) => void;
  onOther: (way: 1 | -1) => void;
  onBack: () => void;
  onGo: () => void;
}) {
  const { w, h } = size;
  const button = (main: boolean): CSSProperties => ({
    fontFamily: type,
    fontSize: 16,
    fontWeight: 700,
    minHeight: 48,
    padding: '8px 24px',
    borderRadius: 999,
    border: `1px solid ${main ? OCHRE : 'rgba(245,236,220,0.45)'}`,
    background: main ? OCHRE : 'rgba(34,18,10,0.78)',
    color: main ? '#3A1C0E' : CREAM,
    cursor: 'pointer',
    touchAction: 'manipulation',
  });
  const spent = second.picks.length;
  if (second.mode === 'play')
    return (
      <div
        aria-live="polite"
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 3 }}
      >
        <div
          style={{
            position: 'absolute',
            bottom: 'calc(32px + env(safe-area-inset-bottom))',
            left: 0,
            right: 0,
            display: 'grid',
            justifyItems: 'center',
            gap: 8,
            ...paperText,
          }}
        >
          <span style={{ fontFamily: hand, fontSize: 32, color: CREAM, minHeight: 40 }}>
            {second.word === 'hit' ? 'Hit' : second.word === 'miss' ? 'Missed' : ''}
          </span>
          <div style={{ display: 'flex', gap: 16 }}>
            {second.picks.map((p, i) => (
              <span
                // The same part can be chosen twice.
                key={`${i}-${p.part}`}
                style={{
                  fontFamily: type,
                  fontSize: 16,
                  color: i === second.now ? OCHRE : CREAM,
                  opacity: i > second.now ? 0.55 : 1,
                  borderBottom: `2px solid ${i === second.now ? OCHRE : 'transparent'}`,
                  paddingBottom: 4,
                }}
              >
                {PART_NAMES[second.kind][p.part]} {Math.round(p.chance * 100)}%
              </span>
            ))}
          </div>
        </div>
      </div>
    );
  const placed = layOut(second.marks, w, h);
  return (
    <div data-testid="long-second" style={{ position: 'absolute', inset: 0, zIndex: 3 }}>
      <svg
        width={w}
        height={h}
        aria-hidden
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
      >
        {placed.map((m) => {
          const [x, y] = [m.x * w, m.y * h];
          const edge = m.dx + (m.side === 'left' ? 38 : -38);
          const knee = edge + (x - edge) * 0.35;
          return (
            <g
              key={m.part}
              stroke={m.chance > 0 ? CREAM : 'rgba(245,236,220,0.4)'}
              strokeWidth={m.picked ? 2 : 1.25}
              fill="none"
            >
              <path d={`M${edge} ${m.dy} L${knee} ${m.dy} L${x} ${y}`} opacity="0.85" />
              <circle cx={x} cy={y} r="5" fill={m.picked ? OCHRE : 'rgba(34,18,10,0.7)'} />
            </g>
          );
        })}
      </svg>
      <div
        style={{
          position: 'absolute',
          top: 'calc(16px + env(safe-area-inset-top))',
          left: 0,
          right: 0,
          textAlign: 'center',
          pointerEvents: 'none',
          color: CREAM,
          ...paperText,
        }}
      >
        <div style={{ fontFamily: hand, fontSize: 32, lineHeight: 1.1 }}>The long second</div>
        <div style={{ fontFamily: type, fontSize: 16, marginTop: 4 }}>{TRIBE[second.kind]}</div>
        <div
          style={{
            width: 144,
            height: 4,
            margin: '8px auto 0',
            borderRadius: 4,
            background: 'rgba(34,18,10,0.8)',
          }}
        >
          <div
            style={{
              width: `${second.life * 100}%`,
              height: 4,
              borderRadius: 4,
              background: '#D8583A',
            }}
          />
        </div>
      </div>
      {placed.map((m) => {
        const name = PART_NAMES[second.kind][m.part];
        const off = m.chance <= 0 || second.left < 1;
        return (
          <button
            key={m.part}
            type="button"
            disabled={off}
            aria-label={
              m.chance > 0
                ? `${name}, ${Math.round(m.chance * 100)} percent`
                : `${name}, ${m.gone ? 'shot off' : 'hidden'}`
            }
            onClick={() => onPick(m.part)}
            style={{
              position: 'absolute',
              left: m.dx - 56,
              top: m.dy - 40,
              width: 112,
              display: 'grid',
              justifyItems: 'center',
              background: 'none',
              border: 0,
              padding: 0,
              color: CREAM,
              cursor: off ? 'default' : 'pointer',
              opacity: m.chance > 0 ? (off && !m.picked ? 0.75 : 1) : 0.6,
              touchAction: 'manipulation',
              ...paperText,
            }}
          >
            <Dial chance={m.chance} picked={m.picked} />
            <span style={{ fontFamily: type, fontSize: 16, fontWeight: 700, lineHeight: 1.2 }}>
              {name}
              {m.picked > 0 && <span style={{ color: OCHRE }}> × {m.picked}</span>}
            </span>
            <span style={{ fontFamily: hand, fontSize: 18, lineHeight: 1.1, whiteSpace: 'nowrap' }}>
              {m.chance > 0 ? partNote(second.kind, m.part) : m.gone ? 'shot off' : 'hidden'}
            </span>
          </button>
        );
      })}
      <div
        style={{
          position: 'absolute',
          bottom: 'calc(24px + env(safe-area-inset-bottom))',
          left: 16,
          right: 16,
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          alignItems: 'center',
          gap: 12,
        }}
      >
        {second.of > 1 && (
          <button type="button" style={button(false)} onClick={() => onOther(1)}>
            Next robot
          </button>
        )}
        <button type="button" style={button(false)} onClick={onBack}>
          {spent ? 'Take one back' : 'Let time go'}
        </button>
        <button
          type="button"
          style={{ ...button(true), opacity: spent ? 1 : 0.5 }}
          disabled={!spent}
          onClick={onGo}
        >
          Shoot {spent > 0 ? spent : ''}
        </button>
        <div
          role="img"
          aria-label={`${second.left} shots left`}
          style={{ flexBasis: '100%', display: 'flex', justifyContent: 'center', gap: 12 }}
        >
          {Array.from({ length: LONG_SECOND.shots }, (_, i) => (
            <span
              // Three places that never change.
              key={`shot-${i + 1}`}
              style={{
                width: 12,
                height: 12,
                borderRadius: '50%',
                border: `1.5px solid ${OCHRE}`,
                background: i < second.left ? OCHRE : 'transparent',
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
