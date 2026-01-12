import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/auth'
import { Permissions } from '@/lib/types'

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

    const body = await request.json()
    const { name, departmentId } = body

    if (!name || !departmentId) {
      return NextResponse.json(
        { success: false, error: 'Name and department are required' },
        { status: 400 }
      )
    }

    // Verify department belongs to user's organisation
    const department = await prisma.department.findFirst({
      where: {
        id: departmentId,
        organisationId: user.organisationId
      }
    })

    if (!department) {
      return NextResponse.json(
        { success: false, error: 'Department not found' },
        { status: 404 }
      )
    }

    const label = await prisma.label.create({
      data: {
        name,
        departmentId
      }
    })

    return NextResponse.json({
      success: true,
      data: label
    })
  } catch (error) {
    console.error('Create label error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to create label' },
      { status: 500 }
    )
  }
}
