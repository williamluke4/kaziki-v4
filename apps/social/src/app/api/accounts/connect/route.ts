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
    const returnTo = searchParams.get("returnTo"); // Optional return path

    if (!platform || !SUPPORTED_PLATFORMS.includes(platform)) {
      return NextResponse.json({ error: "Invalid platform" }, { status: 400 });
    }

    // Build callback URL with optional returnTo
    const baseUrl = process.env.NEXTAUTH_URL || "https://social.kaziki.app";
    const callbackParams = new URLSearchParams({
      platform,
      success: "true",
    });
    if (returnTo) {
      callbackParams.set("returnTo", returnTo);
    }
    const callbackUrl = `${baseUrl}/api/accounts/callback?${callbackParams.toString()}`;

    // Generate OAuth URL via Post for Me
    const result = await generateAuthUrl(platform, session.user.id, callbackUrl);

    return NextResponse.json({ url: result.url });
  } catch (error) {
    console.error("Connect account error:", error);
    return NextResponse.json(
      { error: "Failed to start connection" },
      { status: 500 }
    );
  }
}
