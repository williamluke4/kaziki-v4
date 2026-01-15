import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/db";
import { getConnectedAccounts } from "@/lib/late";

/**
 * OAuth callback handler for Late
 *
 * After a user connects their social account via Late's OAuth flow,
 * they are redirected here. We then sync their connected accounts from
 * Late's API to our database.
 *
 * Note: With the popup+polling approach, this callback may not be hit directly
 * as the popup handles the OAuth flow. This is kept for fallback/direct redirects.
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

    // Handle error from Late
    if (error) {
      console.error("Late OAuth error:", error);
      const errorRedirect = returnTo || "/settings/accounts";
      return NextResponse.redirect(
        new URL(`${errorRedirect}?error=${encodeURIComponent(error)}`, request.url)
      );
    }

    // Get user's Late profile ID
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { lateProfileId: true },
    });

    // Sync connected accounts from Late
    let syncedCount = 0;
    let syncError: Error | null = null;

    if (user?.lateProfileId) {
      try {
        const accounts = await getConnectedAccounts(user.lateProfileId);

        console.log(`Late returned ${accounts.length} accounts for user ${session.user.id}`);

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
              platformUserId: account._id,
              platformUsername: account.username || account.displayName || account.platform,
            },
            create: {
              userId: session.user.id,
              platform: account.platform,
              platformUserId: account._id,
              platformUsername: account.username || account.displayName || account.platform,
            },
          });
          syncedCount++;
        }
      } catch (err) {
        syncError = err instanceof Error ? err : new Error(String(err));
        console.error("Failed to sync accounts:", syncError);
      }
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

    return NextResponse.redirect(redirectUrl);
  } catch (error) {
    console.error("Callback error:", error);
    return NextResponse.redirect(
      new URL("/settings/accounts?error=callback_failed", request.url)
    );
  }
}
