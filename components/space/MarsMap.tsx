'use client';

/**
 * The map of Mars (docs/specs/drive-mars-map.md): a hologram that rises from the detective's belt
 * buckle over the game, which stands still behind it. You are the pulsing ring. Tap a name to read
 * what the place is and how far.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { drawMarsHolo } from '@/components/space/mars-holo';
import { holoTags, holoView, onHolo, tagFont } from '@/lib/art/mars-holo';
import { MARS_PLACES, type MarsSide, type MarsSpot, sayWay, wayTo } from '@/lib/art/mars-places';

const TONE: Record<MarsSide, string> = { rebels: '#ffb39c', rich: '#ffe08a', open: '#ffeccd' };
const SHADE = '0 0 4px #140a06, 0 0 8px #140a06, 0 1px 12px #140a06';
const serif = 'var(--font-serif), Georgia, serif';
const groovy = 'var(--font-groovy), Georgia, serif';
/** Sharper than this only costs a phone time. */
const SHARP = 2;

const STYLE = `
@keyframes mars-rise { from { opacity: 0; transform: scale(0.2, 0.05); } 60% { opacity: 1; } }
@keyframes mars-pulse { from { transform: scale(0.35); opacity: 1; } to { transform: scale(1.5); opacity: 0; } }
@keyframes mars-in { from { opacity: 0; } }
.mars-rise { animation: mars-rise 620ms cubic-bezier(0.2, 0.9, 0.3, 1); }
.mars-in { animation: mars-in 300ms 420ms backwards; }
.mars-pulse { animation: mars-pulse 1.9s ease-out infinite; }
@media (prefers-reduced-motion: reduce) {
  .mars-rise, .mars-in { animation: none; }
  .mars-pulse { animation: none; opacity: 0.6; }
}`;

