import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/auth'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser()

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const { id: instanceId } = await params

    // Get the instance
    const instance = await prisma.taskInstance.findUnique({
      where: { id: instanceId },
      include: {
        task: {
          select: {
            organisationId: true,
            recurrence: true,
            scheduledTimes: true
          }
        }
      }
    })

    if (!instance) {
      return NextResponse.json(
        { success: false, error: 'Instance not found' },
        { status: 404 }
      )
    }

    // Check user belongs to same org
    if (instance.task.organisationId !== user.organisationId) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 403 }
      )
    }

    // Check instance is completed
    if (instance.status !== 'completed') {
      return NextResponse.json(
        { success: false, error: 'Instance is not completed' },
        { status: 400 }
      )
    }

    // Find and delete any newly generated instance (created when this was completed)
    // This is the instance that was auto-generated for the next recurrence
    const laterInstances = await prisma.taskInstance.findMany({
      where: {
        taskId: instance.taskId,
        createdAt: {
          gte: instance.completedAt || new Date()
        },
        status: 'pending'
      },
      orderBy: { dueDate: 'asc' }
    })

    // Delete the most recently created pending instance (if it was auto-generated)
    if (laterInstances.length > 0) {
      // Delete the first one (next recurrence)
      await prisma.taskInstance.delete({
        where: { id: laterInstances[0].id }
      })
    }

    // Restore this instance to pending
    const updatedInstance = await prisma.taskInstance.update({
      where: { id: instanceId },
      data: {
        status: 'pending',
        completedBy: null,
        completedAt: null
      },
      include: {
        task: {
          select: {
            id: true,
            name: true,
            description: true,
            routine: { select: { id: true, name: true } },
            assignedDepartment: { select: { id: true, name: true } },
            assignedUser: { select: { id: true, name: true } },
            label: { select: { id: true, name: true } }
          }
        },
        completedByUser: { select: { id: true, name: true } }
      }
    })

    return NextResponse.json({
      success: true,
      data: updatedInstance
    })
  } catch (error) {
    console.error('Uncomplete instance error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to uncomplete task' },
      { status: 500 }
    )
  }
}
