import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession, getCurrentUser } from '@/lib/auth'
import { Permissions, RecurrenceConfig } from '@/lib/types'
import { calculateFirstDueDate, calculateDueDatesForOccurrence } from '@/lib/recurrence'

export async function GET(request: NextRequest) {
  try {
    const session = await getSession()

    if (!session || session.type !== 'user') {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const routineId = request.nextUrl.searchParams.get('routineId')

    const tasks = await prisma.task.findMany({
      where: {
        organisationId: session.organisationId,
        ...(routineId && { routineId })
      },
      include: {
        routine: { select: { id: true, name: true, isActive: true } },
        assignedDepartment: { select: { id: true, name: true } },
        assignedUser: { select: { id: true, name: true } },
        label: { select: { id: true, name: true } },
        instances: {
          orderBy: { dueDate: 'desc' },
          take: 10, // Get recent instances to find both pending and completed
          select: {
            id: true,
            dueDate: true,
            status: true,
            completedAt: true,
            completedByUser: { select: { id: true, name: true } }
          }
        }
      },
      orderBy: { name: 'asc' }
    })

    // Transform to include nextInstance and lastCompletedInstance for frontend
    const tasksWithInstances = tasks.map(task => {
      const pendingInstance = task.instances.find(i => i.status === 'pending')
      const completedInstance = task.instances.find(i => i.status === 'completed')
      return {
        ...task,
        nextInstance: pendingInstance || null,
        lastCompletedInstance: completedInstance || null,
        instances: undefined // Remove the array
      }
    })

    return NextResponse.json({
      success: true,
      data: tasksWithInstances
    })
  } catch (error) {
    console.error('Get tasks error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to get tasks' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const permissions = user.permissions as unknown as Permissions
    if (!permissions.canManageTasks && user.role !== 'admin') {
      return NextResponse.json(
        { success: false, error: 'Permission denied' },
        { status: 403 }
      )
    }

    const body = await request.json()
    const {
      name,
      description,
      routineId,
      assignedToType,
      assignedToDepartmentId,
      assignedToUserId,
      labelId,
      recurrence,
      scheduledTimes
    } = body

    if (!name || !routineId || !assignedToType || !recurrence) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields' },
        { status: 400 }
      )
    }

    if (assignedToType === 'department' && !assignedToDepartmentId) {
      return NextResponse.json(
        { success: false, error: 'Department ID required when assigning to department' },
        { status: 400 }
      )
    }

    if (assignedToType === 'user' && !assignedToUserId) {
      return NextResponse.json(
        { success: false, error: 'User ID required when assigning to user' },
        { status: 400 }
      )
    }

    const task = await prisma.task.create({
      data: {
        name,
        description,
        routineId,
        assignedToType,
        assignedToDepartmentId: assignedToType === 'department' ? assignedToDepartmentId : null,
        assignedToUserId: assignedToType === 'user' ? assignedToUserId : null,
        labelId,
        recurrence,
        scheduledTimes: scheduledTimes || [],
        organisationId: user.organisationId
      },
      include: {
        routine: { select: { id: true, name: true } },
        assignedDepartment: { select: { id: true, name: true } },
        assignedUser: { select: { id: true, name: true } },
        label: { select: { id: true, name: true } }
      }
    })

    // Generate the first task instance(s) based on recurrence and scheduled times
    const firstBaseDate = calculateFirstDueDate(recurrence as RecurrenceConfig)
    if (firstBaseDate) {
      const dueDates = calculateDueDatesForOccurrence(firstBaseDate, scheduledTimes || [])
      for (const dueDate of dueDates) {
        await prisma.taskInstance.create({
          data: {
            taskId: task.id,
            dueDate,
            status: 'pending'
          }
        })
      }
    }

    return NextResponse.json({
      success: true,
      data: task
    })
  } catch (error) {
    console.error('Create task error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to create task' },
      { status: 500 }
    )
  }
}
