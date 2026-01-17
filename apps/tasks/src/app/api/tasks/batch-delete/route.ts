import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/auth'
import { Permissions } from '@/lib/types'

interface BatchDeleteRequest {
  taskIds: string[]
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

    const body: BatchDeleteRequest = await request.json()
    const { taskIds } = body

    if (!taskIds || !Array.isArray(taskIds) || taskIds.length === 0) {
      return NextResponse.json(
        { success: false, error: 'No tasks specified' },
        { status: 400 }
      )
    }

    // Perform batch delete within a transaction
    const result = await prisma.$transaction(async (tx) => {
      // First verify all tasks belong to this organisation
      const tasks = await tx.task.findMany({
        where: {
          id: { in: taskIds },
          organisationId: user.organisationId
        },
        select: { id: true, name: true }
      })

      const foundIds = tasks.map(t => t.id)
      const missingIds = taskIds.filter(id => !foundIds.includes(id))

      if (missingIds.length > 0) {
        throw new Error(`Tasks not found: ${missingIds.join(', ')}`)
      }

      // Delete task instances first (cascade doesn't always work with batch)
      await tx.taskInstance.deleteMany({
        where: {
          taskId: { in: taskIds }
        }
      })

      // Delete the tasks
      const deleted = await tx.task.deleteMany({
        where: {
          id: { in: taskIds },
          organisationId: user.organisationId
        }
      })

      // Log the deletion
      await tx.logEntry.createMany({
        data: tasks.map(task => ({
          organisationId: user.organisationId,
          userId: user.id,
          action: 'task_deleted',
          entityType: 'task',
          entityId: task.id,
          details: { name: task.name }
        }))
      })

      return {
        count: deleted.count,
        deletedTasks: tasks
      }
    })

    return NextResponse.json({
      success: true,
      data: {
        deleted: result.count,
        tasks: result.deletedTasks
      }
    })
  } catch (error) {
    console.error('Batch delete tasks error:', error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Failed to delete tasks' },
      { status: 500 }
    )
  }
}
