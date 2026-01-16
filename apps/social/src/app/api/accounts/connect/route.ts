import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { generateAuthUrl } from "@/lib/postforme";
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
    const brandProfileId = searchParams.get("brandProfileId");

    if (!platform || !SUPPORTED_PLATFORMS.includes(platform)) {
      return NextResponse.json({ error: "Invalid platform" }, { status: 400 });
    }

    if (!brandProfileId) {
      return NextResponse.json({ error: "Brand profile ID is required" }, { status: 400 });
    }

    // Verify brand profile belongs to user
    const brandProfile = await prisma.brandProfile.findFirst({
      where: {
        id: brandProfileId,
        userId: session.user.id,
      },
    });

    if (!brandProfile) {
      return NextResponse.json({ error: "Brand profile not found" }, { status: 404 });
    }

    // Check if this platform is already connected to this profile
    const existingAccount = await prisma.connectedAccount.findFirst({
      where: {
        brandProfileId,
        platform,
      },
    });

    if (existingAccount) {
      return NextResponse.json(
        { error: `${platform} is already connected to this profile` },
        { status: 400 }
      );
    }

    // Generate OAuth URL via Post for Me
    // Note: redirect_url_override doesn't work for Quickstart projects
    // The redirect URL must be set in Post for Me Dashboard → Project Settings
    const result = await generateAuthUrl(platform, session.user.id);

    // Create response with the auth URL
    const response = NextResponse.json({ url: result.url });

    // Set cookie with brandProfileId for callback to use
    // We use a cookie since Post for Me doesn't support custom state parameters
    response.cookies.set("pending_brand_profile", brandProfileId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 10, // 10 minutes
      path: "/",
    });

    return response;
  } catch (error) {
    console.error("Connect account error:", error);
    // Return the actual error message for debugging
    const errorMessage = error instanceof Error ? error.message : "Failed to start connection";
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}
