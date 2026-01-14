import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getAllPrompts, updatePrompt } from "@/lib/prompts";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id || session.user.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const prompts = await getAllPrompts();
    return NextResponse.json(prompts);
  } catch (error) {
    console.error("Get prompts error:", error);
    return NextResponse.json({ error: "Failed to fetch prompts" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id || session.user.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { key, value } = await request.json();

    if (!key || !value) {
      return NextResponse.json({ error: "Key and value required" }, { status: 400 });
    }

    await updatePrompt(key, value);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Update prompt error:", error);
    return NextResponse.json({ error: "Failed to update prompt" }, { status: 500 });
  }
}
