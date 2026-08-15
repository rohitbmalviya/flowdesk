// ============================================================
// FlowDesk — Next.js 16 Proxy (replaces middleware.ts)
//
// Route protection:
//  All app routes EXCEPT /, /login, /register → require auth
//  /login, /register → redirect to /dashboard if already logged in
//
// Unauthenticated users hitting protected routes →
//   /login?next=<pathname>
// ============================================================

import { NextRequest, NextResponse } from 'next/server'
import { jwtVerify } from 'jose'

const COOKIE_NAME = 'fd_session'

function getEncodedSecret(): Uint8Array {
  const secret = process.env.AUTH_SECRET ?? ''
  return new TextEncoder().encode(secret)
}

interface SessionClaims {
  userId: string
  expiresAt: number
}

async function verifySession(token: string): Promise<SessionClaims | null> {
  try {
    const { payload } = await jwtVerify(token, getEncodedSecret(), {
      algorithms: ['HS256'],
    })
    return payload as unknown as SessionClaims
  } catch {
    return null
  }
}

// Routes that are public (no auth required)
const PUBLIC_ROUTES = ['/']
// Auth routes — redirect to dashboard if already logged in
const PUBLIC_AUTH_ROUTES = ['/login', '/register']

// Next's generated metadata images (opengraph-image.tsx, twitter-image.tsx,
// icon.tsx …) are served from EXTENSION-LESS paths like /opengraph-image, so
// they slip past the `*.png` exemptions in `config.matcher` below. This proxy
// denies by default, so without this they resolve to a /login redirect — and
// link-preview scrapers, which are never authenticated, silently get the sign-in
// page instead of a card. Matches nested segments too (/blog/opengraph-image)
// and the /<name>/<id> form generateImageMetadata produces.
const METADATA_IMAGE_ROUTE =
  /\/(opengraph-image|twitter-image|icon|apple-icon)(\/|$)/

function matchesPrefix(pathname: string, prefixes: string[]): boolean {
  return prefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(prefix + '/')
  )
}

function isPublic(pathname: string): boolean {
  return (
    matchesPrefix(pathname, PUBLIC_ROUTES) ||
    matchesPrefix(pathname, PUBLIC_AUTH_ROUTES) ||
    METADATA_IMAGE_ROUTE.test(pathname)
  )
}

export async function proxy(request: NextRequest): Promise<NextResponse> {
  const { pathname } = request.nextUrl

  const cookieToken = request.cookies.get(COOKIE_NAME)?.value
  const session = cookieToken ? await verifySession(cookieToken) : null
  const isAuthed = session !== null

  // Authenticated users visiting /login or /register → redirect to dashboard
  if (isAuthed && matchesPrefix(pathname, PUBLIC_AUTH_ROUTES)) {
    return NextResponse.redirect(new URL('/dashboard', request.url))
  }

  // Protected routes: anything that is NOT /, /login, /register
  if (!isPublic(pathname) && !isAuthed) {
    const loginUrl = new URL('/login', request.url)
    loginUrl.searchParams.set('next', pathname)
    return NextResponse.redirect(loginUrl)
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    /*
     * Match all paths except:
     * - _next/static  (static files)
     * - _next/image   (image optimization)
     * - favicon.ico
     * - manifest.webmanifest, robots.txt, sitemap.xml (SEO/PWA files)
     * - public assets (*.png, *.svg, *.jpg, *.ico, *.webp)
     * - /api routes   (handled by route handlers)
     */
    '/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|robots.txt|sitemap.xml|.*\\.(?:png|svg|jpg|jpeg|gif|webp|ico)$|api/).*)',
  ],
}
