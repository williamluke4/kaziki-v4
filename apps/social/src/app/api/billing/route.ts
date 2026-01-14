import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/db";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const [user, postsThisMonth, transactions] = await Promise.all([
      prisma.user.findUnique({
        where: { id: session.user.id },
        select: { creditBalance: true },
      }),
      prisma.post.count({
        where: {
          userId: session.user.id,
          createdAt: { gte: startOfMonth },
        },
      }),
      prisma.transaction.findMany({
        where: { userId: session.user.id },
        orderBy: { createdAt: "desc" },
        take: 20,
      }),
    ]);

    return NextResponse.json({
      creditBalance: Number(user?.creditBalance) || 0,
      currentTier: "starter", // TODO: Implement tier logic
      postsThisMonth,
      transactions: transactions.map((t) => ({
        id: t.id,
        amount: Number(t.amount),
        type: t.type,
        description: t.description,
        createdAt: t.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    console.error("Get billing error:", error);
    return NextResponse.json({ error: "Failed to fetch billing info" }, { status: 500 });
  }
}
