import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { hashPin, createToken } from '@/lib/auth'
import { Prisma } from '@prisma/client'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { token, name, pin } = body

    if (!token || !pin) {
      return NextResponse.json(
        { success: false, error: 'Token and PIN are required' },
        { status: 400 }
      )
    }

    if (pin.length < 4 || pin.length > 6 || !/^\d+$/.test(pin)) {
      return NextResponse.json(
        { success: false, error: 'PIN must be 4-6 digits' },
        { status: 400 }
      )
    }

    // First, check for pending user (new flow: admin created user with name)
    const pendingUser = await prisma.user.findFirst({
      where: {
        inviteToken: token,
        pinHash: null,
        inviteExpiresAt: { gt: new Date() }
      },
      include: { organisation: true }
    })

    if (pendingUser) {
      // NEW FLOW: Just set PIN, clear invite token
      const pinHash = await hashPin(pin)

      const user = await prisma.user.update({
        where: { id: pendingUser.id },
        data: {
          pinHash,
          inviteToken: null,
          inviteExpiresAt: null
        }
      })

      const jwtToken = await createToken({
        userId: user.id,
        organisationId: pendingUser.organisationId,
        role: user.role,
        type: 'user'
      })

      const response = NextResponse.json({
        success: true,
        data: {
          user: {
            id: user.id,
            name: user.name,
            role: user.role
          },
          organisation: {
            id: pendingUser.organisation.id,
            name: pendingUser.organisation.name
          }
        }
      })

      response.cookies.set('kaziki-token', jwtToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 60 * 60 * 24 * 7,
        path: '/'
      })

      return response
    }

    // EXISTING FLOW: Create new user from Invite record (name required)
    if (!name) {
      return NextResponse.json(
        { success: false, error: 'Name is required' },
        { status: 400 }
      )
    }

    const invite = await prisma.invite.findUnique({
      where: { token },
      include: { organisation: true }
    })

    if (!invite || invite.usedAt || invite.expiresAt < new Date()) {
      return NextResponse.json(
        { success: false, error: 'Invalid or expired invite' },
        { status: 400 }
      )
    }

    const existingUser = await prisma.user.findFirst({
      where: {
        organisationId: invite.organisationId,
        name
      }
    })

    if (existingUser) {
      return NextResponse.json(
        { success: false, error: 'A user with this name already exists' },
        { status: 400 }
      )
    }

    const pinHash = await hashPin(pin)

    const user = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      // Create user
      const newUser = await tx.user.create({
        data: {
          name,
          pinHash,
          organisationId: invite.organisationId,
          role: invite.role,
          permissions: invite.permissions as object
        }
      })

      // Assign to departments
      if (invite.departmentIds.length > 0) {
        await tx.userDepartment.createMany({
          data: invite.departmentIds.map((deptId: string) => ({
            userId: newUser.id,
            departmentId: deptId
          }))
        })
      }

      // Mark invite as used
      await tx.invite.update({
        where: { id: invite.id },
        data: { usedAt: new Date() }
      })

      return newUser
    })

    const jwtToken = await createToken({
      userId: user.id,
      organisationId: invite.organisationId,
      role: user.role,
      type: 'user'
    })

    const response = NextResponse.json({
      success: true,
      data: {
        user: {
          id: user.id,
          name: user.name,
          role: user.role
        },
        organisation: {
          id: invite.organisation.id,
          name: invite.organisation.name
        }
      }
    })

    response.cookies.set('kaziki-token', jwtToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7,
      path: '/'
    })

    return response
  } catch (error) {
    console.error('Accept invite error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to accept invite' },
      { status: 500 }
    )
  }
}
