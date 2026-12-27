/**
 * The ways to fight (docs/specs/drive-fights.md): space combat, the arena sword fights, the
 * mound hunt and the lizard rider, each a picture that fills its share of the screen. One tap and you are in it.
 */

import { labelFace, lit } from '@/components/drive/lettering';
import WaitLink from '@/components/WaitLink';
import { FIGHTS } from '@/lib/art/fights';
import { MENU_HREF } from '@/lib/art/space-robots';

export default function Fights() {
  return (
    <main className="fights">
      <style>{`
        .fights { position: fixed; inset: 0; z-index: 1300; display: grid; gap: 4px; background: #0b0907; grid-auto-rows: minmax(0, 1fr) }
        .fight { position: relative; overflow: hidden; display: grid; align-content: end; justify-items: center; gap: 8px; text-align: center; text-decoration: none;
          padding: 24px 24px calc(32px + env(safe-area-inset-bottom)) }
        .fights-menu { position: absolute; z-index: 2; top: calc(16px + env(safe-area-inset-top)); right: 16px; padding: 12px 16px; border: 1px solid rgba(255,226,180,.4); border-radius: 999px;
          background: rgba(20,8,6,.72); color: #F5ECDC; font: 14px ${labelFace}; text-decoration: none }
        .fight img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: 50% 100%; transition: transform 600ms ease-out }
        .fight::after { content: ''; position: absolute; inset: 40% 0 0; background: linear-gradient(rgba(11,9,7,0), rgba(11,9,7,.88)) }
        .fight > span { position: relative; z-index: 1 }
        .fight:hover img, .fight:focus-visible img { transform: scale(1.03) }
        .fight:focus-visible { outline: 2px solid #ffe2b4; outline-offset: -8px }
        @media (orientation: portrait) { .fight img { object-position: 50% 45% } }
        @media (orientation: landscape) { .fights { grid-auto-rows: auto; grid-auto-columns: minmax(0, 1fr); grid-auto-flow: column } }
        @media (prefers-reduced-motion: reduce) { .fight img { transition: none } }
      `}</style>
      <WaitLink href={MENU_HREF} line="Main menu" className="fights-menu">
        Main menu
      </WaitLink>
      {FIGHTS.map((f) => (
        <WaitLink key={f.href} href={f.href} line={f.name} className="fight" aria-label={f.name}>
          <img src={f.picture} alt="" />
          <span style={lit('clamp(24px, 2.8vw, 44px)', true)}>{f.name}</span>
          <span style={{ fontFamily: labelFace, fontSize: 16, color: 'rgba(255,248,240,0.88)' }}>
            {f.line}
          </span>
        </WaitLink>
      ))}
    </main>
  );
}
