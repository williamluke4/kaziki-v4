import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { publishPost } from "@/lib/late";

/**
 * Internal API for n8n to publish posts via Late
 * Protected by INTERNAL_API_KEY
 *
 * This endpoint:
 * 1. Gets the post and user's Late profile
 * 2. Publishes to all selected platforms via Late
 * 3. Updates the post status and results
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  // Verify internal API key
  const authHeader = request.headers.get("Authorization");
  if (authHeader !== `Bearer ${process.env.INTERNAL_API_KEY}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  try {
    // Get post with user and Late profile
    const post = await prisma.post.findUnique({
      where: { id },
      include: {
        user: {
          select: { lateProfileId: true },
        },
      },
    });

    if (!post) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    if (!post.user.lateProfileId) {
      await prisma.post.update({
        where: { id },
        data: {
          status: "failed",
          publishResults: { error: "User has no Late profile configured" },
        },
      });
      return NextResponse.json(
        { error: "User has no Late profile configured" },
        { status: 400 }
      );
    }

    // Determine which platforms to publish to
    const platforms: string[] = [];
    const platformContent: Record<string, { caption: string; hashtags: string[] }> = {};

    if (post.instagramIncluded && post.instagramCaption) {
      platforms.push("instagram");
      platformContent.instagram = {
        caption: post.instagramCaption,
        hashtags: post.instagramHashtags || [],
      };
    }
    if (post.facebookIncluded && post.facebookCaption) {
      platforms.push("facebook");
      platformContent.facebook = {
        caption: post.facebookCaption,
        hashtags: post.facebookHashtags || [],
      };
    }
    if (post.tiktokIncluded && post.tiktokCaption && post.mediaType === "video") {
      platforms.push("tiktok");
      platformContent.tiktok = {
        caption: post.tiktokCaption,
        hashtags: post.tiktokHashtags || [],
      };
    }
    if (post.linkedinIncluded && post.linkedinCaption) {
      platforms.push("linkedin");
      platformContent.linkedin = {
        caption: post.linkedinCaption,
        hashtags: post.linkedinHashtags || [],
      };
    }

    if (platforms.length === 0) {
      await prisma.post.update({
        where: { id },
        data: {
          status: "failed",
          publishResults: { error: "No platforms selected for publishing" },
        },
      });
      return NextResponse.json(
        { error: "No platforms selected for publishing" },
        { status: 400 }
      );
    }

    // For now, use the first platform's content as the main content
    // Late will handle cross-posting. In the future, we could make multiple calls
    // for different content per platform.
    const primaryPlatform = platforms[0];
    const primaryContent = platformContent[primaryPlatform];

    // Publish via Late
    const result = await publishPost(
      post.user.lateProfileId,
      platforms,
      primaryContent.caption,
      post.mediaUrl ? [post.mediaUrl] : [],
      primaryContent.hashtags
    );

    // Update post with results
    await prisma.post.update({
      where: { id },
      data: {
        status: "published",
        publishedAt: new Date(),
        publishResults: result as object,
      },
    });

    return NextResponse.json({
      success: true,
      result,
    });
  } catch (error) {
    console.error("Publish error:", error);

    // Update post as failed
    await prisma.post.update({
      where: { id },
      data: {
        status: "failed",
        publishResults: {
          error: error instanceof Error ? error.message : "Unknown error",
        },
      },
    });

    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to publish" },
      { status: 500 }
    );
  }
}
