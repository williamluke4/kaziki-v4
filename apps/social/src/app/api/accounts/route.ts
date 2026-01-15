import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/db";
import { getConnectedAccounts } from "@/lib/late";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get user's Late profile ID
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { lateProfileId: true },
    });

    // Sync accounts from Late (if user has a profile)
    if (user?.lateProfileId && process.env.LATE_API_KEY) {
      try {
        const lateAccounts = await getConnectedAccounts(user.lateProfileId);

        // Update our database with connected accounts
        for (const account of lateAccounts) {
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
        }

        // Remove accounts that are no longer in Late
        const latePlatforms = lateAccounts.map((a) => a.platform);
        if (latePlatforms.length > 0) {
          await prisma.connectedAccount.deleteMany({
            where: {
              userId: session.user.id,
              platform: { notIn: latePlatforms },
            },
          });
        } else {
          // If no accounts in Late, remove all from DB
          await prisma.connectedAccount.deleteMany({
            where: { userId: session.user.id },
          });
        }
      } catch (syncError) {
        console.error("Failed to sync from Late:", syncError);
        // Continue with local data if sync fails
      }
    }

    const accounts = await prisma.connectedAccount.findMany({
      where: { userId: session.user.id },
      select: {
        platform: true,
        platformUsername: true,
        connectedAt: true,
      },
    });

    return NextResponse.json(accounts);
  } catch (error) {
    console.error("Get accounts error:", error);
    return NextResponse.json({ error: "Failed to fetch accounts" }, { status: 500 });
  }
}
