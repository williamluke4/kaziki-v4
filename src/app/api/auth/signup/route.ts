import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { hashPin, createToken, DEFAULT_PERMISSIONS } from '@/lib/auth'
import { addDays } from 'date-fns'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { organisationName, userName, email, pin } = body

    if (!organisationName || !userName || !email || !pin) {
      return NextResponse.json(
        { success: false, error: 'All fields are required' },
        { status: 400 }
      )
    }

    if (pin.length < 4 || pin.length > 6 || !/^\d+$/.test(pin)) {
      return NextResponse.json(
        { success: false, error: 'PIN must be 4-6 digits' },
        { status: 400 }
      )
    }

    const existingOrg = await prisma.organisation.findUnique({
      where: { name: organisationName }
    })

    if (existingOrg) {
      return NextResponse.json(
        { success: false, error: 'Organisation name already exists' },
        { status: 400 }
      )
    }

    const pinHash = await hashPin(pin)
    const trialEndDate = addDays(new Date(), 14)

    const organisation = await prisma.organisation.create({
      data: {
        name: organisationName,
        trialEndDate,
        users: {
          create: {
            name: userName,
            email,
            pinHash,
            role: 'admin',
            permissions: DEFAULT_PERMISSIONS.admin
          }
        }
      },
      include: {
        users: true
      }
    })

    const user = organisation.users[0]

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
          role: user.role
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
    console.error('Signup error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to create organisation' },
      { status: 500 }
    )
  }
}
