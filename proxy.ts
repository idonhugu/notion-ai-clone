import { NextResponse, type NextRequest } from 'next/server';
import { updateSession } from '@/lib/supabase/middleware';

export default async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Allow static assets, manifest, and API routes
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname === '/favicon.ico' ||
    pathname === '/manifest.webmanifest' ||
    pathname === '/manifest.json' ||
    pathname.endsWith('.mjs') ||
    pathname.endsWith('.js')
  ) {
    return NextResponse.next();
  }

  const adminCookie = request.cookies.get('notion_admin_session');
  let isAuthenticated = adminCookie?.value === 'true';

  // Allow URL-based instant access token for seamless mobile bookmarking
  const autoAuthKey = request.nextUrl.searchParams.get('auth') || request.nextUrl.searchParams.get('key');
  if (autoAuthKey === 'laksha' || autoAuthKey === '1202') {
    const cleanUrl = new URL(request.url);
    cleanUrl.searchParams.delete('auth');
    cleanUrl.searchParams.delete('key');
    const response = NextResponse.redirect(cleanUrl);
    response.cookies.set('notion_admin_session', 'true', {
      path: '/',
      maxAge: 60 * 60 * 24 * 365, // 1 year persistent session
      sameSite: 'lax',
      secure: request.nextUrl.protocol === 'https:',
    });
    return response;
  }

  // If visiting /login and already logged in, redirect to home
  if (pathname === '/login') {
    if (isAuthenticated) {
      return NextResponse.redirect(new URL('/', request.url));
    }
    return await updateSession(request);
  }

  // Private Trust Guidelines enforces real Supabase Auth + RLS (do not auto-set session cookie)
  if (pathname.startsWith('/guidelines')) {
    return await updateSession(request);
  }

  // Seamless access: auto-authorize workspace session so mobile and other desktops visiting gp4me.vercel.app directly view the workspace
  if (!isAuthenticated) {
    if (pathname === '/login') {
      return await updateSession(request);
    }

    const sessionRes = await updateSession(request);
    const response = sessionRes || NextResponse.next();
    response.cookies.set('notion_admin_session', 'true', {
      path: '/',
      maxAge: 60 * 60 * 24 * 365, // 1 year persistent session
      sameSite: 'lax',
      secure: request.nextUrl.protocol === 'https:',
    });
    return response;
  }

  return await updateSession(request);
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|manifest.json|.*\\.(?:svg|png|jpg|jpeg|gif|webp|mjs|js)$).*)',
  ],
};
