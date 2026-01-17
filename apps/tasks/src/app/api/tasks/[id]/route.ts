import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/auth'
import { Permissions } from '@/lib/types'

export async function PUT(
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
      scheduledTimes,
      isActive
    } = body

    const task = await prisma.task.update({
      where: {
        id,
        organisationId: user.organisationId
      },
      data: {
        ...(name !== undefined && { name }),
        ...(description !== undefined && { description }),
        ...(routineId !== undefined && { routineId }),
        ...(assignedToType !== undefined && { assignedToType }),
        ...(assignedToDepartmentId !== undefined && { assignedToDepartmentId }),
        ...(assignedToUserId !== undefined && { assignedToUserId }),
        ...(labelId !== undefined && { labelId }),
        ...(recurrence !== undefined && { recurrence }),
        ...(scheduledTimes !== undefined && { scheduledTimes }),
        ...(isActive !== undefined && { isActive })
      },
      include: {
        routine: { select: { id: true, name: true } },
        assignedDepartment: { select: { id: true, name: true } },
        assignedUser: { select: { id: true, name: true } },
        label: { select: { id: true, name: true } }
      }
    })

    return NextResponse.json({
      success: true,
      data: task
    })
  } catch (error) {
    console.error('Update task error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to update task' },
      { status: 500 }
    )
  }
}

export async function DELETE(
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

    const permissions = user.permissions as unknown as Permissions
    if (!permissions.canManageTasks && user.role !== 'admin') {
      return NextResponse.json(
        { success: false, error: 'Permission denied' },
        { status: 403 }
      )
    }

    await prisma.task.delete({
      where: {
        id,
        organisationId: user.organisationId
      }
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Delete task error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to delete task' },
      { status: 500 }
    )
  }
}
