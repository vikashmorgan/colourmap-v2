/**
 * Who stands where at the end of a race (docs/specs/drive-race-finale.md): the winners are those who
 * came in first, second and third, and each has a crew of four below. Names are files of
 * public/models/party; the robots themselves are in components/space/party-cast.ts. Pure.
 */

import type { Role } from './race-finale';
import type { RacerId } from './space-rally';

/** Your own robot: made on the spot, since you built it yourself. */
export const OWN = 'own';
/** A general hands over the cup. */
export const GIVER = 'general';

export const CREWS = {
  /** Yours: they are the ones who take you in their arms. */
  folk: ['hammer', 'two lines', 'green crate', 'white anvil'],
  comrades: ['officer', 'professor', 'first', 'marshal'],
  riders: ['dust 0', 'dust 3', 'dust 4', 'dust 5'],
} as const;
/** Long coats: they hide the legs and would drag in the sand, so these clap while the others dance on
 * their knees. */
export const LONG_COATS: readonly string[] = ['comrade', 'officer', 'professor'];
export type Crew = keyof typeof CREWS;
/** Soldiers who come for the knee dance when the Russians win: a body and, after the colon, which of
 * several in that body. */
export const GUARDS = ['second:1', 'third:1', 'third:2', 'second:2'] as const;
/** Whose file a name is. */
export const bodyOf = (name: string) => name.split(':')[0];

/** Whom a racer belongs to. Whoever is not here takes a crew that is free. */
const HOME: Partial<Record<string, Crew>> = {
  comrade: 'comrades',
  ram: 'comrades',
  // Both drive the Mars Rally in the coats of the Soviet workers.
  ox: 'comrades',
  needle: 'comrades',
  hound: 'riders',
  buzzard: 'riders',
};

export interface Casting {
  you: string;
  /** Second and third may be missing in a race of two. */
  winners: string[];
  crews: Crew[];
  /** Your own team: soldiers if you race as one of the Russians. */
  mine: Crew;
  /** The Russians have won: their soldiers dance on their knees. */
  knee: boolean;
}

const teamFor = (as: string): Crew => (HOME[as] === 'comrades' ? 'comrades' : 'folk');

/** `order` first to last; `as` is the racer you chose to be, or '' in your ship. */
export function castingFor(order: readonly RacerId[], as: string): Casting {
  const you = as && as !== 'you' ? as : OWN;
  const podium = order.slice(0, 3);
  const mine = teamFor(as);
  // Yours waits for you, if you are up there.
  const taken = new Set<Crew>(podium.includes('you') ? [mine] : []);
  const crews = podium.map((id): Crew => {
    if (id === 'you') return mine;
    const home = HOME[id];
    const free = (['riders', 'comrades', 'folk'] as const).filter((c) => !taken.has(c));
    const crew = home && free.includes(home) ? home : free[0];
    taken.add(crew);
    return crew;
  });
  return {
    you,
    winners: podium.map((id) => (id === 'you' ? you : id)),
    crews,
    mine,
    knee: podium.length > 0 && HOME[podium[0] === 'you' ? as : podium[0]] === 'comrades',
  };
}

/** Not on the podium, you stand before it and applaud, in the place of this one. */
const BELOW: Role = 'fan11';

/** Whose body plays a role, `place` being where you came in. */
export function nameFor(c: Casting, role: Role, place: number): string | null {
  if (role === 'you' || (place > 3 && role === BELOW)) return c.you;
  if (role === 'giver') return GIVER;
  if (role.startsWith('mate')) return CREWS[c.mine][Number(role[4])];
  if (role.startsWith('guard')) return GUARDS[Number(role[5])];
  if (role.startsWith('winner')) return c.winners[Number(role[6]) - 1] ?? null;
  const crew = c.crews[Number(role[3]) - 1];
  return crew ? CREWS[crew][Number(role[4])] : null;
}

/** Everybody who may be needed at the end of a race against `rivals`; whom you see close by first. */
export function comersFor(rivals: readonly string[], as: string) {
  const { you, mine } = castingFor(['you'], as);
  const near = [you, ...CREWS[mine], GIVER, ...rivals].filter(
    (n, i, all) => n !== OWN && all.indexOf(n) === i,
  );
  const far = [...Object.values(CREWS).flat(), ...GUARDS.map(bodyOf)];
  return { near, far: [...new Set<string>(far)].filter((n) => !near.includes(n)) };
}
