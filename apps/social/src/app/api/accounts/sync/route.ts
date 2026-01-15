import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/db";
import { getConnectedAccounts } from "@/lib/postforme";

/**
 * Sync connected accounts from Post for Me
 *
 * This endpoint fetches the user's connected social accounts from
 * Post for Me's API and syncs them to our database.
 */
export async function POST() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Fetch connected accounts from Post for Me
    const accounts = await getConnectedAccounts(session.user.id);

    // Sync each account to our database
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
          platformUsername: account.username || `@${account.platform}_user`,
          connectedAt: new Date(account.created_at),
        },
        create: {
          userId: session.user.id,
          platform: account.platform,
          platformUserId: account.id,
          platformUsername: account.username || `@${account.platform}_user`,
          connectedAt: new Date(account.created_at),
        },
      });
    }

    // Also remove any accounts that are no longer connected
    const connectedPlatforms = accounts.map((a) => a.platform);
    if (connectedPlatforms.length > 0) {
      // Only delete accounts that are NOT in the connected list
      await prisma.connectedAccount.deleteMany({
        where: {
          userId: session.user.id,
          platform: {
            notIn: connectedPlatforms,
          },
        },
      });
    }

    return NextResponse.json({
      synced: accounts.length,
      accounts: accounts.map((a) => ({
        platform: a.platform,
        username: a.username,
      })),
    });
  } catch (error) {
    console.error("Sync accounts error:", error);
    return NextResponse.json(
      { error: "Failed to sync accounts" },
      { status: 500 }
    );
  }
}
