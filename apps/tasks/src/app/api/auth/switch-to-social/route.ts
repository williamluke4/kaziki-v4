import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'

const SOCIAL_URL = process.env.SOCIAL_URL || 'https://social.kaziki.app'

/**
 * Redirect endpoint for switching from Tasks to Social
 * The kaziki-token cookie is already set on .kaziki.app domain,
 * so Social can read it directly. This endpoint just:
 * 1. Verifies user is an admin
 * 2. Redirects to Social's kaziki-callback (or kaziki-setup for new users)
 */
export async function GET() {
  try {
    const user = await getCurrentUser()

    if (!user) {
      return NextResponse.redirect(new URL('/login', process.env.NEXT_PUBLIC_APP_URL || 'https://tasks.kaziki.app'))
    }

    if (user.role !== 'admin') {
      // Non-admins can't access Social
      return NextResponse.json(
        { error: 'Only administrators can access Kaziki Social' },
        { status: 403 }
      )
    }

    // Check if user already has a Social account linked
    const hasExistingSocialAccount = !!user.linkedSocialUserId

    if (hasExistingSocialAccount) {
      // Existing Social user - go to callback which will log them in
      // The callback checks onboardingComplete and redirects appropriately
      return NextResponse.redirect(`${SOCIAL_URL}/auth/kaziki-callback`)
    } else {
      // New to Social - go to callback which will create account and redirect to onboarding
      // The kaziki-login endpoint creates the Social user if it doesn't exist
      return NextResponse.redirect(`${SOCIAL_URL}/auth/kaziki-callback`)
    }
  } catch (error) {
    console.error('[switch-to-social] Error:', error)
    return NextResponse.json(
      { error: 'Failed to switch apps' },
      { status: 500 }
    )
  }
}
