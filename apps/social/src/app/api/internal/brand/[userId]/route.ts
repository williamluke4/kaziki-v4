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

  const brandProfile = await prisma.brandProfile.findUnique({
    where: { userId },
  });

  if (!brandProfile) {
    return NextResponse.json(null);
  }

  // Return only the fields needed for content generation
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
  });
}
