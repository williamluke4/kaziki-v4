import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { generateAuthUrl, createProfile } from "@/lib/late";
import prisma from "@/lib/db";

const SUPPORTED_PLATFORMS = [
  "instagram",
  "facebook",
  "tiktok",
  "linkedin",
  "youtube",
  "x",
  "threads",
  "pinterest",
  "bluesky",
];

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const searchParams = request.nextUrl.searchParams;
    const platform = searchParams.get("platform");

    if (!platform || !SUPPORTED_PLATFORMS.includes(platform)) {
      return NextResponse.json({ error: "Invalid platform" }, { status: 400 });
    }

    // Get or create Late profile for this user
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { lateProfileId: true, name: true, email: true },
    });

    let lateProfileId = user?.lateProfileId;

    if (!lateProfileId) {
      // Create a new Late profile for this user
      const profileName = user?.name || user?.email || `User ${session.user.id.slice(0, 8)}`;
      const profile = await createProfile(profileName);
      lateProfileId = profile._id;

      // Save the profile ID to the user
      await prisma.user.update({
        where: { id: session.user.id },
        data: { lateProfileId },
      });
    }

    // Generate OAuth URL via Late
    const result = await generateAuthUrl(platform, lateProfileId);

    return NextResponse.json({ url: result.url });
  } catch (error) {
    console.error("Connect account error:", error);
    return NextResponse.json(
      { error: "Failed to start connection" },
      { status: 500 }
    );
  }
}
