import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { jwtVerify } from 'jose'
import prisma from '@/lib/db'

const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET || 'default-secret-change-in-production')

interface UnifiedTokenPayload {
  type: string
  socialUserId: string
  email: string
  name: string | null
}

/**
 * Validate the unified cross-app token and return user data
 * Used by the unified-callback page after redirect from unified-login
 */
export async function GET() {
  try {
    // Get the cross-app token from cookies
    const cookieStore = await cookies()
    const tokenCookie = cookieStore.get('kaziki-unified-crossapp-token')

    if (!tokenCookie?.value) {
      return NextResponse.json(
        { success: false, error: 'No unified token found' },
        { status: 401 }
      )
    }

    // Verify the token
    let payload: UnifiedTokenPayload
    try {
      const verified = await jwtVerify(tokenCookie.value, JWT_SECRET)
      payload = verified.payload as unknown as UnifiedTokenPayload
    } catch {
      return NextResponse.json(
        { success: false, error: 'Invalid or expired token' },
        { status: 401 }
      )
    }

    // Validate token type
    if (payload.type !== 'unified_to_social') {
      return NextResponse.json(
        { success: false, error: 'Invalid token type' },
        { status: 401 }
      )
    }

    // Find the Social user
    const user = await prisma.user.findUnique({
      where: { id: payload.socialUserId },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        onboardingComplete: true,
      },
    })

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404 }
      )
    }

    // Clear the cross-app token
    const response = NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        onboardingComplete: user.onboardingComplete,
      },
    })

    response.cookies.set('kaziki-unified-crossapp-token', '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 0,
      path: '/',
      domain: process.env.NODE_ENV === 'production' ? '.kaziki.app' : undefined,
    })

    return response
  } catch (error) {
    console.error('[unified-login] Error:', error)
    return NextResponse.json(
      { success: false, error: 'Authentication failed' },
      { status: 500 }
    )
  }
}
