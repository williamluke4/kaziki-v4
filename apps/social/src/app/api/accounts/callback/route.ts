import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/db";
import { getConnectedAccounts } from "@/lib/postforme";

/**
 * OAuth callback handler for Post for Me
 *
 * After a user connects their social account via Post for Me's OAuth flow,
 * they are redirected here (via Project Redirect URL in Post for Me Dashboard).
 * We then sync their connected accounts from Post for Me's API to our database.
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      // Redirect to login if not authenticated
      return NextResponse.redirect(new URL("/login", request.url));
    }

    const searchParams = request.nextUrl.searchParams;
    const error = searchParams.get("error");
    const platform = searchParams.get("platform");
    const returnTo = searchParams.get("returnTo");

    // Get the brandProfileId from the cookie set during connect
    const brandProfileId = request.cookies.get("pending_brand_profile")?.value;

    // Handle error from Post for Me
    if (error) {
      console.error("Post for Me OAuth error:", error);
      const errorRedirect = returnTo || "/settings/accounts";
      const response = NextResponse.redirect(
        new URL(`${errorRedirect}?error=${encodeURIComponent(error)}`, request.url)
      );
      // Clear the cookie
      response.cookies.delete("pending_brand_profile");
      return response;
    }

    // Sync connected accounts from Post for Me
    let syncedCount = 0;
    let syncError: Error | null = null;

    try {
      // Retry up to 3 times with 2 second delays to handle eventual consistency
      const accounts = await getConnectedAccounts(session.user.id, {
        retries: 3,
        retryDelay: 2000,
      });

      console.log(`Post for Me returned ${accounts.length} accounts for user ${session.user.id}`);

      // Get the brand profile to associate new accounts with
      let targetProfileId = brandProfileId;

      // If no cookie, try to find the default profile
      if (!targetProfileId) {
        const defaultProfile = await prisma.brandProfile.findFirst({
          where: { userId: session.user.id, isDefault: true },
        });
        targetProfileId = defaultProfile?.id;
      }

      // If still no profile, get any existing profile or create a default one
      if (!targetProfileId) {
        let anyProfile = await prisma.brandProfile.findFirst({
          where: { userId: session.user.id },
          orderBy: { createdAt: "asc" },
        });

        if (!anyProfile) {
          // Create a default profile so we can save the connected account
          anyProfile = await prisma.brandProfile.create({
            data: {
              userId: session.user.id,
              name: "Default Profile",
              isDefault: true,
            },
          });
          console.log(`Created default profile ${anyProfile.id} for user ${session.user.id}`);
        }
        targetProfileId = anyProfile.id;
      }

      // Verify profile exists and belongs to user (only if we got it from cookie)
      if (brandProfileId && targetProfileId === brandProfileId) {
        const profile = await prisma.brandProfile.findFirst({
          where: { id: targetProfileId, userId: session.user.id },
        });
        if (!profile) {
          // Cookie had invalid profile, fall back to default
          const defaultProfile = await prisma.brandProfile.findFirst({
            where: { userId: session.user.id, isDefault: true },
          });
          targetProfileId = defaultProfile?.id;
        }
      }

      // Update our database with connected accounts
      for (const account of accounts) {
        // Check if account already exists for this user (any profile)
        const existingAccount = await prisma.connectedAccount.findFirst({
          where: {
            userId: session.user.id,
            platform: account.platform,
          },
        });

        if (existingAccount) {
          // Update existing account
          await prisma.connectedAccount.update({
            where: { id: existingAccount.id },
            data: {
              platformUserId: account.id,
              platformUsername: account.username,
              connectedAt: new Date(account.created_at),
            },
          });
          syncedCount++;
        } else if (targetProfileId) {
          // Create new account for the target profile
          await prisma.connectedAccount.create({
            data: {
              userId: session.user.id,
              brandProfileId: targetProfileId,
              platform: account.platform,
              platformUserId: account.id,
              platformUsername: account.username,
              connectedAt: new Date(account.created_at),
            },
          });
          syncedCount++;
        }
      }
    } catch (err) {
      syncError = err instanceof Error ? err : new Error(String(err));
      console.error("Failed to sync accounts:", syncError);
    }

    // Redirect back to the appropriate page with status
    const redirectPath = returnTo || "/settings/accounts";
    const redirectUrl = new URL(redirectPath, request.url);

    if (syncError) {
      redirectUrl.searchParams.set("error", "sync_failed");
      redirectUrl.searchParams.set("message", "Account may have connected but sync failed. Please refresh to try again.");
    } else if (syncedCount > 0) {
      redirectUrl.searchParams.set("connected", platform || "account");
    } else if (platform) {
      // OAuth may have succeeded but account not yet visible
      redirectUrl.searchParams.set("connected", platform);
      redirectUrl.searchParams.set("pending", "true");
    }

    const response = NextResponse.redirect(redirectUrl);
    // Clear the cookie
    response.cookies.delete("pending_brand_profile");
    return response;
  } catch (error) {
    console.error("Callback error:", error);
    const response = NextResponse.redirect(
      new URL("/settings/accounts?error=callback_failed", request.url)
    );
    response.cookies.delete("pending_brand_profile");
    return response;
  }
}
