'use client';

/**
 * The aliens' compound (docs/specs/drive-sky-compound.md): the company behind Sky Maps as a place. From
 * above you see all of it; in a room you take its work in your hand, read its wall and add a thought.
 */

import {
  type CSSProperties,
  type FormEvent,
  type PointerEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import AtomWait from '@/components/AtomWait';
import { KeyMap } from '@/components/keys/GameKeys';
import { padOf } from '@/components/Mothership';
import type { CompoundScene, CompoundStatus } from '@/components/sky-compound/scene';
import { loadMainCape } from '@/components/space/CapePick';
import { loadMainCharacter } from '@/components/space/CharacterPick';
import { painted } from '@/components/space/first-picture';
import { CREAM, pill, Stage, serif, ThumbStick } from '@/components/story/hud';
import WaitLink from '@/components/WaitLink';
import {
  type Card,
  nextRoom,
  ownCards,
  ROOMS,
  roomNr,
  STARTERS,
  thought,
  wallOf,
  ZONES,
} from '@/lib/art/sky-company';
import { LOOKS, modelOf } from '@/lib/art/sky-models';
import { ROAM_HREF, SKY_LAB_HREF } from '@/lib/art/space-robots';
import type { BrainItem } from '@/lib/brain';
import { tap } from '@/lib/hooks/tap';
import { meetRobot } from '@/lib/my-robot';

const small: CSSProperties = { ...pill, padding: '8px 16px' };
const shade = '0 1px 2px rgba(12,6,10,0.95), 0 1px 12px rgba(12,6,10,0.95)';
const title: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-glow), Georgia, serif',
  fontWeight: 400,
  fontStyle: 'italic',
  fontSize: 32,
  lineHeight: 1.2,
  color: '#fbe3bb',
};
const text: CSSProperties = { margin: 0, fontSize: 16, lineHeight: 1.5, textShadow: shade };
const row: CSSProperties = { display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center' };
const field: CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  padding: '12px 16px',
  borderRadius: 16,
  border: '1px solid rgba(245,236,220,0.35)',
  background: 'rgba(16,8,14,0.92)',
  color: CREAM,
  fontFamily: serif,
  fontSize: 16,
  pointerEvents: 'auto',
};
const chosen = { background: '#fbe3bb', color: '#5C3018' } as const;
/** Shorter than this is a touch, not a drag (px). */
const TAP = 8;

type Mine = 'asking' | 'out' | 'in';

