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
          brandProfile: true,
          connectedAccounts: true,
        },
      },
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
      instagramCaption: body.instagramCaption,
      instagramHashtags: body.instagramHashtags,
      facebookCaption: body.facebookCaption,
      facebookHashtags: body.facebookHashtags,
      tiktokCaption: body.tiktokCaption,
      tiktokHashtags: body.tiktokHashtags,
      linkedinCaption: body.linkedinCaption,
      linkedinHashtags: body.linkedinHashtags,
      whatsappMessage: body.whatsappMessage,
      imageAnalysis: body.imageAnalysis,
      reviewNotes: body.reviewNotes,
      publishResults: body.publishResults,
      publishedAt: body.publishedAt ? new Date(body.publishedAt) : undefined,
    },
  });

  return NextResponse.json(post);
}
