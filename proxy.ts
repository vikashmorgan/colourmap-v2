import { type NextRequest, NextResponse } from 'next/server';

import { siteFor, sitePath } from '@/lib/drive-site';
import { updateSession } from '@/lib/supabase/proxy';

export async function proxy(request: NextRequest) {
  // A game's own site (Colour Drive, Delta Clash): every page is the game, no session, no login.
  const page = siteFor(request.headers.get('host'));
  if (page) {
    const to = sitePath(request.nextUrl.pathname, page);
    if (!to) return NextResponse.next();
    const url = request.nextUrl.clone();
    url.pathname = to;
    return NextResponse.rewrite(url);
  }
  return updateSession(request);
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
};
