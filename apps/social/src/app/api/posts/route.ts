import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/db";
import { getSignedMediaUrl } from "@/lib/storage";

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const searchParams = request.nextUrl.searchParams;
    const brandProfileId = searchParams.get("brandProfileId");
    const limitParam = searchParams.get("limit");
    const limit = limitParam ? parseInt(limitParam, 10) : 50;

    // Build where clause
    const whereClause: { userId: string; brandProfileId?: string } = {
      userId: session.user.id,
    };

    // Filter by brand profile if specified
    if (brandProfileId) {
      whereClause.brandProfileId = brandProfileId;
    }

    const posts = await prisma.post.findMany({
      where: whereClause,
      orderBy: { createdAt: "desc" },
      take: limit,
      include: {
        brandProfile: {
          select: {
            id: true,
            name: true,
            businessName: true,
          },
        },
      },
    });

    // Generate signed URLs for all posts (including thumbnails)
    const postsWithUrls = await Promise.all(
      posts.map(async (post) => {
        let mediaUrl = post.mediaUrl;
        let thumbnailUrl = null;

        if (post.mediaUrl && !post.mediaUrl.startsWith("http")) {
          // mediaUrl is a storage key, generate signed URL
          mediaUrl = await getSignedMediaUrl(post.mediaUrl, 3600);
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

        return { ...post, mediaUrl, thumbnailUrl };
      })
    );

    return NextResponse.json(postsWithUrls);
  } catch (error) {
    console.error("Get posts error:", error);
    return NextResponse.json({ error: "Failed to fetch posts" }, { status: 500 });
  }
}
