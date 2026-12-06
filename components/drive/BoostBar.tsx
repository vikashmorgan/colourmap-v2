/**
 * Drive's boost bar (2026-12-06: "add the boost bar that replenishes slowly"): a slim bar under the
 * speed, warm orange while there is boost, dimmed and striped while an empty bar refills
 * (lib/art/boost-tank.ts).
 */

export function BoostBar({ level, dry }: { level: number; dry: boolean }) {
  const pct = Math.round(Math.max(0, Math.min(1, level)) * 100);
  return (
    <div
      data-testid="drive-boost"
      style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 6 }}
    >
      <meter
        aria-label="Boost"
        min={0}
        max={100}
        value={pct}
        style={{ position: 'absolute', width: 1, height: 1, opacity: 0 }}
      />
      <span
        style={{
          fontSize: 9,
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
          opacity: dry ? 0.45 : 0.7,
        }}
      >
        Boost
      </span>
      <span
        style={{
          position: 'relative',
          width: 110,
          height: 6,
          borderRadius: 3,
          background: 'rgba(255,255,255,0.14)',
          overflow: 'hidden',
          boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.12)',
        }}
      >
        <span
          data-testid="drive-boost-fill"
          style={{
            position: 'absolute',
            inset: 0,
            width: `${pct}%`,
            borderRadius: 3,
            background: dry
              ? 'repeating-linear-gradient(90deg, rgba(255,170,90,0.35) 0 4px, rgba(255,170,90,0.15) 4px 8px)'
              : 'linear-gradient(90deg, #ff8a3c, #ffd36b)',
            boxShadow: dry ? 'none' : '0 0 8px rgba(255,160,70,0.6)',
            transition: 'width 0.12s linear',
          }}
        />
      </span>
    </div>
  );
}
