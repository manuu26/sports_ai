import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

/**
 * Protected routes that require authentication
 */
const protectedRoutes = ['/dashboard', '/upload'];

/**
 * Public routes that should redirect to dashboard if already authenticated
 */
const authRoutes = ['/login'];

/**
 * Middleware for route protection
 * - Checks for Firebase ID token in cookies
 * - Redirects unauthenticated users to login
 * - Redirects authenticated users away from login to dashboard
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Check for Firebase ID token in cookies
  const idToken = request.cookies.get('firebaseIdToken')?.value;
  const isAuthenticated = Boolean(idToken);

  // Check if trying to access a protected route without auth
  const isProtectedRoute = protectedRoutes.some((route) => pathname.startsWith(route));
  if (isProtectedRoute && !isAuthenticated) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Check if trying to access login while already authenticated
  const isAuthRoute = authRoutes.some((route) => pathname.startsWith(route));
  if (isAuthRoute && isAuthenticated) {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  return NextResponse.next();
}

/**
 * Paths that should be processed by the middleware
 */
export const config = {
  matcher: [
    /*
     * Match all paths except:
     * - /api/* (API routes)
     * - /_next/* (Next.js internals)
     * - /static/* (static files)
     * - /favicon.ico, /sitemap.xml, etc.
     */
    '/((?!api|_next|static|favicon.ico|sitemap.xml).*)',
  ],
};
