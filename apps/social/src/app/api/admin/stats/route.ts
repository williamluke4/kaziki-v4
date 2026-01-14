import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/db";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id || session.user.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const [
      totalUsers,
      activeUsers,
      totalPosts,
      postsToday,
      revenueData,
    ] = await Promise.all([
      // Total users
      prisma.user.count(),
      // Active users this month
      prisma.user.count({
        where: {
          posts: {
            some: {
              createdAt: { gte: startOfMonth },
            },
          },
        },
      }),
      // Total posts
      prisma.post.count(),
      // Posts today
      prisma.post.count({
        where: {
          createdAt: { gte: startOfDay },
        },
      }),
      // Revenue this month
      prisma.transaction.aggregate({
        where: {
          type: "post",
          createdAt: { gte: startOfMonth },
        },
        _sum: {
          amount: true,
        },
      }),
    ]);

    // Calculate revenue (transactions are negative for debits)
    const revenue = Math.abs(Number(revenueData._sum.amount) || 0);

    // Estimate API costs (rough calculation)
    const postsThisMonth = await prisma.post.count({
      where: { createdAt: { gte: startOfMonth } },
    });
    const apiCosts = postsThisMonth * 0.08; // ~$0.08 per post in API costs

    return NextResponse.json({
      totalUsers,
      activeUsers,
      totalPosts,
      postsToday,
      revenue,
      apiCosts,
    });
  } catch (error) {
    console.error("Admin stats error:", error);
    return NextResponse.json({ error: "Failed to fetch stats" }, { status: 500 });
  }
}
