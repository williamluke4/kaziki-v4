import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyPin, createToken } from '@/lib/auth'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { organisationName, email, pin } = body

    if (!organisationName || !email || !pin) {
      return NextResponse.json(
        { success: false, error: 'All fields are required' },
        { status: 400 }
      )
    }

    const organisation = await prisma.organisation.findUnique({
      where: { name: organisationName }
    })

    if (!organisation) {
      return NextResponse.json(
        { success: false, error: 'Organisation not found' },
        { status: 401 }
      )
    }

    const user = await prisma.user.findFirst({
      where: {
        organisationId: organisation.id,
        email: email.toLowerCase(),
        role: 'admin',
        isActive: true
      }
    })

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Admin not found' },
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
  } catch (error) {
    console.error('Admin login error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to login' },
      { status: 500 }
    )
  }
}
