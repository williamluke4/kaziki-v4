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

    const { id } = await params;

    // Parse request body for optional platforms and tone
    let platforms: string[] = [];
    let tone: string | null = null;

    try {
      const body = await request.json();
      platforms = body.platforms || [];
      tone = body.tone || null;
    } catch {
      // No body or invalid JSON - regenerate all platforms
    }

    // Verify ownership
    const post = await prisma.post.findFirst({
      where: {
        id,
        userId: session.user.id,
      },
    });

    if (!post) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    // Update post status to processing
    await prisma.post.update({
      where: { id },
      data: { status: "processing" },
    });

    // Build platforms object
    const platformsObj = platforms.length > 0
      ? {
          instagram: platforms.includes("instagram"),
          facebook: platforms.includes("facebook"),
          tiktok: platforms.includes("tiktok"),
          linkedin: platforms.includes("linkedin"),
          whatsapp: platforms.includes("whatsapp"),
        }
      : {
          instagram: post.instagramIncluded,
          facebook: post.facebookIncluded,
          tiktok: post.tiktokIncluded,
          linkedin: post.linkedinIncluded,
          whatsapp: post.whatsappIncluded,
        };

    // Trigger internal processing API to regenerate
    const baseUrl = process.env.NEXTAUTH_URL || "http://localhost:3000";
    fetch(`${baseUrl}/api/internal/process`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.INTERNAL_API_KEY}`,
      },
      body: JSON.stringify({
        post_id: id,
        user_id: session.user.id,
        media_key: post.mediaUrl,
        media_type: post.mediaType,
        tone: tone,
        user_context: post.userContext,
        platforms: platformsObj,
      }),
    }).catch(async (error) => {
      // If fetch fails, mark post as failed so it doesn't hang in processing
      console.error("Failed to trigger processing:", error);
      try {
        await prisma.post.update({
          where: { id },
          data: { status: "failed" },
        });
      } catch {
        // Ignore update errors
      }
    });

    return NextResponse.json({
      success: true,
      message: "Regeneration started",
      platforms: platforms.length > 0 ? platforms : ["instagram", "facebook", "tiktok", "linkedin", "whatsapp"],
    });
  } catch (error) {
    console.error("Regenerate post error:", error);
    return NextResponse.json({ error: "Failed to regenerate post" }, { status: 500 });
  }
}
