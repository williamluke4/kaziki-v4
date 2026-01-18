import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession, getCurrentUser, DEFAULT_PERMISSIONS } from '@/lib/auth'
import { Permissions } from '@/lib/types'
import { addDays } from 'date-fns'
import { v4 as uuidv4 } from 'uuid'

export async function GET() {
  try {
    const session = await getSession()

    if (!session || session.type !== 'user') {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const users = await prisma.user.findMany({
      where: {
        organisationId: session.organisationId,
        isActive: true
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        permissions: true,
        pinHash: true,
        passwordHash: true,
        inviteToken: true,
        departments: {
          include: {
            department: true
          }
        },
        createdAt: true
      },
      orderBy: { name: 'asc' }
    })

    return NextResponse.json({
      success: true,
      data: users.map((user: { id: string; name: string; email: string | null; role: string; permissions: unknown; pinHash: string | null; passwordHash: string | null; inviteToken: string | null; departments: { department: { id: string; name: string } }[]; createdAt: Date }) => {
        const isPending = !user.pinHash && !user.passwordHash
        return {
          ...user,
          pinHash: undefined, // Don't expose hash
          passwordHash: undefined, // Don't expose hash
          // Include inviteToken for pending users so admins can re-copy the link
          inviteToken: isPending ? user.inviteToken : undefined,
          isPending,
          departments: user.departments.map((d: { department: { id: string; name: string } }) => ({
            id: d.department.id,
            name: d.department.name
          }))
        }
      })
    })
  } catch (error) {
    console.error('Get users error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to get users' },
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
    if (!permissions.canManageUsers && user.role !== 'admin') {
      return NextResponse.json(
        { success: false, error: 'Permission denied' },
        { status: 403 }
      )
    }

    const body = await request.json()
    const { name, role = 'user', departmentIds = [] } = body

    if (!name || !name.trim()) {
      return NextResponse.json(
        { success: false, error: 'Name is required' },
        { status: 400 }
      )
    }

    // Validate role - only admins can create other admins
    if (!['admin', 'manager', 'user'].includes(role)) {
      return NextResponse.json(
        { success: false, error: 'Invalid role' },
        { status: 400 }
      )
    }

    if (role === 'admin' && user.role !== 'admin') {
      return NextResponse.json(
        { success: false, error: 'Only admins can create other admins' },
        { status: 403 }
      )
    }

    // Check if active user with this name already exists
    const existingUser = await prisma.user.findFirst({
      where: {
        organisationId: user.organisationId,
        name: name.trim(),
        isActive: true
      }
    })

    if (existingUser) {
      return NextResponse.json(
        { success: false, error: 'A user with this name already exists' },
        { status: 400 }
      )
    }

    // Generate invite token
    const inviteToken = uuidv4()
    const inviteExpiresAt = addDays(new Date(), 7)

    // Create pending user (no pinHash yet)
    const newUser = await prisma.user.create({
      data: {
        name: name.trim(),
        organisationId: user.organisationId,
        role,
        permissions: DEFAULT_PERMISSIONS[role as keyof typeof DEFAULT_PERMISSIONS],
        pinHash: null,
        inviteToken,
        inviteExpiresAt
      }
    })

    // Assign to departments
    if (departmentIds.length > 0) {
      await prisma.userDepartment.createMany({
        data: departmentIds.map((deptId: string) => ({
          userId: newUser.id,
          departmentId: deptId
        }))
      })
    }

    // Fetch user with departments for response
    const createdUser = await prisma.user.findUnique({
      where: { id: newUser.id },
      include: {
        departments: {
          include: { department: true }
        }
      }
    })

    return NextResponse.json({
      success: true,
      data: {
        id: createdUser!.id,
        name: createdUser!.name,
        role: createdUser!.role,
        inviteToken: createdUser!.inviteToken,
        isPending: true,
        departments: createdUser!.departments.map(d => ({
          id: d.department.id,
          name: d.department.name
        }))
      }
    })
  } catch (error) {
    console.error('Create user error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to create user' },
      { status: 500 }
    )
  }
}
