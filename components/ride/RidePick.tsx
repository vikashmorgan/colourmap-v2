import WaitLink from '@/components/WaitLink';

/** What you can travel with, each with its own page (docs/specs/drive-bike.md, "Choose your ride"). */
export const RIDES = [
  { id: 'lizard', name: 'Lizard', href: '/geometry-field/ride', line: 'Saddling the lizard' },
  { id: 'bike', name: 'Hover bikes', href: '/hover-bike', line: 'Rolling out your bike' },
  { id: 'ship', name: 'Spaceship', href: '/space-play', line: 'Out to space' },
  { id: 'velo', name: 'Bicycle', href: '/petit-velo', line: 'Pumping up the tyres' },
] as const;
export type RideId = (typeof RIDES)[number]['id'];

const ink = 'rgba(245,236,220,';

/** Choose your ride: the one you are on is lit. `change`: pressing that one offers others of its kind. */
export default function RidePick({
  on,
  change,
}: {
  on: RideId;
  change?: { label: string; open: () => void };
}) {
  const pill = (lit: boolean) => ({
    border: `1px solid ${ink}0.35)`,
    background: lit ? '#F5ECDC' : 'rgba(28,20,14,0.6)',
    color: lit ? '#5C3018' : `${ink}0.92)`,
    borderRadius: 999,
    padding: '8px 16px',
    fontFamily: 'inherit',
    fontSize: 14,
    textDecoration: 'none',
    touchAction: 'manipulation',
    cursor: 'pointer',
  });
  return (
    <nav aria-label="Your ride" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
      {RIDES.map((r) =>
        r.id === on && change ? (
          <button key={r.id} type="button" onClick={change.open} style={pill(true)}>
            {change.label}
          </button>
        ) : (
          <WaitLink
            key={r.id}
            href={r.href}
            line={r.line}
            aria-current={r.id === on ? 'page' : undefined}
            style={pill(r.id === on)}
          >
            {r.name}
          </WaitLink>
        ),
      )}
    </nav>
  );
}
