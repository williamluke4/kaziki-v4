import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/auth'
import { Permissions } from '@/lib/types'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const currentUser = await getCurrentUser()
    const { id } = await params

    if (!currentUser) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const user = await prisma.user.findFirst({
      where: {
        id,
        organisationId: currentUser.organisationId
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        permissions: true,
        departments: {
          include: {
            department: true
          }
        }
      }
    })

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      data: {
        ...user,
        departments: user.departments.map(d => ({
          id: d.department.id,
          name: d.department.name
        }))
      }
    })
  } catch (error) {
    console.error('Get user error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to get user' },
      { status: 500 }
    )
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const currentUser = await getCurrentUser()
    const { id } = await params

    if (!currentUser) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Check permission to manage users
    const currentPermissions = currentUser.permissions as unknown as Permissions
    if (!currentPermissions.canManageUsers && currentUser.role !== 'admin') {
      return NextResponse.json(
        { success: false, error: 'Permission denied' },
        { status: 403 }
      )
    }

    // Get the user to update
    const existingUser = await prisma.user.findFirst({
      where: {
        id,
        organisationId: currentUser.organisationId
      }
    })

    if (!existingUser) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404 }
      )
    }

    // Prevent editing own admin status
    if (id === currentUser.id && existingUser.role === 'admin') {
      // Can edit own profile but not demote self from admin
      const body = await request.json()
      if (body.role && body.role !== 'admin') {
        return NextResponse.json(
          { success: false, error: 'Cannot demote yourself from admin' },
          { status: 400 }
        )
      }
    }

    const body = await request.json()
    const { name, role, departmentIds, permissions } = body

    // Update user
    await prisma.user.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(role && { role }),
        ...(permissions && { permissions })
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        permissions: true
      }
    })

    // Update department assignments if provided
    if (departmentIds !== undefined) {
      // Remove all existing department assignments
      await prisma.userDepartment.deleteMany({
        where: { userId: id }
      })

      // Add new department assignments
      if (departmentIds.length > 0) {
        // Verify all departments belong to organisation
        const departments = await prisma.department.findMany({
          where: {
            id: { in: departmentIds },
            organisationId: currentUser.organisationId
          }
        })

        await prisma.userDepartment.createMany({
          data: departments.map(dept => ({
            userId: id,
            departmentId: dept.id
          }))
        })
      }
    }

    // Fetch complete user data with departments
    const completeUser = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        permissions: true,
        departments: {
          include: {
            department: true
          }
        }
      }
    })

    return NextResponse.json({
      success: true,
      data: {
        ...completeUser,
        departments: completeUser?.departments.map(d => ({
          id: d.department.id,
          name: d.department.name
        })) || []
      }
    })
  } catch (error) {
    console.error('Update user error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to update user' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const currentUser = await getCurrentUser()
    const { id } = await params

    if (!currentUser) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Check permission to manage users
    const currentPermissions = currentUser.permissions as unknown as Permissions
    if (!currentPermissions.canManageUsers && currentUser.role !== 'admin') {
      return NextResponse.json(
        { success: false, error: 'Permission denied' },
        { status: 403 }
      )
    }

    // Cannot delete yourself
    if (id === currentUser.id) {
      return NextResponse.json(
        { success: false, error: 'Cannot delete yourself' },
        { status: 400 }
      )
    }

    // Check user belongs to organisation
    const user = await prisma.user.findFirst({
      where: {
        id,
        organisationId: currentUser.organisationId
      }
    })

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404 }
      )
    }

    // Soft delete - mark as inactive
    await prisma.user.update({
      where: { id },
      data: { isActive: false }
    })

    return NextResponse.json({
      success: true,
      message: 'User deactivated'
    })
  } catch (error) {
    console.error('Delete user error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to delete user' },
      { status: 500 }
    )
  }
}
