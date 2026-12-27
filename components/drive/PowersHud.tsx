'use client';

/**
 * Drive: the ship's powers on screen (docs/specs/drive-powers.md, "HUD"). Lower left: the school
 * (tap to switch, or T), the energy bar in its colour, the three power buttons with their key and
 * rank pips (dim while cooling or short of energy, lit while their effect holds), and "Tree" (P).
 * The tree: a panel down the right side (2026-12-18: "new powers open box in middle should be side"),
 * so the drive stays in view; the three schools one under the other, each power's ranks, the
 * school's level and XP, and its points to spend on the next rank.
 */

import { useEffect, useState } from 'react';
import { useKeyName } from '@/components/keys/use-keys';

import {
  canRaise,
  ENERGY,
  type Loadout,
  levelOf,
  levelProgress,
  POWER,
  type PowerId,
  pointsLeft,
  SCHOOL,
  SCHOOLS,
  type Slot,
} from '@/lib/art/ship-powers';

const font = 'var(--font-serif), Georgia, serif';
const cream = '#F5ECDC';
const panel = 'rgba(28,18,14,0.78)';

export interface PowersHudProps {
  loadout: Loadout;
  energy: number;
  ready: readonly boolean[];
  active: readonly boolean[];
  onFire?: (slot: Slot) => void;
  onSwitch?: () => void;
  onTree?: () => void;
  /** The phone layout: big round buttons low on the right, for the thumb (no key letters). */
  touch?: boolean;
}

/** Whether the screen is driven by touch (a phone or tablet): the thumb layout. */
export function useTouchLayout(): boolean {
  const [touch, setTouch] = useState(false);
  useEffect(() => {
    const q = window.matchMedia?.('(pointer: coarse)');
    if (!q) return;
    setTouch(q.matches);
    const on = (e: MediaQueryListEvent) => setTouch(e.matches);
    q.addEventListener?.('change', on);
    return () => q.removeEventListener?.('change', on);
  }, []);
  return touch;
}

/** Whether the screen is short (a phone on its side): the powers then sit in one low row, clear
 * of the track menu at the top right and the site's round button and bar at the bottom right. */
