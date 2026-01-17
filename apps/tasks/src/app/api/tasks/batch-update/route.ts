import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/auth'
import { Permissions, RecurrenceConfig } from '@/lib/types'

interface BatchUpdateRequest {
  taskIds: string[]
  updates: {
    routineId?: string
    assignedToDepartmentId?: string | null
    labelId?: string | null
    recurrence?: RecurrenceConfig
    scheduledTimes?: string[]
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

    const body: BatchUpdateRequest = await request.json()
    const { taskIds, updates } = body

    if (!taskIds || !Array.isArray(taskIds) || taskIds.length === 0) {
      return NextResponse.json(
        { success: false, error: 'No tasks specified' },
        { status: 400 }
      )
    }

    if (!updates || Object.keys(updates).length === 0) {
      return NextResponse.json(
        { success: false, error: 'No updates specified' },
        { status: 400 }
      )
    }

    // Build the update data object
    const updateData: Record<string, unknown> = {}

    if (updates.routineId !== undefined) {
      // Verify routine exists and belongs to the organisation
      const routine = await prisma.routine.findFirst({
        where: {
          id: updates.routineId,
          organisationId: user.organisationId
        }
      })
      if (!routine) {
        return NextResponse.json(
          { success: false, error: 'Routine not found' },
          { status: 404 }
        )
      }
      updateData.routineId = updates.routineId
    }

    if (updates.assignedToDepartmentId !== undefined) {
      updateData.assignedToDepartmentId = updates.assignedToDepartmentId
      // If changing department, also need to set assignedToType
      if (updates.assignedToDepartmentId) {
        updateData.assignedToType = 'department'
      }
    }

    if (updates.labelId !== undefined) {
      updateData.labelId = updates.labelId
    }

    if (updates.recurrence !== undefined) {
      updateData.recurrence = updates.recurrence
    }

    if (updates.scheduledTimes !== undefined) {
      updateData.scheduledTimes = updates.scheduledTimes
    }

    // Perform batch update within a transaction
    const result = await prisma.$transaction(async (tx) => {
      // First verify all tasks belong to this organisation
      const tasks = await tx.task.findMany({
        where: {
          id: { in: taskIds },
          organisationId: user.organisationId
        },
        select: { id: true }
      })

      const foundIds = tasks.map(t => t.id)
      const missingIds = taskIds.filter(id => !foundIds.includes(id))

      if (missingIds.length > 0) {
        throw new Error(`Tasks not found: ${missingIds.join(', ')}`)
      }

      // Update all tasks
      const updated = await tx.task.updateMany({
        where: {
          id: { in: taskIds },
          organisationId: user.organisationId
        },
        data: updateData
      })

      // Fetch the updated tasks to return
      const updatedTasks = await tx.task.findMany({
        where: {
          id: { in: taskIds },
          organisationId: user.organisationId
        },
        include: {
          routine: { select: { id: true, name: true } },
          assignedDepartment: { select: { id: true, name: true } },
          assignedUser: { select: { id: true, name: true } },
          label: { select: { id: true, name: true } }
        }
      })

      return {
        count: updated.count,
        tasks: updatedTasks
      }
    })

    return NextResponse.json({
      success: true,
      data: {
        updated: result.count,
        tasks: result.tasks
      }
    })
  } catch (error) {
    console.error('Batch update tasks error:', error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Failed to update tasks' },
      { status: 500 }
    )
  }
}
