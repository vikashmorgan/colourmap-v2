import { readFile } from 'node:fs/promises';
import path from 'node:path';

import { NextResponse } from 'next/server';

import { createClient } from '@/lib/supabase/server';

/*
 * /ml-business — the ML for Business class (MSE-DIM01-8, Albert School × Politecnico
 * di Milano), for the signed-in user.
 *
 * Asked for 2026-12-06: "a new class called ML for business". Built on the LLMs page's
 * system, one self-contained HTML file, content/ml-business/index.html: lessons 1 to 3
 * from the session handouts, lesson 4 the final project. Its marks and notes go
 * through /api/coding, under keys that start with mlb|. Logged-out visitors are sent
 * to sign in and brought back.
 */
const PAGE_PATH = path.join(process.cwd(), 'content', 'ml-business', 'index.html');

export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const login = new URL('/login', request.url);
    login.searchParams.set('next', '/ml-business');
    return NextResponse.redirect(login);
  }

  const html = await readFile(PAGE_PATH, 'utf8');
  return new Response(html, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      // Personal page behind a session: never cached by a shared cache.
      'Cache-Control': 'private, no-store',
      'X-Frame-Options': 'DENY',
    },
  });
}
