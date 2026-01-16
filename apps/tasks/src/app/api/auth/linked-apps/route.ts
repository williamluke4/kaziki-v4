import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";

/**
 * Returns which apps the current user has linked/set up
 * Used to conditionally show "Switch Apps" in the navigation
 */
export async function GET() {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    return NextResponse.json({
      hasTasksAccount: true, // They're on Tasks, so they have a Tasks account
      hasSocialAccount: !!user.linkedSocialUserId,
    });
  } catch (error) {
    console.error("[linked-apps] Error:", error);
    return NextResponse.json(
      { error: "Failed to check linked apps" },
      { status: 500 }
    );
  }
}
