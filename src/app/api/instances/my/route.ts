import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/auth'
import { startOfDay, endOfDay } from 'date-fns'

export async function GET() {
  try {
    const user = await getCurrentUser()

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const now = new Date()
    const userDepartmentIds = user.departments.map((d: { departmentId: string }) => d.departmentId)

    // Get tasks assigned to user or user's departments
    const tasks = await prisma.task.findMany({
      where: {
        organisationId: user.organisationId,
        routine: { isActive: true },
        isActive: true,
        OR: [
          { assignedToUserId: user.id },
          {
            assignedToType: 'department',
            assignedToDepartmentId: { in: userDepartmentIds }
          }
        ]
      },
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
          include: {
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
          include: {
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

    return NextResponse.json({
      success: true,
      data: {
        overdue: overdueInstances,
        today: todayInstances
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
