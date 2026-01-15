import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession, getCurrentUser } from '@/lib/auth'
import { Permissions } from '@/lib/types'

export async function GET() {
  try {
    const session = await getSession()

    if (!session || session.type !== 'user') {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const departments = await prisma.department.findMany({
      where: { organisationId: session.organisationId },
      include: {
        labels: true,
        _count: {
          select: { users: true, tasks: true }
        }
      },
      orderBy: { name: 'asc' }
    })

    return NextResponse.json({
      success: true,
      data: departments.map((dept: { id: string; name: string; isSystemLocked: boolean; labels: unknown[]; _count: { users: number; tasks: number } }) => ({
        id: dept.id,
        name: dept.name,
        isSystemLocked: dept.isSystemLocked,
        labels: dept.labels,
        userCount: dept._count.users,
        taskCount: dept._count.tasks
      }))
    })
  } catch (error) {
    console.error('Get departments error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to get departments' },
      { status: 500 }
    )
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
    if (!permissions.canManageDepartments && user.role !== 'admin') {
      return NextResponse.json(
        { success: false, error: 'Permission denied' },
        { status: 403 }
      )
    }

    const body = await request.json()
    const { name } = body

    if (!name) {
      return NextResponse.json(
        { success: false, error: 'Name is required' },
        { status: 400 }
      )
    }

    const department = await prisma.department.create({
      data: {
        name,
        organisationId: user.organisationId
      }
    })

    return NextResponse.json({
      success: true,
      data: department
    })
  } catch (error) {
    console.error('Create department error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to create department' },
      { status: 500 }
    )
  }
}
