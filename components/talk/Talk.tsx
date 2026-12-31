'use client';

/**
 * Talking, for every character of the games (docs/specs/drive-talk.md): what he says is painted on an
 * iron plate in his own old paint, what you can answer hangs on chains in
 * yours. By thumb, mouse and keyboard. It knows nothing of the scene but where his face is.
 */

import {
  type CSSProperties,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { paintBox } from '@/components/talk/boxes';
import { mixEnamel, PAD, paintPlate, wornWords } from '@/components/talk/enamel';
import { standing } from '@/lib/art/stand-still';
import {
  inkOn,
  type Mouth,
  plateAt,
  type TalkChoice,
  type TalkLine,
  upright,
  wordTimes,
  YOURS,
} from '@/lib/art/talk';
import { type TalkTeam, TEAM_BOXES } from '@/lib/art/talk-teams';
import { tap } from '@/lib/hooks/tap';
import styles from './talk.module.css';

/** From his last word to your answers (s). */
const BREATH = 0.4;
/** How long what you said stays before he goes on (ms). */
const said = (text: string) => 600 + text.length * 12;
const seedOf = (text: string) => [...text].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 9973, 7);
const asks = (q: string) => window.matchMedia?.(q).matches ?? false;

/** With `data-team`, this class gives anything the letters of that team. */
export const TEAM_LETTERS = styles.team;

/** A canvas that is always the size of what stands before it, painted. */
export function Plate({ paint, seed, team }: { paint: string; seed: number; team?: TalkTeam }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    const on = c?.parentElement;
    if (!c || !on) return;
    let was = '';
    const draw = () => {
      const [w, h] = [on.offsetWidth, on.offsetHeight];
      if (was === `${w} ${h}`) return;
      was = `${w} ${h}`;
      if (team) paintBox(c, w, h, TEAM_BOXES[team], seed);
      else paintPlate(c, w, h, paint, seed);
    };
    draw();
    if (typeof ResizeObserver === 'undefined') return;
    const eye = new ResizeObserver(draw);
    eye.observe(on);
    return () => eye.disconnect();
  }, [paint, seed, team]);
  return (
    <canvas
      ref={ref}
      aria-hidden
      className={styles.plate}
      style={{
        inset: -PAD,
        width: `calc(100% + ${PAD * 2}px)`,
        height: `calc(100% + ${PAD * 2}px)`,
      }}
    />
  );
}

export interface TalkProps {
  line: TalkLine | null;
  /** The paint of whoever speaks: `COATS`, or any colour. */
  coat: string;
  /** His team: he speaks from its box, in its letters. Without one he has an iron plate. */
  team?: TalkTeam;
  /** Your own paint. */
  yours?: string;
  /** What you can answer; it shows once he has said it. */
  choices?: readonly Pick<TalkChoice, 'id' | 'text' | 'cut'>[];
  /** Where his face is on the screen now. Asked for every frame. */
  mouth: () => Mouth | null;
  /** You want his next words. */
  onNext: () => void;
  onPick: (id: string) => void;
}

const NOTHING: NonNullable<TalkProps['choices']> = [];

