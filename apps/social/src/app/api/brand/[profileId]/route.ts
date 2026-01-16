import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/db";

// GET /api/brand/[profileId] - Get a single brand profile
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ profileId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { profileId } = await params;

    const brandProfile = await prisma.brandProfile.findFirst({
      where: {
        id: profileId,
        userId: session.user.id,
      },
      include: {
        _count: {
          select: { connectedAccounts: true, posts: true },
        },
        connectedAccounts: {
          select: {
            id: true,
            platform: true,
            platformUsername: true,
          },
        },
      },
    });

    if (!brandProfile) {
      return NextResponse.json({ error: "Brand profile not found" }, { status: 404 });
    }

    return NextResponse.json(brandProfile);
  } catch (error) {
    console.error("Get brand profile error:", error);
    return NextResponse.json({ error: "Failed to get brand profile" }, { status: 500 });
  }
}

// PATCH /api/brand/[profileId] - Update a single brand profile
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ profileId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { profileId } = await params;
    const body = await request.json();

    // Check if profile exists and belongs to user
    const existingProfile = await prisma.brandProfile.findFirst({
      where: {
        id: profileId,
        userId: session.user.id,
      },
    });

    if (!existingProfile) {
      return NextResponse.json({ error: "Brand profile not found" }, { status: 404 });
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
      where: { id: profileId },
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

// DELETE /api/brand/[profileId] - Delete a brand profile
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ profileId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { profileId } = await params;

    // Check if profile exists and belongs to user
    const existingProfile = await prisma.brandProfile.findFirst({
      where: {
        id: profileId,
        userId: session.user.id,
      },
      include: {
        _count: {
          select: { posts: true },
        },
      },
    });

    if (!existingProfile) {
      return NextResponse.json({ error: "Brand profile not found" }, { status: 404 });
    }

    // Cannot delete the last profile
    const profileCount = await prisma.brandProfile.count({
      where: { userId: session.user.id },
    });

    if (profileCount <= 1) {
      return NextResponse.json(
        { error: "Cannot delete your only brand profile" },
        { status: 400 }
      );
    }

    // Cannot delete profile with posts
    if (existingProfile._count.posts > 0) {
      return NextResponse.json(
        { error: `Cannot delete profile with ${existingProfile._count.posts} posts. Delete or move the posts first.` },
        { status: 400 }
      );
    }

    // If deleting the default profile, make another one default
    if (existingProfile.isDefault) {
      const anotherProfile = await prisma.brandProfile.findFirst({
        where: {
          userId: session.user.id,
          id: { not: profileId },
        },
        orderBy: { createdAt: "asc" },
      });

      if (anotherProfile) {
        await prisma.brandProfile.update({
          where: { id: anotherProfile.id },
          data: { isDefault: true },
        });
      }
    }

    // Delete the profile (connected accounts will cascade delete)
    await prisma.brandProfile.delete({
      where: { id: profileId },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete brand profile error:", error);
    return NextResponse.json({ error: "Failed to delete brand profile" }, { status: 500 });
  }
}
