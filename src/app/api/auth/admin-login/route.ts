import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyPassword, createToken } from '@/lib/auth'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email, password, organisationId } = body

    if (!email || !password) {
      return NextResponse.json(
        { success: false, error: 'Email and password are required' },
        { status: 400 }
      )
    }

    // Find all admin users with this email
    const adminUsers = await prisma.user.findMany({
      where: {
        email: email.toLowerCase(),
        role: 'admin',
        isActive: true
      },
      include: {
        organisation: {
          select: { id: true, name: true }
        }
      }
    })

    if (adminUsers.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Email not found or not an admin account' },
        { status: 401 }
      )
    }

    // If organisationId is provided, complete login to that specific org
    if (organisationId) {
      const user = adminUsers.find(u => u.organisationId === organisationId)
      if (!user) {
        return NextResponse.json(
          { success: false, error: 'Not an admin in this organisation' },
          { status: 401 }
        )
      }

      // Check if user has set their password
      if (!user.passwordHash) {
        return NextResponse.json(
          { success: false, error: 'Account not activated. Please contact your administrator.' },
          { status: 401 }
        )
      }

      const isValidPassword = await verifyPassword(password, user.passwordHash)
      if (!isValidPassword) {
        return NextResponse.json(
          { success: false, error: 'Invalid password' },
          { status: 401 }
        )
      }

      return completeLogin(user, user.organisation)
    }

    // Verify password against each admin user (stop at first valid)
    const validUsers: typeof adminUsers = []
    for (const user of adminUsers) {
      // Skip users without password set
      if (!user.passwordHash) continue

      const isValidPassword = await verifyPassword(password, user.passwordHash)
      if (isValidPassword) {
        validUsers.push(user)
      }
    }

    if (validUsers.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Invalid password' },
        { status: 401 }
      )
    }

    // Single org - log in directly
    if (validUsers.length === 1) {
      const user = validUsers[0]
      return completeLogin(user, user.organisation)
    }

    // Multiple orgs - return list for user to choose
    return NextResponse.json({
      success: true,
      requiresOrgSelection: true,
      organisations: validUsers.map(u => ({
        id: u.organisation.id,
        name: u.organisation.name
      }))
    })
  } catch (error) {
    console.error('Admin login error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to login' },
      { status: 500 }
    )
  }
}

async function completeLogin(
  user: { id: string; name: string; email: string | null; role: string; permissions: unknown; organisationId: string },
  organisation: { id: string; name: string }
) {
  const token = await createToken({
    userId: user.id,
    organisationId: organisation.id,
    role: user.role,
    type: 'user'
  })

  const response = NextResponse.json({
    success: true,
    data: {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        permissions: user.permissions
      },
      organisation: {
        id: organisation.id,
        name: organisation.name
      }
    }
  })

  response.cookies.set('kaziki-token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 7,
    path: '/'
  })

  return response
}
