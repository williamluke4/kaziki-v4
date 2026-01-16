import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyPassword } from '@/lib/auth'

const SOCIAL_API_URL = process.env.SOCIAL_API_URL || 'https://social.kaziki.app'

/**
 * Check if credentials are valid for Tasks and/or Social
 * Used by the unified login page to determine which app(s) the user has access to
 */
export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json()

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 }
      )
    }

    // Check Tasks database (admin users only - they're the ones who can use both apps)
    let hasTasksAccount = false
    let tasksUser = null

    const foundTasksUser = await prisma.user.findFirst({
      where: {
        email,
        role: 'admin',
        passwordHash: { not: null }
      },
      include: { organisation: true },
    })

    if (foundTasksUser?.passwordHash) {
      const isValid = await verifyPassword(password, foundTasksUser.passwordHash)
      if (isValid) {
        hasTasksAccount = true
        tasksUser = {
          id: foundTasksUser.id,
          name: foundTasksUser.name,
          email: foundTasksUser.email,
          role: foundTasksUser.role,
          organisation: {
            id: foundTasksUser.organisation.id,
            name: foundTasksUser.organisation.name,
          },
        }
      }
    }

    // Check Social database via internal API
    let hasSocialAccount = false
    try {
      const socialResponse = await fetch(
        `${SOCIAL_API_URL}/api/internal/verify-credentials`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${process.env.INTERNAL_API_KEY}`,
          },
          body: JSON.stringify({ email, password }),
        }
      )
      hasSocialAccount = socialResponse.ok
    } catch {
      // Social service unavailable, proceed with Tasks-only check
      console.error('[unified-check] Failed to check Social credentials')
    }

    // If neither account exists with valid credentials
    if (!hasTasksAccount && !hasSocialAccount) {
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      )
    }

    return NextResponse.json({
      hasTasksAccount,
      hasSocialAccount,
      email,
      tasksUser,
    })
  } catch (error) {
    console.error('[unified-check] Error:', error)
    return NextResponse.json(
      { error: 'Authentication check failed' },
      { status: 500 }
    )
  }
}
