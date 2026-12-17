import { readFile } from 'node:fs/promises';
import path from 'node:path';

import { NextResponse } from 'next/server';

import { createClient } from '@/lib/supabase/server';

/*
 * /llm-fundamentals — the LLM Fundamentals class (MSE-ICL01-3, Prompting & API
 * Integration, Albert School), for the signed-in user.
 *
 * Asked for 2026-12-17: "LLM FUNDAMENTALS ... must be new class", with sessions 1, 3 and 6
 * "which u can call lesson A B and C". Built on the ML for Business page's system, one
 * self-contained HTML file, content/llm-fundamentals/index.html: lessons A to C from the
 * course notebooks, then the project. Its marks and notes go through /api/coding, under
 * keys that start with llf|. Logged-out visitors are sent to sign in and brought back.
 */
const PAGE_PATH = path.join(process.cwd(), 'content', 'llm-fundamentals', 'index.html');

export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const login = new URL('/login', request.url);
    login.searchParams.set('next', '/llm-fundamentals');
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
