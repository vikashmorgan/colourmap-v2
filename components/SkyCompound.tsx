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
import { type Dials, PLAIN } from '@/components/sky-compound/dials';
import { AtRest } from '@/components/sky-compound/music';
import type { CompoundScene, CompoundStatus } from '@/components/sky-compound/scene';
import { loadMainCape } from '@/components/space/CapePick';
import { loadMainCharacter } from '@/components/space/CharacterPick';
import { painted } from '@/components/space/first-picture';
import { Stage, ThumbStick } from '@/components/story/hud';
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
import { CREAM, FAMILIES, hue, INK } from '@/lib/art/sky-language';
import { LOOKS, modelOf } from '@/lib/art/sky-models';
import { MUSIC_ROOM_HREF, ROAM_HREF, SKY_LAB_HREF } from '@/lib/art/space-robots';
import type { BrainItem } from '@/lib/brain';
import { tap } from '@/lib/hooks/tap';
import { meetRobot } from '@/lib/my-robot';
import styles from './SkyCompound.module.css';

/** Three letterings: the name, what is asked and said, and everything else (lib/art/sky-language.ts). */
const NAME = 'var(--font-glow), Georgia, serif';
const ASK = 'var(--font-ask), Georgia, serif';
const LABEL = 'var(--font-groovy), Georgia, serif';
const shade = '0 0 2px rgba(15,11,9,0.9), 0 1px 14px rgba(15,11,9,0.95)';
const title: CSSProperties = {
  margin: 0,
  fontFamily: NAME,
  fontWeight: 400,
  fontSize: 24,
  lineHeight: 1.2,
  color: CREAM,
  textShadow: '0 0 16px rgba(255,210,150,0.4), 0 1px 10px rgba(15,11,9,0.9)',
};
const ask: CSSProperties = {
  margin: 0,
  fontFamily: ASK,
  fontStyle: 'italic',
  fontWeight: 600,
  fontSize: 32,
  lineHeight: 1.08,
  color: '#f3e2c2',
  textShadow: shade,
  textWrap: 'balance',
};
const text: CSSProperties = { ...ask, fontSize: 19, lineHeight: 1.28, color: '#ecd6b0' };
const row: CSSProperties = { display: 'flex', flexWrap: 'wrap', gap: 8 };
/** A quiet button: an outline, and full of light once it is chosen. */
const small: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  minHeight: 44,
  padding: '8px 12px',
  borderRadius: 22,
  borderWidth: 1,
  borderStyle: 'solid',
  borderColor: 'rgba(255,226,180,0.34)',
  background: 'rgba(15,11,9,0.66)',
  color: CREAM,
  fontFamily: LABEL,
  fontSize: 15,
  lineHeight: 1.2,
  cursor: 'pointer',
  pointerEvents: 'auto',
  touchAction: 'manipulation',
};
const chosen = { background: CREAM, borderColor: CREAM, color: INK } as const;
/** The one thing to do next. */
const main: CSSProperties = {
  ...small,
  ...chosen,
  width: '100%',
  minHeight: 54,
  borderRadius: 27,
  fontSize: 17,
};
const link: CSSProperties = {
  ...small,
  borderColor: 'transparent',
  background: 'none',
  padding: '8px 10px',
  textDecoration: 'underline',
  textUnderlineOffset: 3,
  textShadow: shade,
};
const field: CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  padding: '12px 18px',
  borderRadius: 25,
  border: '1px solid rgba(255,226,180,0.35)',
  background: 'rgba(15,11,9,0.8)',
  color: CREAM,
  fontFamily: ASK,
  fontStyle: 'italic',
  fontWeight: 600,
  fontSize: 19,
  pointerEvents: 'auto',
};
/** A name on the plan: the scene puts it where its dome is. */
const plan: CSSProperties = {
  ...small,
  position: 'absolute',
  top: 0,
  left: 0,
  padding: '4px 12px',
  whiteSpace: 'nowrap',
  background: 'rgba(15,11,9,0.82)',
  borderColor: 'transparent',
};
/** Shorter than this is a touch, not a drag (px). */
const TAP = 8;

/** Browsers let sound begin only on one of these. */
const WAKES = ['pointerdown', 'pointerup', 'keydown'] as const;

type Mine = 'asking' | 'out' | 'in';

