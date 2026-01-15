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
    if (!permissions.canManageRoutines && user.role !== 'admin') {
      return NextResponse.json(
        { success: false, error: 'Permission denied' },
        { status: 403 }
      )
    }

    const body = await request.json()
    const { name, isActive } = body

    // Check if routine is system-locked (only allow isActive toggle)
    const existingRoutine = await prisma.routine.findUnique({
      where: { id, organisationId: user.organisationId }
    })

    if (existingRoutine?.isSystemLocked && name !== undefined) {
      return NextResponse.json(
        { success: false, error: 'Cannot rename system routine' },
        { status: 403 }
      )
    }

    const routine = await prisma.routine.update({
      where: {
        id,
        organisationId: user.organisationId
      },
      data: {
        ...(name !== undefined && { name }),
        ...(isActive !== undefined && { isActive })
      }
    })

    return NextResponse.json({
      success: true,
      data: routine
    })
  } catch (error) {
    console.error('Update routine error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to update routine' },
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
    if (!permissions.canManageRoutines && user.role !== 'admin') {
      return NextResponse.json(
        { success: false, error: 'Permission denied' },
        { status: 403 }
      )
    }

    // Check if routine is system-locked
    const routine = await prisma.routine.findUnique({
      where: { id, organisationId: user.organisationId }
    })

    if (routine?.isSystemLocked) {
      return NextResponse.json(
        { success: false, error: 'Cannot delete system routine' },
        { status: 403 }
      )
    }

    await prisma.routine.delete({
      where: {
        id,
        organisationId: user.organisationId
      }
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Delete routine error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to delete routine' },
      { status: 500 }
    )
  }
}
