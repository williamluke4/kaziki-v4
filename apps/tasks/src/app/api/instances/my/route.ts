import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/auth'
import { startOfDay, endOfDay } from 'date-fns'

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Admin view as department
    const viewAsDepartmentId = request.nextUrl.searchParams.get('viewAsDepartmentId')
    let targetUserId = user.id
    let targetDepartmentIds: string[] = user.departments.map((d: { departmentId: string }) => d.departmentId)

    if (viewAsDepartmentId && user.role === 'admin') {
      // Verify department exists in the organisation
      const department = await prisma.department.findFirst({
        where: {
          id: viewAsDepartmentId,
          organisationId: user.organisationId
        }
      })

      if (department) {
        // When viewing as a department, only show department tasks
        targetDepartmentIds = [department.id]
        targetUserId = '' // Don't match any user-assigned tasks
      }
    }

    const now = new Date()

    // Get tasks assigned to target user or their departments
    const taskFilter: any = {
      organisationId: user.organisationId,
      routine: { isActive: true },
      isActive: true
    }

    // If viewing as a department, only show department tasks
    if (viewAsDepartmentId && user.role === 'admin') {
      taskFilter.assignedToType = 'department'
      taskFilter.assignedToDepartmentId = { in: targetDepartmentIds }
    } else {
      // Normal user view: show tasks assigned to them or their departments
      taskFilter.OR = [
        { assignedToUserId: targetUserId },
        {
          assignedToType: 'department',
          assignedToDepartmentId: { in: targetDepartmentIds }
        }
      ]
    }

    const tasks = await prisma.task.findMany({
      where: taskFilter,
      select: { id: true }
    })

    const taskIds = tasks.map((t: { id: string }) => t.id)

    // Get overdue instances (past due date, not completed)
    const overdueInstances = await prisma.taskInstance.findMany({
      where: {
        taskId: { in: taskIds },
        status: 'pending',
        dueDate: { lt: startOfDay(now) }
      },
      include: {
        task: {
          select: {
            id: true,
            name: true,
            description: true,
            link: true,
            recurrence: true,
            scheduledTimes: true,
            routine: { select: { id: true, name: true } },
            assignedDepartment: { select: { id: true, name: true } },
            assignedUser: { select: { id: true, name: true } },
            label: { select: { id: true, name: true } }
          }
        },
        completedByUser: { select: { id: true, name: true } }
      },
      orderBy: { dueDate: 'asc' }
    })

    // Get today's instances
    const todayInstances = await prisma.taskInstance.findMany({
      where: {
        taskId: { in: taskIds },
        dueDate: {
          gte: startOfDay(now),
          lte: endOfDay(now)
        }
      },
      include: {
        task: {
          select: {
            id: true,
            name: true,
            description: true,
            link: true,
            recurrence: true,
            scheduledTimes: true,
            routine: { select: { id: true, name: true } },
            assignedDepartment: { select: { id: true, name: true } },
            assignedUser: { select: { id: true, name: true } },
            label: { select: { id: true, name: true } }
          }
        },
        completedByUser: { select: { id: true, name: true } }
      },
      orderBy: { dueDate: 'asc' }
    })

    // Sort onboarding tasks by their sortOrder (defined in recurrence.sortOrder)
    const sortByOnboardingOrder = (instances: typeof todayInstances) => {
      return instances.sort((a, b) => {
        const aIsOnboarding = a.task.routine?.name === 'Onboarding'
        const bIsOnboarding = b.task.routine?.name === 'Onboarding'

        // If both are onboarding tasks, sort by sortOrder
        if (aIsOnboarding && bIsOnboarding) {
          const aOrder = (a.task.recurrence as { sortOrder?: number } | null)?.sortOrder ?? 999
          const bOrder = (b.task.recurrence as { sortOrder?: number } | null)?.sortOrder ?? 999
          return aOrder - bOrder
        }

        // Onboarding tasks come first
        if (aIsOnboarding && !bIsOnboarding) return -1
        if (!aIsOnboarding && bIsOnboarding) return 1

        // Keep original order for non-onboarding tasks
        return 0
      })
    }

    return NextResponse.json({
      success: true,
      data: {
        overdue: sortByOnboardingOrder(overdueInstances),
        today: sortByOnboardingOrder(todayInstances)
      }
    })
  } catch (error) {
    console.error('Get my instances error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to get instances' },
      { status: 500 }
    )
  }
}
