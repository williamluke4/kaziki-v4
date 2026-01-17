import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";

// Internal API to check if a user exists by email
// Called by Tasks app to check if a Social account exists for app switching
// Protected by INTERNAL_API_KEY

export async function POST(request: NextRequest) {
  // Verify internal API key
  const authHeader = request.headers.get("Authorization");
  if (authHeader !== `Bearer ${process.env.INTERNAL_API_KEY}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { email } = body;

    if (!email) {
      return NextResponse.json(
        { error: "Email required" },
        { status: 400 }
      );
    }

    // Find user by email
    const user = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
      },
    });

    return NextResponse.json({
      exists: !!user,
      userId: user?.id || null,
    });
  } catch (error) {
    console.error("Error checking user exists:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
