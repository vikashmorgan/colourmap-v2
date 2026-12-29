'use client';

/**
 * What stands on the screen of a blade fight beside its buttons (docs/specs/drive-blade.md, "The craft
 * of it"): balance over the head of whoever you face, the name of a combo as it goes off, and the card
 * with the three to remember.
 */

import { type CSSProperties, type Ref, useEffect, useRef } from 'react';
import { COMBOS, type Combo, type Press } from '@/lib/art/blade-craft';
import { standStill } from '@/lib/art/stand-still';

const ink = 'rgba(245,236,220,';
const serif = 'var(--font-serif), Georgia, serif';
const LIGHT = '#ffe2a8';

/** The balance of whoever you face, over its head; the panel moves it along. */
export function FoeBalance({ u, at }: { u: number; at: Ref<HTMLDivElement> }) {
  return (
    <div
      ref={at}
      data-testid="foe-balance"
      style={{
        position: 'absolute',
        left: '50%',
        top: '-10%',
        width: 72,
        height: 4,
        borderRadius: 4,
        transform: 'translate(-50%, -50%)',
        background: 'rgba(28,16,10,0.6)',
        opacity: u < 0.995 ? 1 : 0,
        transition: 'opacity 240ms',
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          width: `${u * 100}%`,
          height: '100%',
          margin: '0 auto',
          borderRadius: 4,
          background: LIGHT,
          boxShadow: `0 0 8px ${LIGHT}`,
          transition: 'width 120ms ease-out',
        }}
      />
    </div>
  );
}

/** Its name, opening like the light does. */
export function ComboName({ combo }: { combo: Combo }) {
  return (
    <p
      data-testid="combo"
      style={{
        position: 'absolute',
        top: '17%',
        width: '100%',
        margin: 0,
        textAlign: 'center',
        fontFamily: serif,
        fontStyle: 'italic',
        fontSize: 'clamp(32px, 9vw, 64px)',
        lineHeight: 1.2,
        color: '#FFF3DC',
        textShadow:
          '0 0 12px rgba(255,214,140,0.9), 0 0 48px rgba(255,150,60,0.8), 0 2px 12px rgba(28,12,4,0.8)',
        animation: 'fight-name 1500ms cubic-bezier(.16,.8,.3,1) both',
        pointerEvents: 'none',
      }}
    >
      <style>{`@keyframes fight-name {
        0% { opacity: 0; letter-spacing: -.06em; filter: blur(12px) }
        18% { opacity: 1; filter: blur(0) }
        70% { opacity: 1 }
        100% { opacity: 0; letter-spacing: .14em; filter: blur(4px) }
      }
      @keyframes fight-ray { 0% { transform: scaleX(0); opacity: 1 } 40% { transform: scaleX(1); opacity: 1 } 100% { transform: scaleX(1); opacity: 0 } }`}</style>
      {combo.name}
      <span
        aria-hidden
        style={{
          display: 'block',
          width: 'min(72vw, 560px)',
          height: 2,
          margin: '8px auto 0',
          background: `linear-gradient(90deg, transparent, ${LIGHT}, transparent)`,
          animation: 'fight-ray 1200ms ease-out both',
        }}
      />
    </p>
  );
}

const WORDS: Record<Press, string> = { S: 'Strike', J: 'Jump', G: 'Guard', F: 'Force' };

/** The three combos, as the buttons you press. The fight waits behind it. */
export function CombosCard({ onClose }: { onClose: () => void }) {
  const done = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    done.current?.focus();
    standStill(true);
    // Before the fight hears it: nothing pressed here is a blow.
    const key = (e: KeyboardEvent) => {
      e.stopImmediatePropagation();
      if (e.key === 'Escape') onClose();
      // The one button keeps the focus.
      if (e.key === 'Tab') e.preventDefault();
    };
    window.addEventListener('keydown', key, true);
    return () => {
      standStill(false);
      window.removeEventListener('keydown', key, true);
    };
  }, [onClose]);
  const press: CSSProperties = {
    display: 'grid',
    placeItems: 'center',
    width: 60,
    height: 60,
    flex: 'none',
    borderRadius: '50%',
    border: '1px solid rgba(242,172,58,0.7)',
    fontSize: 16,
  };
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Combos"
      onPointerDown={(e) => e.stopPropagation()}
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 4,
        overflowY: 'auto',
        touchAction: 'pan-y',
        display: 'grid',
        placeItems: 'safe center',
        padding: 16,
        background: 'rgba(16,10,7,0.72)',
      }}
    >
      <div
        style={{
          width: 'min(480px, 100%)',
          display: 'grid',
          gap: 24,
          padding: 24,
          borderRadius: 16,
          border: `1px solid ${ink}0.25)`,
          background: 'rgb(28,20,14)',
          color: '#F5ECDC',
        }}
      >
        <div style={{ display: 'grid', gap: 8 }}>
          <h2 style={{ margin: 0, fontSize: 24, fontWeight: 400, lineHeight: 1.2 }}>Combos</h2>
          <p style={{ margin: 0, fontSize: 16, lineHeight: 1.5 }}>
            Press them one after the other, without a pause.
          </p>
        </div>
        {COMBOS.map((c) => (
          <section key={c.id} aria-label={c.name} style={{ display: 'grid', gap: 8 }}>
            <h3 style={{ margin: 0, fontSize: 20, fontWeight: 400, fontStyle: 'italic' }}>
              {c.name}
            </h3>
            <ol
              style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', gap: 8 }}
              aria-label={`${c.name}, what to press`}
            >
              {[...c.keys, ...c.after].map((k, i) => (
                <li key={i} style={press}>
                  {WORDS[k]}
                </li>
              ))}
            </ol>
            <p style={{ margin: 0, fontSize: 16, lineHeight: 1.5, color: `${ink}0.8)` }}>
              {c.tells}.
            </p>
          </section>
        ))}
        <button
          ref={done}
          type="button"
          onClick={onClose}
          style={{
            justifySelf: 'start',
            padding: '8px 24px',
            borderRadius: 999,
            border: '1px solid #C4A060',
            background: 'transparent',
            color: '#F5ECDC',
            fontFamily: serif,
            fontSize: 16,
            cursor: 'pointer',
          }}
        >
          Back to the fight
        </button>
      </div>
    </div>
  );
}
