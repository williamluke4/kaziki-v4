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
    if (!permissions.canManageDepartments && user.role !== 'admin') {
      return NextResponse.json(
        { success: false, error: 'Permission denied' },
        { status: 403 }
      )
    }

    // Check if department is system-locked
    const existingDepartment = await prisma.department.findUnique({
      where: { id, organisationId: user.organisationId }
    })

    if (existingDepartment?.isSystemLocked) {
      return NextResponse.json(
        { success: false, error: 'Cannot modify system department' },
        { status: 403 }
      )
    }

    const body = await request.json()
    const { name } = body

    const department = await prisma.department.update({
      where: {
        id,
        organisationId: user.organisationId
      },
      data: { name }
    })

    return NextResponse.json({
      success: true,
      data: department
    })
  } catch (error) {
    console.error('Update department error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to update department' },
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
    if (!permissions.canManageDepartments && user.role !== 'admin') {
      return NextResponse.json(
        { success: false, error: 'Permission denied' },
        { status: 403 }
      )
    }

    // Check if department is system-locked
    const department = await prisma.department.findUnique({
      where: { id, organisationId: user.organisationId }
    })

    if (department?.isSystemLocked) {
      return NextResponse.json(
        { success: false, error: 'Cannot delete system department' },
        { status: 403 }
      )
    }

    await prisma.department.delete({
      where: {
        id,
        organisationId: user.organisationId
      }
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Delete department error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to delete department' },
      { status: 500 }
    )
  }
}
