import type { Metadata, Viewport } from 'next';
import {
  Alfa_Slab_One,
  Almendra,
  Audiowide,
  Caveat,
  Caveat_Brush,
  Courier_Prime,
  Geist,
  Grenze_Gotisch,
  Kalam,
  Kelly_Slab,
  Londrina_Solid,
  Outfit,
  Playfair_Display,
  Righteous,
  Shrikhand,
  Special_Elite,
  Stardos_Stencil,
} from 'next/font/google';
import './globals.css';

import ZoomGuard from '@/components/ZoomGuard';
import { cn } from '@/lib/utils';

const geist = Geist({
  subsets: ['latin'],
  variable: '--font-sans',
});

const playfair = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-serif',
  weight: ['400', '500', '600'],
});

const courier = Courier_Prime({
  subsets: ['latin'],
  variable: '--font-cowboy',
  weight: ['400', '700'],
});

const outfit = Outfit({
  subsets: ['latin'],
  variable: '--font-minimal',
  weight: ['300', '400', '500'],
});

const righteous = Righteous({
  subsets: ['latin'],
  variable: '--font-groovy',
  weight: ['400'],
});

// The Sky Maps title, used by Space Race's menus (components/drive/lettering.tsx); only pages that
// draw it fetch it.
const shrikhand = Shrikhand({
  subsets: ['latin'],
  variable: '--font-glow',
  weight: '400',
  preload: false,
});

// What is said in the games (components/talk); only they fetch it.
const stardos = Stardos_Stencil({
  subsets: ['latin'],
  variable: '--font-stencil',
  weight: '700',
  preload: false,
});

// Each team of the games speaks in its own letters (lib/art/talk-teams.ts); fetched when it speaks.
const typewriter = Special_Elite({
  subsets: ['latin'],
  variable: '--font-typewriter',
  weight: '400',
  preload: false,
});
const factory = Kelly_Slab({
  subsets: ['latin'],
  variable: '--font-factory',
  weight: '400',
  preload: false,
});
const patch = Alfa_Slab_One({
  subsets: ['latin'],
  variable: '--font-patch',
  weight: '400',
  preload: false,
});
const brush = Caveat_Brush({
  subsets: ['latin'],
  variable: '--font-brush',
  weight: '400',
  preload: false,
});
const neon = Audiowide({
  subsets: ['latin'],
  variable: '--font-neon',
  weight: '400',
  preload: false,
});
const black = Grenze_Gotisch({
  subsets: ['latin'],
  variable: '--font-black',
  weight: '600',
  preload: false,
});
const scrap = Londrina_Solid({
  subsets: ['latin'],
  variable: '--font-scrap',
  weight: '400',
  preload: false,
});
const carved = Almendra({
  subsets: ['latin'],
  variable: '--font-carved',
  weight: '700',
  preload: false,
});

const caveat = Caveat({
  subsets: ['latin'],
  variable: '--font-handwritten',
  weight: ['400', '500', '600'],
});

const kalam = Kalam({
  subsets: ['latin'],
  variable: '--font-sketch',
  weight: ['300', '400'],
});

export const metadata: Metadata = {
  title: 'Colour Brain',
  description: 'The index of a life lived across several apps.',
  /*
   * What makes an added-to-home-screen launch feel like an app rather than a
   * browser tab that lost its address bar. Without appleWebApp, iOS opens the
   * PWA inside Safari chrome and the whole point of step six is gone.
   */
  appleWebApp: {
    capable: true,
    title: 'Brain',
    statusBarStyle: 'default',
  },
};

export const viewport: Viewport = {
  themeColor: '#c4a060',
  /*
   * viewportFit covers the notch so the page paints edge to edge in standalone
   * mode. Zoom stays enabled on purpose — disabling it is an accessibility
   * failure, and a launcher is not a reason to take pinch-zoom away from
   * someone who needs it. Only the games hold it still (lib/page-zoom.ts).
   */
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={cn(
        'font-sans',
        geist.variable,
        playfair.variable,
        courier.variable,
        outfit.variable,
        righteous.variable,
        shrikhand.variable,
        stardos.variable,
        typewriter.variable,
        factory.variable,
        patch.variable,
        brush.variable,
        neon.variable,
        black.variable,
        scrap.variable,
        carved.variable,
        caveat.variable,
        kalam.variable,
      )}
    >
      <body className="min-h-screen bg-background text-foreground antialiased">
        <ZoomGuard />
        {children}
      </body>
    </html>
  );
}
