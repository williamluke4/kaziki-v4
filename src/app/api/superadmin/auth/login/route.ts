import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyPassword, createToken } from '@/lib/auth'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email, password } = body

    if (!email || !password) {
      return NextResponse.json(
        { success: false, error: 'Email and password required' },
        { status: 400 }
      )
    }

    const superAdmin = await prisma.superAdmin.findUnique({
      where: { email: email.toLowerCase() }
    })

    if (!superAdmin) {
      return NextResponse.json(
        { success: false, error: 'Invalid credentials' },
        { status: 401 }
      )
    }

    const isValidPassword = await verifyPassword(password, superAdmin.passwordHash)

    if (!isValidPassword) {
      return NextResponse.json(
        { success: false, error: 'Invalid credentials' },
        { status: 401 }
      )
    }

    const token = await createToken({
      userId: superAdmin.id,
      organisationId: '',
      role: 'superadmin',
      type: 'superadmin'
    })

    const response = NextResponse.json({
      success: true,
      data: {
        id: superAdmin.id,
        email: superAdmin.email
      }
    })

    response.cookies.set('kaziki-token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24,
      path: '/'
    })

    return response
  } catch (error) {
    console.error('Super admin login error:', error)
    return NextResponse.json(
      { success: false, error: 'Login failed' },
      { status: 500 }
    )
  }
}
