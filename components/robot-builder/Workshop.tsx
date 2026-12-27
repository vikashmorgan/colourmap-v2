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
  dispose(): void;
}
/** An area of the strip, with a lamp of its own colour. */
export interface Area<Id extends string = string> {
  id: Id;
  name: string;
  lamp: string;
}
/** One thing to choose in an area, with its own choices. */
export interface Part {
  name: string;
  choices: ReactNode;
}

/** A screw head, as on the robot's plates. */
const SCREW =
  'radial-gradient(circle at 36% 30%, #f5dcb0 0 8%, #b98149 34%, #6b4122 62%, #24160d 72%, transparent 76%)';
/** Four of them, in the corners of a plate. */
const SCREWS = (at: number) =>
  [`left ${at}px top ${at}px`, `right ${at}px top ${at}px`]
    .concat([`left ${at}px bottom ${at}px`, `right ${at}px bottom ${at}px`])
    .map((place) => `${SCREW} ${place} / 12px 12px no-repeat`)
    .join(', ');

/** Light from a lamp under it, `k` how strong (%). */
const lit = (k: number) =>
  `background: radial-gradient(90% 110% at 50% 118%, color-mix(in srgb, var(--lamp) ${k + 26}%, #1c130e), color-mix(in srgb, var(--lamp) ${k - 26}%, #1c130e) 70%);`;
/** The menu is made like the robot: its frame wears the robot's main paint, old and chipped, screwed
 * on, and what is in it is dark iron. You choose in it as in Sky Maps: one strip with a lamp for each
 * area, folder tabs for its parts, and boxes for the choices, the chosen one lit from below. */