export function useShortScreen(): boolean {
  const [short, setShort] = useState(false);
  useEffect(() => {
    const measure = () => setShort(window.innerHeight < 520);
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);
  return short;
}

/** A tap on a power button is not a steer (the game steers by touching either half of the
 * screen), and fires at once on the press. */
const press = (fn?: () => void) => (e: React.PointerEvent) => {
  e.stopPropagation();
  e.preventDefault();
  fn?.();
};

/** Where each key's button sits in the thumb cluster (from its lower right), and its size. Upright:
 * a fan around the thumb. On its side: one row, J rightmost. */
const THUMB: { right: number; bottom: number; size: number }[] = [
  { right: 0, bottom: 0, size: 76 },
  { right: 88, bottom: 8, size: 60 },
  { right: 8, bottom: 88, size: 60 },
];
const ROW: { right: number; bottom: number; size: number }[] = [
  { right: 0, bottom: 0, size: 64 },
  { right: 72, bottom: 6, size: 52 },
  { right: 132, bottom: 6, size: 52 },
];
/** The row's width (L's left edge) and the room it leaves at the right for the site's own button. */
const ROW_WIDTH = 184;
const SITE_BUTTON_ROOM = 88;

function ThumbPowers({ loadout, energy, ready, active, onFire, onSwitch }: PowersHudProps) {
  const sc = SCHOOL[loadout.school];
  const short = useShortScreen();
  const spots = short ? ROW : THUMB;
  return (
    <div
      data-testid="drive-powers"
      data-layout={short ? 'touch-row' : 'touch'}
      style={{
        position: 'absolute',
        right: short ? SITE_BUTTON_ROOM : 12,
        bottom: short ? 56 : 132,
        width: short ? ROW_WIDTH : 180,
        height: short ? 120 : 200,
        fontFamily: font,
        color: cream,
        pointerEvents: 'none',
      }}
    >
      <button
        type="button"
        data-testid="drive-powers-school"
        aria-label={`${sc.name}: tap to switch school`}
        onPointerDown={press(onSwitch)}
        style={{
          position: 'absolute',
          right: 0,
          top: 0,
          padding: short ? '4px 10px' : '8px 12px',
          borderRadius: 999,
          background: panel,
          fontFamily: font,
          fontSize: short ? 13 : 14,
          cursor: 'pointer',
          touchAction: 'none',
          userSelect: 'none',
          whiteSpace: 'nowrap',
          pointerEvents: 'auto',
          border: `1px solid ${sc.colour}88`,
          color: sc.colour,
          fontWeight: 700,
        }}
      >
        {sc.name} ↻
      </button>
      <div
        data-testid="drive-powers-energy"
        style={{
          position: 'absolute',
          right: 0,
          top: short ? 36 : 44,
          width: short ? ROW_WIDTH : 148,
          height: 4,
          borderRadius: 2,
          background: 'rgba(245,236,220,0.12)',
          overflow: 'hidden',
        }}
      >
        <meter
          aria-label="Energy"
          min={0}
          max={ENERGY.MAX}
          value={energy}
          style={{ position: 'absolute', width: 1, height: 1, opacity: 0 }}
        />
        <div
          style={{
            width: `${(energy / ENERGY.MAX) * 100}%`,
            height: '100%',
            background: `linear-gradient(90deg, ${sc.glow}, ${sc.colour})`,
          }}
        />
      </div>
      {sc.powers.map((p, slot) => {
        const at = spots[slot];
        const lit = active[slot];
        const can = ready[slot];
        return (
          <button
            key={p}
            type="button"
            data-testid={`drive-power-${p}`}
            aria-label={`${POWER[p].name}, ${POWER[p].cost} energy`}
            onPointerDown={press(() => onFire?.(slot as Slot))}
            onContextMenu={(e) => e.preventDefault()}
            style={{
              position: 'absolute',
              right: at.right,
              bottom: at.bottom,
              width: at.size,
              height: at.size,
              borderRadius: '50%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 4,
              padding: 0,
              background: lit ? 'rgba(60,32,20,0.92)' : panel,
              border: `2px solid ${lit || can ? sc.colour : 'rgba(245,236,220,0.15)'}`,
              boxShadow: lit ? `0 0 20px ${sc.glow}` : 'none',
              opacity: can || lit ? 1 : 0.5,
              cursor: 'pointer',
              touchAction: 'none',
              userSelect: 'none',
              pointerEvents: 'auto',
              WebkitTapHighlightColor: 'transparent',
            }}
          >
            <PowerSymbol power={p} size={slot === 0 ? (short ? 28 : 32) : short ? 22 : 26} />
            <Pips rank={loadout.ranks[p]} colour={sc.colour} />
          </button>
        );
      })}
    </div>
  );
}

/** Each power's own symbol, drawn in its school's colour. */
export function PowerSymbol({ power, size = 22 }: { power: PowerId; size?: number }) {
  const c = SCHOOL[POWER[power].school].colour;
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: c,
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  };
  const d: Record<PowerId, React.ReactNode> = {
    bolt: <path d="M13 2L5 13h6l-2 9 9-12h-6l1-8z" />,
    shock: (
      <>
        <path d="M12 8v8" />
        <path d="M10 12H6l-2 2 2 2-3 2M14 12h4l2-2-2-2 3-2" />
      </>
    ),
    ring: (
      <>
        <circle cx="12" cy="12" r="8" strokeDasharray="3 2" />
        <path d="M12 9l-2 3h4l-2 3" />
      </>
    ),
    fireball: (
      <>
        <circle cx="15" cy="12" r="4.5" />
        <path d="M10.5 10H3M10.5 14H5M11 12H2" />
      </>
    ),
    flame: (
      <>
        <path d="M3 12h4" strokeWidth={3} />
        <path d="M8 12c4-1 7-4 13-5M8 12c4 1 7 4 13 5M8 12h12" />
      </>
    ),
    blaze: <path d="M12 2c2 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 3 3 5 1-2 1-6 1-9z" />,
    rail: (
      <>
        <path d="M2 12h20" strokeWidth={2.6} />
        <circle cx="4" cy="12" r="1.8" fill={c} />
      </>
    ),
    prism: (
      <>
        <path d="M4 12l7-4v8z" />
        <path d="M11 12l10-6M11 12h10M11 12l10 6" />
      </>
    ),
    drone: (
      <>
        <circle cx="8" cy="8" r="3" />
        <path d="M10.5 9.5L21 18" strokeWidth={2.2} />
        <circle cx="12" cy="14" r="8" strokeDasharray="2 3" opacity={0.6} />
      </>
    ),
  };
  return <svg {...common}>{d[power]}</svg>;
}

