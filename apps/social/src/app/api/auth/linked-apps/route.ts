import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/db";

const TASKS_URL = process.env.TASKS_URL || "https://tasks.kaziki.app";

/**
 * Returns which apps the current user has linked/set up
 * Used to conditionally show "Switch Apps" in the navigation
 * Also checks by email if accounts aren't explicitly linked (for existing users)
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
        email: true,
        linkedTasksUserId: true,
        linkedTasksOrgId: true,
      },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // If already linked, we know they have Tasks
    let hasTasksAccount = !!user.linkedTasksUserId;

    // If not linked, check if a Tasks account with same email exists
    if (!hasTasksAccount && user.email) {
      try {
        const tasksCheckResponse = await fetch(
          `${TASKS_URL}/api/internal/check-user-exists`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${process.env.INTERNAL_API_KEY}`,
            },
            body: JSON.stringify({ email: user.email }),
          }
        );

        if (tasksCheckResponse.ok) {
          const tasksData = await tasksCheckResponse.json();
          hasTasksAccount = tasksData.exists;
        }
      } catch {
        // Silently fail - assume no Tasks account
      }
    }

    return NextResponse.json({
      hasTasksAccount,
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
