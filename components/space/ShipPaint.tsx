'use client';

/**
 * Your ship's look under it (docs/specs/drive-space.md, "Round 40"), in the start menu and at the
 * mothership's pod: metal balls to swipe through with their finish, the reactors, the neon and the
 * hull, one part at a time so it all fits on a phone. A choice changes the ship at once.
 */

import Link from 'next/link';
import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from 'react';
import {
  isOpenShip,
  SHIP_COLOURS,
  SHIP_ENGINES,
  SHIP_GLASSES,
  SHIP_LINES,
  SHIP_NEONS,
  SHIP_WEARS,
  type ShipLook,
  type ShipWear,
  shipColour,
} from '@/lib/art/space-paint';

const ink = 'rgba(245,236,220,';
const GOLD = '#C4A060';
const serif = 'var(--font-serif), Georgia, serif';

export type ShipPart = 'metal' | 'reactors' | 'neon' | 'hull';
const PARTS: { id: ShipPart; name: string }[] = [
  { id: 'metal', name: 'Metal' },
  { id: 'reactors', name: 'Reactors' },
  { id: 'neon', name: 'Neon' },
  { id: 'hull', name: 'Hull' },
];

const TAB: CSSProperties = {
  boxSizing: 'border-box',
  borderBottom: '1px solid transparent',
  background: 'none',
  fontFamily: serif,
  fontSize: 14,
  lineHeight: '22px',
  letterSpacing: '0.08em',
  minHeight: 40,
  padding: '8px 10px',
  cursor: 'pointer',
};

/** The fire's own neon is shown in the fire's orange. */
const FIRE = '#ff9a3c';

export function ShipPaint({
  look,
  onChange,
  onPart,
  robot,
}: {
  look: ShipLook;
  onChange: (look: ShipLook) => void;
  /** Which part is being chosen, so the ship can turn that side to you. */
  onPart?: (part: ShipPart) => void;
  /** Where your robot is designed to go with it. */
  robot?: string;
}) {
  const [part, setPart] = useState<ShipPart>('metal');
  return (
    <div
      style={{
        display: 'grid',
        justifyItems: 'center',
        gap: 8,
        width: 'min(360px, 100vw - 32px)',
        fontFamily: serif,
      }}
    >
      <div style={{ display: 'flex' }}>
        <div role="tablist" aria-label="Your ship" style={{ display: 'flex' }}>
          {PARTS.map((p) => (
            <button
              key={p.id}
              type="button"
              role="tab"
              aria-selected={p.id === part}
              onClick={() => {
                setPart(p.id);
                onPart?.(p.id);
              }}
              style={{
                border: 0,
                ...TAB,
                borderBottom: `1px solid ${p.id === part ? GOLD : 'transparent'}`,
                color: `${ink}${p.id === part ? 0.95 : 0.65})`,
              }}
            >
              {p.name}
            </button>
          ))}
        </div>
        {robot && (
          <Link
            href={robot}
            style={{
              ...TAB,
              display: 'inline-flex',
              alignItems: 'center',
              color: `${ink}0.65)`,
              textDecoration: 'none',
            }}
          >
            Robot
          </Link>
        )}
      </div>
      {/* One height for every part, so nothing jumps when you change it. */}
      <div
        role="tabpanel"
        aria-label={PARTS.find((p) => p.id === part)?.name}
        style={{
          display: 'grid',
          // The hull's choices keep low: over them you see the ship, and who sits in it.
          alignContent: part === 'hull' ? 'end' : 'center',
          justifyItems: 'center',
          gap: 8,
          width: '100%',
          minHeight: 166,
        }}
      >
        {part === 'metal' && (
          <>
            <MetalBalls
              colour={look.colour}
              wear={look.wear}
              onPick={(colour) => onChange({ ...look, colour })}
            />
            <Row>
              {SHIP_WEARS.map((w) => (
                <Pick
                  key={w.id}
                  name={w.name}
                  on={w.id === look.wear}
                  onPick={() => onChange({ ...look, wear: w.id })}
                />
              ))}
            </Row>
          </>
        )}
        {part === 'reactors' && (
          <Row>
            {SHIP_ENGINES.map((e) => (
              <Pick
                key={e.id}
                name={e.name}
                on={e.id === look.engine}
                onPick={() => onChange({ ...look, engine: e.id })}
              />
            ))}
          </Row>
        )}
        {part === 'neon' && (
          <>
            <Row gap={0}>
              {SHIP_NEONS.map((n) => (
                <Light
                  key={n.id}
                  name={n.name}
                  hex={n.hex ?? FIRE}
                  on={n.id === look.neon && look.lines !== 'none'}
                  onPick={() =>
                    // A colour lights the ship again if its neon was off.
                    onChange({
                      ...look,
                      neon: n.id,
                      lines: look.lines === 'none' ? 'edges' : look.lines,
                    })
                  }
                />
              ))}
            </Row>
            <Row>
              {SHIP_LINES.map((l) => (
                <Pick
                  key={l.id}
                  name={l.name}
                  on={l.id === look.lines}
                  onPick={() => onChange({ ...look, lines: l.id })}
                />
              ))}
            </Row>
          </>
        )}
        {part === 'hull' && (
          <>
            <Row gap={4}>
              {SHIP_GLASSES.map((g) => (
                <Pick
                  key={g.id}
                  name={g.name}
                  on={g.id === look.glass}
                  onPick={() => onChange({ ...look, glass: g.id })}
                />
              ))}
            </Row>
            {isOpenShip(look) && (
              <Pick
                name="Round front window"
                on={look.screen === 'round'}
                onPick={() =>
                  onChange({ ...look, screen: look.screen === 'round' ? 'none' : 'round' })
                }
              />
            )}
          </>
        )}
      </div>
    </div>
  );
}