const CSS = `
  .rb { --chips: url(/robot-builder/chips.webp); --cream: #d6cab0;
    --calm: radial-gradient(farthest-side, var(--cream) 62%, transparent 100%); --ink: var(--light-pill-text, #5C3018);
    position: fixed; inset: 0; z-index: 1300; background: #1c120c; overflow: hidden;
    font-family: var(--font-cowboy), 'Courier New', serif; color: #F5ECDC;
    user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }
  .rb canvas { width: 100%; height: 100%; display: block; touch-action: none; cursor: grab; }
  .rb canvas:active { cursor: grabbing; }
  .rb canvas:focus-visible, .rb button:focus-visible, .rb a:focus-visible, .rb label:focus-within {
    outline: 2px solid #F5ECDC; outline-offset: 2px; }
  .rb canvas:focus-visible { outline-offset: -4px; }
  .rb-head { position: absolute; left: 16px; right: 416px; top: calc(16px + env(safe-area-inset-top));
    display: flex; justify-content: space-between; align-items: center; gap: 8px; pointer-events: none; }
  .rb-head h1 { margin: 0; white-space: nowrap; min-height: 40px; display: flex; align-items: center; padding: 0 24px;
    border-radius: 8px; font-size: 16px; font-weight: 700; line-height: 1.2; color: var(--ink);
    background: ${SCREW} left 6px center / 12px 12px no-repeat,
      ${SCREW} right 6px center / 12px 12px no-repeat, var(--calm), var(--chips) 40px 90px / 256px, var(--cream);
    box-shadow: inset 0 1px 0 rgba(255,246,228,0.7), inset 0 -2px 2px rgba(60,30,14,0.4),
      0 2px 6px rgba(28,18,12,0.5); }
  .rb-head > div { display: flex; gap: 8px; pointer-events: auto; }
  .rb-pill { display: inline-flex; align-items: center; justify-content: center; gap: 8px; flex: none;
    min-height: 40px; padding: 8px 12px; border-radius: 8px; border: 1px solid #150e09;
    background: linear-gradient(#54443a, #35291f); color: #F5ECDC; font: inherit; font-size: 15px;
    line-height: 1.2; cursor: pointer; text-decoration: none; text-shadow: 0 -1px 0 rgba(21,14,9,0.8);
    box-shadow: inset 0 1px 0 rgba(255,232,196,0.28), inset 0 -2px 3px rgba(21,14,9,0.5),
      0 2px 0 #150e09, 0 4px 6px rgba(21,14,9,0.4); }
  .rb-pill:active, .rb-pill[aria-pressed='true'] {
    transform: translateY(2px); box-shadow: inset 0 2px 5px rgba(60,30,14,0.6), 0 0 0 #150e09; }
  .rb-pill[aria-pressed='true'] { color: var(--ink); font-weight: 700;
    background: var(--calm), var(--chips) 90px 20px / 256px, var(--cream); text-shadow: 0 1px 0 rgba(255,246,228,0.5); }
  .rb-walk { position: absolute; left: 16px; bottom: 16px; }
  .rb-next { position: absolute; right: 416px; bottom: 16px; display: flex; flex-direction: column; align-items: flex-end; gap: 8px; }
  .rb-main { min-height: 48px; padding: 12px 16px; font-size: 16px; font-weight: 700; color: var(--ink);
    background: var(--calm), var(--chips) 90px 20px / 256px, var(--cream); text-shadow: 0 1px 0 rgba(255,246,228,0.5); }
  .rb-panel { position: absolute; right: 16px; top: calc(16px + env(safe-area-inset-top)); bottom: 16px;
    width: 384px; padding: 20px; display: flex; border-radius: 16px;
    background: ${SCREWS(5)}, var(--chips), linear-gradient(105deg, rgba(255,236,204,0.2), transparent 40%,
      rgba(28,18,12,0.3)), var(--paint);
    box-shadow: inset 0 1px 1px rgba(255,240,214,0.6), inset 0 -3px 4px rgba(28,18,12,0.55),
      0 8px 24px rgba(28,18,12,0.55); }
  .rb-well { flex: 1; min-width: 0; display: flex; flex-direction: column; border-radius: 8px;
    background: radial-gradient(120% 60% at 50% 0, #33271f, #1e1510);
    box-shadow: inset 0 3px 8px rgba(12,7,4,0.9), 0 1px 0 rgba(255,240,214,0.4); }
  .rb-strip { display: flex; margin: 12px 12px 16px; border-radius: 12px; overflow: hidden; border: 1px solid #150e09;
    background: linear-gradient(#4a3b32, #2c211a); box-shadow: inset 0 1px 0 rgba(255,232,196,0.24), 0 2px 4px rgba(12,7,4,0.7); }
  .rb-area { flex: 1 1 auto; min-width: 0; min-height: 56px; padding: 8px 4px; display: grid; justify-items: center; align-content: center;
    gap: 8px; border: 0; border-left: 1px solid rgba(21,14,9,0.75); background: none; color: #dcc7a0; font: inherit;
    font-size: 13px; line-height: 1.2; cursor: pointer; transition: background 0.3s; }
  .rb-area:first-child { border-left: 0; }
  .rb-area i { width: 12px; height: 12px; border-radius: 50%; opacity: 0.6; transition: opacity 0.3s, box-shadow 0.3s;
    background: radial-gradient(circle at 36% 28%, rgba(255,246,228,0.85), transparent 45%), var(--lamp);
    box-shadow: 0 0 0 2px #1a110c; }
  .rb-area[aria-selected='true'] { color: #F5ECDC; font-weight: 700; ${lit(52)} }
  .rb-area[aria-selected='true'] i { opacity: 1; box-shadow: 0 0 0 2px #1a110c, 0 0 12px 4px color-mix(in srgb, var(--lamp) 60%, transparent); }
  .rb-folders { display: flex; gap: 4px; padding: 0 12px; overflow-x: auto; scrollbar-width: none; flex: none; }
  .rb-folders::-webkit-scrollbar { display: none; }
  .rb-folder { flex: none; min-height: 40px; padding: 8px 12px; border: 1px solid transparent; border-bottom: 0; border-radius: 12px 12px 0 0;
    background: none; color: #c5ad86; font: inherit; font-size: 15px; line-height: 1.2; cursor: pointer; }
  .rb-folder[aria-selected='true'] { color: #F5ECDC; font-weight: 700; background: #35291f;
    border-color: color-mix(in srgb, var(--lamp) 60%, #150e09); }
  .rb-tray { flex: 1; min-height: 0; overflow-y: auto; scrollbar-width: thin; scrollbar-color: #8a5f36 transparent; padding: 12px;
    border-top: 1px solid color-mix(in srgb, var(--lamp) 60%, #150e09); background: linear-gradient(#35291f, transparent 96px); }
  .rb-choices { display: grid; grid-template-columns: repeat(auto-fill, minmax(100px, 1fr)); gap: 8px; }
  .rb-box { min-width: 0; min-height: 52px; padding: 8px; display: flex; align-items: center; justify-content: center; gap: 8px;
    border-radius: 12px; border: 1px solid color-mix(in srgb, var(--lamp) 40%, #150e09); background: #1c130e; color: #F5ECDC;
    font: inherit; font-size: 14px; line-height: 1.2; text-align: center; cursor: pointer; position: relative; transition: border-color 0.3s; }
  .rb-box[aria-pressed='true'] { font-weight: 700; border-color: var(--lamp); ${lit(46)}
    box-shadow: 0 0 12px color-mix(in srgb, var(--lamp) 34%, transparent); }
  .rb-pots { grid-template-columns: repeat(auto-fill, minmax(44px, 1fr)); justify-items: center; align-items: center; }
  .rb-pots .rb-box { grid-column: 1 / -1; justify-self: stretch; }
  .rb-pot { position: relative; width: 40px; height: 40px; flex: none; border-radius: 50%; padding: 0;
    border: 1px solid #150e09; cursor: pointer;
    background: radial-gradient(circle at 34% 26%, rgba(255,246,228,0.55), transparent 26%), var(--pot);
    box-shadow: inset 0 0 0 3px #a9743f, inset 0 0 0 4px #3a2314, inset 0 4px 7px 3px rgba(21,14,9,0.45),
      0 2px 4px rgba(21,14,9,0.6); }
  .rb-pot[aria-pressed='true'] { outline: 3px solid #F5ECDC; outline-offset: 2px; }
  .rb-box input { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer; }
  .rb-dot { width: 14px; height: 14px; border-radius: 50%; border: 1px solid #150e09;
    box-shadow: inset 0 1px 1px rgba(255,246,228,0.5); }
  .rb-note { margin: 0; padding: 12px 0 0; font-size: 14px; line-height: 1.5; }
  .rb-say { position: absolute; left: 0; right: 0; top: 44%; margin: 0; padding: 0 24px;
    text-align: center; font-size: 16px; pointer-events: none; }
  @media (max-width: 760px) {
    .rb-head { left: 12px; right: 12px; top: calc(12px + env(safe-area-inset-top)); }
    .rb-head, .rb-head > div { gap: 4px; }
    .rb-head .rb-pill { padding: 8px; font-size: 14px; }
    .rb-head h1 { padding: 0 8px; font-size: 14px; background: var(--calm), var(--chips) 40px 90px / 256px, var(--cream); }
    .rb-panel { left: 0; right: 0; top: auto; bottom: 0; width: auto; height: 40%; min-height: 248px;
      padding: 20px 8px 0; border-radius: 16px 16px 0 0; }
    .rb-well { border-radius: 8px 8px 0 0; }
    .rb-walk { left: 12px; bottom: calc(max(40%, 248px) + 12px); }
    .rb-next { right: 12px; bottom: calc(max(40%, 248px) + 12px); }
    .rb-strip { margin: 8px 8px 12px; }
    .rb-area { padding: 8px 0; }
    .rb-folders { padding: 0 8px; }
    .rb-tray { padding: 12px 8px calc(16px + env(safe-area-inset-bottom)); }
  }
  @media (max-width: 380px) { .rb-head h1, .rb-head .rb-pill { font-size: 13px; } }
`;

