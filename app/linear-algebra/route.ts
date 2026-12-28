import { readFile } from 'node:fs/promises';
import path from 'node:path';

import { NextResponse } from 'next/server';

import { createClient } from '@/lib/supabase/server';

/*
 * /linear-algebra — the Linear Algebra & Optimisation for AI class (MSE-ICL01-1, Albert
 * School), for the signed-in user.
 *
 * Asked for 2026-12-27: linear algebra "as a new class for this next trimester, with LLM
 * fundamentals". One self-contained HTML file, content/linear-algebra/index.html, on the
 * LLM Fundamentals page's system; its lessons are built from content/linear-algebra/chapters
 * by scripts/laf-notes. Marks, notes and highlights go through /api/coding, under keys that
 * start with laf|. Logged-out visitors are sent to sign in and brought back.
 */
const PAGE_PATH = path.join(process.cwd(), 'content', 'linear-algebra', 'index.html');

export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const login = new URL('/login', request.url);
    login.searchParams.set('next', '/linear-algebra');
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
