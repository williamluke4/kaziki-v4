import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";

// Internal API for n8n to get brand context
// Protected by INTERNAL_API_KEY

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  // Verify internal API key
  const authHeader = request.headers.get("Authorization");
  if (authHeader !== `Bearer ${process.env.INTERNAL_API_KEY}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { userId } = await params;

  // Get brand profile
  const brandProfile = await prisma.brandProfile.findUnique({
    where: { userId },
  });

  // Get recent posts for context (avoid repetition)
  const recentPosts = await prisma.post.findMany({
    where: {
      userId,
      status: { in: ["pending", "published", "approved"] },
    },
    orderBy: { createdAt: "desc" },
    take: 10,
    select: {
      id: true,
      imageAnalysis: true,
      instagramCaption: true,
      facebookCaption: true,
      createdAt: true,
    },
  });

  // Format recent posts for AI context
  const recentPostSummaries = recentPosts.map((post, index) => ({
    postNumber: index + 1,
    date: post.createdAt.toISOString().split("T")[0],
    imageDescription: post.imageAnalysis || "No description",
    captionPreview: (post.instagramCaption || post.facebookCaption || "")
      .slice(0, 150)
      .trim(),
  }));

  if (!brandProfile) {
    // Return just recent posts if no brand profile
    return NextResponse.json({
      recentPosts: recentPostSummaries,
    });
  }

  // Return brand context plus recent posts for content generation
  return NextResponse.json({
    businessName: brandProfile.businessName,
    description: brandProfile.description,
    location: brandProfile.location,
    industry: brandProfile.industry,
    primaryTone: brandProfile.primaryTone,
    toneModifiers: brandProfile.toneModifiers,
    languages: brandProfile.languages,
    languageStyle: brandProfile.languageStyle,
    noGoTopics: brandProfile.noGoTopics,
    learnedPhrases: brandProfile.learnedPhrases,
    learnedHashtags: brandProfile.learnedHashtags,
    emojiStyle: brandProfile.emojiStyle,
    topThemes: brandProfile.topThemes,
    recentPosts: recentPostSummaries,
  });
}
