import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await params

    // First, check for pending user (new flow: admin created user with name)
    const pendingUser = await prisma.user.findFirst({
      where: {
        inviteToken: token,
        pinHash: null, // Must be pending (no PIN set yet)
        inviteExpiresAt: { gt: new Date() }
      },
      include: {
        organisation: {
          select: { id: true, name: true }
        }
      }
    })

    if (pendingUser) {
      return NextResponse.json({
        success: true,
        data: {
          type: 'pending_user', // Indicates skip name step
          userName: pendingUser.name,
          organisation: pendingUser.organisation,
          role: pendingUser.role
        }
      })
    }

    // Fall back to existing Invite check (old flow: user enters name)
    const invite = await prisma.invite.findUnique({
      where: { token },
      include: {
        organisation: {
          select: { id: true, name: true }
        }
      }
    })

    if (!invite) {
      return NextResponse.json(
        { success: false, error: 'Invite not found' },
        { status: 404 }
      )
    }

    if (invite.usedAt) {
      return NextResponse.json(
        { success: false, error: 'Invite already used' },
        { status: 400 }
      )
    }

    if (invite.expiresAt < new Date()) {
      return NextResponse.json(
        { success: false, error: 'Invite expired' },
        { status: 400 }
      )
    }

    return NextResponse.json({
      success: true,
      data: {
        type: 'invite', // Old flow: user needs to enter name
        organisation: invite.organisation,
        role: invite.role
      }
    })
  } catch (error) {
    console.error('Validate invite error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to validate invite' },
      { status: 500 }
    )
  }
}
