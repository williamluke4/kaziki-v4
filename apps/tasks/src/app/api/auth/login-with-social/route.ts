import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { createToken, hashPassword, DEFAULT_PERMISSIONS, AUTH_COOKIE_OPTIONS, AUTH_COOKIE_NAME } from '@/lib/auth'
import { addDays, startOfDay } from 'date-fns'

const SOCIAL_API_URL = process.env.SOCIAL_API_URL || 'https://social.kaziki.app'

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

    // Verify credentials against Social app
    const verifyResponse = await fetch(`${SOCIAL_API_URL}/api/internal/verify-credentials`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.INTERNAL_API_KEY}`,
      },
      body: JSON.stringify({ email, password }),
    })

    const verifyData = await verifyResponse.json()

    if (!verifyResponse.ok) {
      return NextResponse.json(
        { success: false, error: verifyData.error || 'Invalid credentials' },
        { status: 401 }
      )
    }

    const socialUser = verifyData.user

    // Check if there's already a Tasks user linked to this Social user
    const user = await prisma.user.findFirst({
      where: { linkedSocialUserId: socialUser.id },
      include: { organisation: true }
    })

    if (user) {
      // User exists, sign them in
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
            role: user.role
          },
          organisation: {
            id: user.organisation.id,
            name: user.organisation.name
          }
        }
      })

      response.cookies.set(AUTH_COOKIE_NAME, token, AUTH_COOKIE_OPTIONS)
      return response
    }

    // No linked user exists, create a new organisation and admin user
    const orgName = `${socialUser.name}'s Organisation`

    // Check if org name exists and make unique if needed
    let finalOrgName = orgName
    let suffix = 1
    while (await prisma.organisation.findUnique({ where: { name: finalOrgName } })) {
      finalOrgName = `${orgName} ${suffix}`
      suffix++
    }

    const trialEndDate = addDays(new Date(), 14)
    const SIGNUP_BONUS_ACTUAL = 2.50

    // Create organisation, admin department, admin user in a transaction
    const result = await prisma.$transaction(async (tx) => {
      // Create organisation with Social credits bonus
      const org = await tx.organisation.create({
        data: {
          name: finalOrgName,
          trialEndDate,
          socialCreditBalance: SIGNUP_BONUS_ACTUAL,
        }
      })

      // Create Admin department (system-locked)
      const adminDepartment = await tx.department.create({
        data: {
          name: 'Admin',
          isSystemLocked: true,
          organisationId: org.id
        }
      })

      // Create Core routine (system-locked)
      await tx.routine.create({
        data: {
          name: 'Core',
          isActive: true,
          isSystemLocked: true,
          organisationId: org.id
        }
      })

      // Create Onboarding routine (system-locked)
      const onboardingRoutine = await tx.routine.create({
        data: {
          name: 'Onboarding',
          isActive: true,
          isSystemLocked: true,
          organisationId: org.id
        }
      })

      // Generate a random password hash (user will login via Social)
      const randomPassword = await hashPassword(crypto.randomUUID())

      // Create admin user linked to Social
      const adminUser = await tx.user.create({
        data: {
          name: socialUser.name,
          email: socialUser.email,
          passwordHash: randomPassword,
          role: 'admin',
          permissions: DEFAULT_PERMISSIONS.admin,
          organisationId: org.id,
          linkedSocialUserId: socialUser.id,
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

      // Create onboarding tasks for the admin
      const today = startOfDay(new Date())
      const onboardingTasks = [
        {
          name: 'Create your first department',
          description: 'Departments help you organize your team. Click to create one.',
          link: '/departments',
        },
        {
          name: 'Create a routine',
          description: 'Routines group related tasks together. Click to add one.',
          link: '/routines',
        },
        {
          name: 'Invite a team member',
          description: 'Add your colleagues so they can see their tasks. Click to invite.',
          link: '/team',
        },
        {
          name: 'Create your first task',
          description: 'Tasks are the work items your team needs to complete. Click to create one.',
          link: '/tasks',
        },
      ]

      for (const taskData of onboardingTasks) {
        const task = await tx.task.create({
          data: {
            name: taskData.name,
            description: taskData.description,
            link: taskData.link,
            organisationId: org.id,
            routineId: onboardingRoutine.id,
            assignedToType: 'user',
            assignedToUserId: adminUser.id,
            recurrence: { type: 'once' },
            scheduledTimes: [],
          }
        })

        await tx.taskInstance.create({
          data: {
            taskId: task.id,
            dueDate: today,
            status: 'pending',
          }
        })
      }

      return { organisation: org, user: adminUser }
    })

    const { organisation, user: newUser } = result

    // Update Social user with the Tasks user ID
    try {
      await fetch(`${SOCIAL_API_URL}/api/internal/link-tasks-user`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.INTERNAL_API_KEY}`,
        },
        body: JSON.stringify({
          socialUserId: socialUser.id,
          tasksUserId: newUser.id,
          tasksOrgId: organisation.id,
        }),
      })
    } catch (linkError) {
      console.error('Failed to update Social user with Tasks link:', linkError)
    }

    const token = await createToken({
      userId: newUser.id,
      organisationId: organisation.id,
      role: newUser.role,
      type: 'user'
    })

    const response = NextResponse.json({
      success: true,
      data: {
        user: {
          id: newUser.id,
          name: newUser.name,
          email: newUser.email,
          role: newUser.role
        },
        organisation: {
          id: organisation.id,
          name: organisation.name
        },
        isNewAccount: true
      }
    })

    response.cookies.set(AUTH_COOKIE_NAME, token, AUTH_COOKIE_OPTIONS)
    return response

  } catch (error) {
    console.error('Login with Social error:', error)
    return NextResponse.json(
      { success: false, error: 'Login failed. Please try again.' },
      { status: 500 }
    )
  }
}
