import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await params

    const organisation = await prisma.organisation.findUnique({
      where: { qrToken: token },
      select: {
        id: true,
        name: true
      }
    })

    if (!organisation) {
      return NextResponse.json(
        { success: false, error: 'Organisation not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      data: organisation
    })
  } catch (error) {
    console.error('Get org by token error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to get organisation' },
      { status: 500 }
    )
  }
}
