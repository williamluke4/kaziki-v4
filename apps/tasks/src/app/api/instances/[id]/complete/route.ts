import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/auth'
import { RecurrenceConfig } from '@/lib/types'
import { calculateNextDueDate, hasScheduledTime, getTimeFromDate, applyTimeToDate } from '@/lib/recurrence'
import { startOfDay } from 'date-fns'
import { logActivity } from '@/lib/log-activity'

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
    // Admins can complete any task
    const isAdmin = user.role === 'admin'
    const userDepartmentIds = user.departments.map((d: { departmentId: string }) => d.departmentId)
    const canComplete =
      isAdmin ||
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

    // Check if task has a scheduled time and if it's too early to complete
    const scheduledTimes = instance.task.scheduledTimes as string[] | null
    if (scheduledTimes && scheduledTimes.length > 0) {
      const now = new Date()
      const dueDate = new Date(instance.dueDate)
      const today = startOfDay(now)
      const dueDay = startOfDay(dueDate)

      // Only check time if the task is due today
      if (today.getTime() === dueDay.getTime()) {
        // Get the earliest scheduled time
        const earliestTime = scheduledTimes.sort()[0]
        const [hours, minutes] = earliestTime.split(':').map(Number)

        // Create scheduled datetime
        const scheduledDateTime = new Date(dueDate)
        scheduledDateTime.setHours(hours, minutes, 0, 0)

        // Allow completing 30 minutes before scheduled time
        const allowedStartTime = new Date(scheduledDateTime.getTime() - 30 * 60 * 1000)

        if (now < allowedStartTime) {
          const timeStr = scheduledDateTime.toLocaleTimeString('en-US', {
            hour: 'numeric',
            minute: '2-digit',
            hour12: true
          })
          return NextResponse.json(
            {
              success: false,
              error: `This task is scheduled for ${timeStr}. Please wait until then to mark it complete.`
            },
            { status: 400 }
          )
        }
      }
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

    // Log activity
    await logActivity({
      organisationId: user.organisationId,
      userId: user.id,
      action: 'task_completed',
      entityType: 'task',
      entityId: updatedInstance.task.id,
      details: { name: updatedInstance.task.name }
    })

    // Check if this was an onboarding task - if all onboarding tasks are complete, delete the routine
    if (updatedInstance.task.routine?.name === 'Onboarding') {
      // Check if there are any remaining pending onboarding task instances
      const pendingOnboardingInstances = await prisma.taskInstance.count({
        where: {
          task: {
            routine: {
              name: 'Onboarding',
              organisationId: user.organisationId
            }
          },
          status: 'pending'
        }
      })

      // If no pending onboarding tasks remain, delete the onboarding routine
      if (pendingOnboardingInstances === 0) {
        await prisma.routine.deleteMany({
          where: {
            name: 'Onboarding',
            organisationId: user.organisationId,
            isSystemLocked: true
          }
        })
        console.log(`Onboarding routine deleted for org ${user.organisationId} - all tasks completed`)
      }
    }

    // Generate next instance if this is a recurring task
    const recurrence = updatedInstance.task.recurrence as unknown as RecurrenceConfig
    if (recurrence.type !== 'once') {
      // Calculate next base date using the date part only
      const nextBaseDate = calculateNextDueDate(recurrence, startOfDay(updatedInstance.dueDate))

      if (nextBaseDate) {
        // Preserve the time component from the completed instance
        const nextDueDate = hasScheduledTime(updatedInstance.dueDate)
          ? applyTimeToDate(nextBaseDate, getTimeFromDate(updatedInstance.dueDate))
          : nextBaseDate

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
