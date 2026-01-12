import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    const name = request.nextUrl.searchParams.get('name')

    if (!name || name.length < 2) {
      return NextResponse.json({
        available: false,
        reason: 'too_short'
      })
    }

    // Case-insensitive check for existing organisation
    const existing = await prisma.organisation.findFirst({
      where: {
        name: {
          equals: name,
          mode: 'insensitive'
        }
      }
    })

    return NextResponse.json({
      available: !existing,
      reason: existing ? 'taken' : null
    })
  } catch (error) {
    console.error('Check org name error:', error)
    return NextResponse.json(
      { available: false, reason: 'error' },
      { status: 500 }
    )
  }
}
