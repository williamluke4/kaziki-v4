import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { jwtVerify } from 'jose'
import { prisma } from '@/lib/prisma'
import { createToken, AUTH_COOKIE_OPTIONS, AUTH_COOKIE_NAME } from '@/lib/auth'

const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET || 'default-secret-change-in-production')

interface CrossAppTokenPayload {
  type: string
  socialUserId: string
  tasksUserId: string
  tasksOrgId: string
  email: string
  name: string | null
}

/**
 * API endpoint to handle Social -> Tasks callback
 * Validates the cross-app token and creates a session
 */
export async function GET() {
  try {
    // Get the cross-app token from cookies
    const cookieStore = await cookies()
    const tokenCookie = cookieStore.get('kaziki-social-crossapp-token')

    if (!tokenCookie?.value) {
      return NextResponse.json(
        { success: false, error: 'No cross-app token found' },
        { status: 401 }
      )
    }

    // Verify the token
    let payload: CrossAppTokenPayload
    try {
      const verified = await jwtVerify(tokenCookie.value, JWT_SECRET)
      payload = verified.payload as unknown as CrossAppTokenPayload
    } catch {
      return NextResponse.json(
        { success: false, error: 'Invalid or expired token' },
        { status: 401 }
      )
    }

    // Validate token type
    if (payload.type !== 'social_to_tasks') {
      return NextResponse.json(
        { success: false, error: 'Invalid token type' },
        { status: 401 }
      )
    }

    // Find the Tasks user
    const user = await prisma.user.findUnique({
      where: { id: payload.tasksUserId },
      include: { organisation: true },
    })

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Tasks user not found' },
        { status: 404 }
      )
    }

    // Verify the user belongs to the specified organisation
    if (user.organisationId !== payload.tasksOrgId) {
      return NextResponse.json(
        { success: false, error: 'Organisation mismatch' },
        { status: 403 }
      )
    }

    // Create session token
    const token = await createToken({
      userId: user.id,
      organisationId: user.organisationId,
      role: user.role,
      type: 'user',
    })

    // Set the auth cookie and clear the cross-app token
    const response = NextResponse.json({
      success: true,
      data: {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
        organisation: {
          id: user.organisation.id,
          name: user.organisation.name,
        },
      },
    })

    response.cookies.set(AUTH_COOKIE_NAME, token, AUTH_COOKIE_OPTIONS)

    // Clear the cross-app token
    response.cookies.set('kaziki-social-crossapp-token', '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 0,
      path: '/',
      domain: process.env.NODE_ENV === 'production' ? '.kaziki.app' : undefined,
    })

    return response
  } catch (error) {
    console.error('[social-callback] Error:', error)
    return NextResponse.json(
      { success: false, error: 'Authentication failed' },
      { status: 500 }
    )
  }
}
