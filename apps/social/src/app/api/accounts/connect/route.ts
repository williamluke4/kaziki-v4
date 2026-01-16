import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { generateAuthUrl } from "@/lib/postforme";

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

    // Generate OAuth URL via Post for Me
    // Note: redirect_url_override doesn't work for Quickstart projects
    // The redirect URL must be set in Post for Me Dashboard → Project Settings
    const result = await generateAuthUrl(platform, session.user.id);

    return NextResponse.json({ url: result.url });
  } catch (error) {
    console.error("Connect account error:", error);
    return NextResponse.json(
      { error: "Failed to start connection" },
      { status: 500 }
    );
  }
}