export default function SkyCompound() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<CompoundScene | null>(null);
  const names = useRef<(HTMLButtonElement | null)[]>([]);
  const [status, setStatus] = useState<CompoundStatus | null>(null);
  const [failed, setFailed] = useState(false);
  const [touch, setTouch] = useState(true);
  const [items, setItems] = useState<BrainItem[]>([]);
  const [mine, setMine] = useState<Mine>('asking');
  const [adding, setAdding] = useState(false);
  const [words, setWords] = useState('');

  const cards = useMemo<Card[]>(() => [...ownCards(items), ...STARTERS], [items]);
  const load = useCallback(async () => {
    const res = await fetch('/api/brain').catch(() => null);
    const list: unknown = res?.ok ? await res.json().catch(() => null) : null;
    setMine(Array.isArray(list) ? 'in' : 'out');
    if (Array.isArray(list)) setItems(list as BrainItem[]);
  }, []);
  useEffect(() => void load(), [load]);

  const latest = useRef(cards);
  useEffect(() => {
    latest.current = cards;
    sceneRef.current?.hang(cards);
  }, [cards]);
  useEffect(() => {
    if (sceneRef.current) sceneRef.current.words = words;
  }, [words]);

  useEffect(() => {
    setTouch(window.matchMedia?.('(pointer: coarse)').matches ?? false);
    const canvas = canvasRef.current;
    if (!canvas) return;
    let gone = false;
    const keys = new Set<string>();
    const walk = () => {
      if (sceneRef.current) sceneRef.current.pad = padOf(keys);
    };
    const down = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const s = sceneRef.current;
      const now = s?.now();
      const k = e.key.toLowerCase();
      if (!e.repeat && k === 'escape') {
        if (now?.picked) s?.hold(null);
        else s?.go('above');
      }
      if (
        !e.repeat &&
        k === 'enter' &&
        !(e.target instanceof HTMLButtonElement) &&
        now?.near != null
      )
        s?.go(now.near);
      if (!e.repeat && k === 'r') s?.roll();
      const by = k === 'arrowright' ? 1 : k === 'arrowleft' ? -1 : 0;
      if (by && typeof now?.at === 'number') s?.step(by, LOOKS[ROOMS[now.at].id].length);
      keys.add(k);
      walk();
    };
    const up = (e: KeyboardEvent) => {
      keys.delete(e.key.toLowerCase());
      walk();
    };
    const still = () => {
      keys.clear();
      walk();
    };
    const fit = () => sceneRef.current?.resize(canvas.clientWidth, canvas.clientHeight);
    Promise.all([import('@/components/sky-compound/scene'), meetRobot()])
      .then(async ([{ CompoundScene }]) => {
        await painted();
        if (gone) return;
        const room = roomNr(new URLSearchParams(window.location.search).get('room'));
        const scene = new CompoundScene(canvas, {
          who: loadMainCharacter(),
          cape: loadMainCape(),
          at: room ?? 'above',
        });
        sceneRef.current = scene;
        scene.hang(latest.current);
        scene.onStatus = setStatus;
        // The names follow the plan without React: it moves with every picture.
        scene.onPlan = (at) => {
          at.forEach(([x, y], i) => {
            const el = names.current[i];
            if (el)
              el.style.transform = `translate(-50%, -50%) translate(${x * canvas.clientWidth}px, ${y * canvas.clientHeight}px)`;
          });
        };
      })
      .catch(() => {
        if (!gone) setFailed(true);
      });
    window.addEventListener('resize', fit);
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', still);
    return () => {
      gone = true;
      window.removeEventListener('resize', fit);
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', still);
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, []);

  const at = status?.at ?? null;
  const nr = typeof at === 'number' ? at : null;
  // The scene says what you look at; only the sheet to write on is ours.
  const view = status?.view;
  // biome-ignore lint/correctness/useExhaustiveDependencies: it is the change of place that closes it.
  useEffect(() => setAdding(false), [at, view]);

  const finger = useRef<{ id: number; x: number; y: number; far: number } | null>(null);
  const placeOf = (e: PointerEvent<HTMLCanvasElement>) => {
    const b = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - b.left) / Math.max(1, b.width)) * 2 - 1,
      y: 1 - ((e.clientY - b.top) / Math.max(1, b.height)) * 2,
    };
  };
  const fingerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    if (finger.current) return;
    finger.current = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0 };
    e.currentTarget.setPointerCapture?.(e.pointerId);
    sceneRef.current?.touch(placeOf(e));
  };
  const fingerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    const f = finger.current;
    if (f?.id !== e.pointerId) return;
    const [dx, dy] = [e.clientX - f.x, e.clientY - f.y];
    if (at === null) sceneRef.current?.turnHead(dx, dy);
    else {
      sceneRef.current?.push(dx, dy);
      sceneRef.current?.touch(placeOf(e));
    }
    finger.current = { id: f.id, x: e.clientX, y: e.clientY, far: f.far + Math.hypot(dx, dy) };
  };
  const fingerUp = (e: PointerEvent<HTMLCanvasElement>) => {
    const f = finger.current;
    if (f?.id !== e.pointerId) return;
    finger.current = null;
    sceneRef.current?.touch(null);
    if (e.type === 'pointerup' && f.far < TAP) sceneRef.current?.tap(placeOf(e));
    else sceneRef.current?.rest();
  };

  const room = nr === null ? null : ROOMS[nr];
  const wall = room ? wallOf(room.id, cards) : [];
  const held =
    status?.view === 'wall' ? (wall.flat().find((c) => c.id === status.picked) ?? null) : null;
  const go = (to: 'above' | number | null) => tap(() => sceneRef.current?.go(to));

  async function done(card: Card) {
    sceneRef.current?.hold(null);
    setItems((all) => all.map((i) => (i.id === card.id ? { ...i, done: true } : i)));
    const res = await fetch(`/api/brain/${card.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ done: true }),
    }).catch(() => null);
    if (!res?.ok) setItems((all) => all.map((i) => (i.id === card.id ? { ...i, done: false } : i)));
  }

  return (
    <Stage>
      <canvas
        ref={canvasRef}
        data-testid="compound-canvas"
        onPointerDown={fingerDown}
        onPointerMove={fingerMove}
        onPointerUp={fingerUp}
        onPointerCancel={fingerUp}
        style={{ width: '100%', height: '100%', display: 'block', touchAction: 'none' }}
      />
      <KeyMap game="storyTown" />
      {failed && !status && (
        <p
          role="alert"
          style={{ position: 'absolute', top: '40%', width: '100%', textAlign: 'center' }}
        >
          This needs WebGL, which this browser has turned off.
        </p>
      )}
      {!failed && <AtomWait line="To the compound" done={status !== null} />}

      {at === 'above' &&
        ROOMS.map((r, i) => (
          <button
            key={r.id}
            type="button"
            ref={(el) => {
              names.current[i] = el;
            }}
            {...go(i)}
            style={{
              ...pill,
              position: 'absolute',
              top: 0,
              left: 0,
              padding: '4px 12px',
              whiteSpace: 'nowrap',
              background: 'rgba(16,8,14,0.78)',
            }}
          >
            {r.name}
          </button>
        ))}

      <header
        style={{
          position: 'absolute',
          top: 'calc(16px + env(safe-area-inset-top))',
          left: 16,
          right: 16,
          display: 'flex',
          gap: 16,
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          pointerEvents: 'none',
          textShadow: shade,
        }}
      >
        {room ? (
          <div style={{ maxWidth: 440 }}>
            <h1 style={title}>{room.name}</h1>
            <p style={{ ...text, fontStyle: 'italic', lineHeight: 1.3 }}>{room.ask}</p>
          </div>
        ) : (
          <WaitLink href={ROAM_HREF} line="All places" style={small}>
            All places
          </WaitLink>
        )}
        {status && (
          <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
            {at === 'above' ? (
              <button type="button" {...go(null)} style={small}>
                Walk
              </button>
            ) : (
              <button type="button" {...go('above')} style={small}>
                From above
              </button>
            )}
          </div>
        )}
      </header>

      {status && at === 'above' && (
        <footer style={{ ...sheet, textAlign: 'center' }}>
          <h1 style={{ ...title, fontSize: 24, textShadow: shade }}>The company behind Sky Maps</h1>
          <p style={text}>
            Each light is a thought. Blue could happen, gold is decided, red is next.
          </p>
        </footer>
      )}

      {room && status && nr !== null && (
        <div style={sheet}>
          {status.view === 'team' ? (
            <Team nr={nr} />
          ) : adding ? (
            <Add
              nr={nr}
              zone={status.view === 'wall' ? Math.round(status.zone) : 0}
              signedIn={mine === 'in'}
              onKept={() => {
                setAdding(false);
                void load();
              }}
            />
          ) : held ? (
            <section aria-label="The card you hold" style={{ display: 'grid', gap: 8 }}>
              <h2 style={{ ...text, fontSize: 20, lineHeight: 1.3, fontWeight: 600 }}>
                {held.title}
              </h2>
              {held.body && <p style={text}>{held.body}</p>}
              <div style={row}>
                {held.url && (
                  <a
                    href={held.url}
                    target="_blank"
                    rel="noreferrer"
                    style={{ ...small, textDecoration: 'none' }}
                  >
                    Open the source
                  </a>
                )}
                {held.own && held.zone === 'next' && (
                  <button type="button" {...tap(() => void done(held))} style={small}>
                    Done
                  </button>
                )}
                <button
                  type="button"
                  {...tap(() => sceneRef.current?.hold(null))}
                  style={{ ...small, ...chosen }}
                >
                  Hang it back
                </button>
              </div>
            </section>
          ) : status.view === 'table' ? (
            <>
              <p aria-live="polite" style={{ ...text, textAlign: 'center' }}>
                {modelOf(room.id, status.way, status.picked, 0, words, cards).say}
              </p>
              {room.id === 'marketing' && (
                <input
                  aria-label="Your first sentence"
                  placeholder="Write your own first sentence"
                  maxLength={120}
                  value={words}
                  onChange={(e) => setWords(e.target.value)}
                  style={field}
                />
              )}
              <fieldset aria-label="Ways to look at it" style={{ ...bare, ...row }}>
                {LOOKS[room.id].map((name, i) => (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={status.way === i}
                    {...tap(() => sceneRef.current?.turnTo(i))}
                    style={{
                      ...pill,
                      padding: '12px 14px',
                      ...(status.way === i && chosen),
                    }}
                  >
                    {name}
                  </button>
                ))}
              </fieldset>
            </>
          ) : (
            <fieldset aria-label="Parts of the wall" style={{ ...bare, ...row }}>
              {ZONES.map((z, i) => {
                const on = Math.round(status.zone) === i;
                return (
                  <button
                    key={z.id}
                    type="button"
                    aria-pressed={on}
                    {...tap(() => sceneRef.current?.face(i))}
                    style={{
                      ...pill,
                      padding: '12px 14px',
                      borderColor: z.colour,
                      ...(on && chosen),
                    }}
                  >
                    {z.short} {wall[i].length}
                  </button>
                );
              })}
            </fieldset>
          )}

          <nav aria-label="In this room" style={row}>
            <button
              type="button"
              {...tap(() => sceneRef.current?.show(status.view === 'table' ? 'wall' : 'table'))}
              style={small}
            >
              {status.view === 'table' ? 'The wall' : 'The table'}
            </button>
            {status.view !== 'team' && (
              <button type="button" {...tap(() => sceneRef.current?.show('team'))} style={small}>
                The team
              </button>
            )}
            <button
              type="button"
              aria-expanded={adding}
              {...tap(() => {
                if (status.view === 'team') sceneRef.current?.show('wall');
                setAdding(!adding);
              })}
              style={{ ...small, ...(adding && chosen) }}
            >
              Add a thought
            </button>
            {room.id === 'design' && (
              <WaitLink href={SKY_LAB_HREF} line="To the Sky Maps lab" style={small}>
                The six benches
              </WaitLink>
            )}
            <button type="button" {...go(nextRoom(nr))} style={small}>
              On to {ROOMS[nextRoom(nr)].name}
            </button>
          </nav>
        </div>
      )}

      {status && at === null && (
        <>
          <ThumbStick
            hint={touch}
            onPush={(x, y, run) => {
              if (sceneRef.current) sceneRef.current.pad = { x, y, run };
            }}
          />
          {status.near !== null && (
            <button
              type="button"
              {...go(status.near)}
              style={{ ...pill, position: 'absolute', right: 16, bottom: below }}
            >
              Work in {ROOMS[status.near].name}
            </button>
          )}
        </>
      )}
    </Stage>
  );
}

const below = 'calc(24px + env(safe-area-inset-bottom))';
const sheet: CSSProperties = {
  position: 'absolute',
  left: 16,
  right: 16,
  bottom: below,
  margin: '0 auto',
  maxWidth: 560,
  display: 'grid',
  gap: 16,
  pointerEvents: 'none',
};
const bare: CSSProperties = { border: 0, margin: 0, padding: 0 };

/** Who works there. Each has one job, what they read and where they write: later an agent can take it. */
function Team({ nr }: { nr: number }) {
  return (
    <section aria-label="Team" style={{ display: 'grid', gap: 12 }}>
      <p style={text}>{ROOMS[nr].job}</p>
      {ROOMS[nr].team.map((j) => (
        <p key={j.role} style={text}>
          <strong style={{ color: '#f5c256' }}>{j.role}.</strong> {j.does} Reads{' '}
          {ROOMS.find((r) => r.id === j.reads)?.name}, writes to “
          {ZONES.find((z) => z.id === j.writes)?.name}”.
        </p>
      ))}
    </section>
  );
}

function Add({
  nr,
  zone,
  signedIn,
  onKept,
}: {
  nr: number;
  zone: number;
  signedIn: boolean;
  onKept: () => void;
}) {
  const [what, setWhat] = useState('');
  const [where, setWhere] = useState(zone);
  const [state, setState] = useState<'idle' | 'busy' | 'failed'>('idle');
  async function keep(e: FormEvent) {
    e.preventDefault();
    const said = what.trim();
    if (!said || state === 'busy') return;
    setState('busy');
    // The first sentence is what you read on the wall, all of it is on the card.
    const first = /^.{1,90}?(?:[.!?](?=\s)|$)/m.exec(said)?.[0] ?? `${said.slice(0, 88)}…`;
    const res = await fetch('/api/brain', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: [thought(ROOMS[nr].id, ZONES[where].id, first, said === first ? '' : said)],
      }),
    }).catch(() => null);
    if (res?.ok) onKept();
    else setState('failed');
  }
  if (!signedIn)
    return (
      <p style={{ ...text, textAlign: 'center' }}>
        Your thoughts are kept in your Brain, where only you see them.{' '}
        <a href="/login" style={{ color: '#f5c256', pointerEvents: 'auto' }}>
          Sign in
        </a>{' '}
        and they hang here too.
      </p>
    );
  return (
    <form onSubmit={(e) => void keep(e)} style={{ display: 'grid', gap: 12 }}>
      <textarea
        aria-label="Your thought"
        placeholder={`A thought for ${ROOMS[nr].name}`}
        rows={3}
        maxLength={4000}
        value={what}
        onChange={(e) => setWhat(e.target.value)}
        style={{ ...field, resize: 'none' }}
      />
      <fieldset aria-label="Where it belongs" style={{ ...bare, ...row }}>
        {ZONES.map((z, i) => (
          <button
            key={z.id}
            type="button"
            aria-pressed={where === i}
            {...tap(() => setWhere(i))}
            style={{ ...small, ...(where === i && chosen) }}
          >
            {z.short}
          </button>
        ))}
        <button type="submit" disabled={state === 'busy' || !what.trim()} style={small}>
          {state === 'busy' ? 'Keeping it' : 'Keep it'}
        </button>
      </fieldset>
      {state === 'failed' && (
        <p role="alert" style={text}>
          It could not be kept. Your words are still here, try again.
        </p>
      )}
    </form>
  );
}
