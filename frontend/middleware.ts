// middleware.ts
import { NextResponse } from 'next/server';

export function middleware() {
  console.log('middleware is running!');
  // Create a response object
  const response = NextResponse.next();

  // Add security headers
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('X-XSS-Protection', '1; mode=block');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=()'
  );

  response.headers.set('x-middleware-Test', 'active');

  // Apply CSP (you already have this)
  const nonce = Buffer.from(crypto.randomUUID()).toString('base64');
  const csp = `
    default-src 'self';
    script-src 'self' 'nonce-${nonce}' 'strict-dynamic' 'unsafe-inline' 'unsafe-eval';
    style-src 'self' 'unsafe-inline' fonts.googleapis.com;
    img-src 'self' data: blob: https:;
    font-src 'self' fonts.gstatic.com;
    connect-src 'self' *.google-analytics.com *.analytics.google.com;
    frame-src 'self' *.youtube.com;
    object-src 'none';
    base-uri 'self';
    form-action 'self';
  `
    .replace(/\s+/g, ' ')
    .trim();

  response.headers.set('Content-Security-Policy', csp);

  // Set the nonce in a cookie for client-side use
  response.cookies.set('x-nonce', nonce, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
  });

  return response;
}

// Apply middleware to all routes
export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|api/csp-report).*)'],
};
