import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/db";
import { getSignedMediaUrl } from "@/lib/storage";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const posts = await prisma.post.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    // Generate signed URLs for all posts
    const postsWithUrls = await Promise.all(
      posts.map(async (post) => {
        let mediaUrl = post.mediaUrl;
        if (post.mediaUrl && !post.mediaUrl.startsWith("http")) {
          // mediaUrl is a storage key, generate signed URL
          mediaUrl = await getSignedMediaUrl(post.mediaUrl, 3600);
        }
        return { ...post, mediaUrl };
      })
    );

    return NextResponse.json(postsWithUrls);
  } catch (error) {
    console.error("Get posts error:", error);
    return NextResponse.json({ error: "Failed to fetch posts" }, { status: 500 });
  }
}
