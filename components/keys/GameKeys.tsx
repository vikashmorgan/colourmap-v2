'use client';

/**
 * The keyboard of the games (docs/specs/drive-keys.md). `KeyMap` stands in front of a game's own
 * keys: it hears every key first and hands the game the one it knows, so the games keep their own
 * key code. It also holds the Keys page, where the player changes them. `KeysButton` opens it.
 */

import { type CSSProperties, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { bindsOf, saveBinds, useBinds, useHintLine, useLayout } from '@/components/keys/use-keys';
import { standStill } from '@/lib/art/stand-still';
import { toggleMuted } from '@/lib/audio/sound-switch';
import {
  alsoOf,
  assign,
  bindable,
  type GameId,
  heard,
  isSound,
  keyName,
  keyOfAction,
  keySet,
  keyValue,
} from '@/lib/game-keys';

const OPEN = 'games:keys';
const ink = 'rgba(245,236,220,';
const serif = 'var(--font-serif), Georgia, serif';

export const openKeys = () => window.dispatchEvent(new Event(OPEN));

/** Opens the Keys page; only there on a computer, where there are keys to change. */
export function KeysButton({ style, onClick }: { style?: CSSProperties; onClick?: () => void }) {
  const [computer, setComputer] = useState(false);
  useEffect(() => {
    setComputer(window.matchMedia?.('(any-pointer: fine)').matches ?? true);
  }, []);
  if (!computer) return null;
  return (
    <button
      type="button"
      onClick={() => {
        onClick?.();
        openKeys();
      }}
      style={style}
    >
      Keys
    </button>
  );
}

/** The keys in one line at the foot of the screen, on a computer. */
/** `only`: the ones that do something here. */
export function KeyLine({ game, only }: { game: GameId; only?: string[] }) {
  const line = useHintLine(game, only);
  const [touch, setTouch] = useState(true);
  useEffect(() => {
    setTouch(window.matchMedia?.('(pointer: coarse)').matches ?? false);
  }, []);
  if (touch) return null;
  return (
    <p
      data-testid="keys"
      style={{
        position: 'absolute',
        left: 16,
        right: 16,
        bottom: 12,
        margin: 0,
        fontSize: 14,
        lineHeight: 1.5,
        color: '#F5ECDC',
        textShadow: '0 1px 8px rgba(11,9,7,0.9)',
        pointerEvents: 'none',
      }}
    >
      {line}
    </p>
  );
}

/** Someone is writing: the keys are letters then. */
const writing = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));

const buttonAt = (t: EventTarget | null) => (t instanceof Element ? t.closest('button, a') : null);