function Pips({ rank, colour }: { rank: number; colour: string }) {
  return (
    <span style={{ display: 'inline-flex', gap: 2 }} role="img" aria-label={`Rank ${rank}`}>
      {[1, 2, 3].map((r) => (
        <span
          key={r}
          style={{
            width: 4,
            height: 4,
            borderRadius: 2,
            background: r <= rank ? colour : 'rgba(245,236,220,0.2)',
          }}
        />
      ))}
    </span>
  );
}

export function PowersHud(props: PowersHudProps) {
  const nameOf = useKeyName('drive');
  if (props.touch) return <ThumbPowers {...props} />;
  const { loadout, energy, ready, active, onFire, onSwitch, onTree } = props;
  const sc = SCHOOL[loadout.school];
  return (
    <div
      data-testid="drive-powers"
      style={{
        position: 'absolute',
        left: 16,
        bottom: 224,
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        fontFamily: font,
        color: cream,
        fontSize: 13,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <button
          type="button"
          data-testid="drive-powers-school"
          onClick={onSwitch}
          title="Switch school (T)"
          style={{
            padding: '4px 12px',
            borderRadius: 999,
            border: `1px solid ${sc.colour}`,
            background: panel,
            color: sc.colour,
            fontFamily: font,
            fontSize: 13,
            fontWeight: 700,
            letterSpacing: 1,
            cursor: 'pointer',
            boxShadow: `0 0 12px ${sc.glow}55`,
          }}
        >
          {sc.name} <span style={{ opacity: 0.6, fontWeight: 400 }}>· {nameOf('school')}</span>
        </button>
        <button
          type="button"
          data-testid="drive-powers-tree"
          onClick={onTree}
          title="Skill tree (P)"
          style={{
            padding: '4px 12px',
            borderRadius: 999,
            border: '1px solid rgba(245,236,220,0.3)',
            background: panel,
            color: cream,
            fontFamily: font,
            fontSize: 13,
            cursor: 'pointer',
          }}
        >
          Tree <span style={{ opacity: 0.6 }}>· {nameOf('tree')}</span>
        </button>
      </div>
      <div
        data-testid="drive-powers-energy"
        style={{
          width: 176,
          height: 8,
          borderRadius: 4,
          background: 'rgba(245,236,220,0.12)',
          overflow: 'hidden',
        }}
      >
        <meter
          aria-label="Energy"
          min={0}
          max={ENERGY.MAX}
          value={energy}
          style={{ position: 'absolute', width: 1, height: 1, opacity: 0 }}
        />
        <div
          style={{
            width: `${(energy / ENERGY.MAX) * 100}%`,
            height: '100%',
            background: `linear-gradient(90deg, ${sc.glow}, ${sc.colour})`,
            boxShadow: `0 0 8px ${sc.glow}`,
          }}
        />
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        {sc.powers.map((p, slot) => {
          const lit = active[slot];
          const can = ready[slot];
          return (
            <button
              key={p}
              type="button"
              data-testid={`drive-power-${p}`}
              title={`${POWER[p].name} (${nameOf(`power${slot + 1}`)}) · ${POWER[p].cost} energy`}
              onClick={() => onFire?.(slot as Slot)}
              style={{
                position: 'relative',
                width: 52,
                height: 56,
                borderRadius: 12,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 4,
                background: lit ? 'rgba(60,32,20,0.9)' : panel,
                border: `1.5px solid ${lit || can ? sc.colour : 'rgba(245,236,220,0.15)'}`,
                boxShadow: lit ? `0 0 16px ${sc.glow}` : can ? `0 0 8px ${sc.glow}44` : 'none',
                opacity: can || lit ? 1 : 0.5,
                cursor: 'pointer',
                padding: 0,
                fontFamily: font,
              }}
            >
              <PowerSymbol power={p} />
              <Pips rank={loadout.ranks[p]} colour={sc.colour} />
              <span
                style={{
                  position: 'absolute',
                  left: 4,
                  top: 2,
                  fontSize: 13,
                  fontWeight: 700,
                  color: cream,
                }}
              >
                {nameOf(`power${slot + 1}`)}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export interface PowerTreeProps {
  loadout: Loadout;
  /** On a phone: no key letters, a bigger Close. */
  touch?: boolean;
  onRaise?: (p: PowerId) => void;
  onClose?: () => void;
}

/** The skill tree: every school's powers and ranks, its level and points. */
export function PowerTree({ loadout, onRaise, onClose, touch }: PowerTreeProps) {
  const nameOf = useKeyName('drive');
  return (
    <div
      data-testid="drive-power-tree"
      role="dialog"
      aria-label="Skill tree"
      onPointerDown={(e) => e.stopPropagation()}
      style={{
        position: 'absolute',
        top: 0,
        right: 0,
        bottom: 0,
        width: 'min(380px, 88vw)',
        fontFamily: font,
        color: cream,
        zIndex: 20,
        overflowY: 'auto',
        background: 'rgba(32,20,16,0.92)',
        borderLeft: '1px solid rgba(196,160,96,0.5)',
        boxShadow: '-12px 0 32px rgba(20,12,10,0.45)',
        backdropFilter: 'blur(6px)',
      }}
    >
      <div style={{ padding: 16 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'baseline',
            marginBottom: 16,
          }}
        >
          <div style={{ fontSize: 24, color: '#C4A060', letterSpacing: 1 }}>Skill tree</div>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'none',
              border: '1px solid rgba(245,236,220,0.3)',
              borderRadius: 999,
              color: cream,
              padding: touch ? '8px 16px' : '4px 12px',
              fontFamily: font,
              fontSize: touch ? 16 : 13,
              cursor: 'pointer',
            }}
          >
            {touch ? 'Close' : `Close · ${nameOf('tree')}`}
          </button>
        </div>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr',
            gap: 12,
          }}
        >
          {SCHOOLS.map((s) => {
            const sc = SCHOOL[s];
            const xp = Math.floor(loadout.xp[s]);
            const prog = levelProgress(xp);
            const pts = pointsLeft(loadout, s);
            return (
              <section
                key={s}
                data-testid={`drive-tree-${s}`}
                style={{
                  border: `1px solid ${sc.glow}88`,
                  borderRadius: 12,
                  padding: 16,
                  background: s === loadout.school ? 'rgba(60,36,24,0.6)' : 'transparent',
                }}
              >
                <div style={{ fontSize: 20, color: sc.colour, marginBottom: 4 }}>{sc.name}</div>
                <div style={{ fontSize: 13, opacity: 0.8 }}>
                  Level {levelOf(xp)} · {prog.next ? `${xp} / ${prog.next} XP` : `${xp} XP · top`}
                </div>
                <div
                  style={{
                    height: 4,
                    borderRadius: 2,
                    background: 'rgba(245,236,220,0.12)',
                    margin: '8px 0',
                  }}
                >
                  <div
                    style={{
                      width: `${prog.k * 100}%`,
                      height: '100%',
                      borderRadius: 2,
                      background: sc.colour,
                    }}
                  />
                </div>
                <div style={{ fontSize: 13, marginBottom: 12, color: pts > 0 ? sc.colour : cream }}>
                  {pts} {pts === 1 ? 'point' : 'points'} to spend
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {sc.powers.map((p, slot) => {
                    const rank = loadout.ranks[p];
                    const can = canRaise(loadout, p);
                    return (
                      <div key={p} style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                        <div style={{ paddingTop: 2 }}>
                          <PowerSymbol power={p} size={24} />
                        </div>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: 14, fontWeight: 700 }}>
                            {POWER[p].name}{' '}
                            {!touch && (
                              <span style={{ opacity: 0.6, fontWeight: 400 }}>
                                {nameOf(`power${slot + 1}`)}
                              </span>
                            )}
                          </div>
                          {POWER[p].ranks.map((txt, n) => (
                            <div
                              key={txt}
                              style={{
                                fontSize: 13,
                                lineHeight: 1.5,
                                opacity: n < rank ? 1 : 0.45,
                                color: n < rank ? sc.colour : cream,
                              }}
                            >
                              {n + 1}. {txt}
                            </div>
                          ))}
                        </div>
                        {rank < 3 && (
                          <button
                            type="button"
                            data-testid={`drive-raise-${p}`}
                            disabled={!can}
                            onClick={() => onRaise?.(p)}
                            style={{
                              padding: '4px 8px',
                              borderRadius: 8,
                              border: `1px solid ${can ? sc.colour : 'rgba(245,236,220,0.2)'}`,
                              background: can ? `${sc.glow}33` : 'transparent',
                              color: can ? sc.colour : 'rgba(245,236,220,0.4)',
                              fontFamily: font,
                              fontSize: 13,
                              cursor: can ? 'pointer' : 'default',
                            }}
                          >
                            Rank {rank + 1}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
        <div style={{ fontSize: 13, opacity: 0.7, marginTop: 16, lineHeight: 1.5 }}>
          Every point of life your powers take is 1 XP for that school. Each level gives a point to
          spend on the next rank.
        </div>
      </div>
    </div>
  );
}
