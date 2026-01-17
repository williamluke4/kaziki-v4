import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// Internal API to check if a user exists by email
// Called by Social app to check if a Tasks account exists for app switching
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

    // Find admin user by email (only admins can log in to Tasks)
    const user = await prisma.user.findFirst({
      where: {
        email,
        role: "admin",
        passwordHash: { not: null },
      },
      select: {
        id: true,
        organisationId: true,
      },
    });

    return NextResponse.json({
      exists: !!user,
      userId: user?.id || null,
      organisationId: user?.organisationId || null,
    });
  } catch (error) {
    console.error("Error checking user exists:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
