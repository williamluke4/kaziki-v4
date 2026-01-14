import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { hashPassword, createToken, DEFAULT_PERMISSIONS } from '@/lib/auth'
import { addDays } from 'date-fns'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { organisationName, userName, email, password } = body

    if (!organisationName || !userName || !email || !password) {
      return NextResponse.json(
        { success: false, error: 'All fields are required' },
        { status: 400 }
      )
    }

    if (password.length < 8) {
      return NextResponse.json(
        { success: false, error: 'Password must be at least 8 characters' },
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

    const passwordHash = await hashPassword(password)
    const trialEndDate = addDays(new Date(), 14)

    // Create organisation, admin department, and admin user in a transaction
    const result = await prisma.$transaction(async (tx) => {
      // Create organisation
      const org = await tx.organisation.create({
        data: {
          name: organisationName,
          trialEndDate
        }
      })

      // Create Admin department
      const adminDepartment = await tx.department.create({
        data: {
          name: 'Admin',
          organisationId: org.id
        }
      })

      // Create admin user
      const adminUser = await tx.user.create({
        data: {
          name: userName,
          email,
          passwordHash,
          role: 'admin',
          permissions: DEFAULT_PERMISSIONS.admin,
          organisationId: org.id
        }
      })

      // Assign admin user to Admin department
      await tx.userDepartment.create({
        data: {
          userId: adminUser.id,
          departmentId: adminDepartment.id
        }
      })

      return { organisation: org, user: adminUser }
    })

    const { organisation, user } = result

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
