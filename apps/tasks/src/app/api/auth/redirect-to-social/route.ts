import { NextRequest, NextResponse } from 'next/server'
import { SignJWT } from 'jose'

const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET || 'default-secret-change-in-production')
const SOCIAL_URL = process.env.SOCIAL_URL || 'https://social.kaziki.app'
const SOCIAL_API_URL = process.env.SOCIAL_API_URL || 'https://social.kaziki.app'

/**
 * Redirect to Social with a cross-app login token
 * Used by unified-login when user wants to go to Social
 * Verifies credentials against Social first, then redirects with a token
 */
export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json()

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password required' },
        { status: 400 }
      )
    }

    // Verify credentials against Social
    const verifyResponse = await fetch(`${SOCIAL_API_URL}/api/internal/verify-credentials`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.INTERNAL_API_KEY}`,
      },
      body: JSON.stringify({ email, password }),
    })

    if (!verifyResponse.ok) {
      return NextResponse.json(
        { error: 'Invalid credentials' },
        { status: 401 }
      )
    }

    const verifyData = await verifyResponse.json()
    const socialUser = verifyData.user

    // Generate a cross-app token for Social
    const crossAppToken = await new SignJWT({
      type: 'unified_to_social',
      socialUserId: socialUser.id,
      email: socialUser.email,
      name: socialUser.name,
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuedAt()
      .setExpirationTime('60s')
      .sign(JWT_SECRET)

    // Set the token in a cookie and return the redirect URL
    const response = NextResponse.json({
      success: true,
      redirectUrl: `${SOCIAL_URL}/auth/unified-callback`,
    })

    response.cookies.set('kaziki-unified-crossapp-token', crossAppToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60,
      path: '/',
      domain: process.env.NODE_ENV === 'production' ? '.kaziki.app' : undefined,
    })

    return response
  } catch (error) {
    console.error('[redirect-to-social] Error:', error)
    return NextResponse.json(
      { error: 'Failed to redirect' },
      { status: 500 }
    )
  }
}
