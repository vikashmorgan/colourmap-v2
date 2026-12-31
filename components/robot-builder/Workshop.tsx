'use client';

/**
 * The menu of the robot builder (docs/specs/drive-robot-builder.md), for anything you choose or build: a
 * stage with the thing on it, which you spin with a finger, and a panel made like the robot. The robot
 * builder and the menu before a fight are made of it, and whatever else is picked in the game can be.
 *
 *   <Workshop title="Hover bikes" paint="#ab7426" areas={…} area="bikes" parts={…} part="All"
 *     onOpen={…} open={async () => (canvas) => new MyScene(canvas)} actions={<Link … />}>
 *     buttons laid over the stage
 *   </Workshop>
 */

import {
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from 'react';
import AtomWait from '@/components/AtomWait';

import type { Tone } from '@/components/robots/kit';

/** What stands on the stage. */
export interface StageScene {
  /** The canvas is `w` by `h`, of which the panel and the header cover these edges (pixels). */
  resize(w: number, h: number, under: { right: number; bottom: number; top: number }): void;
  /** A finger is on it, moved it (pixels, seconds), let it go. */
  hold(): void;
  drag(dx: number, dy: number, dt: number): void;
  release(): void;
  /** The arrow keys (radians). */
  nudge(by: number, up: number): void;
  zoomBy(k: number): void;
  /** Somebody on the stage picks the machine up; where on the canvas they hold it then (pixels). */
  pickUp?(): Promise<{ x: number; y: number }>;
  dispose(): void;
}
/** An area of the row on top. */
export interface Area<Id extends string = string> {
  id: Id;
  name: string;
  /** No longer shown: every area has the same glass eye. */
  lamp?: string;
}
/** One thing to choose in an area, with its own choices. */
export interface Part {
  name: string;
  choices: ReactNode;
}

/** What is not painted on a machine of which only the paint is known. */
const PLAIN_TONE: Omit<Tone, 'plate'> = {
  second: '#4a3a2c',
  dark: '#33271f',
  trim: '#a9743f',
  pad: '#5a3a26',
  light: '#ff5a12',
  painted: true,
};

/** How high the machine is over and under its screen, and how far that screen is from its edges
 * (pixels): layoutOf in components/robots/machine.ts, which is loaded only when it is drawn. */
export const MACHINE = { head: 104, foot: 34 };
export const INSET = { screen: { side: 30, top: 138 }, head: { side: 22, top: 50, high: 76 } };

/** What words are written in on a plate of this paint: dark ink, or cream when the paint is dark too. */
export function onPaint(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => (Number.parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.13 ? 'var(--cream)' : 'var(--ink)';
}

/** A plate for words of any length: its corners (in %) stay as they are, `at` so big. */
const words = (piece: string, cut = '23% 12%', at = '10px 14px') =>
  `border: 0 solid transparent; border-width: ${at}; background: none; border-image: var(--${piece}) ${cut} fill stretch;`;
const name = (piece: string) => words(piece, '32% 11%', '8px 10px');

/** The menu is a machine that the robot holds: made of the same plates, screws and hoses, in the same old
 * paint. On top a row of bolted plates that slides, on its screen the shelves with the parts themselves. */
const CSS = `
  .rb { --cream: #d6cab0; --ink: #2a160b; --dark: #35291f; --wall: #33261c;
    position: fixed; inset: 0; z-index: 1300; background: #1c120c; overflow: hidden;
    font-family: var(--font-cowboy), 'Courier New', serif; color: #F5ECDC;
    user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }
  .rb > canvas { position: relative; width: 100%; height: 100%; display: block; touch-action: none; cursor: grab; }
  .rb > canvas:active { cursor: grabbing; }
  .rb canvas:focus-visible, .rb button:focus-visible, .rb a:focus-visible, .rb label:focus-within {
    outline: 2px solid #F5ECDC; outline-offset: 2px; }
  .rb > canvas:focus-visible { outline-offset: -4px; }
  .rb button, .rb a, .rb label { -webkit-tap-highlight-color: transparent; }
  .rb-head { position: absolute; left: 16px; right: 440px; top: calc(16px + env(safe-area-inset-top));
    display: flex; justify-content: space-between; align-items: center; gap: 8px; pointer-events: none; }
  .rb-head > div { display: flex; gap: 4px; pointer-events: auto; }
  .rb-head h1, .rb-pill { box-sizing: border-box; min-height: 44px; margin: 0; padding: 0 8px; display: inline-flex; flex: none;
    align-items: center; justify-content: center; gap: 8px; white-space: nowrap; font: inherit; font-size: 15px; font-weight: 700;
    line-height: 1.2; background: var(--dark); border-radius: 8px; color: #F5ECDC; text-decoration: none; }
  .rb-head h1 { color: var(--ink); background: var(--cream); }
  .rb-pill { cursor: pointer; }
  .rb-pill:active { transform: translateY(2px); }
  .rb-pill[aria-pressed='true'] { color: var(--ink); background: var(--cream); }
  .rb-main { color: var(--on-paint); background: var(--paint); font-size: 16px; min-height: 52px; }
  .rb-made .rb-head h1, .rb-made .rb-pill[aria-pressed='true'] { ${words('title')} }
  .rb-made .rb-pill { ${words('button')} }
  .rb-made .rb-main { color: var(--ink); ${words('main')} }
  .rb-walk { position: absolute; left: 16px; bottom: 16px; display: flex; flex-direction: column; align-items: flex-start; gap: 4px; }
  .rb-next { position: absolute; right: 440px; bottom: 16px; display: flex; flex-direction: column; align-items: flex-end; gap: 4px; }
  .rb-panel { position: absolute; right: 16px; top: calc(8px + env(safe-area-inset-top)); bottom: 8px; width: 412px;
    transform-origin: var(--from, 50% 0); }
  .rb-panel[data-held='no'] { visibility: hidden; }
  .rb-away .rb-panel { visibility: hidden; }
  .rb-away .rb-head { right: 16px; }
  .rb-panel[data-held='now'] { animation: rb-pick 0.55s cubic-bezier(0.2, 0.8, 0.3, 1.06); }
  @keyframes rb-pick { from { transform: scale(0.14) rotate(-7deg); } }
  .rb-machine { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 1; }
  .rb-well { position: absolute; left: ${INSET.screen.side}px; right: ${INSET.screen.side}px; top: ${INSET.screen.top}px;
    bottom: ${MACHINE.foot}px; display: flex; flex-direction: column; border-radius: 16px; overflow: hidden; background: var(--wall); }
  .rb-well::after { content: ''; position: absolute; inset: 0; border-radius: 16px; pointer-events: none;
    box-shadow: inset 0 6px 12px rgba(12,7,4,0.75), inset 0 0 6px rgba(12,7,4,0.8); }
  .rb-strip { position: absolute; z-index: 2; left: ${INSET.head.side}px; right: ${INSET.head.side}px; top: ${INSET.head.top}px;
    height: ${INSET.head.high}px; display: flex; align-items: center; overflow-x: auto; overscroll-behavior-x: contain;
    scrollbar-width: none; border-radius: 10px; scroll-behavior: smooth; }
  .rb-strip::-webkit-scrollbar, .rb-folders::-webkit-scrollbar { display: none; }
  .rb-area { flex: none; width: 92px; height: 72px; margin-right: -2px; padding: 4px 0 0; display: grid; justify-items: center;
    align-content: center; gap: 2px; border: 0; background: var(--paint) center / 100% 100% no-repeat; border-radius: 12px;
    color: var(--on-paint); font: inherit; font-size: 14px; font-weight: 700; line-height: 1.2; cursor: pointer; }
  .rb-area[aria-selected='true'] { color: var(--ink); background-color: var(--cream); }
  .rb-made .rb-area { background-color: transparent; background-image: var(--area0); }
  .rb-made .rb-area:nth-child(3n+2) { background-image: var(--area1); }
  .rb-made .rb-area:nth-child(3n) { background-image: var(--area2); }
  .rb-made .rb-area[aria-selected='true'] { background-image: var(--areaOn); }
  .rb-area i { width: 30px; height: 30px; border-radius: 50%; background: #17100c var(--eye) center / 100% 100% no-repeat; position: relative; }
  .rb-made .rb-area i { background-color: transparent; }
  .rb-area[aria-selected='true'] i::after { content: ''; position: absolute; inset: 7px; border-radius: 50%;
    border: 2px solid #ffb14a; box-shadow: 0 0 6px #ff9a2e, inset 0 0 4px #ff9a2e; }
  .rb-folders { display: flex; gap: 4px; padding: 8px 8px 4px; overflow-x: auto; scrollbar-width: none; flex: none; }
  .rb-folders[hidden] { display: none; }
  .rb-folder, .rb-box > span { box-sizing: border-box; display: flex; align-items: center; justify-content: center; text-align: center;
    font: inherit; font-size: 14px; line-height: 1.1; color: #F5ECDC; background: var(--dark); border-radius: 4px; }
  .rb-folder { flex: none; min-height: 40px; padding: 0 4px; border: 0; cursor: pointer; }
  .rb-made .rb-folder { ${name('tag')} }
  .rb-box > span { background: none; }
  .rb-folder[aria-selected='true'], .rb-box[aria-pressed='true'] > span { color: var(--ink); font-weight: 700; background: var(--cream); }
  .rb-made .rb-folder[aria-selected='true'], .rb-made .rb-box[aria-pressed='true'] > span { ${name('tagOn')} }
  .rb-tray { flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; scrollbar-width: none; }
  .rb-tray::-webkit-scrollbar { display: none; }
  .rb-choices { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); grid-auto-rows: 136px; align-content: start;
    background: var(--shelf) 0 0 / 256px 136px; }
  .rb-box { position: relative; min-width: 0; padding: 0; border: 0; background: none; color: inherit; font: inherit; cursor: pointer; }
  .rb-box > i { position: absolute; left: 0; right: 0; top: 0; bottom: 36px; background: center bottom / contain no-repeat; }
  .rb-box[aria-pressed='true'] > i { background-color: transparent; filter: drop-shadow(0 0 10px rgba(255,170,80,0.55)); }
  .rb-box[aria-pressed='true']::before { content: ''; position: absolute; inset: 0 0 36px;
    background: radial-gradient(60% 70% at 50% 60%, rgba(255,176,86,0.42), transparent); }
  .rb-box > .rb-can { background: none; }
  .rb-can::before { content: ''; position: absolute; left: 50%; bottom: -4px; width: 78px; height: 84px; margin-left: -39px;
    background: var(--can) center / 100% 100% no-repeat, var(--pot); background-color: var(--pot); background-blend-mode: multiply;
    -webkit-mask: var(--can) center / 100% 100% no-repeat; mask: var(--can) center / 100% 100% no-repeat; }
  .rb-box > span { position: absolute; left: 2px; right: 2px; bottom: 0; height: 32px; padding: 0; font-size: 13px; }
  .rb-made .rb-box[aria-pressed='true'] > span { border-width: 3px 8px; border-image-width: 10px 12px; }
  .rb-box input { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer; }
  .rb-note { margin: 0; padding: 12px 16px; font-size: 14px; line-height: 1.5; }
  .rb-say { position: absolute; left: 0; right: 0; top: 30%; margin: 0; padding: 0 24px;
    text-align: center; font-size: 16px; pointer-events: none; }
  @media (max-width: 760px), (max-aspect-ratio: 5/6) {
    .rb-head, .rb-away .rb-head { left: 8px; right: 8px; top: calc(8px + env(safe-area-inset-top)); }
    .rb-head, .rb-head > div { gap: 0; }
    .rb-head h1, .rb-head .rb-pill { padding: 0; font-size: 14px; }
    .rb-panel { left: 0; right: 0; top: auto; bottom: 0; width: auto; height: 55%; min-height: 340px; max-height: 560px; }
    .rb-walk { left: 8px; bottom: calc(clamp(340px, 55%, 560px) + 4px); }
    .rb-next { right: 8px; bottom: calc(clamp(340px, 55%, 560px) - 20px); }
  }
  /* A phone with "Desktop site" on says it is 980 wide: twice as big, it is a phone again. */
  @media (min-width: 761px) and (max-aspect-ratio: 5/8) and (pointer: coarse) { .rb { zoom: 2; } }
  @media (max-width: 380px) { .rb-head h1, .rb-head .rb-pill { font-size: 13px; } }
  @media (prefers-reduced-motion: reduce) { .rb-panel[data-held='now'] { animation: none; } .rb-strip { scroll-behavior: auto; } }
`;

/** Shelves for the choices of a part. */
export function Choices({ children }: { pots?: boolean; children: ReactNode }) {
  return <div className="rb-choices">{children}</div>;
}

/** What stands on the shelf over a name: the picture of it, or a can of paint of that colour. */
function OnShelf({ pic, hex }: { pic?: string; hex?: string | null }) {
  if (pic) return <i aria-hidden style={{ backgroundImage: `url(${pic})` }} />;
  return hex ? (
    <i aria-hidden className="rb-can" style={{ '--pot': hex } as CSSProperties} />
  ) : null;
}

/** One choice, on its shelf: its picture `pic`, or a can of the colour `hex`, over its name. */
export function Box({
  on,
  pic,
  hex,
  onPick,
  children,
}: {
  on?: boolean;
  pic?: string;
  hex?: string | null;
  onPick(): void;
  children: ReactNode;
}) {
  return (
    <button type="button" className="rb-box" aria-pressed={on} onClick={onPick}>
      <OnShelf pic={pic} hex={hex} />
      <span>{children}</span>
    </button>
  );
}

/** A can of paint. */
export function Pot({ name, ...can }: { name: string; hex: string; on: boolean; onPick(): void }) {
  return <Box {...can}>{name}</Box>;
}

/** A can of the paint you mixed yourself, `hex` if it is one: touch it to mix another. */
export function MixPot({
  name,
  value,
  mixed,
  onMix,
}: {
  name: string;
  value: string;
  mixed: boolean;
  onMix(hex: string): void;
}) {
  return (
    <label className="rb-box">
      <OnShelf hex={mixed ? value : '#d8cdb8'} />
      <span>Mix your own</span>
      <input
        type="color"
        aria-label={`${name}: mix your own`}
        value={value}
        onChange={(e) => onMix(e.target.value)}
      />
    </label>
  );
}

export interface WorkshopProps<Id extends string> {
  title: string;
  /** The paint the machine wears (#rrggbb). */
  paint: string;
  /** All its colours, when it is not just painted. */
  tone?: Tone;
  /** What the canvas is, for somebody who cannot see it. */
  label: string;
  /** While the stage is made. */
  loading: string;
  areas: readonly Area<Id>[];
  area: Id;
  /** The parts of the open area, and the open one of them. */
  parts: readonly Part[];
  part: string;
  onOpen(area: Id, part?: string): void;
  /** Loads the scene, then makes it; called once, in the browser. */
  open(): Promise<(canvas: HTMLCanvasElement) => StageScene>;
  /** Buttons and links of the header. */
  actions?: ReactNode;
  /** A line under the choices. */
  note?: ReactNode;
  /** Somebody on the stage picks the machine up first (`pickUp`); else it is there from the start. */
  handed?: boolean;
  /** The machine is put away: the whole screen is the stage. */
  away?: boolean;
  /** Drawn behind the canvas, seen where the scene leaves it clear. */
  behind?: ReactNode;
  /** Laid over the stage; what stands along its foot says `data-over="foot"`, and the scene keeps above it. */
  children?: ReactNode;
}

export function Workshop<Id extends string>(w: WorkshopProps<Id>) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const headRef = useRef<HTMLElement>(null);
  const sceneRef = useRef<StageScene | null>(null);
  const openRef = useRef(w.open);
  const handedRef = useRef(w.handed);
  const awayRef = useRef(w.away);
  const frameRef = useRef<(() => void) | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  /** The machine is still to be picked up, comes into your hands, or is there. */
  const [held, setHeld] = useState<'no' | 'now' | 'yes'>(w.handed ? 'no' : 'yes');
  const [pieces, setPieces] = useState<CSSProperties>();
  const machineRef = useRef<HTMLCanvasElement>(null);
  const trayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let gone = false;
    const frameIt = () => {
      const panel = awayRef.current ? null : panelRef.current;
      const [wide, high] = [canvas.clientWidth, canvas.clientHeight];
      // Narrower than the picture, the panel is the card at its side; else the sheet at its foot.
      const card = !!panel && panel.offsetLeft > 0;
      // What lies along the foot of the stage (`data-over="foot"`) covers it too.
      const foot = canvas.parentElement?.querySelector<HTMLElement>('[data-over="foot"]');
      sceneRef.current?.resize(wide, high, {
        right: card ? wide - panel.offsetLeft : 0,
        bottom: foot ? high - foot.offsetTop : panel && !card ? high - panel.offsetTop : 0,
        // In the page's own measure, however big it is shown.
        top: headRef.current ? headRef.current.offsetTop + headRef.current.offsetHeight : 0,
      });
    };
    frameRef.current = frameIt;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      sceneRef.current?.zoomBy(Math.exp(-e.deltaY * 0.0012));
    };
    openRef
      .current()
      .then((make) => {
        if (gone) return;
        sceneRef.current = make(canvas);
        frameIt();
        setReady(true);
        const from = handedRef.current && sceneRef.current.pickUp?.();
        if (!from) setHeld('yes');
        else {
          const take = (at?: { x: number; y: number }) => {
            clearTimeout(late);
            const panel = panelRef.current;
            if (gone || !panel) return;
            if (at)
              panel.style.setProperty(
                '--from',
                `${at.x - panel.offsetLeft}px ${at.y - panel.offsetTop}px`,
              );
            setHeld((h) => (h === 'no' ? 'now' : h));
          };
          // On a slow phone you do not wait for the end of it.
          const late = setTimeout(take, 4000);
          void from.then(take);
        }
        window.addEventListener('resize', frameIt);
        canvas.addEventListener('wheel', wheel, { passive: false });
      })
      .catch((error) => {
        console.error('The stage could not open', error);
        setFailed(true);
        setHeld('yes');
      });
    return () => {
      gone = true;
      window.removeEventListener('resize', frameIt);
      canvas.removeEventListener('wheel', wheel);
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, []);

  // Put away or taken out, it leaves the stage another size.
  useEffect(() => {
    awayRef.current = w.away;
    frameRef.current?.();
  }, [w.away]);

  // The machine is drawn for this window and in this paint; a colour that is still being mixed waits.
  const tone = JSON.stringify(w.tone ?? { ...PLAIN_TONE, plate: w.paint });
  useEffect(() => {
    const [canvas, panel] = [machineRef.current, panelRef.current];
    if (!canvas || !panel) return;
    let gone = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let drawn = '';
    const draw = async () => {
      const size = { w: panel.offsetWidth, h: panel.offsetHeight, ...MACHINE };
      if (drawn === `${size.w} ${size.h}`) return;
      const { drawMenu } = await import('@/components/robots/menu-parts');
      if (gone) return;
      drawn = `${size.w} ${size.h}`;
      const made = drawMenu(canvas, size, JSON.parse(tone));
      setPieces(
        Object.fromEntries(Object.entries(made).map(([k, url]) => [`--${k}`, `url(${url})`])),
      );
    };
    const soon = (ms: number) => {
      clearTimeout(timer);
      timer = setTimeout(
        () => draw().catch((error) => console.error('The machine could not be drawn', error)),
        ms,
      );
    };
    const again = () => soon(200);
    soon(canvas.width === 300 ? 0 : 160);
    window.addEventListener('resize', again);
    return () => {
      gone = true;
      clearTimeout(timer);
      window.removeEventListener('resize', again);
    };
  }, [tone]);

  // One finger turns it, and looks at it from above or below; two pinch to come closer.
  const fingers = useRef(new Map<number, { x: number; y: number; at: number }>());
  const apart = () => {
    const [a, b] = [...fingers.current.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };
  const down = (e: PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY, at: e.timeStamp });
    sceneRef.current?.hold();
  };
  const move = (e: PointerEvent<HTMLCanvasElement>) => {
    const f = fingers.current.get(e.pointerId);
    if (!f) return;
    const before = apart();
    const [dx, dy, dt] = [e.clientX - f.x, e.clientY - f.y, (e.timeStamp - f.at) / 1000];
    fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY, at: e.timeStamp });
    if (fingers.current.size > 1) {
      if (before > 0) sceneRef.current?.zoomBy(apart() / before);
    } else sceneRef.current?.drag(dx, dy, dt);
  };
  const up = (e: PointerEvent<HTMLCanvasElement>) => {
    fingers.current.delete(e.pointerId);
    if (!fingers.current.size) sceneRef.current?.release();
  };

  const area = w.areas.find((t) => t.id === w.area) ?? w.areas[0];
  const part = w.parts.find((p) => p.name === w.part) ?? w.parts[0];

  // The open area and part come into sight, also when the page opens on one.
  const stripRef = useRef<HTMLDivElement>(null);
  const foldersRef = useRef<HTMLDivElement>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: when another one is opened.
  useEffect(() => {
    for (const row of [stripRef.current, foldersRef.current]) {
      const on = row?.querySelector<HTMLElement>('[aria-selected="true"]');
      if (row && on) row.scrollLeft = on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2;
    }
  }, [area.id, part.name]);

  // What is chosen comes into sight.
  const shown = `${area.id} ${part.name}`;
  // biome-ignore lint/correctness/useExhaustiveDependencies: when another part is opened, not when one is chosen.
  useEffect(() => {
    const tray = trayRef.current;
    const on = tray?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!tray || !on) return;
    const top = on.offsetTop - tray.offsetTop;
    // In sight from the start, it leaves the shelves where they begin.
    tray.scrollTop =
      top + on.offsetHeight <= tray.clientHeight
        ? 0
        : top - (tray.clientHeight - on.offsetHeight) / 2;
  }, [shown]);

  return (
    <div
      className={`rb${pieces ? ' rb-made' : ''}${w.away ? ' rb-away' : ''}`}
      style={{ '--paint': w.paint, '--on-paint': onPaint(w.paint), ...pieces } as CSSProperties}
    >
      <style>{CSS}</style>
      {w.behind}
      <canvas
        ref={canvasRef}
        tabIndex={0}
        role="img"
        aria-label={w.label}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onKeyDown={(e) => {
          const way = {
            ArrowLeft: [-0.2, 0],
            ArrowRight: [0.2, 0],
            ArrowUp: [0, 0.12],
            ArrowDown: [0, -0.12],
          }[e.key];
          if (!way) return;
          e.preventDefault();
          sceneRef.current?.nudge(way[0], way[1]);
        }}
      />
      <header ref={headRef} className="rb-head">
        <h1>{w.title}</h1>
        <div>{w.actions}</div>
      </header>
      {w.children}
      {failed ? (
        <p className="rb-say" role="alert">
          This page could not open. It needs WebGL, which this browser may have turned off.
        </p>
      ) : (
        <AtomWait line={w.loading} done={ready} />
      )}
      <aside
        ref={panelRef}
        className="rb-panel"
        aria-label="Choose the parts"
        data-held={held}
        inert={w.away}
        onAnimationEnd={() => setHeld('yes')}
      >
        <div
          ref={stripRef}
          className="rb-strip"
          role="tablist"
          aria-label="Areas"
          onWheel={(e) => {
            e.currentTarget.scrollLeft += e.deltaY;
          }}
        >
          {w.areas.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={area.id === t.id}
              aria-controls="rb-tray"
              className="rb-area"
              onClick={() => w.onOpen(t.id)}
            >
              <i aria-hidden />
              {t.name}
            </button>
          ))}
        </div>
        <div className="rb-well">
          <div
            ref={foldersRef}
            className="rb-folders"
            role="tablist"
            aria-label={`Parts of ${area.name}`}
            key={area.id}
            hidden={w.parts.length < 2}
          >
            {w.parts.map((p) => (
              <button
                key={p.name}
                type="button"
                role="tab"
                aria-selected={p === part}
                aria-controls="rb-tray"
                className="rb-folder"
                onClick={() => w.onOpen(area.id, p.name)}
              >
                {p.name}
              </button>
            ))}
          </div>
          <div
            key={shown}
            ref={trayRef}
            id="rb-tray"
            className="rb-tray"
            role="tabpanel"
            aria-label={part.name}
          >
            {w.note}
            {part.choices}
          </div>
        </div>
        <canvas ref={machineRef} className="rb-machine" aria-hidden />
      </aside>
    </div>
  );
}
