import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/db";
import { getConnectedAccounts } from "@/lib/postforme";

/**
 * OAuth callback handler for Post for Me
 *
 * After a user connects their social account via Post for Me's OAuth flow,
 * they are redirected here. We then sync their connected accounts from
 * Post for Me's API to our database.
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      // Redirect to login if not authenticated
      return NextResponse.redirect(new URL("/login", request.url));
    }

    const searchParams = request.nextUrl.searchParams;
    const success = searchParams.get("success");
    const error = searchParams.get("error");
    const platform = searchParams.get("platform");
    const returnTo = searchParams.get("returnTo"); // Where to redirect after sync

    // Handle error from Post for Me
    if (error) {
      console.error("Post for Me OAuth error:", error);
      const errorRedirect = returnTo || "/settings/accounts";
      return NextResponse.redirect(
        new URL(`${errorRedirect}?error=${encodeURIComponent(error)}`, request.url)
      );
    }

    // Sync connected accounts from Post for Me
    // Use retries because there's often a delay between OAuth completion
    // and when the account becomes available via Post for Me's API
    let syncedCount = 0;
    let syncError: Error | null = null;

    try {
      // Retry up to 3 times with 2 second delays to handle eventual consistency
      const accounts = await getConnectedAccounts(session.user.id, {
        retries: 3,
        retryDelay: 2000,
      });

      console.log(`Post for Me returned ${accounts.length} accounts for user ${session.user.id}`);

      // Update our database with connected accounts
      for (const account of accounts) {
        await prisma.connectedAccount.upsert({
          where: {
            userId_platform: {
              userId: session.user.id,
              platform: account.platform,
            },
          },
          update: {
            platformUserId: account.id,
            platformUsername: account.username,
            connectedAt: new Date(account.created_at),
          },
          create: {
            userId: session.user.id,
            platform: account.platform,
            platformUserId: account.id,
            platformUsername: account.username,
            connectedAt: new Date(account.created_at),
          },
        });
        syncedCount++;
      }
    } catch (err) {
      syncError = err instanceof Error ? err : new Error(String(err));
      console.error("Failed to sync accounts:", syncError);
    }

    // Redirect back to the appropriate page with status
    const redirectPath = returnTo || "/settings/accounts";
    const redirectUrl = new URL(redirectPath, request.url);

    if (syncError) {
      // Sync failed - let user know they need to retry
      redirectUrl.searchParams.set("error", "sync_failed");
      redirectUrl.searchParams.set("message", "Account may have connected but sync failed. Please refresh to try again.");
    } else if (syncedCount > 0) {
      // Successfully synced accounts
      redirectUrl.searchParams.set("connected", platform || "account");
    } else if (success === "true" || platform) {
      // OAuth succeeded but no accounts found - might be eventual consistency issue
      // The account list fetch on the settings page will try again
      redirectUrl.searchParams.set("connected", platform || "account");
      redirectUrl.searchParams.set("pending", "true");
    }

    return NextResponse.redirect(redirectUrl);
  } catch (error) {
    console.error("Callback error:", error);
    return NextResponse.redirect(
      new URL("/settings/accounts?error=callback_failed", request.url)
    );
  }
}
