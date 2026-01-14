import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/auth'
import { RecurrenceConfig } from '@/lib/types'
import { calculateFirstDueDate, calculateDueDatesForOccurrence } from '@/lib/recurrence'

/**
 * POST /api/tasks/regenerate-instances
 * Admin-only endpoint to generate pending instances for tasks that are missing them.
 */
export async function POST() {
  try {
    const user = await getCurrentUser()

    if (!user || user.role !== 'admin') {
      return NextResponse.json(
        { success: false, error: 'Admin access required' },
        { status: 403 }
      )
    }

    // Find all active tasks in this org that have no pending instances
    const tasksWithoutPendingInstances = await prisma.task.findMany({
      where: {
        organisationId: user.organisationId,
        isActive: true,
        instances: {
          none: {
            status: 'pending'
          }
        }
      },
      include: {
        instances: {
          orderBy: { dueDate: 'desc' },
          take: 1
        }
      }
    })

    let generated = 0
    const results: { taskId: string; taskName: string; generated: boolean; reason?: string }[] = []

    for (const task of tasksWithoutPendingInstances) {
      const recurrence = task.recurrence as unknown as RecurrenceConfig

      // Skip one-time tasks that are already completed
      if (recurrence.type === 'once' && task.instances.length > 0) {
        results.push({
          taskId: task.id,
          taskName: task.name,
          generated: false,
          reason: 'One-time task already completed'
        })
        continue
      }

      // Calculate next due date
      let dueDate: Date | null = null

      if (task.instances.length === 0) {
        // No instances at all - calculate first due date
        dueDate = calculateFirstDueDate(recurrence)
      } else {
        // Has completed instances - this shouldn't happen for recurring tasks
        // but if it does, we'd need calculateNextDueDate
        dueDate = calculateFirstDueDate(recurrence)
      }

      if (!dueDate) {
        results.push({
          taskId: task.id,
          taskName: task.name,
          generated: false,
          reason: 'Could not calculate due date (check recurrence config)'
        })
        continue
      }

      // Generate instances for each scheduled time
      const dueDates = calculateDueDatesForOccurrence(dueDate, task.scheduledTimes || [])

      for (const due of dueDates) {
        try {
          await prisma.taskInstance.upsert({
            where: {
              taskId_dueDate: {
                taskId: task.id,
                dueDate: due
              }
            },
            create: {
              taskId: task.id,
              dueDate: due,
              status: 'pending'
            },
            update: {} // Don't overwrite if exists
          })
          generated++
        } catch {
          // Ignore duplicates
        }
      }

      results.push({
        taskId: task.id,
        taskName: task.name,
        generated: true
      })
    }

    return NextResponse.json({
      success: true,
      data: {
        tasksProcessed: tasksWithoutPendingInstances.length,
        instancesGenerated: generated,
        results
      }
    })
  } catch (error) {
    console.error('Regenerate instances error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to regenerate instances' },
      { status: 500 }
    )
  }
}