export function KeyMap({ game }: { game: GameId }) {
  const [open, setOpen] = useState(false);
  /** The action waiting for its new key. */
  const [asking, setAsking] = useState<string | null>(null);
  const [refused, setRefused] = useState(false);
  const now = useRef({ open, asking });
  now.current = { open, asking };

  // A layout effect: these listeners have to be on the window before the game's own.
  useLayoutEffect(() => {
    /** The keys held, each with the key the game was told. */
    const held = new Map<string, string>();
    const mine = new WeakSet<Event>();
    /** The button last clicked: it keeps the focus, and Space would press it again. */
    let clicked: Element | null = null;

    const tell = (type: 'keydown' | 'keyup', code: string, from: KeyboardEvent | null) => {
      const e = new KeyboardEvent(type, {
        code,
        key: keyValue(code),
        repeat: from?.repeat ?? false,
        shiftKey: from?.shiftKey ?? false,
        bubbles: true,
        cancelable: true,
      });
      mine.add(e);
      (from?.target ?? window).dispatchEvent(e);
    };
    const letGo = () => {
      const codes = new Set(held.values());
      held.clear();
      for (const code of codes) tell('keyup', code, null);
    };

    const down = (e: KeyboardEvent) => {
      if (mine.has(e)) return;
      if (now.current.open) {
        e.stopImmediatePropagation();
        const id = now.current.asking;
        if (e.code === 'Escape') {
          e.preventDefault();
          if (id) setAsking(null);
          else setOpen(false);
        } else if (id) {
          e.preventDefault();
          if (e.repeat) return;
          if (bindable(e.code)) {
            saveBinds(game, assign(game, bindsOf(game), id, e.code));
            setAsking(null);
          }
          setRefused(!bindable(e.code));
        } else if (e.key === 'Tab') {
          // The page keeps the focus: past its last button comes its first.
          const all = [...document.querySelectorAll<HTMLElement>('[data-keys-page] button')];
          const at = all.indexOf(document.activeElement as HTMLElement);
          e.preventDefault();
          all[(at + (e.shiftKey ? -1 : 1) + all.length) % all.length]?.focus();
        }
        return;
      }
      if (e.key === 'Tab') clicked = null;
      if (writing(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (isSound(game, bindsOf(game), e.code)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!e.repeat) toggleMuted();
        return;
      }
      const code = heard(game, bindsOf(game), e.code);
      if (code === undefined) return;
      const button = buttonAt(e.target);
      const pressing = (e.code === 'Space' || e.code === 'Enter') && button !== null;
      if (pressing && button === clicked) e.preventDefault();
      if (code === null) {
        e.stopImmediatePropagation();
        return;
      }
      const already = [...held].some(([other, told]) => other !== e.code && told === code);
      held.set(e.code, code);
      if (e.key.toLowerCase() === keyValue(code).toLowerCase() && !already) return;
      e.stopImmediatePropagation();
      if (!pressing) e.preventDefault();
      // Two keys of one action held together are one press for the game.
      if (!already) tell('keydown', code, e);
    };
    const up = (e: KeyboardEvent) => {
      if (mine.has(e)) return;
      if (buttonAt(e.target) === clicked && clicked && e.code === 'Space') e.preventDefault();
      const code = held.get(e.code);
      if (code === undefined) {
        if (now.current.open) e.stopImmediatePropagation();
        return;
      }
      held.delete(e.code);
      e.stopImmediatePropagation();
      if (![...held.values()].includes(code)) tell('keyup', code, e);
    };
    const press = (e: PointerEvent) => {
      clicked = buttonAt(e.target);
    };
    const show = () => {
      letGo();
      setRefused(false);
      setAsking(null);
      setOpen(true);
    };
    window.addEventListener('keydown', down, true);
    window.addEventListener('keyup', up, true);
    window.addEventListener('pointerdown', press, true);
    window.addEventListener('blur', letGo);
    window.addEventListener(OPEN, show);
    return () => {
      window.removeEventListener('keydown', down, true);
      window.removeEventListener('keyup', up, true);
      window.removeEventListener('pointerdown', press, true);
      window.removeEventListener('blur', letGo);
      window.removeEventListener(OPEN, show);
    };
  }, [game]);

  // The game waits.
  useEffect(() => {
    standStill(open);
    return () => standStill(false);
  }, [open]);

  if (!open) return null;
  return createPortal(
    <KeysPage
      game={game}
      asking={asking}
      refused={refused}
      onAsk={(id) => {
        setRefused(false);
        setAsking(id);
      }}
      onClose={() => setOpen(false)}
    />,
    document.body,
  );
}

function KeysPage({
  game,
  asking,
  refused,
  onAsk,
  onClose,
}: {
  game: GameId;
  asking: string | null;
  refused: boolean;
  onAsk: (id: string | null) => void;
  onClose: () => void;
}) {
  const binds = useBinds(game);
  const layout = useLayout();
  const { actions, note } = keySet(game);
  const done = useRef<HTMLButtonElement>(null);
  useEffect(() => done.current?.focus(), []);
  const pill: CSSProperties = {
    padding: '8px 24px',
    borderRadius: 999,
    border: `1px solid ${ink}0.35)`,
    background: 'transparent',
    color: '#F5ECDC',
    fontFamily: serif,
    fontSize: 16,
    cursor: 'pointer',
  };
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Keys"
      data-keys-page
      // The games steer by touching the picture: nothing done here is theirs.
      onPointerDown={(e) => e.stopPropagation()}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1400,
        overflowY: 'auto',
        display: 'grid',
        placeItems: 'safe center',
        padding: 24,
        background: 'rgba(16,10,7,0.72)',
        fontFamily: serif,
        color: '#F5ECDC',
      }}
    >
      <div
        style={{
          width: 'min(720px, 100%)',
          display: 'grid',
          gap: 24,
          padding: 32,
          borderRadius: 16,
          border: `1px solid ${ink}0.25)`,
          background: 'rgb(28,20,14)',
        }}
      >
        <div style={{ display: 'grid', gap: 8 }}>
          <h2 style={{ margin: 0, fontSize: 24, fontWeight: 400, lineHeight: 1.2 }}>Keys</h2>
          <p role="status" style={{ margin: 0, fontSize: 16, lineHeight: 1.5 }}>
            {refused
              ? 'The browser needs that key. Try another one.'
              : asking
                ? 'Press the new key. Esc leaves it as it was.'
                : 'Click a key to change it. If it is taken, the two swap.'}
          </p>
        </div>
        <ul
          style={{
            margin: 0,
            padding: 0,
            listStyle: 'none',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(280px, 100%), 1fr))',
            gap: '8px 32px',
          }}
        >
          {actions.map((a) => {
            const also = alsoOf(game, a, binds);
            const name = keyName(keyOfAction(a, binds), layout);
            const on = asking === a.id;
            return (
              <li key={a.id} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ flex: 1, fontSize: 16, lineHeight: 1.2 }}>
                  {a.label}
                  {also.length > 0 && (
                    <span style={{ display: 'block', fontSize: 14, color: `${ink}0.7)` }}>
                      or {also.map((c) => keyName(c, layout)).join(', ')}
                    </span>
                  )}
                </span>
                <button
                  type="button"
                  aria-label={`${a.label}: ${name}. Change`}
                  aria-pressed={on}
                  onClick={() => onAsk(on ? null : a.id)}
                  style={{
                    minWidth: 48,
                    minHeight: 40,
                    padding: '4px 12px',
                    borderRadius: 8,
                    border: `2px solid ${on ? '#C4A060' : '#F5ECDC'}`,
                    background: on ? 'transparent' : '#F5ECDC',
                    color: on ? '#F5ECDC' : '#5C3018',
                    fontFamily: serif,
                    fontSize: 16,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {on ? 'Press a key' : name}
                </button>
              </li>
            );
          })}
        </ul>
        {note && (
          <p style={{ margin: 0, fontSize: 14, lineHeight: 1.5, color: `${ink}0.8)` }}>{note}</p>
        )}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
          <button
            ref={done}
            type="button"
            onClick={onClose}
            style={{ ...pill, borderColor: '#C4A060' }}
          >
            Done
          </button>
          {Object.keys(binds).length > 0 && (
            <button
              type="button"
              onClick={() => {
                onAsk(null);
                saveBinds(game, {});
              }}
              style={pill}
            >
              Back to the usual keys
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
