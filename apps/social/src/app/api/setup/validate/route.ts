import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const token = searchParams.get("token");

    if (!token) {
      return NextResponse.json(
        { error: "Token is required" },
        { status: 400 }
      );
    }

    // Find user by setup token
    const user = await prisma.user.findUnique({
      where: { setupToken: token },
      select: {
        id: true,
        name: true,
        creditBalance: true,
        status: true,
        setupTokenExpiry: true,
        brandProfile: {
          select: {
            businessName: true,
          },
        },
        connectedAccounts: {
          select: {
            platform: true,
            platformUsername: true,
          },
        },
      },
    });

    if (!user) {
      return NextResponse.json(
        { error: "Invalid setup link. Please request a new one via WhatsApp." },
        { status: 404 }
      );
    }

    // Check if token has expired
    if (user.setupTokenExpiry && new Date() > user.setupTokenExpiry) {
      return NextResponse.json(
        { error: "This link has expired. Send a message to WhatsApp to get a new one." },
        { status: 410 }
      );
    }

    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        creditBalance: Number(user.creditBalance),
        status: user.status,
        brandProfile: user.brandProfile,
        connectedAccounts: user.connectedAccounts,
      },
    });
  } catch (error) {
    console.error("Setup validate error:", error);
    return NextResponse.json(
      { error: "Something went wrong" },
      { status: 500 }
    );
  }
}
