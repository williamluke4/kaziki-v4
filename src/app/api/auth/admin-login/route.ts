import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyPin, createToken } from '@/lib/auth'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email, pin, organisationId } = body

    if (!email || !pin) {
      return NextResponse.json(
        { success: false, error: 'Email and PIN are required' },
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

      // Check if user has set their PIN
      if (!user.pinHash) {
        return NextResponse.json(
          { success: false, error: 'Account not activated. Please use the invite link to set your PIN.' },
          { status: 401 }
        )
      }

      const isValidPin = await verifyPin(pin, user.pinHash)
      if (!isValidPin) {
        return NextResponse.json(
          { success: false, error: 'Invalid PIN' },
          { status: 401 }
        )
      }

      return completeLogin(user, user.organisation)
    }

    // Verify PIN against each admin user (stop at first valid)
    const validUsers: typeof adminUsers = []
    for (const user of adminUsers) {
      // Skip pending users (no PIN set)
      if (!user.pinHash) continue

      const isValidPin = await verifyPin(pin, user.pinHash)
      if (isValidPin) {
        validUsers.push(user)
      }
    }

    if (validUsers.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Invalid PIN' },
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
