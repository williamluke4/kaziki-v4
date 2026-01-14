import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { generateUserJWT, getOrCreateProfile } from "@/lib/ayrshare";

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const searchParams = request.nextUrl.searchParams;
    const platform = searchParams.get("platform");

    if (!platform || !["instagram", "facebook", "tiktok"].includes(platform)) {
      return NextResponse.json({ error: "Invalid platform" }, { status: 400 });
    }

    // Ensure user has an Ayrshare profile
    await getOrCreateProfile(session.user.id);

    // Generate JWT for OAuth flow
    const result = await generateUserJWT(session.user.id);

    return NextResponse.json({ url: result.url });
  } catch (error) {
    console.error("Connect account error:", error);
    return NextResponse.json(
      { error: "Failed to start connection" },
      { status: 500 }
    );
  }
}