export default function SkyCompound() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<CompoundScene | null>(null);
  const names = useRef<(HTMLElement | null)[]>([]);
  const [status, setStatus] = useState<CompoundStatus | null>(null);
  const [failed, setFailed] = useState(false);
  const [touch, setTouch] = useState(true);
  const [items, setItems] = useState<BrainItem[]>([]);
  const [mine, setMine] = useState<Mine>('asking');
  const [adding, setAdding] = useState(false);
  const [words, setWords] = useState('');
  const [tuning, setTuning] = useState(false);
  const [dials, setDials] = useState<Dials>(PLAIN);
  const turn = (id: keyof Dials, to: number) => {
    const next = { ...dials, [id]: to };
    setDials(next);
    if (sceneRef.current) sceneRef.current.garden.dials = next;
  };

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
    const music = new AtRest();
    const wake = () => music.start();
    const away = () => music.rest(document.hidden);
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
        scene.onStatus = (s) => {
          setStatus(s);
          // Softly everywhere, and a little further away where there is work to do.
          music.hear(s.at === 'above' || s.at === 0 || s.near === 0 ? 1 : 0.5);
        };
        scene.moves = (dt) => music.moves(dt);
        // The music room is a place of its own: its name is the door.
        scene.onMusic = () => names.current[ROOMS.length]?.click();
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
    document.addEventListener('visibilitychange', away);
    for (const w of WAKES) window.addEventListener(w, wake);
    return () => {
      gone = true;
      window.removeEventListener('resize', fit);
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', still);
      document.removeEventListener('visibilitychange', away);
      for (const w of WAKES) window.removeEventListener(w, wake);
      sceneRef.current?.dispose();
      sceneRef.current = null;
      music.dispose();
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
  const family = room?.id === 'design' && status?.view === 'table' ? FAMILIES[status.way] : null;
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
            style={plan}
          >
            {r.name}
          </button>
        ))}
      {at === 'above' && (
        <WaitLink
          ref={(el) => {
            names.current[ROOMS.length] = el;
          }}
          href={MUSIC_ROOM_HREF}
          line="To the music room"
          style={{ ...plan, textDecoration: 'none' }}
        >
          Music
        </WaitLink>
      )}

      <header style={head}>
        {room ? (
          <button type="button" {...go('above')} style={{ ...link, textDecoration: 'none' }}>
            Back
          </button>
        ) : (
          <WaitLink href={ROAM_HREF} line="All places" style={{ ...small, textDecoration: 'none' }}>
            All places
          </WaitLink>
        )}
        {at === 'above' && status && (
          <button type="button" {...go(null)} style={small}>
            Walk
          </button>
        )}
        {at === null && status && (
          <button type="button" {...go('above')} style={small}>
            From above
          </button>
        )}
      </header>

      {status && at === 'above' && (
        <footer className={styles.sheet}>
          <div className={styles.top} data-low>
            <h1 style={title}>Sky Maps</h1>
            <p style={ask}>Six domes that think together</p>
          </div>
          <p style={text}>
            Every light is a thought. Violet could happen, gold is decided, coral is next.
          </p>
        </footer>
      )}

      {room && status && nr !== null && (
        <div className={styles.sheet}>
          <div className={styles.top}>
            <h1 style={title}>{room.name}</h1>
            <div aria-hidden="true" style={{ display: 'flex', gap: 6, margin: '10px 0' }}>
              {ROOMS.map((r, i) => (
                <i
                  key={r.id}
                  style={{
                    width: 26,
                    height: 4,
                    borderRadius: 2,
                    background: i === nr ? hue(i / 6) : 'rgba(255,226,180,0.2)',
                  }}
                />
              ))}
            </div>
            <p style={ask}>{family ? family.name : room.ask}</p>
          </div>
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
              <h2 style={{ ...ask, fontSize: 24 }}>{held.title}</h2>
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
              <p
                aria-live="polite"
                style={{ ...text, display: family && tuning ? 'none' : 'block' }}
              >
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
              {family ? (
                <>
                  <fieldset
                    aria-label="Families"
                    className={styles.row}
                    style={{ ...bare, ...row, gap: 0, flexWrap: 'nowrap' }}
                  >
                    {FAMILIES.map((f, i) => (
                      <button
                        key={f.id}
                        type="button"
                        aria-label={f.name}
                        aria-pressed={status.way === i}
                        {...tap(() => sceneRef.current?.turnTo(i))}
                        className={styles.dot}
                        style={{ '--hue': hue(i / 8 + 0.03) } as CSSProperties}
                      />
                    ))}
                  </fieldset>
                  {tuning && (
                    <div style={{ display: 'grid', gap: 4 }}>
                      {DIALS.map(([id, from, to]) => (
                        <label key={id} className={styles.dial}>
                          <span>{from}</span>
                          <input
                            type="range"
                            min={0}
                            max={1}
                            step={0.01}
                            aria-label={`${from} to ${to}`}
                            value={dials[id]}
                            onChange={(e) => turn(id, Number(e.target.value))}
                          />
                          <span>{to}</span>
                        </label>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <fieldset
                  aria-label="Ways to look at it"
                  className={styles.row}
                  style={{ ...bare, ...row }}
                >
                  {LOOKS[room.id].map((name, i) => (
                    <button
                      key={name}
                      type="button"
                      aria-pressed={status.way === i}
                      {...tap(() => sceneRef.current?.turnTo(i))}
                      style={{ ...small, ...(status.way === i && chosen) }}
                    >
                      {name}
                    </button>
                  ))}
                </fieldset>
              )}
            </>
          ) : (
            <fieldset
              aria-label="Parts of the wall"
              className={styles.row}
              style={{ ...bare, ...row }}
            >
              {ZONES.map((z, i) => {
                const on = Math.round(status.zone) === i;
                return (
                  <button
                    key={z.id}
                    type="button"
                    aria-pressed={on}
                    {...tap(() => sceneRef.current?.face(i))}
                    style={{
                      ...small,
                      borderColor: hue(z.u),
                      ...(on && { background: hue(z.u), color: INK }),
                    }}
                  >
                    {z.short} {wall[i].length}
                  </button>
                );
              })}
            </fieldset>
          )}

          <button type="button" {...go(nextRoom(nr))} style={main}>
            On to {ROOMS[nextRoom(nr)].name}
          </button>
          <nav aria-label="In this room" className={styles.row} style={{ ...row, gap: 0 }}>
            <button
              type="button"
              {...tap(() => sceneRef.current?.show(status.view === 'table' ? 'wall' : 'table'))}
              style={link}
            >
              {status.view === 'table' ? 'Thoughts' : 'The work'}
            </button>
            {status.view !== 'team' && (
              <button type="button" {...tap(() => sceneRef.current?.show('team'))} style={link}>
                Team
              </button>
            )}
            {family ? (
              <>
                <button
                  type="button"
                  aria-expanded={tuning}
                  {...tap(() => setTuning(!tuning))}
                  style={link}
                >
                  Change it
                </button>
                <WaitLink href={SKY_LAB_HREF} line="To the Sky Maps lab" style={link}>
                  Workshop
                </WaitLink>
              </>
            ) : (
              <button
                type="button"
                aria-expanded={adding}
                {...tap(() => {
                  if (status.view === 'team') sceneRef.current?.show('wall');
                  setAdding(!adding);
                })}
                style={link}
              >
                Add a thought
              </button>
            )}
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
              style={{ ...small, ...chosen, position: 'absolute', right: 16, bottom: below }}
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
const head: CSSProperties = {
  position: 'absolute',
  top: 'calc(10px + env(safe-area-inset-top))',
  left: 12,
  right: 12,
  display: 'flex',
  justifyContent: 'space-between',
  pointerEvents: 'none',
  zIndex: 1,
};
/** What you can turn on all the shapes of the big dome at once. */
const DIALS: readonly [keyof Dials, string, string][] = [
  ['round', 'Tiles', 'Bubbles'],
  ['warmth', 'Warm', 'Cool'],
  ['glow', 'Quiet', 'Bright'],
];
const bare: CSSProperties = { border: 0, margin: 0, padding: 0 };

/** Who works there. Each has one job, what they read and where they write: later an agent can take it. */
function Team({ nr }: { nr: number }) {
  return (
    <section aria-label="Team" style={{ display: 'grid', gap: 12 }}>
      <p style={text}>{ROOMS[nr].job}</p>
      {ROOMS[nr].team.map((j) => (
        <p key={j.role} style={text}>
          <strong style={{ color: '#f8ca7c' }}>{j.role}.</strong> {j.does} Reads{' '}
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
      <p style={text}>
        Your thoughts are kept in your Brain, where only you see them.{' '}
        <a href="/login" style={{ color: '#f8ca7c', pointerEvents: 'auto' }}>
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
