import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/auth'

// Helper to convert Prisma Decimal to number
function toNumber(value: unknown): number {
  if (typeof value === 'number') return value
  if (value && typeof value === 'object' && 'toNumber' in value) {
    return (value as { toNumber: () => number }).toNumber()
  }
  return Number(value)
}

// GET - Get credit balance
export async function GET() {
  try {
    const user = await getCurrentUser()

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Not authenticated' },
        { status: 401 }
      )
    }

    if (user.role !== 'admin') {
      return NextResponse.json(
        { success: false, error: 'Social is only available for admin accounts' },
        { status: 403 }
      )
    }

    const creditBalance = toNumber(user.organisation.socialCreditBalance)
    const multiplier = toNumber(user.organisation.socialCreditMultiplier)

    // Get recent transactions
    const transactions = await prisma.socialTransaction.findMany({
      where: { organisationId: user.organisationId },
      orderBy: { createdAt: 'desc' },
      take: 20,
    })

    return NextResponse.json({
      success: true,
      data: {
        actualBalance: creditBalance,
        displayedBalance: creditBalance * multiplier,
        multiplier,
        transactions: transactions.map(t => ({
          id: t.id,
          displayedAmount: toNumber(t.amount) * multiplier,
          actualAmount: toNumber(t.amount),
          type: t.type,
          description: t.description,
          createdAt: t.createdAt,
        })),
      }
    })
  } catch (error) {
    console.error('Get credits error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to get credits' },
      { status: 500 }
    )
  }
}

// POST - Deduct credits (for creating a post)
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Not authenticated' },
        { status: 401 }
      )
    }

    if (user.role !== 'admin') {
      return NextResponse.json(
        { success: false, error: 'Social is only available for admin accounts' },
        { status: 403 }
      )
    }

    const body = await request.json()
    const { actualAmount, description, postId } = body

    if (typeof actualAmount !== 'number' || actualAmount <= 0) {
      return NextResponse.json(
        { success: false, error: 'Valid amount is required' },
        { status: 400 }
      )
    }

    const currentBalance = toNumber(user.organisation.socialCreditBalance)

    if (currentBalance < actualAmount) {
      return NextResponse.json(
        { success: false, error: 'Insufficient credits' },
        { status: 400 }
      )
    }

    // Deduct credits and create transaction
    const [updatedOrg, transaction] = await prisma.$transaction([
      prisma.organisation.update({
        where: { id: user.organisationId },
        data: {
          socialCreditBalance: currentBalance - actualAmount,
        },
      }),
      prisma.socialTransaction.create({
        data: {
          organisationId: user.organisationId,
          amount: -actualAmount, // Negative for debit
          type: 'post',
          description: description || 'Social post',
          postId,
          createdByUserId: user.id,
        },
      }),
    ])

    const multiplier = toNumber(updatedOrg.socialCreditMultiplier)
    const newBalance = toNumber(updatedOrg.socialCreditBalance)

    return NextResponse.json({
      success: true,
      data: {
        actualBalance: newBalance,
        displayedBalance: newBalance * multiplier,
        transaction: {
          id: transaction.id,
          displayedAmount: toNumber(transaction.amount) * multiplier,
          actualAmount: toNumber(transaction.amount),
          type: transaction.type,
        },
      }
    })
  } catch (error) {
    console.error('Deduct credits error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to deduct credits' },
      { status: 500 }
    )
  }
}

// PUT - Add credits (top-up)
export async function PUT(request: NextRequest) {
  try {
    const user = await getCurrentUser()

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Not authenticated' },
        { status: 401 }
      )
    }

    if (user.role !== 'admin') {
      return NextResponse.json(
        { success: false, error: 'Social is only available for admin accounts' },
        { status: 403 }
      )
    }

    const body = await request.json()
    const { actualAmount, description, type = 'top_up' } = body

    if (typeof actualAmount !== 'number' || actualAmount <= 0) {
      return NextResponse.json(
        { success: false, error: 'Valid amount is required' },
        { status: 400 }
      )
    }

    const currentBalance = toNumber(user.organisation.socialCreditBalance)

    // Add credits and create transaction
    const [updatedOrg, transaction] = await prisma.$transaction([
      prisma.organisation.update({
        where: { id: user.organisationId },
        data: {
          socialCreditBalance: currentBalance + actualAmount,
        },
      }),
      prisma.socialTransaction.create({
        data: {
          organisationId: user.organisationId,
          amount: actualAmount, // Positive for credit
          type,
          description: description || 'Credit top-up',
          createdByUserId: user.id,
        },
      }),
    ])

    const multiplier = toNumber(updatedOrg.socialCreditMultiplier)
    const newBalance = toNumber(updatedOrg.socialCreditBalance)

    return NextResponse.json({
      success: true,
      data: {
        actualBalance: newBalance,
        displayedBalance: newBalance * multiplier,
        transaction: {
          id: transaction.id,
          displayedAmount: toNumber(transaction.amount) * multiplier,
          actualAmount: toNumber(transaction.amount),
          type: transaction.type,
        },
      }
    })
  } catch (error) {
    console.error('Add credits error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to add credits' },
      { status: 500 }
    )
  }
}