export function Choices({ pots, children }: { pots?: boolean; children: ReactNode }) {
  return <div className={pots ? 'rb-choices rb-pots' : 'rb-choices'}>{children}</div>;
}

/** One choice; `hex` puts a dot of that colour before its words. `children` can be a picture. */
export function Box({
  on,
  hex,
  onPick,
  children,
}: {
  on?: boolean;
  hex?: string | null;
  onPick(): void;
  children: ReactNode;
}) {
  return (
    <button type="button" className="rb-box" aria-pressed={on} onClick={onPick}>
      {hex && <span aria-hidden className="rb-dot" style={{ background: hex }} />}
      {children}
    </button>
  );
}

/** A pot of paint. */
export function Pot({
  name,
  hex,
  on,
  onPick,
}: {
  name: string;
  hex: string;
  on: boolean;
  onPick(): void;
}) {
  return (
    <button
      type="button"
      className="rb-pot"
      aria-label={name}
      title={name}
      aria-pressed={on}
      style={{ '--pot': hex } as CSSProperties}
      onClick={onPick}
    />
  );
}

export interface WorkshopProps<Id extends string> {
  title: string;
  /** The paint its frame wears (#rrggbb). */
  paint: string;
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
  /** Laid over the stage. */
  children?: ReactNode;
}

