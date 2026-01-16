import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/db";
import { getConnectedAccounts } from "@/lib/postforme";

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const searchParams = request.nextUrl.searchParams;
    const brandProfileId = searchParams.get("brandProfileId");

    // If brandProfileId is provided, filter by it
    // Otherwise return all accounts for the user
    const whereClause = brandProfileId
      ? { brandProfileId, userId: session.user.id }
      : { userId: session.user.id };

    // Sync accounts from Post for Me (if API key is configured)
    // Note: Post for Me sync is user-level, we'll associate with default profile
    if (process.env.POSTFORME_API_KEY && !brandProfileId) {
      try {
        const postformeAccounts = await getConnectedAccounts(session.user.id);

        // Get user's default brand profile for new account associations
        const defaultProfile = await prisma.brandProfile.findFirst({
          where: { userId: session.user.id, isDefault: true },
        });

        if (defaultProfile) {
          // Update our database with connected accounts
          for (const account of postformeAccounts) {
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
            } else {
              // Create new account for default profile
              await prisma.connectedAccount.create({
                data: {
                  userId: session.user.id,
                  brandProfileId: defaultProfile.id,
                  platform: account.platform,
                  platformUserId: account.id,
                  platformUsername: account.username,
                  connectedAt: new Date(account.created_at),
                },
              });
            }
          }

          // Remove accounts that are no longer in Post for Me
          const postformePlatforms = postformeAccounts.map((a) => a.platform);
          await prisma.connectedAccount.deleteMany({
            where: {
              userId: session.user.id,
              platform: { notIn: postformePlatforms },
            },
          });
        }
      } catch (syncError) {
        console.error("Failed to sync from Post for Me:", syncError);
        // Continue with local data if sync fails
      }
    }

    const accounts = await prisma.connectedAccount.findMany({
      where: whereClause,
      select: {
        id: true,
        platform: true,
        platformUsername: true,
        connectedAt: true,
        brandProfileId: true,
        brandProfile: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    // Map platformUsername to username for UI compatibility
    const mappedAccounts = accounts.map((account) => ({
      ...account,
      username: account.platformUsername,
    }));

    return NextResponse.json(mappedAccounts);
  } catch (error) {
    console.error("Get accounts error:", error);
    return NextResponse.json({ error: "Failed to fetch accounts" }, { status: 500 });
  }
}

// DELETE /api/accounts - Disconnect an account
export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const searchParams = request.nextUrl.searchParams;
    const accountId = searchParams.get("accountId");

    if (!accountId) {
      return NextResponse.json({ error: "Account ID is required" }, { status: 400 });
    }

    // Verify account belongs to user
    const account = await prisma.connectedAccount.findFirst({
      where: {
        id: accountId,
        userId: session.user.id,
      },
    });

    if (!account) {
      return NextResponse.json({ error: "Account not found" }, { status: 404 });
    }

    await prisma.connectedAccount.delete({
      where: { id: accountId },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete account error:", error);
    return NextResponse.json({ error: "Failed to disconnect account" }, { status: 500 });
  }
}