const STEP = 80;
const BALL = 72;
/** How long the row must lie still before the ball in the middle is chosen. */
const SETTLE_MS = 140;
/** How long the row is open before its balls are drawn (ms). */
const BALLS_AFTER = 400;

/** The balls in a row you swipe: the one that stops in the middle is your ship's metal. */
function MetalBalls({
  colour,
  wear,
  onPick,
}: {
  colour: ShipLook['colour'];
  wear: ShipWear;
  onPick: (id: ShipLook['colour']) => void;
}) {
  const row = useRef<HTMLFieldSetElement>(null);
  const settle = useRef(0);
  const at = Math.max(
    0,
    SHIP_COLOURS.findIndex((c) => c.id === colour),
  );
  const [sheet, setSheet] = useState<{ url: string; cols: number; rows: number } | null>(null);

  useEffect(() => {
    let gone = false;
    // They need a renderer of their own, which holds the page up: not before the menu has come to
    // rest, and never for a menu that is gone again at once.
    const rest = window.setTimeout(() => {
      import('./metal-balls')
        .then((m) => {
          if (!gone) setSheet({ url: m.ballSheet(wear), ...m.SHEET });
        })
        .catch(() => {
          // No 3D for the balls here: they stay plain colours.
        });
    }, BALLS_AFTER);
    return () => {
      gone = true;
      window.clearTimeout(rest);
    };
  }, [wear]);

  // The chosen ball in the middle: at once when the row opens, gliding after a tap.
  const opened = useRef(false);
  useEffect(() => {
    const r = row.current;
    if (r && Math.round(r.scrollLeft / STEP) !== at)
      r.scrollTo?.({ left: at * STEP, behavior: opened.current ? 'smooth' : 'instant' });
    opened.current = true;
  }, [at]);
  useEffect(() => () => window.clearTimeout(settle.current), []);

  return (
    <>
      <fieldset
        ref={row}
        aria-label="Ship metal"
        onScroll={() => {
          window.clearTimeout(settle.current);
          settle.current = window.setTimeout(() => {
            const c = SHIP_COLOURS[Math.round((row.current?.scrollLeft ?? 0) / STEP)];
            if (c && c.id !== colour) onPick(c.id);
          }, SETTLE_MS);
        }}
        style={{
          display: 'flex',
          width: '100%',
          boxSizing: 'border-box',
          minWidth: 0,
          margin: 0,
          border: 0,
          padding: `4px calc(50% - ${STEP / 2}px)`,
          overflowX: 'auto',
          overscrollBehaviorX: 'contain',
          scrollSnapType: 'x mandatory',
          scrollbarWidth: 'none',
          maskImage: 'linear-gradient(90deg, transparent, #000 20%, #000 80%, transparent)',
        }}
      >
        {SHIP_COLOURS.map((c, i) => {
          const on = i === at;
          const ball: CSSProperties = sheet
            ? {
                backgroundImage: `url(${sheet.url})`,
                backgroundSize: `${sheet.cols * 100}% ${sheet.rows * 100}%`,
                backgroundPosition: `${((i % sheet.cols) / (sheet.cols - 1)) * 100}% ${
                  (Math.floor(i / sheet.cols) / (sheet.rows - 1)) * 100
                }%`,
              }
            : { background: `radial-gradient(circle at 35% 30%, #f5ecdc, ${c.hex} 45%, #1c140e)` };
          return (
            <button
              key={c.id}
              type="button"
              aria-label={c.name}
              aria-pressed={on}
              onClick={() => onPick(c.id)}
              style={{
                flex: `0 0 ${STEP}px`,
                height: STEP,
                display: 'grid',
                placeItems: 'center',
                padding: 0,
                border: 0,
                background: 'none',
                scrollSnapAlign: 'center',
                cursor: 'pointer',
              }}
            >
              <span
                style={{
                  width: BALL,
                  height: BALL,
                  borderRadius: 999,
                  ...ball,
                  transform: on ? 'none' : 'scale(0.72)',
                  opacity: on ? 1 : 0.75,
                  transition: 'transform 180ms, opacity 180ms',
                }}
              />
            </button>
          );
        })}
      </fieldset>
      <span data-testid="paint-name" style={{ fontSize: 14, color: `${ink}0.8)` }}>
        {shipColour(colour).name}
      </span>
    </>
  );
}

function Row({ children, gap = 8 }: { children: ReactNode; gap?: number }) {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap }}>
      {children}
    </div>
  );
}

/** A neon colour: a short lit tube. */
function Light({
  name,
  hex,
  on,
  onPick,
}: {
  name: string;
  hex: string;
  on: boolean;
  onPick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={`${name} neon`}
      aria-pressed={on}
      onClick={onPick}
      style={{
        display: 'grid',
        placeItems: 'center',
        width: 44,
        height: 44,
        padding: 0,
        border: 0,
        background: 'none',
        cursor: 'pointer',
      }}
    >
      <span
        style={{
          width: on ? 36 : 24,
          height: 4,
          borderRadius: 999,
          background: hex,
          boxShadow: `0 0 ${on ? 16 : 8}px ${hex}`,
          opacity: on ? 1 : 0.7,
          transition: 'width 180ms',
        }}
      />
    </button>
  );
}

function Pick({ name, on, onPick }: { name: string; on: boolean; onPick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onPick}
      style={{
        border: `1px solid ${on ? GOLD : `${ink}0.3)`}`,
        background: on ? 'rgba(196,160,96,0.18)' : 'rgba(28,20,14,0.55)',
        color: `${ink}0.92)`,
        fontFamily: serif,
        borderRadius: 999,
        minHeight: 40,
        padding: '8px 12px',
        fontSize: 14,
        cursor: 'pointer',
      }}
    >
      {name}
    </button>
  );
}
