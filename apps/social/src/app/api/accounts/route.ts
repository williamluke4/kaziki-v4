import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/db";
import { getConnectedAccounts } from "@/lib/postforme";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Sync accounts from Post for Me (if API key is configured)
    if (process.env.POSTFORME_API_KEY) {
      try {
        const postformeAccounts = await getConnectedAccounts(session.user.id);

        // Update our database with connected accounts
        for (const account of postformeAccounts) {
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
        }

        // Remove accounts that are no longer in Post for Me
        const postformePlatforms = postformeAccounts.map((a) => a.platform);
        await prisma.connectedAccount.deleteMany({
          where: {
            userId: session.user.id,
            platform: { notIn: postformePlatforms },
          },
        });
      } catch (syncError) {
        console.error("Failed to sync from Post for Me:", syncError);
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
