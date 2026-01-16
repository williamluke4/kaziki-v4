import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";

// Internal API for n8n to update posts
// Protected by INTERNAL_API_KEY

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  // Verify internal API key
  const authHeader = request.headers.get("Authorization");
  if (authHeader !== `Bearer ${process.env.INTERNAL_API_KEY}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  const post = await prisma.post.findUnique({
    where: { id },
    include: {
      user: {
        include: {
          brandProfiles: true,
          connectedAccounts: true,
        },
      },
      brandProfile: true,
    },
  });

  if (!post) {
    return NextResponse.json({ error: "Post not found" }, { status: 404 });
  }

  return NextResponse.json(post);
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  // Verify internal API key
  const authHeader = request.headers.get("Authorization");
  if (authHeader !== `Bearer ${process.env.INTERNAL_API_KEY}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const body = await request.json();

  const post = await prisma.post.update({
    where: { id },
    data: {
      status: body.status,
      // Instagram
      instagramCaption: body.instagramCaption,
      instagramHashtags: body.instagramHashtags,
      // Facebook
      facebookCaption: body.facebookCaption,
      facebookHashtags: body.facebookHashtags,
      // TikTok (video only)
      tiktokCaption: body.tiktokCaption,
      tiktokHashtags: body.tiktokHashtags,
      tiktokIncluded: body.tiktokIncluded,
      // LinkedIn
      linkedinCaption: body.linkedinCaption,
      linkedinHashtags: body.linkedinHashtags,
      // WhatsApp
      whatsappMessage: body.whatsappMessage,
      // X (Twitter)
      xCaption: body.xCaption,
      // Bluesky
      blueskyCaption: body.blueskyCaption,
      // Threads
      threadsCaption: body.threadsCaption,
      // Metadata
      imageAnalysis: body.imageAnalysis,
      reviewNotes: body.reviewNotes,
      publishResults: body.publishResults,
      publishedAt: body.publishedAt ? new Date(body.publishedAt) : undefined,
    },
  });

  return NextResponse.json(post);
}
