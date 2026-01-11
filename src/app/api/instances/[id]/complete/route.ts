import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/auth'
import { RecurrenceConfig } from '@/lib/types'
import { calculateNextDueDate } from '@/lib/recurrence'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser()
    const { id } = await params

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const instance = await prisma.taskInstance.findFirst({
      where: {
        id,
        task: { organisationId: user.organisationId }
      },
      include: {
        task: {
          include: {
            assignedDepartment: true,
            assignedUser: true
          }
        }
      }
    })

    if (!instance) {
      return NextResponse.json(
        { success: false, error: 'Task instance not found' },
        { status: 404 }
      )
    }

    // Check if user can complete this task
    const userDepartmentIds = user.departments.map((d: { departmentId: string }) => d.departmentId)
    const canComplete =
      instance.task.assignedToUserId === user.id ||
      (instance.task.assignedToType === 'department' &&
        instance.task.assignedToDepartmentId &&
        userDepartmentIds.includes(instance.task.assignedToDepartmentId))

    if (!canComplete) {
      return NextResponse.json(
        { success: false, error: 'Not authorized to complete this task' },
        { status: 403 }
      )
    }

    const updatedInstance = await prisma.taskInstance.update({
      where: { id },
      data: {
        status: 'completed',
        completedBy: user.id,
        completedAt: new Date()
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
      }
    })

    // Generate next instance if this is a recurring task
    const recurrence = updatedInstance.task.recurrence as unknown as RecurrenceConfig
    if (recurrence.type !== 'once') {
      const nextDueDate = calculateNextDueDate(recurrence, updatedInstance.dueDate)
      if (nextDueDate) {
        // Use upsert to avoid duplicate instance if one already exists
        await prisma.taskInstance.upsert({
          where: {
            taskId_dueDate: {
              taskId: updatedInstance.task.id,
              dueDate: nextDueDate
            }
          },
          create: {
            taskId: updatedInstance.task.id,
            dueDate: nextDueDate,
            status: 'pending'
          },
          update: {} // Don't overwrite if exists
        })
      }
    }

    return NextResponse.json({
      success: true,
      data: updatedInstance
    })
  } catch (error) {
    console.error('Complete instance error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to complete task' },
      { status: 500 }
    )
  }
}
