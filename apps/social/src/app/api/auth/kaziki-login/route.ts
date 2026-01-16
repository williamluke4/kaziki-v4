import { NextResponse } from 'next/server'
import { getKazikiSession, hasKazikiToken } from '@/lib/kaziki-auth'
import prisma from '@/lib/db'

/**
 * Auto-login endpoint for users coming from Kaziki Tasks
 * Validates the kaziki-token and finds/creates a matching Social user
 * Returns user data that can be used to establish a session
 */
export async function GET() {
  try {
    // Check if token exists at all (for better error messages)
    const tokenExists = await hasKazikiToken()

    // Get and verify the kaziki-token
    const kazikiSession = await getKazikiSession()

    if (!kazikiSession) {
      // Provide more specific error message
      const error = tokenExists
        ? 'Token verification failed - JWT_SECRET may not match between apps'
        : 'No kaziki-token cookie found - ensure cookies are enabled'
      console.error('Kaziki login failed:', error)
      return NextResponse.json(
        { success: false, error },
        { status: 401 }
      )
    }

    // Only admins can access Social
    if (kazikiSession.role !== 'admin') {
      return NextResponse.json(
        { success: false, error: 'Social is only available for admin accounts' },
        { status: 403 }
      )
    }

    // Find the Tasks user to get their email
    // We need to query the Tasks database schema for this
    // Since both apps share the same DB, we can query directly
    const tasksUser = await prisma.$queryRaw<Array<{ id: string; name: string | null; email: string | null }>>`
      SELECT id, name, email FROM "User" WHERE id = ${kazikiSession.userId} AND "organisationId" = ${kazikiSession.organisationId}
    `

    if (!tasksUser || tasksUser.length === 0 || !tasksUser[0].email) {
      return NextResponse.json(
        { success: false, error: 'Tasks user not found or has no email' },
        { status: 404 }
      )
    }

    const { email, name } = tasksUser[0]

    // Find or create matching Social user
    let socialUser = await prisma.user.findUnique({
      where: { email }
    })

    const isNewUser = !socialUser
    const tasksUserId = kazikiSession.userId
    const tasksOrgId = kazikiSession.organisationId

    if (!socialUser) {
      // Create a Social user linked to the Tasks account
      // No password needed since they authenticate via kaziki-token
      socialUser = await prisma.user.create({
        data: {
          email,
          name: name || email.split('@')[0],
          status: 'ACTIVE',
          onboardingComplete: false,
          creditBalance: 0,
          linkedTasksUserId: tasksUserId,
          linkedTasksOrgId: tasksOrgId,
          linkedAt: new Date(),
        }
      })

      // Update the Tasks user with the Social user ID (bidirectional link)
      try {
        const TASKS_API_URL = process.env.TASKS_API_URL || 'https://tasks.kaziki.app'
        await fetch(`${TASKS_API_URL}/api/internal/link-social-user`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${process.env.INTERNAL_API_KEY}`,
          },
          body: JSON.stringify({
            tasksUserId,
            socialUserId: socialUser.id,
          }),
        })
      } catch (linkError) {
        console.error('Failed to update Tasks user with Social link:', linkError)
        // Continue anyway - the Social account is created
      }
    } else if (!socialUser.linkedTasksUserId) {
      // Existing Social user but not linked to Tasks - update the link
      socialUser = await prisma.user.update({
        where: { id: socialUser.id },
        data: {
          linkedTasksUserId: tasksUserId,
          linkedTasksOrgId: tasksOrgId,
          linkedAt: new Date(),
        }
      })

      // Update the Tasks user with the Social user ID (bidirectional link)
      try {
        const TASKS_API_URL = process.env.TASKS_API_URL || 'https://tasks.kaziki.app'
        await fetch(`${TASKS_API_URL}/api/internal/link-social-user`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${process.env.INTERNAL_API_KEY}`,
          },
          body: JSON.stringify({
            tasksUserId,
            socialUserId: socialUser.id,
          }),
        })
      } catch (linkError) {
        console.error('Failed to update Tasks user with Social link:', linkError)
      }
    }

    // Return user data for session creation
    return NextResponse.json({
      success: true,
      data: {
        user: {
          id: socialUser.id,
          email: socialUser.email,
          name: socialUser.name,
          role: socialUser.role,
          onboardingComplete: socialUser.onboardingComplete,
        },
        kazikiLinked: true,
        organisationId: kazikiSession.organisationId,
      }
    })
  } catch (error) {
    console.error('Kaziki login error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to authenticate' },
      { status: 500 }
    )
  }
}
