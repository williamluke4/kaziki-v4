import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/db";
import { Decimal } from "@prisma/client/runtime/library";
import { PRICING } from "@/lib/pricing";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    // Get post and user
    const [post, user] = await Promise.all([
      prisma.post.findFirst({
        where: {
          id,
          userId: session.user.id,
        },
      }),
      prisma.user.findUnique({
        where: { id: session.user.id },
        select: { creditBalance: true },
      }),
    ]);

    if (!post) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    if (post.status !== "pending") {
      return NextResponse.json(
        { error: "Post is not pending approval" },
        { status: 400 }
      );
    }

    // Check if at least one platform is included
    if (!post.instagramIncluded && !post.facebookIncluded && !post.tiktokIncluded && !post.linkedinIncluded && !post.whatsappIncluded) {
      return NextResponse.json(
        { error: "At least one platform must be selected" },
        { status: 400 }
      );
    }

    // Check credit balance
    const cost = post.estimatedCost || new Decimal(PRICING.POST_PRICE);
    const balance = user?.creditBalance || new Decimal(0);

    if (balance.lessThan(cost)) {
      return NextResponse.json(
        { error: "Insufficient credits. Please top up your balance." },
        { status: 402 }
      );
    }

    // Deduct credits and update post status in a transaction
    await prisma.$transaction([
      // Deduct credits
      prisma.user.update({
        where: { id: session.user.id },
        data: {
          creditBalance: {
            decrement: cost,
          },
        },
      }),
      // Create transaction record
      prisma.transaction.create({
        data: {
          userId: session.user.id,
          amount: new Decimal(cost).negated(),
          type: "post",
          description: "Social media post",
          postId: id,
        },
      }),
      // Update post status
      prisma.post.update({
        where: { id },
        data: {
          status: "publishing",
          actualCost: cost,
        },
      }),
    ]);

    // Trigger n8n webhook to publish
    if (process.env.N8N_WEBHOOK_URL) {
      fetch(`${process.env.N8N_WEBHOOK_URL}/publish`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.INTERNAL_API_KEY}`,
        },
        body: JSON.stringify({
          post_id: id,
        }),
      }).catch(console.error);
    }

    return NextResponse.json({ success: true, status: "publishing" });
  } catch (error) {
    console.error("Approve post error:", error);
    return NextResponse.json({ error: "Failed to approve post" }, { status: 500 });
  }
}
