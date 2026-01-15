import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { hashPassword, createToken, DEFAULT_PERMISSIONS, AUTH_COOKIE_OPTIONS, AUTH_COOKIE_NAME } from '@/lib/auth'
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

    // Signup bonus: $2.50 actual = $5.00 displayed (with 2x multiplier)
    const SIGNUP_BONUS_ACTUAL = 2.50

    // Create organisation, admin department, admin user, and signup bonus in a transaction
    const result = await prisma.$transaction(async (tx) => {
      // Create organisation with Social credits bonus
      const org = await tx.organisation.create({
        data: {
          name: organisationName,
          trialEndDate,
          socialCreditBalance: SIGNUP_BONUS_ACTUAL,
        }
      })

      // Create Admin department (system-locked - cannot be deleted)
      const adminDepartment = await tx.department.create({
        data: {
          name: 'Admin',
          isSystemLocked: true,
          organisationId: org.id
        }
      })

      // Create Core routine (system-locked - cannot be deleted)
      await tx.routine.create({
        data: {
          name: 'Core',
          isActive: true,
          isSystemLocked: true,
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

      // Create signup bonus transaction
      await tx.socialTransaction.create({
        data: {
          organisationId: org.id,
          amount: SIGNUP_BONUS_ACTUAL,
          type: 'signup_bonus',
          description: 'Welcome bonus - $5.00 Social credits',
          createdByUserId: adminUser.id,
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

    response.cookies.set(AUTH_COOKIE_NAME, token, AUTH_COOKIE_OPTIONS)

    return response
  } catch (error) {
    console.error('Signup error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to create organisation' },
      { status: 500 }
    )
  }
}