export default function Talk({
  line,
  coat: own,
  team,
  yours = YOURS,
  choices = NOTHING,
  mouth,
  onNext,
  onPick,
}: TalkProps) {
  const box = team && TEAM_BOXES[team];
  const coat = box ? box.paint : own;
  const [calm] = useState(() => asks('(prefers-reduced-motion: reduce)'));
  const [touch] = useState(() => asks('(pointer: coarse)'));
  const [mask, setMask] = useState('');
  /** How many of his words are there. */
  const [shown, setShown] = useState(0);
  const [open, setOpen] = useState(false);
  const [hot, setHot] = useState(-1);
  const [picked, setPicked] = useState(-1);
  const plate = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLFieldSetElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const text = line?.text ?? '';
  const words = wordTimes(text);
  const waits = choices.length > 0;
  /** Seconds since the line began; the loop counts it on. */
  const since = useRef(0);
  const now = useRef({ words, waits, mouth });
  now.current = { words, waits, mouth };

  useEffect(() => {
    mixEnamel();
    setMask(wornWords());
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  /** Who spoke last: his name is only said when it is somebody else. */
  const last = useRef<TalkLine | null>(null);
  const [named, setNamed] = useState(true);

  // biome-ignore lint/correctness/useExhaustiveDependencies: each line begins anew
  useEffect(() => {
    since.current = calm ? 1e6 : 0;
    setShown(calm ? 1e6 : 0);
    setOpen(calm);
    setHot(-1);
    setPicked(-1);
    if (line && text !== last.current?.text) {
      setNamed(last.current?.who !== line.who);
      last.current = line;
    }
  }, [text, calm]);

  useEffect(() => {
    let raf = 0;
    let before = 0;
    const draw = (t: number) => {
      raf = requestAnimationFrame(draw);
      const dt = before ? Math.min(0.1, (t - before) / 1000) : 0;
      before = t;
      if (!standing()) since.current += dt;
      const { words, waits, mouth } = now.current;
      setShown(words.filter((w) => since.current >= w.at).length);
      if (waits && since.current > (words.at(-1)?.at ?? 0) + BREATH) setOpen(true);
      const box = plate.current;
      const m = box && mouth();
      if (!box || !m) return;
      const size = { w: box.offsetWidth, h: box.offsetHeight };
      const screen = { w: window.innerWidth, h: window.innerHeight };
      // On an upright phone your answers lie under his words; else beside them.
      const under = panel.current?.getBoundingClientRect();
      const floor = under && under.top - 16;
      let at = plateAt(m, size, screen, upright(screen) ? floor : undefined);
      // Beside his face it could still hang over them: then it goes up.
      if (under && at[0] + size.w / 2 > under.left && at[0] - size.w / 2 < under.right)
        at = plateAt(m, size, screen, floor);
      box.style.transform = `translate(${(at[0] - size.w / 2).toFixed(1)}px, ${(at[1] - size.h / 2).toFixed(1)}px)`;
      box.style.opacity = '1';
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);

  // As wide as its longest line, no wider; again when the stencil letters have come.
  const speech = useRef<HTMLParagraphElement>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: each line has its own width
  useLayoutEffect(() => {
    let gone = false;
    const narrow = () => {
      const p = speech.current;
      if (gone || !p) return;
      p.style.width = '';
      const ends = [...p.querySelectorAll<HTMLElement>('[data-word]')].map(
        (w) => w.offsetLeft + w.offsetWidth,
      );
      const wide = Math.ceil(Math.max(0, ...ends));
      if (wide) p.style.width = `${wide + 1}px`;
    };
    narrow();
    void document.fonts?.ready.then(narrow);
    return () => {
      gone = true;
    };
  }, [text, named]);

  /** First the words he has not said yet, then the next ones. */
  const next = useCallback(() => {
    const { words, waits } = now.current;
    if (since.current < (words.at(-1)?.at ?? 0)) {
      since.current = 1e6;
      setShown(words.length);
      if (waits) setOpen(true);
    } else if (!waits) onNext();
  }, [onNext]);

  const pick = useCallback(
    (i: number) => {
      const c = choices[i];
      if (!c || !open || timer.current) return;
      if (c.cut || calm) return onPick(c.id);
      setPicked(i);
      timer.current = setTimeout(() => {
        timer.current = null;
        onPick(c.id);
      }, said(c.text));
    },
    [choices, open, calm, onPick],
  );

  const step = useRef<(e: KeyboardEvent) => void>(() => {});
  step.current = (e) => {
    // The Keys page is open, or something else is asked of the keyboard.
    if (standing() || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase();
    const many = choices.length;
    const mine = () => {
      e.preventDefault();
      e.stopImmediatePropagation();
    };
    if (k === 'enter' || k === ' ') {
      // A button that has the focus is pressed by the browser itself.
      if (e.target instanceof Element && e.target.closest('button, a')) {
        e.stopImmediatePropagation();
        return;
      }
      mine();
      if (e.repeat) return;
      if (open && hot >= 0) pick(hot);
      else next();
    } else if (open && many) {
      const down = k === 'arrowdown' || k === 's';
      if (down || k === 'arrowup' || k === 'w') {
        mine();
        setHot((h) => (h < 0 ? (down ? 0 : many - 1) : (h + (down ? 1 : -1) + many) % many));
      } else if (/^[1-9]$/.test(k) && Number(k) <= many) {
        mine();
        if (!e.repeat) pick(Number(k) - 1);
      }
    }
  };
  useEffect(() => {
    const hear = (e: KeyboardEvent) => step.current(e);
    window.addEventListener('keydown', hear, true);
    return () => window.removeEventListener('keydown', hear, true);
  }, []);

  if (!line) return null;
  const answers = open && waits;
  const vars = {
    '--worn': mask || 'none',
    '--ink': box ? box.ink : inkOn(coat),
    '--name': box?.name,
    '--your-ink': inkOn(yours),
  } as CSSProperties;
  return (
    <div
      className={`${styles.talk} ${styles.team}`}
      style={vars}
      data-calm={calm || undefined}
      data-team={team}
    >
      <div aria-hidden data-testid="talk-next" className={styles.next} onPointerDown={next} />
      {picked < 0 && (
        <div ref={plate} className={styles.box}>
          <div className={styles.says} key={text}>
            <Plate paint={coat} seed={seedOf(text)} team={team} />
            <p
              ref={speech}
              data-testid="line"
              aria-live="polite"
              className={text.includes('♪') ? styles.tune : undefined}
            >
              {line.who && (
                <span data-word className={named ? styles.who : 'sr-only'}>
                  {line.who}
                </span>
              )}
              {words.map((w, i) => (
                <span key={i}>
                  <span data-word className={styles.word} data-on={i < shown || undefined}>
                    {w.word}
                  </span>
                  {i < words.length - 1 && ' '}
                </span>
              ))}
            </p>
          </div>
        </div>
      )}
      {answers && (
        <fieldset
          ref={panel}
          className={styles.answers}
          data-many={choices.length > 2 || undefined}
        >
          <legend className="sr-only">Your answer</legend>
          {choices.map((c, i) => (
            <button
              key={c.id}
              type="button"
              data-hot={hot === i || undefined}
              data-said={picked === i || undefined}
              data-gone={(picked >= 0 && picked !== i) || undefined}
              style={{ '--i': i } as CSSProperties}
              onPointerEnter={() => setHot(i)}
              onFocus={() => setHot(i)}
              {...tap(() => pick(i))}
            >
              <Plate paint={yours} seed={seedOf(c.text)} />
              {!touch && (
                <span aria-hidden className={styles.number}>
                  {i + 1}
                </span>
              )}
              <span className={styles.text}>{c.text}</span>
            </button>
          ))}
        </fieldset>
      )}
      {!waits && (
        <button type="button" className={styles.on} {...tap(next)}>
          Go on
        </button>
      )}
    </div>
  );
}
