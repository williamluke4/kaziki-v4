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
          select: { id: true, name: true, qrToken: true }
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

    // Check if this is an expired/used invite for a user who already has an account
    // (they already set up their PIN and just need to login)
    const existingUser = await prisma.user.findFirst({
      where: {
        inviteToken: token,
        pinHash: { not: null }, // Has a PIN set (account already created)
        isActive: true
      },
      include: {
        organisation: {
          select: { id: true, name: true, qrToken: true }
        }
      }
    })

    if (existingUser) {
      // User already has an account - redirect them to org login
      return NextResponse.json({
        success: true,
        data: {
          type: 'existing_user', // User already set up, redirect to login
          userName: existingUser.name,
          organisation: existingUser.organisation
        }
      })
    }

    // Fall back to existing Invite check (old flow: user enters name)
    const invite = await prisma.invite.findUnique({
      where: { token },
      include: {
        organisation: {
          select: { id: true, name: true, qrToken: true }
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
      // Invite was used - redirect to org login page
      return NextResponse.json({
        success: true,
        data: {
          type: 'invite_used', // Invite already used, but show org login option
          organisation: invite.organisation
        }
      })
    }

    if (invite.expiresAt < new Date()) {
      // Invite expired - still show org login option
      return NextResponse.json({
        success: true,
        data: {
          type: 'invite_expired', // Invite expired, but show org login option
          organisation: invite.organisation
        }
      })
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
