import { NextRequest, NextResponse } from "next/server";
import { hashPassword } from "@/lib/auth";
import prisma from "@/lib/db";

const TASKS_API_URL = process.env.TASKS_API_URL || "https://tasks.kaziki.app";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password, name, linkedTasksUserId, linkedTasksOrgId } = body;

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required" },
        { status: 400 }
      );
    }

    if (password.length < 8) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters" },
        { status: 400 }
      );
    }

    // Check if email already exists
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return NextResponse.json(
        { error: "Email already in use" },
        { status: 409 }
      );
    }

    // Hash password
    const passwordHash = await hashPassword(password);

    // Create user with optional linking data
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        name,
        status: "ACTIVE",
        creditBalance: 0,
        // Link to Tasks account if provided
        ...(linkedTasksUserId && linkedTasksOrgId && {
          linkedTasksUserId,
          linkedTasksOrgId,
          linkedAt: new Date(),
        }),
      },
      select: {
        id: true,
        email: true,
        linkedTasksUserId: true,
      },
    });

    // If linked to Tasks, update the Tasks user with the Social user ID
    if (linkedTasksUserId && user.linkedTasksUserId) {
      try {
        await fetch(`${TASKS_API_URL}/api/internal/link-social-user`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${process.env.INTERNAL_API_KEY}`,
          },
          body: JSON.stringify({
            tasksUserId: linkedTasksUserId,
            socialUserId: user.id,
          }),
        });
      } catch (linkError) {
        console.error("Failed to update Tasks user with Social link:", linkError);
        // Don't fail the signup, just log the error
      }
    }

    return NextResponse.json(
      {
        message: "User created successfully",
        userId: user.id,
        linked: !!user.linkedTasksUserId,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Signup error:", error);

    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Signup error details:", errorMessage);
    return NextResponse.json(
      { error: "Failed to create account", details: errorMessage },
      { status: 500 }
    );
  }
}
