/**
 * Websites of their own: on a site's own domain every page is that one page, with no accounts
 * and no login. Asset and framework paths pass through untouched.
 *
 * - Space Race, once Colour Drive (docs/specs/drive-menus.md, "The standalone site"): the racing game at /play.
 * - Delta Clash (docs/specs/drive-arena.md, "Its own website"): the arena at /delta-clash.
 * - Sky Maps (docs/specs/sky-maps-site.md): the public website at /sky-maps.
 */

/** The game's own hosts; DRIVE_HOSTS (comma-separated) can add more. */
export const DRIVE_HOSTS = ['colour-drive.vercel.app'];

/** The page that is the whole site on those hosts. */
export const DRIVE_PAGE = '/play';

export function driveHosts(extra = process.env.DRIVE_HOSTS ?? ''): string[] {
  return [
    ...DRIVE_HOSTS,
    ...extra
      .split(',')
      .map((h) => h.trim().toLowerCase())
      .filter(Boolean),
  ];
}

/** Whether a request's host is the game's own site. */
export function isDriveHost(host: string | null | undefined, hosts = driveHosts()): boolean {
  if (!host) return false;
  return hosts.includes(host.toLowerCase().split(':')[0]);
}

/** Where a path on a game's site goes: the game for any page, untouched for files and _next. */
export function sitePath(pathname: string, page: string): string | null {
  if (pathname.startsWith('/_next/')) return null;
  if (/\.[a-z0-9]+$/i.test(pathname)) return null;
  return pathname === page ? null : page;
}

export function drivePath(pathname: string): string | null {
  return sitePath(pathname, DRIVE_PAGE);
}

/** Delta Clash's own hosts (asked 2026-12-18: "a website for Delta Clash"); ARENA_HOSTS adds more. */
export const ARENA_HOSTS = ['deltaclash.vercel.app'];

/** The page that is the whole site on those hosts. */
export const ARENA_PAGE = '/delta-clash';

/** Sky Maps' own hosts (asked 2026-12-19: a website for Sky Maps); SKY_MAPS_HOSTS adds more. */
export const SKY_MAPS_HOSTS = ['skymaps.vercel.app'];

/** The page that is the whole Sky Maps site on those hosts. */
export const SKY_MAPS_PAGE = '/sky-maps';

/** A site's own hosts followed by the extra ones listed in an environment value. */
function withExtra(own: string[], extra = ''): string[] {
  return [...own, ...driveHosts(extra).slice(DRIVE_HOSTS.length)];
}

/** The page a host is the site of, or null for the app's own hosts. */
export function siteFor(
  host: string | null | undefined,
  drive = driveHosts(),
  arena = withExtra(ARENA_HOSTS, process.env.ARENA_HOSTS),
  skyMaps = withExtra(SKY_MAPS_HOSTS, process.env.SKY_MAPS_HOSTS),
): string | null {
  if (isDriveHost(host, drive)) return DRIVE_PAGE;
  if (isDriveHost(host, arena)) return ARENA_PAGE;
  if (isDriveHost(host, skyMaps)) return SKY_MAPS_PAGE;
  return null;
}
