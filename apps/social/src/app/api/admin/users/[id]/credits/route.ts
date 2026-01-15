import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/db";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (session.user.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await params;
    const body = await request.json();
    const { amount } = body;

    if (typeof amount !== "number" || isNaN(amount)) {
      return NextResponse.json({ error: "Invalid amount" }, { status: 400 });
    }

    // Verify user exists
    const user = await prisma.user.findUnique({
      where: { id },
      select: { id: true, creditBalance: true },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Update credits and create transaction in a transaction
    const [updatedUser] = await prisma.$transaction([
      prisma.user.update({
        where: { id },
        data: {
          creditBalance: {
            increment: amount,
          },
        },
        select: { creditBalance: true },
      }),
      prisma.transaction.create({
        data: {
          userId: id,
          amount,
          type: amount >= 0 ? "admin_credit" : "admin_debit",
          description: `Admin adjustment by ${session.user.email}`,
        },
      }),
    ]);

    return NextResponse.json({
      success: true,
      newBalance: Number(updatedUser.creditBalance),
    });
  } catch (error) {
    console.error("Adjust credits error:", error);
    return NextResponse.json({ error: "Failed to adjust credits" }, { status: 500 });
  }
}
