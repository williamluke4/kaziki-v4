import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { getToken } from 'next-auth/jwt'

// Routes that require authentication
const protectedRoutes = ['/dashboard', '/settings', '/post']

// Routes that should redirect authenticated users
const authRoutes = ['/login', '/signup']

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Check for NextAuth session
  const nextAuthToken = await getToken({
    req: request,
    secret: process.env.NEXTAUTH_SECRET,
  })

  // Check for kaziki-token (from Tasks app)
  const kazikiToken = request.cookies.get('kaziki-token')?.value

  const isProtectedRoute = protectedRoutes.some(route => pathname.startsWith(route))
  const isAuthRoute = authRoutes.some(route => pathname.startsWith(route))

  // If user has NextAuth session, allow access to protected routes
  if (nextAuthToken) {
    // Redirect authenticated users away from auth pages
    if (isAuthRoute) {
      return NextResponse.redirect(new URL('/dashboard', request.url))
    }
    return NextResponse.next()
  }

  // If user has kaziki-token but no NextAuth session, redirect to auto-login
  if (kazikiToken && isProtectedRoute) {
    // Redirect to a client-side page that handles the auto-login
    const autoLoginUrl = new URL('/auth/kaziki-callback', request.url)
    autoLoginUrl.searchParams.set('redirect', pathname)
    return NextResponse.redirect(autoLoginUrl)
  }

  // If no session and trying to access protected route, redirect to login
  if (isProtectedRoute) {
    const loginUrl = new URL('/login', request.url)
    loginUrl.searchParams.set('callbackUrl', pathname)
    return NextResponse.redirect(loginUrl)
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/settings/:path*',
    '/post/:path*',
    '/login',
    '/signup',
  ],
}
