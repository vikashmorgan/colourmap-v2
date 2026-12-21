'use client';

/**
 * Your three guns as warm glowing rings (his picture, 2026-12-21: the "low kick, mid snare,
 * hi-hats … those 3 rings … for the types of laser that you use"): each gun a dark ring with a
 * glow inside; the gun in hand burns bright, the others smoulder. Tap one to take it; tap the one
 * in hand to change its choice (asked 2026-12-21: "different types of attacks for each, and you can
 * choose that"). A pattern to reuse for menus elsewhere (Sky Maps).
 */

import { type ModId, WEAPONS, type WeaponId } from '@/lib/art/space';
import { DEFAULT_MODS, modName } from '@/lib/art/space-arms';

export interface WeaponRingsProps {
  weapon: WeaponId;
  /** The choice inside each gun, shown under its name. */
  mods?: Record<WeaponId, ModId>;
  onPick(id: WeaponId): void;
  /** Tapping the gun in hand: its next choice. */
  onMod?(): void;
  /** Ring width in pixels. */
  size?: number;
  /** Rings only, with just the gun in hand named under them (the calm phone screen). */
  compact?: boolean;
}

export function WeaponRings({
  weapon,
  mods = DEFAULT_MODS,
  onPick,
  onMod,
  size = 44,
  compact = false,
}: WeaponRingsProps) {
  const active = WEAPONS.find((w) => w.id === weapon);
  return (
    <fieldset
      aria-label="Guns"
      style={{
        display: compact ? 'grid' : 'flex',
        justifyItems: 'center',
        gap: compact ? 4 : 12,
        border: 'none',
        margin: 0,
        padding: 0,
      }}
    >
      <div style={{ display: 'flex', gap: compact ? 10 : 12 }}>
        {WEAPONS.map((w) => {
          const on = w.id === weapon;
          return (
            <button
              key={w.id}
              type="button"
              aria-pressed={on}
              aria-label={`${w.name}: ${modName(mods[w.id])}`}
              title={on ? 'Tap again to change' : undefined}
              onClick={() => (on && onMod ? onMod() : onPick(w.id))}
              style={{
                display: 'grid',
                justifyItems: 'center',
                gap: 4,
                background: 'none',
                border: 'none',
                padding: 0,
                cursor: 'pointer',
                color: '#F5ECDC',
                font: 'inherit',
              }}
            >
              <span
                style={{
                  width: size,
                  height: size,
                  borderRadius: 999,
                  border: `2px solid ${on ? '#ffc890' : 'rgba(255,138,58,0.55)'}`,
                  background: on
                    ? 'radial-gradient(circle, #fff3e0 0%, #ffb070 38%, rgba(224,68,42,0.5) 62%, rgba(40,14,8,0.8) 100%)'
                    : 'radial-gradient(circle, rgba(255,106,42,0.45) 0%, rgba(90,30,16,0.6) 55%, rgba(20,10,6,0.85) 100%)',
                  boxShadow: on ? '0 0 16px rgba(255,138,58,0.8)' : '0 0 6px rgba(255,90,40,0.35)',
                  transition: 'box-shadow 200ms ease, background 200ms ease',
                }}
              />
              {!compact && (
                <>
                  <span style={{ fontSize: 12, letterSpacing: 2, fontWeight: on ? 700 : 400 }}>
                    {w.name.toUpperCase()}
                  </span>
                  <span style={{ fontSize: 12, letterSpacing: 1, opacity: 0.6, marginTop: -4 }}>
                    {modName(mods[w.id])}
                  </span>
                </>
              )}
            </button>
          );
        })}
      </div>
      {compact && active && (
        <span
          data-testid="gun-name"
          style={{ fontSize: 12, letterSpacing: 2, color: '#F5ECDC', opacity: 0.8 }}
        >
          {active.name.toUpperCase()} · {modName(mods[active.id])}
        </span>
      )}
    </fieldset>
  );
}
