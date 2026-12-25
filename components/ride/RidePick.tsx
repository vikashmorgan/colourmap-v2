import Link from 'next/link';

/** What you can ride over the dunes, each with its own page (docs/specs/drive-velo.md). */
export const RIDES = [
  { id: 'lizard', name: 'Lizard', href: '/geometry-field/ride' },
  { id: 'velo', name: 'Bicycle', href: '/petit-velo' },
] as const;
export type RideId = (typeof RIDES)[number]['id'];

const ink = 'rgba(245,236,220,';

/** Choose your ride: the one you are on is lit. */
export default function RidePick({ on }: { on: RideId }) {
  return (
    <nav aria-label="Your ride" style={{ display: 'flex', gap: 8 }}>
      {RIDES.map((r) => (
        <Link
          key={r.id}
          href={r.href}
          aria-current={r.id === on ? 'page' : undefined}
          style={{
            border: `1px solid ${ink}0.35)`,
            background: r.id === on ? '#F5ECDC' : 'rgba(28,20,14,0.6)',
            color: r.id === on ? '#5C3018' : `${ink}0.92)`,
            borderRadius: 999,
            padding: '8px 16px',
            fontSize: 14,
            textDecoration: 'none',
            touchAction: 'manipulation',
          }}
        >
          {r.name}
        </Link>
      ))}
    </nav>
  );
}
