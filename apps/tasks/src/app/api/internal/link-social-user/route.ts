import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// Internal API to update a Tasks user with their linked Social user ID
// Called by Social app after creating a linked user
// Protected by INTERNAL_API_KEY

export async function POST(request: NextRequest) {
  // Verify internal API key
  const authHeader = request.headers.get("Authorization");
  if (authHeader !== `Bearer ${process.env.INTERNAL_API_KEY}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { tasksUserId, socialUserId } = body;

    if (!tasksUserId || !socialUserId) {
      return NextResponse.json(
        { error: "tasksUserId and socialUserId are required" },
        { status: 400 }
      );
    }

    // Update the Tasks user with the linked Social user ID
    await prisma.user.update({
      where: { id: tasksUserId },
      data: { linkedSocialUserId: socialUserId },
    });

    return NextResponse.json({
      success: true,
      message: "Tasks user linked to Social user",
    });
  } catch (error) {
    console.error("Error linking Social user:", error);
    return NextResponse.json(
      { error: "Failed to link user" },
      { status: 500 }
    );
  }
}