export default function MarsMap({
  you,
  found,
  onClose,
}: {
  you: MarsSpot | null;
  /** The ids of the places found so far. */
  found: readonly string[];
  onClose: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [size, setSize] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }));
  const [picked, setPicked] = useState<string | null>(null);
  const view = useMemo(() => holoView(size.w, size.h), [size]);
  const places = useMemo(() => MARS_PLACES.filter((p) => found.includes(p.id)), [found]);
  const tags = useMemo(() => holoTags(view, places, you), [view, places, you]);

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  useEffect(() => {
    closeRef.current?.focus();
    const fit = () => setSize({ w: window.innerWidth, h: window.innerHeight });
    const key = (e: KeyboardEvent) => {
      if (e.repeat || (e.key !== 'Escape' && e.key.toLowerCase() !== 'n')) return;
      e.preventDefault();
      onCloseRef.current();
    };
    window.addEventListener('resize', fit);
    window.addEventListener('keydown', key);
    return () => {
      window.removeEventListener('resize', fit);
      window.removeEventListener('keydown', key);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const sharp = Math.min(SHARP, window.devicePixelRatio || 1);
    canvas.width = Math.round(view.w * sharp);
    canvas.height = Math.round(view.h * sharp);
    ctx.scale(sharp, sharp);
    drawMarsHolo(ctx, view, places, you);
    // Each name on its own thread of light.
    for (const t of tags) {
      const g = ctx.createLinearGradient(0, t.at[1], 0, t.foot[1] + 0.1);
      g.addColorStop(0, 'rgba(255,240,210,0.9)');
      g.addColorStop(1, 'rgba(255,200,130,0.2)');
      ctx.strokeStyle = g;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(t.at[0], t.at[1]);
      ctx.lineTo(t.foot[0], t.foot[1]);
      ctx.stroke();
    }
  }, [view, places, tags, you]);

  const place = places.find((p) => p.id === picked);
  const wide = view.w > view.h;
  const at = you && onHolo(view, you.x, you.z);
  // The way you face, as it lies on the slanted map.
  const ahead =
    you && onHolo(view, you.x + Math.sin(you.yaw) * 200, you.z + Math.cos(you.yaw) * 200);
  const turn = at && ahead ? Math.atan2(ahead[1] - at[1], ahead[0] - at[0]) : 0;

  return (
    <div
      role="dialog"
      aria-modal
      aria-label="Map of Mars"
      data-testid="mars-map"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1400,
        overflow: 'hidden',
        background:
          'radial-gradient(ellipse at 50% 60%, rgba(58,29,17,0.72), rgba(16,8,5,0.93) 75%)',
        // The game's buttons melt into the dark; the game stands still, so this costs nothing.
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        color: '#F5ECDC',
        fontFamily: serif,
        touchAction: 'none',
        userSelect: 'none',
        WebkitUserSelect: 'none',
      }}
    >
      <style>{STYLE}</style>
      <div
        className="mars-rise"
        style={{ position: 'absolute', inset: 0, transformOrigin: `50% ${view.base}px` }}
      >
        <canvas
          ref={canvasRef}
          aria-hidden
          style={{ width: '100%', height: '100%', display: 'block' }}
        />
      </div>
      <div className="mars-in" style={{ position: 'absolute', inset: 0 }}>
        {at && (
          <div
            data-testid="you"
            style={{ position: 'absolute', left: at[0], top: at[1], pointerEvents: 'none' }}
          >
            {[0, 0.95].map((late) => (
              <span
                key={late}
                className="mars-pulse"
                style={{
                  position: 'absolute',
                  left: -24,
                  top: -24 * view.flat,
                  width: 48,
                  height: 48 * view.flat,
                  borderRadius: '50%',
                  border: '2px solid #fffaf0',
                  boxShadow: '0 0 12px #ffd9a0',
                  animationDelay: `${late}s`,
                }}
              />
            ))}
            <svg
              aria-hidden
              width={24}
              height={24}
              viewBox="-12 -12 24 24"
              style={{ position: 'absolute', left: -12, top: -12, overflow: 'visible' }}
            >
              <path
                d="M10 0L-6 7L-3 0L-6 -7Z"
                transform={`rotate(${(turn * 180) / Math.PI})`}
                fill="#fffaf0"
                stroke="#5C3018"
                strokeWidth={1.5}
                strokeLinejoin="round"
              />
            </svg>
            <span
              style={{
                position: 'absolute',
                left: 16,
                top: 4,
                fontSize: 16,
                fontStyle: 'italic',
                textShadow: SHADE,
              }}
            >
              you
            </span>
          </div>
        )}
        {tags.map(({ place: p, at: [x, y], named }) => (
          <button
            key={p.id}
            type="button"
            aria-label={p.name}
            aria-pressed={picked === p.id}
            onClick={() => setPicked((now) => (now === p.id ? null : p.id))}
            style={{
              position: 'absolute',
              left: x,
              top: y,
              transform: 'translate(-50%, -50%)',
              minWidth: 32,
              height: 32,
              padding: '0 4px',
              border: 0,
              background: 'none',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              fontFamily: groovy,
              fontSize: tagFont(view),
              lineHeight: 1.2,
              color: TONE[p.side],
              textDecoration: picked === p.id ? 'underline' : 'none',
              textUnderlineOffset: 4,
              textShadow: SHADE,
            }}
          >
            {named ? (
              p.name
            ) : (
              <span
                aria-hidden
                style={{
                  display: 'inline-block',
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  background: TONE[p.side],
                }}
              />
            )}
          </button>
        ))}
      </div>
      <header
        style={{
          position: 'absolute',
          top: 'calc(16px + env(safe-area-inset-top))',
          left: 16,
          width: wide ? 'min(20vw, 320px)' : 'calc(100% - 32px)',
          textAlign: wide ? 'left' : 'center',
          pointerEvents: 'none',
        }}
      >
        <h2
          style={{
            margin: 0,
            fontFamily: 'var(--font-glow), Georgia, serif',
            fontWeight: 400,
            fontSize: 32,
            lineHeight: 1.2,
            color: '#ffd696',
          }}
        >
          Mars
        </h2>
        <p style={{ margin: '4px 0 0', fontSize: 14, lineHeight: 1.5 }}>
          {`${places.length} of ${MARS_PLACES.length} places found`}
        </p>
        <p
          aria-live="polite"
          data-testid="about"
          style={{ margin: '4px 0 0', fontSize: 14, lineHeight: 1.5, minHeight: 42 }}
        >
          {place
            ? `${place.name}${you ? `, ${sayWay(wayTo(place, you))} away` : ''}. ${place.line}`
            : 'Places light up when you reach them. Tap one to read it.'}
        </p>
      </header>
      <button
        ref={closeRef}
        type="button"
        onClick={onClose}
        style={{
          position: 'absolute',
          ...(wide
            ? { right: 16, bottom: 'calc(16px + env(safe-area-inset-bottom))' }
            : {
                left: '50%',
                transform: 'translateX(-50%)',
                bottom: 'calc(24px + env(safe-area-inset-bottom))',
              }),
          minHeight: 44,
          padding: '8px 24px',
          borderRadius: 999,
          border: '1px solid rgba(245,236,220,0.45)',
          background: 'rgba(28,20,14,0.7)',
          color: '#F5ECDC',
          fontFamily: serif,
          fontSize: 16,
          cursor: 'pointer',
        }}
      >
        Close
      </button>
    </div>
  );
}
