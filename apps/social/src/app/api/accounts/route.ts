import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/db";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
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
