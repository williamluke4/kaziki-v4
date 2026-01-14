import { NextRequest, NextResponse } from "next/server";
import { getPrompt } from "@/lib/prompts";

// Internal API for n8n to get system prompts
// Protected by INTERNAL_API_KEY

export async function GET(request: NextRequest) {
  // Verify internal API key
  const authHeader = request.headers.get("Authorization");
  if (authHeader !== `Bearer ${process.env.INTERNAL_API_KEY}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const key = searchParams.get("key");

  if (!key) {
    return NextResponse.json({ error: "key parameter required" }, { status: 400 });
  }

  const prompt = await getPrompt(key);
  return NextResponse.json({ prompt });
}
