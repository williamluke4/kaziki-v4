import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/db";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const brandProfile = await prisma.brandProfile.findUnique({
      where: { userId: session.user.id },
    });

    return NextResponse.json(brandProfile || {});
  } catch (error) {
    console.error("Get brand error:", error);
    return NextResponse.json({ error: "Failed to get brand profile" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();

    const brandProfile = await prisma.brandProfile.upsert({
      where: { userId: session.user.id },
      update: {
        businessName: body.businessName,
        description: body.description,
        location: body.location,
        industry: body.industry,
        website: body.website,
      },
      create: {
        userId: session.user.id,
        businessName: body.businessName,
        description: body.description,
        location: body.location,
        industry: body.industry,
        website: body.website,
      },
    });

    return NextResponse.json(brandProfile);
  } catch (error) {
    console.error("Create brand error:", error);
    return NextResponse.json({ error: "Failed to create brand profile" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();

    // Check if brand profile exists
    const existingProfile = await prisma.brandProfile.findUnique({
      where: { userId: session.user.id },
    });

    if (!existingProfile) {
      return NextResponse.json(
        { error: "Brand profile not found. Complete step 1 first." },
        { status: 404 }
      );
    }

    const brandProfile = await prisma.brandProfile.update({
      where: { userId: session.user.id },
      data: {
        primaryTone: body.primaryTone,
        toneModifiers: body.toneModifiers,
        languages: body.languages,
        languageStyle: body.languageStyle,
        logoUrl: body.logoUrl,
        brandColors: body.brandColors,
        noGoTopics: body.noGoTopics,
        learnedPhrases: body.learnedPhrases,
        learnedHashtags: body.learnedHashtags,
        emojiStyle: body.emojiStyle,
        topThemes: body.topThemes,
      },
    });

    return NextResponse.json(brandProfile);
  } catch (error) {
    console.error("Update brand error:", error);
    return NextResponse.json({ error: "Failed to update brand profile" }, { status: 500 });
  }
}
