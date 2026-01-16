import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";

// Internal API for n8n to get brand context
// Protected by INTERNAL_API_KEY
// Supports ?profileId=xxx to fetch a specific profile, otherwise uses default profile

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
  const profileId = request.nextUrl.searchParams.get("profileId");

  // Get brand profile - either by specific ID or default profile
  let brandProfile;
  if (profileId) {
    // Get specific profile (verify it belongs to user)
    brandProfile = await prisma.brandProfile.findFirst({
      where: { id: profileId, userId },
    });
  } else {
    // Get default profile for backwards compatibility
    brandProfile = await prisma.brandProfile.findFirst({
      where: { userId, isDefault: true },
    });

    // If no default, get any profile
    if (!brandProfile) {
      brandProfile = await prisma.brandProfile.findFirst({
        where: { userId },
        orderBy: { createdAt: "asc" },
      });
    }
  }

  // Get recent posts for context (avoid repetition)
  // Filter by brandProfileId if we have one
  const recentPostsWhere: { userId: string; status: { in: string[] }; brandProfileId?: string } = {
    userId,
    status: { in: ["pending", "published", "approved"] },
  };
  if (brandProfile) {
    recentPostsWhere.brandProfileId = brandProfile.id;
  }

  const recentPosts = await prisma.post.findMany({
    where: recentPostsWhere,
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
    profileId: brandProfile.id,
    profileName: brandProfile.name,
    businessName: brandProfile.businessName,
    description: brandProfile.description,
    location: brandProfile.location,
    industry: brandProfile.industry,
    website: brandProfile.website, // Important for WhatsApp [LINK] conditional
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
