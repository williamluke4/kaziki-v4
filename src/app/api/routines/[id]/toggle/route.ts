import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/auth'
import { Permissions } from '@/lib/types'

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

    const permissions = user.permissions as unknown as Permissions
    if (!permissions.canToggleRoutines && !permissions.canManageRoutines && user.role !== 'admin') {
      return NextResponse.json(
        { success: false, error: 'Permission denied' },
        { status: 403 }
      )
    }

    const routine = await prisma.routine.findUnique({
      where: {
        id,
        organisationId: user.organisationId
      }
    })

    if (!routine) {
      return NextResponse.json(
        { success: false, error: 'Routine not found' },
        { status: 404 }
      )
    }

    const updatedRoutine = await prisma.routine.update({
      where: { id },
      data: { isActive: !routine.isActive }
    })

    return NextResponse.json({
      success: true,
      data: updatedRoutine
    })
  } catch (error) {
    console.error('Toggle routine error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to toggle routine' },
      { status: 500 }
    )
  }
}
