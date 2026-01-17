import { NextRequest, NextResponse } from "next/server";
import { verifyPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// Internal API for cross-app credential verification
// Called by Social app to verify a Tasks account exists and password is correct
// Protected by INTERNAL_API_KEY

export async function POST(request: NextRequest) {
  // Verify internal API key
  const authHeader = request.headers.get("Authorization");
  if (authHeader !== `Bearer ${process.env.INTERNAL_API_KEY}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { email, password } = body;

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password required" },
        { status: 400 }
      );
    }

    // Find admin user by email (only admins have passwords in Tasks)
    const user = await prisma.user.findFirst({
      where: {
        email,
        role: "admin",
        passwordHash: { not: null },
      },
      select: {
        id: true,
        email: true,
        name: true,
        passwordHash: true,
        organisationId: true,
        organisation: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    // Generic error to prevent email enumeration
    if (!user || !user.passwordHash) {
      return NextResponse.json(
        { error: "Invalid credentials" },
        { status: 401 }
      );
    }

    // Verify password
    const isValid = await verifyPassword(password, user.passwordHash);

    if (!isValid) {
      return NextResponse.json(
        { error: "Invalid credentials" },
        { status: 401 }
      );
    }

    // Return user info (passwordHash included for cross-app sync - this is an internal API)
    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        organisationId: user.organisationId,
        organisationName: user.organisation.name,
        passwordHash: user.passwordHash, // Include for cross-app password sync
      },
    });
  } catch (error) {
    console.error("Error verifying credentials:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
