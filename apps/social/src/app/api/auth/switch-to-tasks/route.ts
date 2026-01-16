import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { SignJWT } from 'jose'
import { authOptions } from '@/lib/auth'
import prisma from '@/lib/db'

const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET || 'default-secret-change-in-production')
const TASKS_URL = process.env.TASKS_URL || 'https://tasks.kaziki.app'

/**
 * Redirect endpoint for switching from Social to Tasks
 * Generates a cross-app token and redirects to Tasks callback
 */
export async function GET() {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.redirect(new URL('/login', process.env.NEXTAUTH_URL || 'https://social.kaziki.app'))
    }

    // Get user with linked account info
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        email: true,
        name: true,
        linkedTasksUserId: true,
        linkedTasksOrgId: true,
      },
    })

    if (!user || !user.email) {
      return NextResponse.json(
        { error: 'User not found or has no email' },
        { status: 404 }
      )
    }

    // Check if user already has a linked Tasks account
    if (user.linkedTasksUserId && user.linkedTasksOrgId) {
      // User already has a Tasks account - generate cross-app token and redirect to callback
      const crossAppToken = await new SignJWT({
        type: 'social_to_tasks',
        socialUserId: user.id,
        tasksUserId: user.linkedTasksUserId,
        tasksOrgId: user.linkedTasksOrgId,
        email: user.email,
        name: user.name,
      })
        .setProtectedHeader({ alg: 'HS256' })
        .setIssuedAt()
        .setExpirationTime('60s')
        .sign(JWT_SECRET)

      // Set token in cookie and redirect to Tasks callback
      const response = NextResponse.redirect(`${TASKS_URL}/auth/social-callback`)
      response.cookies.set('kaziki-social-crossapp-token', crossAppToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 60,
        path: '/',
        domain: process.env.NODE_ENV === 'production' ? '.kaziki.app' : undefined,
      })

      return response
    }

    // User doesn't have a Tasks account yet
    // Redirect to Tasks login page where they can use "Sign in with Kaziki Social"
    return NextResponse.redirect(`${TASKS_URL}/login?from=social`)
  } catch (error) {
    console.error('[switch-to-tasks] Error:', error)
    return NextResponse.json(
      { error: 'Failed to switch apps' },
      { status: 500 }
    )
  }
}
