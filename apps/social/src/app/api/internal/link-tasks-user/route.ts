import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";

// Internal API to update a Social user with their linked Tasks user ID
// Called by Tasks app after creating a linked user
// Protected by INTERNAL_API_KEY

export async function POST(request: NextRequest) {
  // Verify internal API key
  const authHeader = request.headers.get("Authorization");
  if (authHeader !== `Bearer ${process.env.INTERNAL_API_KEY}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { socialUserId, tasksUserId, tasksOrgId } = body;

    if (!socialUserId || !tasksUserId || !tasksOrgId) {
      return NextResponse.json(
        { error: "socialUserId, tasksUserId, and tasksOrgId are required" },
        { status: 400 }
      );
    }

    // Update the Social user with the linked Tasks user ID
    await prisma.user.update({
      where: { id: socialUserId },
      data: {
        linkedTasksUserId: tasksUserId,
        linkedTasksOrgId: tasksOrgId,
        linkedAt: new Date(),
      },
    });

    return NextResponse.json({
      success: true,
      message: "Social user linked to Tasks user",
    });
  } catch (error) {
    console.error("Error linking Tasks user:", error);
    return NextResponse.json(
      { error: "Failed to link user" },
      { status: 500 }
    );
  }
}
