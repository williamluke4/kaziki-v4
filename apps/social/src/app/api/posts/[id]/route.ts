import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/db";
import { getSignedMediaUrl } from "@/lib/storage";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    const post = await prisma.post.findFirst({
      where: {
        id,
        userId: session.user.id,
      },
    });

    if (!post) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    // Generate fresh signed URL for media (valid for 1 hour)
    let mediaUrl = post.mediaUrl;
    let thumbnailUrl = null;

    if (post.mediaUrl && !post.mediaUrl.startsWith("http")) {
      // mediaUrl is a storage key, generate signed URL
      try {
        mediaUrl = await getSignedMediaUrl(post.mediaUrl, 3600);
      } catch (error) {
        console.error("Failed to generate signed URL:", error);
        // Keep the original URL if signed URL generation fails
      }
    }

    // Generate signed URL for thumbnail if available
    if (post.thumbnailKey) {
      try {
        thumbnailUrl = await getSignedMediaUrl(post.thumbnailKey, 3600);
      } catch {
        // Fallback to original image if thumbnail URL fails
        thumbnailUrl = null;
      }
    }

    return NextResponse.json({
      ...post,
      mediaUrl,
      thumbnailUrl,
      // Convert Decimal to number for JSON serialization
      estimatedCost: post.estimatedCost ? Number(post.estimatedCost) : null,
    });
  } catch (error) {
    console.error("Get post error:", error);
    return NextResponse.json({ error: "Failed to get post" }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();

    // Verify ownership
    const existingPost = await prisma.post.findFirst({
      where: {
        id,
        userId: session.user.id,
      },
    });

    if (!existingPost) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    // Update only allowed fields
    const updatedPost = await prisma.post.update({
      where: { id },
      data: {
        // Instagram
        instagramCaption: body.instagramCaption,
        instagramHashtags: body.instagramHashtags,
        instagramIncluded: body.instagramIncluded,
        // Facebook
        facebookCaption: body.facebookCaption,
        facebookHashtags: body.facebookHashtags,
        facebookIncluded: body.facebookIncluded,
        // TikTok (video only)
        tiktokCaption: body.tiktokCaption,
        tiktokHashtags: body.tiktokHashtags,
        tiktokIncluded: body.tiktokIncluded,
        // LinkedIn
        linkedinCaption: body.linkedinCaption,
        linkedinHashtags: body.linkedinHashtags,
        linkedinIncluded: body.linkedinIncluded,
        // WhatsApp
        whatsappMessage: body.whatsappMessage,
        whatsappIncluded: body.whatsappIncluded,
        // X (Twitter)
        xCaption: body.xCaption,
        xIncluded: body.xIncluded,
        // Bluesky
        blueskyCaption: body.blueskyCaption,
        blueskyIncluded: body.blueskyIncluded,
        // Threads
        threadsCaption: body.threadsCaption,
        threadsIncluded: body.threadsIncluded,
      },
    });

    return NextResponse.json(updatedPost);
  } catch (error) {
    console.error("Update post error:", error);
    return NextResponse.json({ error: "Failed to update post" }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    // Verify ownership
    const existingPost = await prisma.post.findFirst({
      where: {
        id,
        userId: session.user.id,
      },
    });

    if (!existingPost) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    await prisma.post.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete post error:", error);
    return NextResponse.json({ error: "Failed to delete post" }, { status: 500 });
  }
}
