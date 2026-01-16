import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/db";

// POST /api/brand/[profileId]/set-default - Set a profile as the default
export async function POST(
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
    });

    if (!existingProfile) {
      return NextResponse.json({ error: "Brand profile not found" }, { status: 404 });
    }

    // Already default
    if (existingProfile.isDefault) {
      return NextResponse.json({ success: true, message: "Profile is already the default" });
    }

    // Use transaction to ensure atomicity
    await prisma.$transaction([
      // Unset current default
      prisma.brandProfile.updateMany({
        where: {
          userId: session.user.id,
          isDefault: true,
        },
        data: { isDefault: false },
      }),
      // Set new default
      prisma.brandProfile.update({
        where: { id: profileId },
        data: { isDefault: true },
      }),
    ]);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Set default brand profile error:", error);
    return NextResponse.json({ error: "Failed to set default profile" }, { status: 500 });
  }
}
