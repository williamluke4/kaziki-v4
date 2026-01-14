import { NextRequest, NextResponse } from "next/server";
import { getSignedMediaUrl } from "@/lib/storage";

// Internal API for n8n to get signed media URLs
// Protected by INTERNAL_API_KEY

export async function POST(request: NextRequest) {
  // Verify internal API key
  const authHeader = request.headers.get("Authorization");
  if (authHeader !== `Bearer ${process.env.INTERNAL_API_KEY}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { mediaKey, expiresIn = 3600 } = await request.json();

  if (!mediaKey) {
    return NextResponse.json({ error: "mediaKey required" }, { status: 400 });
  }

  try {
    const signedUrl = await getSignedMediaUrl(mediaKey, expiresIn);
    return NextResponse.json({ signedUrl });
  } catch (error) {
    console.error("Failed to generate signed URL:", error);
    return NextResponse.json({ error: "Failed to generate URL" }, { status: 500 });
  }
}
