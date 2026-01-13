import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyPin, createToken } from '@/lib/auth'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { userId, pin } = body

    if (!userId || !pin) {
      return NextResponse.json(
        { success: false, error: 'User ID and PIN are required' },
        { status: 400 }
      )
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { organisation: true }
    })

    if (!user || !user.isActive) {
      return NextResponse.json(
        { success: false, error: 'User not found or inactive' },
        { status: 401 }
      )
    }

    // Check if user has set their PIN (not a pending user)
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

    // Check billing status
    if (
      !user.organisation.billingExempt &&
      user.organisation.billingStatus === 'suspended' &&
      user.role !== 'admin'
    ) {
      return NextResponse.json(
        { success: false, error: 'Please contact your administrator' },
        { status: 403 }
      )
    }

    const token = await createToken({
      userId: user.id,
      organisationId: user.organisationId,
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
          id: user.organisation.id,
          name: user.organisation.name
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
  } catch (error) {
    console.error('Login error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to login' },
      { status: 500 }
    )
  }
}
