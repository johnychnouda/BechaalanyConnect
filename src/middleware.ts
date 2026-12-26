import { NextRequest, NextResponse } from 'next/server';
import { getToken } from 'next-auth/jwt';

// Define protected paths that require authentication
const protectedPaths = [
  '/profile',
  '/account-verification',
  '/account-dashboard',
  '/account-dashboard/account-settings',
  '/account-dashboard/my-orders',
  '/account-dashboard/my-payments',
  '/account-dashboard/add-credits',
  '/account-dashboard/api-keys',
  // Add other protected routes here
];

// Define admin-only paths
const adminPaths = [
  '/admin',
  // Add other admin routes here
];

export async function middleware(req: NextRequest) {
  const { pathname, locale, defaultLocale } = req.nextUrl;
  // `pathname` comes without the language, so every address built here has to put it back
  // or an Arabic visitor lands on the English page.
  const inLocale = (path: string) =>
    locale && locale !== defaultLocale ? `/${locale}${path === '/' ? '' : path}` : path;

  // Redirect /about to /about-us if needed
  if (pathname === '/about') {
    return NextResponse.redirect(new URL(inLocale('/about-us'), req.url));
  }

  // Check authentication for protected routes
  const isProtectedPath = protectedPaths.some(path => pathname.startsWith(path));
  const isAdminPath = adminPaths.some(path => pathname.startsWith(path));
  
  if (isProtectedPath || isAdminPath) {
    try {
      const token = await getToken({ 
        req, 
        secret: process.env.NEXTAUTH_SECRET 
      });
      
      // If not authenticated, redirect to login
      if (!token) {
        const url = new URL(inLocale('/auth/signin'), req.url);
        url.searchParams.set('callbackUrl', inLocale(pathname));
        return NextResponse.redirect(url);
      }
      
      // Users who haven't submitted (or were rejected on) their identity
      // documents can only browse — dashboard pages require verification
      const verificationStatus = (token as { laravelUser?: { verification_status?: string } })?.laravelUser?.verification_status;
      if (
        pathname.startsWith('/account-dashboard') &&
        (verificationStatus === 'unsubmitted' || verificationStatus === 'rejected')
      ) {
        return NextResponse.redirect(new URL(inLocale('/account-verification'), req.url));
      }

      // Check admin routes - ensure token has role property
      if (isAdminPath) {
        const userRole = (token as { role?: string; laravelUser?: { role?: string } })?.role || (token as { laravelUser?: { role?: string } })?.laravelUser?.role;
        if (userRole !== 'admin') {
          return NextResponse.redirect(new URL(inLocale('/'), req.url));
        }
      }
    } catch (error) {
      console.error('Middleware authentication error:', error);
      // If there's an error with token verification, redirect to login
      const url = new URL(inLocale('/auth/signin'), req.url);
      url.searchParams.set('callbackUrl', inLocale(pathname));
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next();
}

// Configure which paths the middleware should run on
export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     */
    '/((?!api|_next/static|_next/image|favicon.ico|public).*)',
  ],
};
