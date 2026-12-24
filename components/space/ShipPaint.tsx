/**
 * The paint choice under your ship (docs/specs/drive-space.md, "Round 23"), in the launch menu and
 * at the mothership's pod: sixteen shades, light over deep, a clean or a worn finish,
 * and the windows. A tap paints the ship at once.
 */

import {
  SHIP_COLOURS,
  SHIP_GLASSES,
  SHIP_WEARS,
  type ShipLook,
  shipColour,
} from '@/lib/art/space-paint';

const ink = 'rgba(245,236,220,';
const GOLD = '#C4A060';
const serif = 'var(--font-serif), Georgia, serif';

/** Chrome is a mirror, so its dot shows a band of light; the rest are their own colour. */
const dot = (id: string, hex: string) =>
  id === 'chrome' ? 'linear-gradient(160deg, #f5ecdc 20%, #77716a 52%, #d8d2c8 60%)' : hex;

export function ShipPaint({
  look,
  onChange,
}: {
  look: ShipLook;
  onChange: (look: ShipLook) => void;
}) {
  return (
    <div style={{ display: 'grid', justifyItems: 'center', gap: 8, fontFamily: serif }}>
      <fieldset
        aria-label="Ship colour"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(8, 40px)',
          border: 0,
          margin: 0,
          padding: 0,
          minWidth: 0,
        }}
      >
        {SHIP_COLOURS.map((c) => {
          const on = c.id === look.colour;
          return (
            <button
              key={c.id}
              type="button"
              aria-label={c.name}
              aria-pressed={on}
              onClick={() => onChange({ ...look, colour: c.id })}
              style={{
                display: 'grid',
                placeItems: 'center',
                width: 40,
                height: 40,
                padding: 0,
                border: 0,
                background: 'none',
                cursor: 'pointer',
              }}
            >
              <span
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: 999,
                  background: dot(c.id, c.hex),
                  border: `1px solid ${ink}0.35)`,
                  outline: on ? `2px solid ${GOLD}` : 'none',
                  outlineOffset: 3,
                }}
              />
            </button>
          );
        })}
      </fieldset>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span
          data-testid="paint-name"
          style={{ fontSize: 14, minWidth: 88, textAlign: 'right', color: `${ink}0.8)` }}
        >
          {shipColour(look.colour).name}
        </span>
        {SHIP_WEARS.map((w) => (
          <Pick
            key={w.id}
            name={w.name}
            on={w.id === look.wear}
            onPick={() => onChange({ ...look, wear: w.id })}
          />
        ))}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ fontSize: 14, color: `${ink}0.8)` }}>Windows</span>
        {SHIP_GLASSES.map((w) => (
          <Pick
            key={w.id}
            name={w.name}
            on={w.id === look.glass}
            onPick={() => onChange({ ...look, glass: w.id })}
          />
        ))}
      </div>
    </div>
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
        padding: '8px 16px',
        fontSize: 14,
        cursor: 'pointer',
      }}
    >
      {name}
    </button>
  );
}
