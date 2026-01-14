import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/auth'
import { Permissions } from '@/lib/types'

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

    // Verify label belongs to user's organisation
    const label = await prisma.label.findFirst({
      where: {
        id,
        department: { organisationId: user.organisationId }
      }
    })

    if (!label) {
      return NextResponse.json(
        { success: false, error: 'Label not found' },
        { status: 404 }
      )
    }

    await prisma.label.delete({
      where: { id }
    })

    return NextResponse.json({
      success: true,
      data: { id }
    })
  } catch (error) {
    console.error('Delete label error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to delete label' },
      { status: 500 }
    )
  }
}
