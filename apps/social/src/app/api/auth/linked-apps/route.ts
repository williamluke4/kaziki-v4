import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/db";

/**
 * Returns which apps the current user has linked/set up
 * Used to conditionally show "Switch Apps" in the navigation
 */
export async function GET() {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        linkedTasksUserId: true,
        linkedTasksOrgId: true,
      },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({
      hasTasksAccount: !!user.linkedTasksUserId,
      hasSocialAccount: true, // They're on Social, so they have a Social account
    });
  } catch (error) {
    console.error("[linked-apps] Error:", error);
    return NextResponse.json(
      { error: "Failed to check linked apps" },
      { status: 500 }
    );
  }
}
