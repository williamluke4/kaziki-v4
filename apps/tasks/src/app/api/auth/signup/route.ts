import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { hashPassword, createToken, DEFAULT_PERMISSIONS, AUTH_COOKIE_OPTIONS, AUTH_COOKIE_NAME } from '@/lib/auth'
import { addDays, startOfDay } from 'date-fns'

const SOCIAL_API_URL = process.env.SOCIAL_API_URL || 'https://social.kaziki.app'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { organisationName, userName, email, password, linkedSocialUserId } = body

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

      // Create Onboarding routine (system-locked - for setup tasks)
      const onboardingRoutine = await tx.routine.create({
        data: {
          name: 'Onboarding',
          isActive: true,
          isSystemLocked: true,
          organisationId: org.id
        }
      })

      // Create admin user with optional Social link
      const adminUser = await tx.user.create({
        data: {
          name: userName,
          email,
          passwordHash,
          role: 'admin',
          permissions: DEFAULT_PERMISSIONS.admin,
          organisationId: org.id,
          // Link to Social account if provided
          ...(linkedSocialUserId && { linkedSocialUserId }),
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

      // Create onboarding tasks assigned to the Admin department
      const today = startOfDay(new Date())
      const onboardingTasks = [
        {
          name: 'Create your first department',
          description: 'Head to the Departments page and add your first department (e.g., Kitchen, Housekeeping, Maintenance).',
          sortOrder: 1,
        },
        {
          name: 'Create a routine',
          description: 'Go to Routines and create a routine to group related tasks together (e.g., Morning Prep, Weekly Clean).',
          sortOrder: 2,
        },
        {
          name: 'Invite a team member',
          description: 'Visit the Team page and add a colleague so they can see their assigned tasks.',
          sortOrder: 3,
        },
        {
          name: 'Create a task',
          description: 'Head to Team Tasks and create your first task to assign to your team.',
          sortOrder: 4,
        },
      ]

      for (const taskData of onboardingTasks) {
        const task = await tx.task.create({
          data: {
            name: taskData.name,
            description: taskData.description,
            organisationId: org.id,
            routineId: onboardingRoutine.id,
            assignedToType: 'department',
            assignedToDepartmentId: adminDepartment.id,
            recurrence: { type: 'once', sortOrder: taskData.sortOrder },
            scheduledTimes: [],
          }
        })

        // Create the task instance (no specific due date for onboarding tasks)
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

    const { organisation, user } = result

    // If linked to Social, update the Social user with the Tasks user ID
    if (linkedSocialUserId) {
      try {
        await fetch(`${SOCIAL_API_URL}/api/internal/link-tasks-user`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${process.env.INTERNAL_API_KEY}`,
          },
          body: JSON.stringify({
            socialUserId: linkedSocialUserId,
            tasksUserId: user.id,
            tasksOrgId: organisation.id,
          }),
        })
      } catch (linkError) {
        console.error('Failed to update Social user with Tasks link:', linkError)
        // Don't fail the signup, just log the error
      }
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
