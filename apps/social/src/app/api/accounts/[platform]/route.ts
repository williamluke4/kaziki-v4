import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/db";
import { disconnectAccount, getConnectedAccounts } from "@/lib/late";

/**
 * Delete/disconnect a social account
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ platform: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { platform } = await params;

    // Get user's Late profile ID
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { lateProfileId: true },
    });

    if (user?.lateProfileId) {
      try {
        // Get the account ID from Late
        const accounts = await getConnectedAccounts(user.lateProfileId);
        const account = accounts.find((a) => a.platform === platform);

        if (account) {
          // Disconnect from Late
          await disconnectAccount(user.lateProfileId, account._id);
        }
      } catch (err) {
        console.error("Failed to disconnect from Late:", err);
        // Continue to remove from local DB even if Late fails
      }
    }

    // Remove from local database
    await prisma.connectedAccount.deleteMany({
      where: {
        userId: session.user.id,
        platform,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Disconnect account error:", error);
    return NextResponse.json(
      { error: "Failed to disconnect account" },
      { status: 500 }
    );
  }
}