export function Workshop<Id extends string>(w: WorkshopProps<Id>) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const headRef = useRef<HTMLElement>(null);
  const sceneRef = useRef<StageScene | null>(null);
  const openRef = useRef(w.open);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let gone = false;
    const frameIt = () => {
      const panel = panelRef.current?.getBoundingClientRect();
      const [wide, high] = [canvas.clientWidth, canvas.clientHeight];
      // Narrower than the picture, the panel is the card at its side; else the sheet at its foot.
      const card = !!panel && panel.left > 0;
      sceneRef.current?.resize(wide, high, {
        right: card ? wide - panel.left : 0,
        bottom: panel && !card ? high - panel.top : 0,
        top: headRef.current?.getBoundingClientRect().bottom ?? 0,
      });
    };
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
        window.addEventListener('resize', frameIt);
        canvas.addEventListener('wheel', wheel, { passive: false });
      })
      .catch((error) => {
        console.error('The stage could not open', error);
        setFailed(true);
      });
    return () => {
      gone = true;
      window.removeEventListener('resize', frameIt);
      canvas.removeEventListener('wheel', wheel);
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, []);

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
  return (
    <div className="rb" style={{ '--paint': w.paint } as CSSProperties}>
      <style>{CSS}</style>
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
      <aside ref={panelRef} className="rb-panel" aria-label="Choose the parts">
        <div className="rb-well">
          <div className="rb-strip" role="tablist" aria-label="Areas">
            {w.areas.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={area.id === t.id}
                aria-controls="rb-tray"
                className="rb-area"
                style={{ '--lamp': t.lamp } as CSSProperties}
                onClick={() => w.onOpen(t.id)}
              >
                <i aria-hidden />
                {t.name}
              </button>
            ))}
          </div>
          <div
            className="rb-folders"
            role="tablist"
            aria-label={`Parts of ${area.name}`}
            key={area.id}
            style={{ '--lamp': area.lamp } as CSSProperties}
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
            key={`${area.id} ${part.name}`}
            id="rb-tray"
            className="rb-tray"
            role="tabpanel"
            aria-label={part.name}
            style={{ '--lamp': area.lamp } as CSSProperties}
          >
            {part.choices}
            {w.note}
          </div>
        </div>
      </aside>
    </div>
  );
}
