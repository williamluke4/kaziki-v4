import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await params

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
