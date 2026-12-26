'use client';

/**
 * Your attacks, all of them in sight (his picture, 2026-12-21: "those 3 rings … for the types of
 * laser that you use"; and 2026-12-24: "right now I just have 3 attacks … I don't know how I move to
 * the other ones"). Three warm glowing rings are the guns, each with its name; over them, by name,
 * the three attacks of the gun in hand. One tap takes a gun, one tap takes an attack: nothing hides
 * behind a second tap. A pattern to reuse for menus elsewhere (Sky Maps).
 */

import { type ModId, WEAPONS, type WeaponId } from '@/lib/art/space';
import { DEFAULT_MODS, MODS, modName } from '@/lib/art/space-arms';
import { tap } from '@/lib/hooks/tap';

export interface WeaponRingsProps {
  weapon: WeaponId;
  /** The attack chosen inside each gun. */
  mods?: Record<WeaponId, ModId>;
  onPick(id: WeaponId): void;
  /** Takes one of the attacks of the gun in hand. */
  onMod(id: ModId): void;
  /** Ring width in pixels. */
  size?: number;
}

const INK = '#F5ECDC';
const columns = {
  display: 'grid',
  gridTemplateColumns: 'repeat(3, 76px)',
  gap: 4,
  border: 'none',
  margin: 0,
  padding: 0,
  minWidth: 0,
} as const;
const shade = '0 1px 3px rgba(11,9,7,0.9)';

export function WeaponRings({
  weapon,
  mods = DEFAULT_MODS,
  onPick,
  onMod,
  size = 38,
}: WeaponRingsProps) {
  const gun = WEAPONS.find((w) => w.id === weapon) ?? WEAPONS[0];
  return (
    <div style={{ display: 'grid', gap: 6 }}>
      <fieldset aria-label={`${gun.name}: attacks`} style={columns}>
        {MODS[weapon].map((m) => {
          const on = m.id === mods[weapon];
          return (
            <button
              key={m.id}
              type="button"
              aria-pressed={on}
              {...tap(() => onMod(m.id))}
              style={{
                height: 36,
                padding: 0,
                borderRadius: 999,
                border: `1px solid ${on ? '#ffc890' : 'rgba(245,236,220,0.35)'}`,
                background: on ? '#ffb878' : 'rgba(28,20,14,0.6)',
                color: on ? '#5C3018' : INK,
                font: 'inherit',
                fontSize: 14,
                fontWeight: on ? 700 : 400,
                cursor: 'pointer',
                touchAction: 'none',
              }}
            >
              {m.name}
            </button>
          );
        })}
      </fieldset>
      <fieldset aria-label="Guns" style={columns}>
        {WEAPONS.map((w) => {
          const on = w.id === weapon;
          return (
            <button
              key={w.id}
              type="button"
              aria-pressed={on}
              aria-label={`${w.name}: ${modName(mods[w.id])}`}
              {...tap(() => onPick(w.id))}
              style={{
                display: 'grid',
                justifyItems: 'center',
                gap: 4,
                background: 'none',
                border: 'none',
                padding: 0,
                cursor: 'pointer',
                color: INK,
                font: 'inherit',
                touchAction: 'none',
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
              <span style={{ fontSize: 14, fontWeight: on ? 700 : 400, textShadow: shade }}>
                {w.name}
              </span>
            </button>
          );
        })}
      </fieldset>
    </div>
  );
}
