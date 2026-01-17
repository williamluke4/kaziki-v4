import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";

const SOCIAL_URL = process.env.SOCIAL_URL || "https://social.kaziki.app";

/**
 * Returns which apps the current user has linked/set up
 * Used to conditionally show "Switch Apps" in the navigation
 * Also checks by email if accounts aren't explicitly linked (for existing users)
 */
export async function GET() {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // If already linked, we know they have Social
    let hasSocialAccount = !!user.linkedSocialUserId;

    // If not linked, check if a Social account with same email exists
    if (!hasSocialAccount && user.email) {
      try {
        const socialCheckResponse = await fetch(
          `${SOCIAL_URL}/api/internal/check-user-exists`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${process.env.INTERNAL_API_KEY}`,
            },
            body: JSON.stringify({ email: user.email }),
          }
        );

        if (socialCheckResponse.ok) {
          const socialData = await socialCheckResponse.json();
          hasSocialAccount = socialData.exists;
        }
      } catch {
        // Silently fail - assume no Social account
      }
    }

    return NextResponse.json({
      hasTasksAccount: true, // They're on Tasks, so they have a Tasks account
      hasSocialAccount,
    });
  } catch (error) {
    console.error("[linked-apps] Error:", error);
    return NextResponse.json(
      { error: "Failed to check linked apps" },
      { status: 500 }
    );
  }
}
