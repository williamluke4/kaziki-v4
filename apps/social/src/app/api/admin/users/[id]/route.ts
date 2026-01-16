import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/db";

export async function GET(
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

    const userWithProfiles = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        name: true,
        creditBalance: true,
        role: true,
        onboardingComplete: true,
        whatsappNumber: true,
        whatsappVerified: true,
        createdAt: true,
        brandProfiles: {
          select: {
            businessName: true,
            description: true,
            location: true,
            industry: true,
            primaryTone: true,
          },
          orderBy: { createdAt: "asc" },
          take: 1,
        },
        posts: {
          select: {
            id: true,
            status: true,
            mediaType: true,
            createdAt: true,
            estimatedCost: true,
          },
          orderBy: { createdAt: "desc" },
          take: 20,
        },
        transactions: {
          select: {
            id: true,
            amount: true,
            type: true,
            description: true,
            createdAt: true,
          },
          orderBy: { createdAt: "desc" },
          take: 20,
        },
      },
    });

    // Transform to expected format with single brandProfile
    const user = userWithProfiles ? {
      ...userWithProfiles,
      brandProfile: userWithProfiles.brandProfiles[0] || null,
    } : null;

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({
      ...user,
      creditBalance: Number(user.creditBalance),
      posts: user.posts.map((p) => ({
        ...p,
        estimatedCost: p.estimatedCost ? Number(p.estimatedCost) : null,
      })),
      transactions: user.transactions.map((t) => ({
        ...t,
        amount: Number(t.amount),
      })),
    });
  } catch (error) {
    console.error("Get admin user error:", error);
    return NextResponse.json({ error: "Failed to fetch user" }, { status: 500 });
  }
}
