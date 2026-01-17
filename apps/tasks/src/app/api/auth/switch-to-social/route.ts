import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

const SOCIAL_URL = process.env.SOCIAL_URL || 'https://social.kaziki.app'

/**
 * Redirect endpoint for switching from Tasks to Social
 * The kaziki-token cookie is already set on .kaziki.app domain,
 * so Social can read it directly. This endpoint just:
 * 1. Verifies user is an admin
 * 2. Auto-links accounts if they exist but aren't linked
 * 3. Redirects to Social's kaziki-callback (or kaziki-setup for new users)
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
    let linkedSocialUserId = user.linkedSocialUserId

    // If not linked, check if a Social account exists and link it
    if (!linkedSocialUserId && user.email) {
      try {
        const checkResponse = await fetch(
          `${SOCIAL_URL}/api/internal/check-user-exists`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${process.env.INTERNAL_API_KEY}`,
            },
            body: JSON.stringify({ email: user.email }),
          }
        )

        if (checkResponse.ok) {
          const checkData = await checkResponse.json()
          if (checkData.exists && checkData.userId) {
            // Link the accounts
            await prisma.user.update({
              where: { id: user.id },
              data: {
                linkedSocialUserId: checkData.userId,
              },
            })
            linkedSocialUserId = checkData.userId
          }
        }
      } catch (linkError) {
        console.error('[switch-to-social] Error linking accounts:', linkError)
        // Continue - Social callback will create account if needed
      }
    }

    // Go to Social callback which will log them in or create account
    return NextResponse.redirect(`${SOCIAL_URL}/auth/kaziki-callback`)
  } catch (error) {
    console.error('[switch-to-social] Error:', error)
    return NextResponse.json(
      { error: 'Failed to switch apps' },
      { status: 500 }
    )
  }
}
