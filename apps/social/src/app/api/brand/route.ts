import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/db";

// GET /api/brand - Get all brand profiles for the user
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const brandProfiles = await prisma.brandProfile.findMany({
      where: { userId: session.user.id },
      include: {
        _count: {
          select: { connectedAccounts: true },
        },
      },
      orderBy: [
        { isDefault: "desc" }, // Default profile first
        { createdAt: "asc" },
      ],
    });

    // Get user's max profiles limit
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { maxProfiles: true },
    });

    return NextResponse.json({
      profiles: brandProfiles,
      maxProfiles: user?.maxProfiles ?? 3,
    });
  } catch (error) {
    console.error("Get brand profiles error:", error);
    return NextResponse.json({ error: "Failed to get brand profiles" }, { status: 500 });
  }
}

// POST /api/brand - Create a new brand profile
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();

    // Check if user has reached their profile limit
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { maxProfiles: true },
    });

    const existingCount = await prisma.brandProfile.count({
      where: { userId: session.user.id },
    });

    if (existingCount >= (user?.maxProfiles ?? 3)) {
      return NextResponse.json(
        { error: `You have reached your limit of ${user?.maxProfiles ?? 3} brand profiles` },
        { status: 400 }
      );
    }

    // Name is required for new profiles
    if (!body.name?.trim()) {
      return NextResponse.json(
        { error: "Profile name is required" },
        { status: 400 }
      );
    }

    // Check if this is the first profile (should be default)
    const isFirstProfile = existingCount === 0;

    const brandProfile = await prisma.brandProfile.create({
      data: {
        userId: session.user.id,
        name: body.name.trim(),
        isDefault: isFirstProfile,
        businessName: body.businessName || null,
        description: body.description || null,
        location: body.location || null,
        industry: body.industry || null,
        website: body.website || null,
        primaryTone: body.primaryTone || null,
        toneModifiers: body.toneModifiers || [],
        languages: body.languages || ["english"],
        languageStyle: body.languageStyle || "single",
        emojiStyle: body.emojiStyle || "minimal",
      },
      include: {
        _count: {
          select: { connectedAccounts: true },
        },
      },
    });

    return NextResponse.json(brandProfile);
  } catch (error) {
    console.error("Create brand profile error:", error);
    return NextResponse.json({ error: "Failed to create brand profile" }, { status: 500 });
  }
}

// PATCH /api/brand - Update a brand profile (requires profileId in body)
export async function PATCH(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();

    // Profile ID is required for updates
    if (!body.profileId) {
      return NextResponse.json(
        { error: "Profile ID is required" },
        { status: 400 }
      );
    }

    // Check if profile exists and belongs to user
    const existingProfile = await prisma.brandProfile.findFirst({
      where: {
        id: body.profileId,
        userId: session.user.id,
      },
    });

    if (!existingProfile) {
      return NextResponse.json(
        { error: "Brand profile not found" },
        { status: 404 }
      );
    }

    // Build update data - only include fields that are provided
    const updateData: Record<string, unknown> = {};

    if (body.name !== undefined) updateData.name = body.name;
    if (body.businessName !== undefined) updateData.businessName = body.businessName;
    if (body.description !== undefined) updateData.description = body.description;
    if (body.location !== undefined) updateData.location = body.location;
    if (body.industry !== undefined) updateData.industry = body.industry;
    if (body.website !== undefined) updateData.website = body.website;
    if (body.primaryTone !== undefined) updateData.primaryTone = body.primaryTone;
    if (body.toneModifiers !== undefined) updateData.toneModifiers = body.toneModifiers;
    if (body.languages !== undefined) updateData.languages = body.languages;
    if (body.languageStyle !== undefined) updateData.languageStyle = body.languageStyle;
    if (body.logoUrl !== undefined) updateData.logoUrl = body.logoUrl;
    if (body.brandColors !== undefined) updateData.brandColors = body.brandColors;
    if (body.noGoTopics !== undefined) updateData.noGoTopics = body.noGoTopics;
    if (body.learnedPhrases !== undefined) updateData.learnedPhrases = body.learnedPhrases;
    if (body.learnedHashtags !== undefined) updateData.learnedHashtags = body.learnedHashtags;
    if (body.emojiStyle !== undefined) updateData.emojiStyle = body.emojiStyle;
    if (body.topThemes !== undefined) updateData.topThemes = body.topThemes;

    const brandProfile = await prisma.brandProfile.update({
      where: { id: body.profileId },
      data: updateData,
      include: {
        _count: {
          select: { connectedAccounts: true },
        },
      },
    });

    return NextResponse.json(brandProfile);
  } catch (error) {
    console.error("Update brand profile error:", error);
    return NextResponse.json({ error: "Failed to update brand profile" }, { status: 500 });
  }
}
